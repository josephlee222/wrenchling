class_name Yard
extends Node3D
## The scrapyard he explores: gates, crates, finds, robots that notice him, workbenches, and what to do next.
## The yard itself is data (data/yard.json, and what is different in this version under "yard" in data/rules.json).
## Fights work exactly as in the practice fights. A port of site/yard.js. See also terrain.gd, thing.gd, shelter.gd and life.gd.

class Group: ## robots that belong together, while they are there
	var g: Dictionary            ## its entry in the data
	var awake := false
	var alone := 0.0             ## for how long he has been out of their yard
	var over := -1.0             ## seconds until the beaten ones are cleared away
	var robots: Array[Robot] = []

	func beaten() -> bool: return over >= 0.0


class Pick: ## something to pick up
	var kind := ""
	var id := ""
	var node: Node3D
	var model: Node3D
	var halo: MeshInstance3D
	var glow: Array = []         ## see senses.gd
	var t := 0.0

var d: Dictionary
var ground: Terrain
var things: Array[Thing] = []
var picks: Array[Pick] = []
var live := {}                   ## name -> Group

# what the saved game remembers
var open := {}
var cleared := {}
var found := {}
var bench := "home"              ## the last workbench he used
var done := false
var clock := 0.0
var scrapped := 0

var hot := false                 ## a robot has seen him
var calm := 0.0
var on: Terrain.Ledge            ## the container he stands on
var near_bench := ""
var near_thing: Thing
var toys_all := 0
var _fight: Fight
var _fall := 0.0
var _was := Vector2.ZERO
var _place := ""                 ## the yard he is in, and when he last was in each
var _seen := {}
var _said: Variant = null        ## the last goal he was told about
var _say_in := 0.0
var _moves: Array = []
var _chunks: Array = []          ## node, x, z and how far it reaches
var _shelters: Array[Shelter] = []
var _models: Node3D
var _arrow := Node3D.new()
var _life: Life
var story := Story.new()          ## what happens here, and who talks to him. See story.gd
var fell := {}                   ## group -> where the last of its robots blew up
var _ring := Shapes.sector(0.52, PI, 0.42, 24)


func build(fight: Fight) -> void:
	_fight = fight
	d = JSON.parse_string(FileAccess.get_file_as_string("res://data/yard.json"))
	var own: Dictionary = Data.rules.yard
	for n in own.kinds: d.kinds[n].merge(own.kinds[n], true)
	d.goals = own.goals.map(func(g: Variant) -> Dictionary: return g if g is Dictionary else d.goals.filter(func(o: Dictionary) -> bool: return o.until == g)[0])
	ground = Terrain.new(d)
	toys_all = d.finds.filter(func(f: Dictionary) -> bool: return f.kind == "toy").size()
	var model: Node3D = load("res://models/scrapyard.glb").instantiate()
	add_child(model)
	for i in d.chunks.size(): _chunks.append([model.find_child("chunk_%d" % i, true, false), d.chunks[i][0], d.chunks[i][1], d.chunks[i][2]])
	for i in d.shelters.size():
		var s := Shelter.new()
		add_child(s)
		s.setup(model.find_child("shelter_" + d.shelters[i].at, true, false), d.shelters[i], Vector2(d.lid.w, d.lid.d))
		_shelters.append(s)
	_life = Life.new(d.life, model)
	add_child(_life)
	add_child(Life.lines(d.wires))
	_models = load("res://models/things.glb").instantiate()
	_models.visible = false
	add_child(_models)
	for n in ground.ledges: _chunks.append([model.find_child("ledge_" + n, true, false), ground.ledges[n].x, ground.ledges[n].z, 4.0])
	for o: Dictionary in d.things + ground.ledges.values().map(func(l: Terrain.Ledge) -> Dictionary: return {"kind": "plate", "ledge": l}):
		var t := Thing.new()
		add_child(t)
		var name_: String = o.id if o.has("id") and o.has("road") else o.kind
		t.build(self, o, model_of(name_))
		things.append(t)
		_chunks.append([t.get_child(0), t.px, t.pz, 3.0])
	for e in [[1.5, Color("1c1a2b"), -0.03], [1.1, Color("ffc928"), 0.0]]: # points to what comes next
		var m := Shapes.mark(Shapes.dart(e[0]), e[1])
		m.position = Vector3(0, 0.015 if e[2] == 0.0 else 0.0, e[2])
		m.material_override.render_priority = 3 if e[2] == 0.0 else 2
		_arrow.add_child(m)
	add_child(_arrow)
	add_child(story)
	story.build(self, fight)


