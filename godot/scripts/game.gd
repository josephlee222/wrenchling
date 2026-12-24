extends Node
## What is going on right now: the fight, his parts, his scrap, and what the player presses.
## scenes/main.tscn holds the world, and fight.gd in it moves everything forward from here.

const SAVE := "user://trial.json"
const PLACES := ["head", "R", "L", "legs"]

var mode := "title"              ## title, fight, won, ko, down, bench, pause
var round_no := 1
var scrap := 0
var worn := {}                   ## place -> part
var owned := {}
var cond := {}                   ## condition of each robotic part, 0 to 100
var got: Array = []              ## what he tore off in this fight
var smashed := ""

var time := 0.0                  ## game time: stands still when a hit lands and slows down with slow motion
var clock := 0.0                 ## real time
var stop := 0.0
var slow := 1.0
var slow_time := 0.0
var end_time := 0.0
var moved := 0.0
var hints := {}
var stick := Vector2.ZERO        ## the way the player pushes, -1 to 1

var boy: Boy
var robots: Array[Robot] = []
var foe: Robot                   ## the robot he is going for, and which part of it
var part := "body"
var view: View
var fx: Fx
var hud: Hud
var loose_parts: Node3D
var _flying: Array = []


func _init() -> void:
	new_game()


func new_game() -> void:
	round_no = 1; scrap = 0; hints = {}; got = []
	worn = {"L": "human", "R": "human", "legs": "humanLegs", "head": "humanHead"}
	for k in ["breaker", "breakerLegs", "breakerHead"]:
		owned[k] = false
		cond[k] = 100.0


func save() -> void:
	var f := FileAccess.open(SAVE, FileAccess.WRITE)
	if f: f.store_string(JSON.stringify({"round": round_no, "scrap": scrap, "worn": worn, "owned": owned, "cond": cond}))


func load_save() -> bool:
	if not FileAccess.file_exists(SAVE): return false
	var s: Variant = JSON.parse_string(FileAccess.get_file_as_string(SAVE))
	if not s is Dictionary or not s.has("round"): return false
	round_no = maxi(1, int(s.round)); scrap = int(s.get("scrap", 0))
	for k in owned:
		owned[k] = bool(s.get("owned", {}).get(k, false))
		cond[k] = float(s.get("cond", {}).get(k, 100.0))
	for slot in worn:
		var k: String = s.get("worn", {}).get(slot, worn[slot])
		if Data.parts.has(k) and Data.slot_of[k] == ("arm" if slot in ["L", "R"] else slot): worn[slot] = k
	return round_no > 1


# ---------- parts ----------
func starter(slot: String) -> String: return {"L": "human", "R": "human", "legs": "humanLegs", "head": "humanHead"}[slot]
func options(slot: String) -> Array: return (Data.arms if slot in ["L", "R"] else Data.legs if slot == "legs" else Data.heads).keys()


func power_used(w := worn) -> int:
	return int(PLACES.reduce(func(sum: float, s: String) -> float: return sum + Data.parts[w[s]].power, 0.0))


func take_part(k: String, more: String) -> String: ## a part comes off in one piece. Returns what to tell the player
	var p: Dictionary = Data.parts[k]
	var noun: String = Data.slot_of[k]
	if not owned[k]:
		owned[k] = true
		got.append(k)
		return "You got the %s %s!%s" % [p.name, noun, more]
	scrap += int(p.spare)
	return "A spare %s %s. Stripped for %d scrap." % [p.name, "leg" if noun == "legs" else noun, p.spare]


func put_on(slot: String, k: String) -> String: ## wears a part, and takes others off if he has too little power
	var note := ""
	var before := worn.duplicate()
	if not Data.parts[k].get("starter", false):
		for s in worn:
			if s != slot and worn[s] == k: worn[s] = starter(s) # there is only one of each
	worn[slot] = k
	for s in ["head", "legs", "L", "R"]:
		if power_used() <= Data.power: break
		if s == slot or Data.parts[worn[s]].power == 0.0: continue
		note = "Not enough power for both, so the %s %s came off." % [Data.parts[worn[s]].name, Data.slots[s].noun]
		worn[s] = starter(s)
	for s in worn:
		if worn[s] == before[s]: continue
		boy.wear(s, worn[s])
		boy.fit[s] = 1.0
	boy.glad_until = time + 1.6
	return note


func repair_cost() -> int:
	return owned.keys().reduce(func(sum: int, k: String) -> int: return sum + (ceili((100.0 - cond[k]) / Data.repair) if owned[k] else 0), 0)


func repair_all() -> void:
	for k in owned:
		if not owned[k]: continue
		var n := mini(scrap, ceili((100.0 - cond[k]) / Data.repair))
		scrap -= n
		cond[k] = minf(100.0, cond[k] + n * Data.repair)


# ---------- pieces in the air ----------
func fly(o: Node3D, shrink: float) -> void: ## a torn limb on its way to the boy
	_flying.append({"o": o, "t": 0.0, "from": o.position, "size": o.scale, "shrink": shrink})


func scatter(o: Node3D) -> void: ## a piece of a blown-up robot. The physics engine throws it about
	var body := RigidBody3D.new()
	body.mass = 4.0
	body.position = o.global_position
	body.angular_velocity = Vector3(randf_range(-6, 6), randf_range(-6, 6), randf_range(-6, 6))
	body.linear_velocity = Vector3(randf_range(-4.5, 4.5), randf_range(5, 10), randf_range(-4.5, 4.5))
	var box := BoxShape3D.new()
	var size := AABB()
	for m: MeshInstance3D in o.find_children("*", "MeshInstance3D", true, false):
		var b := o.global_transform.affine_inverse() * m.global_transform * m.get_aabb()
		size = b if size.size == Vector3.ZERO else size.merge(b)
	box.size = size.size.max(Vector3.ONE * 0.2) * 0.85
	var c := CollisionShape3D.new()
	c.shape = box
	c.transform = Transform3D(o.global_basis.orthonormalized(), o.global_basis * size.get_center())
	body.add_child(c)
	loose_parts.add_child(body)
	o.reparent(body, true)
	_flying.append({"o": o, "t": 0.0, "body": body, "size": o.scale})


func update_flying(dt: float) -> void:
	for f in _flying.duplicate():
		f.t += dt
		var o: Node3D = f.o
		if f.has("body"):
			if f.t > 2.1: o.scale = f.size * maxf(0.001, 1.0 - (f.t - 2.1) / 0.5)
			if f.t > 2.6: _land(f)
			continue
		var u: float = f.t / 0.95
		var to := Vector3(boy.px, 1.1, boy.pz)
		o.position = f.from.lerp(to, Data.ease_in_out(clampf(u * 1.3 - 0.3, 0.0, 1.0))) + Vector3.UP * sin(clampf(u, 0.0, 1.0) * PI) * 2.6
		o.rotate_object_local(Vector3.RIGHT, dt * 9.0)
		o.scale = f.size * (1.0 if u < 0.6 else lerpf(1.0, f.shrink, (u - 0.6) / 0.4))
		if u >= 1.0:
			fx.star(to, "hit", 1.8)
			Sound.play("fit")
			_land(f)


func _land(f: Dictionary) -> void:
	f.o.visible = false
	if f.has("body"):
		f.o.reparent(loose_parts, false) # the robot takes it back when it is put together again
		f.body.queue_free()
	_flying.erase(f)


func clear_flying() -> void:
	for f in _flying.duplicate(): _land(f)
