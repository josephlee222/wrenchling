extends Node
## What is going on right now: the fight, his parts, his scrap, and what the player presses.
## scenes/main.tscn holds the world, and fight.gd in it moves everything forward from here.

const SAVE := "user://trial.json"   ## the practice fights
const SAVE_YARD := "user://yard.json" ## the scrapyard has a saved game of its own

var mode := "title"              ## title, fight, won, ko, down, bench, pause, done
var round_no := 1
var scrap := 0
var worn := {}                   ## place -> part
var gone := {}                   ## the places whose human part he has given up. It never comes back
var idle := {}                   ## robotic parts that are switched off: they use no power and work like a plain human part
var owned := {}
var cond := {}                   ## condition of each robotic part, 0 to 100
var tune := {}                   ## part -> the upgrades bought for it, in order. See tuning.gd
var trait_of := {}               ## part -> the bonus it came with
var rival := {}                  ## part -> the bonus of a second copy, until he chooses which one to keep
var setups_done := 0
var got: Array = []              ## what he tore off in this fight
var fresh: Array = []            ## what he got and hasn't tried on yet
var smashed := ""
var fight: Dictionary = {}       ## the entry in Data.fights that is going on
var meet: Array = []             ## robots he still has to meet alone, because they are newer than his saved game
var trying: Dictionary = {}      ## while he tries a part on a practice robot: how everything was before, and which part it is
var yard: Yard                   ## the scrapyard, while he is in it. Nothing in the practice fights
var cells := 0                   ## batteries he found: each adds 1 to the power he can use
var slot := "R"                  ## the place on his body that the workbench shows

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
var robots: Array[Robot] = []    ## the ones in this fight
var foe: Robot                   ## the robot he is going for, and which part of it
var part := "body"
var aimed := -9.0                ## when the player last picked that part himself
var view: View
var fx: Fx
var hud: Hud
var loose_parts: Node3D
var _flying: Array = []


func _init() -> void:
	new_game()


func new_game() -> void:
	round_no = 1; scrap = 0; hints = {}; got = []; fresh = []; meet = []; slot = "R"
	tune = {}; trait_of = {}; rival = {}; setups_done = 0; gone = {}; idle = {}; trying = {}; cells = 0
	for s in Data.slots: worn[s] = Data.starter(s)
	for k in Data.parts:
		if Data.parts[k].get("starter", false): continue
		owned[k] = false
		cond[k] = 100.0


func pack() -> Dictionary: ## everything a saved game holds
	var all := {"round": round_no, "scrap": scrap, "worn": worn, "gone": gone, "idle": idle, "owned": owned, "cond": cond, "tune": tune, "trait": trait_of, "rival": rival, "met": loners().filter(func(t: String) -> bool: return t not in meet)}.duplicate(true)
	if yard: all.yard = yard.pack().duplicate(true)
	return all


func save() -> void:
	if trying: return            # nothing that happens while he tries a part is kept
	var f := FileAccess.open(SAVE_YARD if yard else SAVE, FileAccess.WRITE)
	if f: f.store_string(JSON.stringify(pack()))


func read_save(file: String) -> Dictionary: ## nothing if there is none
	var s: Variant = JSON.parse_string(FileAccess.get_file_as_string(file)) if FileAccess.file_exists(file) else null
	return s if s is Dictionary and s.has("round") else {}


func load_save() -> bool:
	var s := read_save(SAVE)
	if s:
		unpack(s)
		keep_to_limit()
	return round_no > 1