func model_of(n: String) -> Node3D:
	var o: Node3D = _models.find_child(n, true, false).duplicate()
	o.transform = Transform3D.IDENTITY
	return o


# ---------- the saved game ----------
func pack() -> Dictionary: return {"open": open, "cleared": cleared, "found": found, "bench": bench, "done": done, "time": roundf(clock), "scrapped": scrapped, "story": story.pack()}


func unpack(s: Dictionary) -> void:
	open = {}; cleared = {}; found = {}
	for k in s.get("open", {}): open[k] = true
	for k in s.get("cleared", {}): cleared[k] = true
	for k in s.get("found", {}): found[k] = true
	bench = s.get("bench", "home") if d.benches.has(s.get("bench", "home")) else "home"
	done = s.get("done", false); clock = s.get("time", 0.0); scrapped = int(s.get("scrapped", 0))
	_seen = {}; _place = ""; _moves = []; _said = null; _say_in = 2.5
	Game.cells = batteries()
	Game.keep_to_limit()
	fell = {}
	story.unpack(s)


# ---------- finds ----------
func find_of(id: String) -> Dictionary: return d.finds.filter(func(f: Dictionary) -> bool: return f.id == id)[0]
func lying(id: String) -> bool: return picks.any(func(p: Pick) -> bool: return p.id == id)
func _have(kind: String) -> int: return d.finds.filter(func(f: Dictionary) -> bool: return f.kind == kind and found.has(f.id)).size()
func toys() -> int: return _have("toy")
func batteries() -> int: return _have("battery")


func drop(kind: String, x: float, z: float, y := 0.0, id := "") -> void:
	var p := Pick.new()
	p.kind = kind; p.id = id
	p.node = model_of("find_" + (find_of(id).gives if kind == "part" else kind))
	p.model = p.node.get_child(0)
	p.halo = Shapes.mark(_ring, Color("8ffff0") if kind == "can" else Color("ffe14d"))
	p.halo.position.y = 0.03
	p.node.add_child(p.halo)
	p.node.position = Vector3(x, y, z)
	add_child(p.node)
	picks.append(p)


func _take(p: Pick) -> void:
	var at := p.node.position + Vector3.UP * 0.7
	picks.erase(p)
	p.node.queue_free()
	Game.fx.star(at, "hit", 1.8)
	Game.fx.sparks(at, 14, ["#ffe14d", "#ffffff"], 4)
	Sound.play("fit" if p.kind == "can" else "win")
	if p.kind == "can":
		Game.boy.hp = minf(100.0, Game.boy.hp + 45.0)
		return Game.fx.word_at("ゴクゴク", at, "#8ffff0", 1.2)
	found[p.id] = true
	story.found(p.id)
	Game.fx.word_at("ゲット！", at, "#ffc928", 1.6)
	match p.kind:
		"part":
			var k: String = find_of(p.id).gives
			Game.owned[k] = true
			Game.got.append(k)
			Game.hud.banner(Data.full_name(k))
			var what := Data.one_of(k)
			Game.hud.say("%s! Fit %s at a workbench." % [what[0].to_upper() + what.substr(1), Data.it_or_them(k)], 5)
		"battery":
			Game.cells = batteries()
			Game.hud.banner("Power up")
			Game.hud.say("A battery! You can now carry %d power of robotic parts." % Game.power_max(), 5)
		_: Game.hud.say("That is all of the tin robots!" if toys() == toys_all else "Tin robot %d of %d." % [toys(), toys_all], 3)
	Game.save()


