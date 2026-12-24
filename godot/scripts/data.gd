extends Node
## Everything that can be tuned. The numbers come from data/game.json, which tools/export.js writes from the
## browser game's own lists, so both versions play by the same rules.

const JOINTS := ["torso", "head", "armL", "foreL", "armR", "foreR", "legL", "shinL", "legR", "shinR"]

var robots: Dictionary
var arms: Dictionary
var legs: Dictionary
var heads: Dictionary
var broken_legs: Dictionary
var slots: Dictionary      ## head, R, L, legs: the places on his body that take a part
var parts := {}            ## every part by name
var slot_of := {}          ## which kind of place a part goes in: "arm", "legs" or "head"
var moves: Dictionary
var charge: Dictionary
var style: Dictionary
var poses: Dictionary
var finishers: Dictionary
var tips: Array
var power: float
var repair: float

var fixed_dice := -1.0     ## test/parity.gd sets this, so that nothing is random


func _init() -> void:
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/game.json"))
	robots = d.robots; arms = d.arms; legs = d.legs; heads = d.heads; broken_legs = d.brokenLegs
	slots = d.slots; moves = d.moves; charge = d.charge; style = d.style; poses = d.poses
	finishers = d.finishers; tips = d.tips; power = d.power; repair = d.repair
	for k in arms: parts[k] = arms[k]; slot_of[k] = "arm"
	for k in legs: parts[k] = legs[k]; slot_of[k] = "legs"
	for k in heads: parts[k] = heads[k]; slot_of[k] = "head"


func dice() -> float: ## a random number from 0 up to 1, for anything that changes the fight
	return randf() if fixed_dice < 0.0 else fixed_dice


func sided(v: Variant, side: String) -> Variant: ## some entries differ for his left and right arm
	return v[side] if v is Dictionary and v.has("L") else v


static func damp(a: float, b: float, k: float, dt: float) -> float:
	return a + (b - a) * (1.0 - exp(-k * dt))


static func turn(a: float, b: float) -> float: ## the shortest way round from a to b
	var d := fmod(b - a, TAU)
	if d > PI: d -= TAU
	if d < -PI: d += TAU
	return d


static func ease_in_out(t: float) -> float:
	return t * t * (3.0 - 2.0 * t)


# ---------- poses: a Dictionary from the name of a joint to [pitch, yaw, roll], and "hipY" for his height ----------

static func at(v: Variant, i: int) -> float:
	return v[i] if v != null and i < v.size() and v[i] != null else 0.0


static func mix(a: Variant, b: Variant, t: float, joint: String) -> Variant:
	if joint == "hipY":
		return lerpf(a if a != null else 0.0, b if b != null else 0.0, t)
	return [lerpf(at(a, 0), at(b, 0), t), lerpf(at(a, 1), at(b, 1), t), lerpf(at(a, 2), at(b, 2), t)]


static func flip(v: Variant, o: float) -> Variant: ## the same for the other side of the body
	return null if v == null else [at(v, 0), at(v, 1) * o, at(v, 2) * o]


static func keyed(keys: Array, t: float, from: Dictionary, base: Dictionary) -> Dictionary: ## a pose from a list of key moments
	var out := {}
	var end: float = keys[-1][0]
	for n in JOINTS + ["hipY"]:
		var pt := 0.0
		var pv: Variant = from.get(n)
		var nt := end
		var nv: Variant = base.get(n)
		for key in keys:
			var v: Variant = key[1].get(n) if key[1] != null else base.get(n)
			if v == null: continue
			if key[0] <= t:
				pt = key[0]; pv = v
			else:
				nt = key[0]; nv = v
				break
		out[n] = mix(pv, nv, ease_in_out(clampf((t - pt) / (nt - pt), 0.0, 1.0)) if nt > pt else 1.0, n)
	return out


static func toward(pose: Dictionary, from: Dictionary, base: Dictionary, u: float) -> Dictionary: ## on the way from one pose to another
	var out := {}
	var k := ease_in_out(clampf(u, 0.0, 1.0))
	for n in JOINTS + ["hipY"]:
		out[n] = mix(from.get(n), pose.get(n, base.get(n)), k, n)
	return out