func unpack(s: Dictionary) -> void:
	tune = {}; trait_of = {}; rival = {}
	round_no = maxi(1, int(s.round)); scrap = int(s.get("scrap", 0))
	var met: Array = s.get("met", ["loader"])
	meet = loners().filter(func(t: String) -> bool: return t not in met)
	for k in owned:
		owned[k] = bool(s.get("owned", {}).get(k, false))
		cond[k] = float(s.get("cond", {}).get(k, 100.0))
		var bought: Array = []   # an upgrade that is no longer in the game is left out
		for id in s.get("tune", {}).get(k, []):
			if bought.size() >= Data.tuning[k].size() or not Data.tuning[k][bought.size()].has(id): break
			bought.append(id)
		if bought.size(): tune[k] = bought
		if Data.traits.has(s.get("trait", {}).get(k, "")): trait_of[k] = s.trait[k]
		if trait_of.has(k) and Data.traits.has(s.get("rival", {}).get(k, "")): rival[k] = s.rival[k]
	for place in worn:
		var k: String = s.get("worn", {}).get(place, worn[place])
		if Data.lists[place].has(k): worn[place] = k
	idle = {}
	for k in s.get("idle", {}):
		if k in worn.values(): idle[k] = true
	gone = {}
	for place in s.get("gone", {}): gone[place] = true
	count_gone()                 # a game saved before this rule: what is human now still counts as human


func count_gone() -> void: ## a place that holds a robotic part has lost its human one, and so has one that his head brings its own for
	for place in worn:
		if Data.is_human(worn[place]): continue
		for o in [place] + Data.parts[worn[place]].get("brings", []): gone[o] = true


# ---------- the run of fights ----------
func loners() -> Array: ## robots he should have met alone by now
	return Data.fights.slice(0, round_no - 1).filter(func(f: Dictionary) -> bool: return f.robots.size() == 1).map(func(f: Dictionary) -> String: return f.robots[0])


func next_fight() -> Dictionary: ## after the last one they repeat, and the robots keep getting tougher
	if meet.size():
		for f in Data.fights:
			if f.robots == [meet[0]]: return f
	var n: int = Data.fights.size()
	return Data.fights[round_no - 1 if round_no <= n else Data.repeat_from - 1 + (round_no - n - 1) % (n - Data.repeat_from + 1)]


func passed(f: Dictionary) -> void:
	meet = meet.filter(func(t: String) -> bool: return t not in f.robots)
	round_no += 1


# ---------- parts ----------
func tuned(k: String) -> Dictionary: return Tuning.part(k) ## a part as it is for him, with its upgrades
func built_in(place: String) -> bool: return place in Data.parts[worn.head].get("brings", []) ## a robotic head has simple eyes and ears of its own. They count as the free ones
func works(place: String) -> bool: return Data.is_human(worn[place]) or (cond[worn[place]] > 0.0 and not idle.has(worn[place]))
func is_off(place: String) -> bool: return idle.has(worn[place])
func choices(place: String) -> Array: return Data.lists[place].keys().filter(func(k: String) -> bool: return not (gone.has(place) and Data.is_human(k)) or built_in(place)) ## what the workbench offers there
func parts_on() -> Array: return worn.keys().filter(func(s: String) -> bool: return works(s)).map(func(s: String) -> String: return worn[s]) ## the ones that work


func sense(what: String) -> Variant: ## what his parts let him notice: sees, dark, weak, hears or warns. null if nothing does
	for k in parts_on():
		var v: Variant = tuned(k).get(what)
		if v == null: continue
		if v is Dictionary: return v.merged({"from": k})
		return v
	return null


func power_max() -> int: return int(Data.power) + cells


func power_used(w := worn, off := idle) -> int:
	return int(w.keys().reduce(func(sum: float, s: String) -> float: return sum + (0.0 if off.has(w[s]) else tuned(w[s]).power), 0.0))


func keep_to_limit() -> void: ## for a save from when robotic eyes and ears didn't count on a robotic head. What doesn't fit in his power is switched off
	for s in worn:
		if built_in(s) and power_used() > power_max(): switch_off(s)