# ---------- robots ----------
func _ready_for(id: String) -> bool:
	var g: Dictionary = d.groups[id]
	return not cleared.has(id) and not live.has(id) and (not g.has("after") or cleared.has(g.after) or open.has(g.after)) and not (g.get("spare", false) and Game.owned[g.gives])


func _spawn(id: String) -> void:
	var g: Dictionary = d.groups[id]
	var place: Dictionary = d.places[g.at]
	var comes: bool = g.get("drop", false) or g.get("boss", false) # it is not already standing there
	var l := Group.new()
	l.g = g; l.awake = comes
	live[id] = l
	for i in g.robots.size():
		var q: Array = g.robots[i]
		var r := _fight.robot(q[0])
		r.reset(int(g.level), q[1], q[2], 0.2 + i * 0.35, Vector3(place.x, place.z, place.r - 0.6))
		r.group = id
		if not comes:
			r.py = 0.0
			r.awake = false
			r.watch = atan2(place.x - q[1], place.z - q[2]) + (2.0 if i % 2 else -0.6)
			r.yaw = r.watch
			r.enter("idle")
			r.place()
		Game.robots.append(r)
		l.robots.append(r)


func _clear(id: String) -> void:
	var l: Group = live[id]
	for r in l.robots:
		r.visible = false
		r.hide_warnings()
		Game.robots.erase(r)
		if Game.foe == r: Game.foe = null
	live.erase(id)


func notice() -> float: ## from how far they see him. The more robotic he looks, the closer he gets
	return maxf(d.least, d.notice - d.perPart * Game.worn.values().filter(func(k: String) -> bool: return not Data.is_human(k)).size())


func wake(id: String) -> void:
	if not live.has(id) or live[id].awake: return
	live[id].awake = true
	for r: Robot in live[id].robots:
		if not r.alive: continue
		r.awake = true
		r.cool = 0.7
		Game.fx.word("！", r.crown(), "#ffc928", 1.6)
	Sound.play("warn")


func beaten(r: Robot) -> void: ## a robot blew up
	scrapped += 1
	var id := r.group
	fell[id] = Vector2(r.px, r.pz)
	if not live.has(id) or live[id].robots.any(func(q: Robot) -> bool: return q.alive): return
	var l: Group = live[id]
	l.over = 3.0
	if l.g.has("gives") and not Game.owned[l.g.gives]: # he can't get stuck: it comes back until he has the part
		var what := "head" if l.g.get("spare", false) or Data.slots[Data.home[l.g.gives]].get("many", false) else "arm"
		Game.hud.say("No %s left to take. Another %s will come once you have used a workbench." % [what, r.d.name], 5)
	else:
		cleared[id] = true
		if l.g.get("boss", false): Game.hud.banner(r.d.name + " down")
		for s: Dictionary in d.groups.values():
			if s.get("spare", false) and s.after == id and not Game.owned[s.gives]: Game.hud.say("Another %s will turn up once you have used a workbench." % Data.robots[s.robots[0][0]].name, 5)
	Game.save()
	after(id)


func after(id: String) -> void: ## a gate is open or a group is beaten: what does that bring?
	for n in d.groups:
		var g: Dictionary = d.groups[n]
		if g.get("after") != id or g.get("spare", false) or not _ready_for(n): continue
		_spawn(n)
		if g.get("drop", false):
			Game.hud.banner("Ambush")
			Sound.play("horn")
	var next := goal()
	if next and next != _said:
		_said = next
		_say_in = 2.2


# ---------- what to do next ----------
func _reached(what: String) -> bool:
	if what == "done": return done
	if what == "order": return story.reached(what)
	if Game.owned.has(what): return Game.owned[what] or d.goals.any(func(g: Dictionary) -> bool: return g.get("wear") == what and open.has(g.until))
	return open.has(what) or cleared.has(what) or found.has(what)


func _wears(k: String) -> bool: return Game.worn.keys().any(func(s: String) -> bool: return Game.worn[s] == k and Game.works(s))


func goal() -> Dictionary: ## nothing once he has done it all
	for g: Dictionary in d.goals:
		if not _reached(g.until): return g
	return {}


func text() -> String: return goal().get("text", d.after)
func needs_part() -> String: ## the part he has to put on next, if he has it
	var k: String = goal().get("wear", "")
	return k if k and Game.owned[k] and not _wears(k) else ""


func _goal_spot(g: Dictionary) -> Variant: ## where the arrow points: to a workbench first if he still has to put something on
	if g.is_empty(): return null
	if g.has("wear") and not _wears(g.wear):
		var best: Variant = null
		for b: Array in d.benches.values():
			if b.size() > 2 and not open.has(b[2]) and not cleared.has(b[2]): continue
			if best == null or _from(b[0], b[1]) < _from(best.x, best.y): best = Vector2(b[0], b[1])
		return best
	var at: Variant = g.get("at")
	if at == null: return null
	if not at[0] is String: return Vector2(at[0], at[1])
	for id in at: # the first of these groups that is there
		if not live.has(id) or live[id].beaten(): continue
		for r: Robot in live[id].robots:
			if r.alive: return Vector2(r.px, r.pz)
	return null


func _from(x: float, z: float) -> float: return Vector2(Game.boy.px - x, Game.boy.pz - z).length()


func meta() -> String:
	return "Scrap %d%s" % [Game.scrap, "\nTin robots %d of %d" % [toys(), toys_all] if toys() and not hot and not Game.foe else ""]


func hint() -> String: ## when nothing is going on
	if (near_bench or story.near_nine()) and not hot: return ""
	var boy: Boy = Game.boy
	var q := near_thing
	if q:
		var can = ["L", "R"].any(func(s: String) -> bool: return q.works(boy.used_by(s))) or (boy.head_use() and q.works(Game.worn.head))
		if not can and q.k.has("hint"): return q.k.hint
		if q.kind == "plate": return Game.hud.in_words("Press [the Magnet arm button|<arm>] to pull yourself up.", "L" if boy.used_by("L") == "magnet" else "R")
		if q.kind == "drinks" and not Game.hints.has("drinks"): return q.k.hint
	return goal().get("text", "") if calm >= 9.0 else ""


# ---------- walking about ----------
func thing_near(most := 3.0) -> Thing: ## what he would hit now if there is no robot to fight
	var boy: Boy = Game.boy
	var best: Thing = null
	var least := INF
	for q in things:
		if not q.ready_to_hit() or q.dist() > 12.0: continue
		var far := q.near()
		if q.kind == "plate":
			if far >= q.k.reach or boy.py >= 1.0 or not ["L", "R"].any(func(s: String) -> bool: return boy.used_by(s) == "magnet" and not boy.is_broken(s)): continue
			far += 1.0
		elif far > most or absf(boy.py) > 1.0: continue
		if far < least:
			least = far
			best = q
	return best


func walk(dt: float) -> void: ## keeps him inside the yard, out of things, and on or off the containers
	var boy: Boy = Game.boy
	if boy.doing() == "climb" or (boy.act and boy.act.up): return
	if on:
		var q := on.inner(boy.px, boy.pz)
		boy.py = on.h
		if on.holds(boy.px, boy.pz) or on.on_bridge(q): return
		var from := on.inner(_was.x, _was.y)
		var crossing := from.y < -on.d / 2.0
		if ground.gap(boy.px, boy.pz) < -0.25 and not (on.way_out and crossing): # he steps off
			on = null
			_fall = 1.0
		else:
			var a := clampf(q.x, -0.88, 0.88) if crossing else clampf(q.x, -on.w / 2.0 + 0.01, on.w / 2.0 - 0.01)
			var b := clampf(q.y, -on.d / 2.0 - 14.38 if crossing else -on.d / 2.0 + 0.01, on.d / 2.0 - 0.01)
			var p := on.outer(a, b)
			boy.px = p.x; boy.pz = p.y
			return
	if boy.py > 0.0:
		_fall -= 26.0 * dt
		boy.py += _fall * dt
		if boy.py <= 0.0:
			boy.py = 0.0
			Game.fx.puff(Vector3(boy.px, 0, boy.pz), 8, 0.4, 3)
			Game.fx.kick(0.1)
			Sound.play("step")
	var p := ground.push(Vector2(boy.px, boy.pz), Terrain.WIDE, boy.py, things)
	p = ground.inside(ground.inside(p))
	p = ground.push(p, Terrain.WIDE, boy.py, things)
	if boy.py < 1.0: p = story.push(p, Terrain.WIDE)
	boy.px = p.x; boy.pz = p.y