func plan(place: String, k: String) -> Dictionary: ## what happens if he puts k on. "no" says why he can't
	var p := {"w": worn.duplicate(), "idle": idle.duplicate(), "off": [], "swap": "", "lost": [], "no": ""}
	var w: Dictionary = p.w
	p.idle.erase(k)
	for o in w:
		if o == place or w[o] != k or Data.is_human(k): continue # there is only one of each
		if gone.has(place):
			w[o] = w[place]
			p.swap = o
		else: p.no = "He wears it as his %s, and his own is gone. Put another %s there first." % [Data.slots[o].name.to_lower(), Data.slots[o].one]
	if Data.is_human(k) and gone.has(place) and not built_in(place): p.no = "His own %s never comes back." % Data.slots[place].noun
	w[place] = k
	if not Data.is_human(k): p.lost = ([place] + Data.parts[k].get("brings", [])).filter(func(o: String) -> bool: return not gone.has(o))
	while power_used(w, p.idle) > power_max(): # switches off as little as possible to get back under the limit
		var over := power_used(w, p.idle) - power_max()
		var on: Array = w.keys().filter(func(o: String) -> bool: return o != place and not p.idle.has(w[o]) and tuned(w[o]).power > 0.0)
		if on.is_empty(): break
		var order := w.keys()
		on.sort_custom(func(x: String, y: String) -> bool: return tuned(w[x]).power < tuned(w[y]).power or (tuned(w[x]).power == tuned(w[y]).power and order.find(x) < order.find(y)))
		var enough := on.filter(func(o: String) -> bool: return tuned(w[o]).power >= over)
		var o: String = enough[0] if enough.size() else on[-1]
		p.idle[w[o]] = true
		p.off.append(Data.full_name(w[o]))
	return p


func wear_all(p: Dictionary) -> Array: ## does what a plan says. Returns the names of what was switched off for it
	idle = p.idle
	for s in p.lost: gone[s] = true
	for s in worn:
		if p.w[s] == worn[s]: continue
		worn[s] = p.w[s]
		boy.wear(s, worn[s])
		boy.fit[s] = 0.0 if Data.is_human(worn[s]) else 1.0
	for k in idle.keys():
		if k not in worn.values(): idle.erase(k) # what is on the shelf is ready to use
	boy.glad_until = time + 1.6
	return p.off


func keep_fresh() -> void: ## what he got and hasn't tried on yet is marked at the workbench
	for k in got:
		if k not in fresh and k not in worn.values(): fresh.append(k)


func put_on(place: String, k: String) -> String: ## wears a part, or switches it on. Returns what was switched off for it, or nothing
	var off := wear_all(plan(place, k))
	fresh.erase(k)
	return "Not enough power for everything. Switched off: %s." % " and ".join(off) if off.size() else ""


func switch_off(place: String) -> void: ## it stays on his body, uses no power and works like a plain human part
	if not Data.is_human(worn[place]): idle[worn[place]] = true


# ---------- trying a part before he gives up his own ----------
func try_on(place: String, k: String) -> void: ## a short fight with it on. Afterwards everything is as it was
	trying = {"was": pack(), "fresh": fresh.duplicate(), "place": place, "part": k}
	put_on(place, k)
	idle.erase(k)
	cond[k] = 100.0


func try_done() -> String: ## Returns the part that he tried
	var k: String = trying.part
	unpack(trying.was)
	fresh = trying.fresh
	slot = trying.place
	got = []
	trying = {}
	for s in worn: boy.wear(s, worn[s])
	return k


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


func scatter(o: Node3D, way := Vector3(randf_range(-4.5, 4.5), randf_range(5, 10), randf_range(-4.5, 4.5))) -> void: ## a piece of a blown-up robot. The physics engine throws it about
	var body := RigidBody3D.new()
	body.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_ON # everything else moves once for every picture, not in steps
	body.mass = 4.0
	body.position = o.global_position
	body.angular_velocity = Vector3(randf_range(-6, 6), randf_range(-6, 6), randf_range(-6, 6))
	body.linear_velocity = way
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