func stand_on(l: Terrain.Ledge) -> void:
	on = l
	_fall = 0.0


func dark_here() -> bool: ## in a place without light
	return d.places.values().any(func(q: Dictionary) -> bool: return q.get("dark", false) and _from(q.x, q.z) < q.r + 0.5)


# ---------- every frame ----------
func animate(seconds: float, step: Callable, end := Callable()) -> void: _moves.append({"t": 0.0, "time": seconds, "step": step, "end": end})


func update(dt: float) -> void:
	var boy: Boy = Game.boy
	_was = Vector2(boy.px, boy.pz)
	if Game.mode == "fight": clock += dt
	for m in _moves.duplicate():
		m.t += dt
		m.step.call(minf(1.0, m.t / m.time))
		if m.t < m.time: continue
		_moves.erase(m)
		if m.end.is_valid(): m.end.call()
	_robots(dt)
	calm = 0.0 if hot else calm + dt
	_arrivals()
	for q in things:
		if q.k.has("shutFor"): # a gate that shuts behind him
			var shut: bool = live.has(q.k.shutFor) and not live[q.k.shutFor].beaten() and not q.alive
			if shut != q.shut_now:
				q.shut_now = shut
				Sound.play("clang")
				animate(0.7, func(u: float) -> void: q.move(1.0 - u if shut else u))
		q.update(dt)
	_finds(dt)
	_lock_on()
	_within_reach()
	if _say_in > 0.0 and not hot:
		_say_in -= dt
		if _say_in <= 0.0 and goal(): Game.hud.say(goal().text, 6)
	_where()
	if on and on.way_out and on.inner(boy.px, boy.pz).y < -9.0: _finish()
	_show_near()
	_point()
	story.update(dt)


func _robots(dt: float) -> void: ## who has seen him, and who gives up
	var boy: Boy = Game.boy
	var see := notice()
	hot = false
	for id in live.keys():
		var l: Group = live[id]
		if l.beaten():
			l.over -= dt
			if l.over <= 0.0: _clear(id)
			continue
		var place: Dictionary = d.places[l.g.at]
		var out: float = _from(place.x, place.z) - place.r
		if not l.awake and boy.hp > 0.0 and boy.py < 1.0 and out < 0.5 and l.robots.any(func(r: Robot) -> bool: return r.dist() < see): wake(id)
		l.alone = l.alone + dt if l.awake and out > 7.0 else 0.0
		if l.alone > 1.5 and not l.g.get("boss", false): # he got away
			l.awake = false
			for r in l.robots:
				if not r.alive: continue
				r.awake = false
				r.watch = r.yaw
				if r.state in ["windup", "strike", "recover", "hop"]:
					r.cancel()
					r.py = 0.0
					r.enter("idle")
		if l.awake: hot = true
		for r in l.robots:
			if not r.ready_to_hit() or r.d.get("giant", false) or (not r.awake and not r.visible): continue
			var p := ground.push(Vector2(r.px, r.pz), r.d.block * 0.55, 0.0, things)
			r.px = p.x; r.pz = p.y


func _arrivals() -> void:
	var boy: Boy = Game.boy
	if boy.hp <= 0.0: return
	for id in d.groups:
		var g: Dictionary = d.groups[id]
		if g.get("drop", false) and calm > 1.5 and _ready_for(id) and _from(d.places[g.at].x, d.places[g.at].z) < d.places[g.at].r - 2.0: after(g.after) # an ambush he ran from, or lost to, is still waiting
		if g.get("boss", false) and _ready_for(id) and open.has("gate") and _from(0, 0) < 8.5 and not story.boss_waits():
			_spawn(id)
			_fight.sleeper()
			Game.hud.banner("Boss")


func _finds(dt: float) -> void:
	var boy: Boy = Game.boy
	for p: Pick in picks.duplicate():
		p.t += dt
		p.model.rotation.y += dt * 1.8
		p.model.position.y = absf(sin(p.t * 2.6)) * 0.16
		var u := fmod(p.t * 0.9, 1.0)
		p.halo.scale = Vector3.ONE * (1.0 + u * 0.5)
		p.halo.material_override.set_shader_parameter("tint", Color(Color("8ffff0") if p.kind == "can" else Color("ffe14d"), 0.8 * (1.0 - u)))
		if boy.hp > 0.0 and p.t > 0.6 and _from(p.node.position.x, p.node.position.z) < 1.1 and absf(boy.py - p.node.position.y) < 1.2: _take(p)


func _lock_on() -> void: ## on to a robot that has seen him, and off one that is far away
	var r := Game.foe
	if r and (not r.alive or r.dist() > (17.0 if r.awake else 9.0)): Game.foe = null
	if Game.foe or not hot: return
	for q: Robot in Game.robots:
		if q.alive and q.awake and q.dist() < 15.0 and (not Game.foe or q.dist() < Game.foe.dist()): Game.foe = q
	Game.part = "body"
	Game.aimed = -9.0


func _within_reach() -> void: ## a workbench, or a thing worth a hint
	near_bench = ""
	near_thing = null
	if hot or Game.boy.py >= 1.0: return
	for id in d.benches:
		if _from(d.benches[id][0], d.benches[id][1]) < 2.6: near_bench = id
	for q in things:
		if not q.k.has("hint") or not q.ready_to_hit() or q.dist() > 12.0 or q.near() >= (5.5 if q.kind == "plate" else 3.4): continue
		if not near_thing or q.near() < near_thing.near(): near_thing = q
	if near_thing and near_thing.kind == "drinks" and near_thing.cans < int(near_thing.k.cans): Game.hints.drinks = true


func _where() -> void: ## the name of a yard, when he comes in
	for id in d.places:
		if _from(d.places[id].x, d.places[id].z) >= d.places[id].r - 1.5: continue
		if id != _place:
			_place = id
			if not hot and _seen.get(id, -99.0) <= clock - 60.0: Game.hud.banner(d.places[id].name)
		_seen[id] = clock
		return


func _point() -> void: ## the arrow at his feet
	var boy: Boy = Game.boy
	var to: Variant = _goal_spot(goal())
	_arrow.visible = to != null and not hot and not near_bench and boy.py < 0.1 and Game.mode == "fight" and _from(to.x, to.y) > 5.0
	if not _arrow.visible: return
	var way := atan2(to.x - boy.px, to.y - boy.pz)
	var far := 1.25 + sin(Game.time * 5.0) * 0.08
	_arrow.position = Vector3(boy.px + sin(way) * far, 0.04, boy.pz + cos(way) * far)
	_arrow.rotation.y = way


func _show_near() -> void: ## leaves out what the walls hide
	_fight.look_from(Game.boy.px, Game.boy.pz)
	for c in _chunks: c[0].visible = _from(c[1], c[2]) - c[3] < 46.0
	for l: Group in live.values():
		for r in l.robots:
			if r.ready_to_hit(): r.visible = r.awake or r.dist() < 34.0


func breathe(t: float) -> void: _life.update(t) ## gulls, smoke, lamps and washing


func see_through(dt: float) -> void: ## a shelter turns to glass while it is between the camera and him, or the robot he fights
	var boy: Boy = Game.boy
	var sight := [Vector3(boy.px, boy.py + 1.5, boy.pz), Vector3(boy.px, boy.py + 0.3, boy.pz)]
	if Game.foe and Game.foe.dist() < 14.0: sight.append(Game.foe.part_at("body"))
	for s in _shelters: s.update(dt, Game.view.global_position, sight if Game.mode != "bench" else [])


func inside_view(at: Vector3, low: bool) -> float: return ground.room_for_camera(at, Vector3(Game.boy.px, Game.boy.py, Game.boy.pz), low, things)


# ---------- starting, resting, leaving ----------
func stand_up(x: float, z: float) -> void: ## puts him somewhere, with every robot he hasn't beaten back in its place
	for id in live.keys(): _clear(id)
	_fight.no_robots()
	for p in picks: p.node.queue_free()
	picks = []
	_moves = []
	on = null
	_fall = 0.0
	hot = false
	calm = 0.0
	near_bench = ""
	near_thing = null
	_fight.stand_up(x, z)
	for q in things: q.restore()
	for id in d.groups:
		if not d.groups[id].get("boss", false) and not d.groups[id].get("drop", false) and _ready_for(id): _spawn(id)
	for f: Dictionary in d.finds:
		if found.has(f.id): continue
		if f.get("inside", false): # only there once what hides it is open
			for q in things: if q.hides == f.id and q.id and open.has(q.id): drop(f.kind, q.px, q.pz, 0.0, f.id)
		elif f.has("on"):
			var l: Terrain.Ledge = ground.ledges[f.on]
			var at := l.outer(1.5, -0.3)
			drop(f.kind, at.x, at.y, l.h, f.id)
		else: drop(f.kind, f.at[0], f.at[1], 0.0, f.id)
	_show_near()


func start() -> void: stand_up(d.start.x, d.start.z)
func at_bench() -> void: stand_up(d.benches[bench][0], d.benches[bench][1])


func use() -> void: ## what the button at the bottom offers: a word with Nine, or the workbench
	if Game.mode != "fight": return
	if story.near_nine(): story.talk_to_nine()
	else: use_bench()


func hide_all() -> void: ## for a scene of the story: no robots he could fight, and no arrow
	_arrow.visible = false
	for l: Group in live.values():
		for r in l.robots:
			r.visible = false
			r.hide_warnings()


func look_round() -> void: _show_near()


func told() -> void: ## a scene is over, and may have changed what comes next
	var next := goal()
	if next:
		_said = next
		_say_in = 0.8


func use_bench() -> void:
	if not near_bench or Game.mode != "fight": return
	bench = near_bench
	var t := "Rested. Your health is full again."
	if Game.got.size():
		var k: String = Game.got[-1]
		t = "You got %s%s. Try %s on." % [Data.one_of(k), " and built its twin" if Data.slots[Data.home[k]].get("pair", false) else "", Data.it_or_them(k)]
	_fight.open_bench(t)


func leave_bench() -> void:
	at_bench()
	var g := goal()
	var to: Variant = _goal_spot(g)
	if to != null:
		Game.boy.yaw = atan2(to.x - Game.boy.px, to.y - Game.boy.pz)
		Game.view.yaw = Game.boy.yaw + PI
		Game.boy.place()
		Game.view.update(0, true)
	if g:
		_said = g
		_say_in = 0.6


func _finish() -> void:
	if Game.mode != "fight": return
	done = true
	Game.save()
	if story.reached("train"): _over()
	else: story.play(story.scene("train"), _over)


func _over() -> void:
	Game.mode = "done"
	Sound.play("win")
	Game.hud.finished(["Time: %d minutes %d seconds" % [int(clock / 60.0), int(fmod(clock, 60.0))], "Robots scrapped: %d" % scrapped, "Tin robots found: %d of %d" % [toys(), toys_all],
		"Batteries found: %d of %d" % [batteries(), d.finds.filter(func(f: Dictionary) -> bool: return f.kind == "battery").size()]])


func keep_exploring() -> void:
	var l: Terrain.Ledge = ground.ledges.quay
	Game.hud.close()
	Game.mode = "fight"
	Game.boy.px = l.x; Game.boy.py = l.h; Game.boy.pz = l.z
	stand_on(l)


func skip_to_boss() -> void: ## for testing: straight to the big gate with the first three arms
	for k in ["breaker", "swift", "volt"]: Game.owned[k] = true
	for k in ["wall", "cables", "gate"]: open[k] = true
	for k in ["loader", "courier", "welder", "ambush"]: cleared[k] = true
	bench = "power"
	at_bench()
	_fight.open_bench("Skipped to the boss, for testing. Go through the big gate when you are ready.")
