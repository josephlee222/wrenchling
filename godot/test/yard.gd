extends "res://test/walker.gd"
## Plays the whole scrapyard with a script: walks it, fights in it, opens every gate, climbs, and leaves.
## godot --headless --path godot --script res://test/yard.gd -- [route rules wander tale]


func run(args: PackedStringArray) -> void:
	for part in (args if args.size() else PackedStringArray(["route", "rules", "wander", "tale"])): call("_story" if part == "tale" else part)


func route() -> void: ## the way through, only with parts he can still swap: both arms
	enter()
	report("Loader", "%s" % [win("loader", [[-29, 89]])] if walk(-29, 89, 8, 3) else "not there")
	tour([[-24, 87.6]])
	report("bench", dress([["R", "breaker"]]))
	tour([[-28.3, 81.5], [-27.6, 78.3]])
	hit_it("R")
	report("wall", yard.open.has("wall"))
	tour([[-28.3, 82], [-33, 97.5]])
	hit_it("R", 2.5)
	hit_it("R", 2.5)
	report("crates at home", game.scrap)
	tour([[-38, 92.9], [-41, 93.2]])
	hit_it("R")
	tour([[-46, 94], [-49.4, 94.4]])
	report("garage", yard.toys())
	tour([[-44, 93.8], [-38, 92.8], [-28.3, 83], [-25.5, 69], [-24.6, 63]])
	report("Courier", win("courier", [[-23, 57]]))
	tour([[-18.2, 52.2]])
	report("bench", dress([["R", "swift"], ["L", "breaker"]]))
	tour([[-13.5, 53.5], [-10.6, 51.2]])
	hit_it("R")
	report("cables", yard.open.has("cables"))
	tour([[-14, 53.8], [-24, 58], [-34, 59], [-36, 59.2]])
	hit_it("R")
	tour([[-41, 60]])
	report("car stacks", win("pack", [[-24, 58], [-35, 59], [-41, 60]]))
	tour([[-49.6, 60]])
	report("toy", yard.toys())
	tour([[-40, 59.6], [-35, 59], [-24, 58], [-13.5, 53.5], [-5, 46.5], [0, 44]])
	report("Welder", win("welder", [[-19, 52], [-13.5, 53.5], [-5, 46.5], [2, 43]]))
	tour([[4, 42], [7.8, 38.2]])
	report("bench", dress([["R", "volt"], ["L", "swift"]]))
	tour([[4, 42], [13.5, 43.3], [15.2, 43.4]])
	hit_it("R")
	tour([[19, 44.3], [25.4, 45]])
	report("cable store", yard.toys())
	tour([[19, 44.3], [14, 43.4], [3.6, 33], [4.6, 29.4]])
	hit_it("R")
	report("fuse box", yard.open.has("gate"))
	report("ambush", win("ambush", []))
	tour([[3.4, 32.5], [2, 11], [1, 6]])
	rest(0.5)
	report("quay", "boss here, gate " + ("shut" if _gate().blocks() else "OPEN") if yard.live.has("boss") else "no boss")
	report("Foreman", win("boss", [[3.4, 32.5], [2, 11], [1, 6]]))
	rest(1.0)
	var gate := "gate still shut" if _gate().blocks() else "gate open again"
	tour([[7.6, -6.4]])
	report("bench", gate + ", " + dress([["R", "magnet"]]))
	tour([[-7.6, 4.4]])
	_up()
	report("climb", "on the container" if yard.on else "NOT UP")
	var l: Object = yard.ground.ledges.quay
	for i in 600:
		if game.mode != "fight": break
		steer(-l.s, -l.c)
		tick()
	stand()
	while game.mode == "talk": tick()
	report("leave", game.mode)
	if game.mode != "done": problem("not out")
	game.hud.keep_pressed.emit()
	rest(0.3)
	walk(-7, 4)
	rest(1.0)
	tour([[1, 6], [2, 11], [3.4, 32.5], [4, 42], [-5, 46.5], [-13.5, 53.5], [-18, 56]])
	report("patrol", win("patrol", [[1, 6], [2, 11], [3.4, 32.5], [4, 42], [-5, 46.5], [-13.5, 53.5], [-18, 56]]))
	walk(-17, 62.5)
	_up()
	for p in yard.picks:
		if p.id == "battery": walk(p.node.position.x, p.node.position.z, 3)
	report("battery", "%s, power %d" % ["up" if yard.on else "NOT UP", game.power_max()])
	rest(0.2)
	walk(-20, 56)
	tour([[-18.2, 52.2]])
	report("bench", dress([["L", "breaker"]]))
	tour([[-23, 57], [-25.5, 69], [-28.3, 82]])
	report("visitors", win("visitors", [[-28, 88]]))
	tour([[-19, 90], [-16.5, 90]])
	hit_it("L", 25.0)
	report("shutter", yard.open.has("shutter"))
	tour([[-9, 89.6], [-5, 88.6]])
	report("sleepers", win("sleepers", [[-19, 90], [-9, 89.6], [-5, 88.6]]))
	tour([[0, 88], [6, 89.5]])
	report("depot", "power %d" % game.power_max())
	game.save()
	var before := JSON.stringify(game.pack())
	fight.show_title()
	enter(false)
	report("saved and loaded again", "the same" if JSON.stringify(game.pack()) == before else before + "\n" + JSON.stringify(game.pack()))
	if JSON.stringify(game.pack()) != before: problem("not the same after loading")


func _story() -> void: ## the same way through, with the story in it
	tale = true
	route()
	rest(8.0)
	tale = false
	say("the story on the way", told.keys() == ["opening", "first_part", "nine", "foreman", "order", "train", "depot"], ", ".join(told.keys()))


func _gate() -> Node: return yard.things.filter(func(q: Node) -> bool: return q.id == "gate")[0]


func _up() -> void: ## with the Magnet arm on his right
	boy.press("R")
	rest(0.3)
	boy.release("R")
	rest(1.2)
	if not yard.on: problem("not up on the container")


# ---------- rules ----------
func rules() -> void:
	enter()
	_nobody_home()
	for q in yard.things:
		if q.id and q.k.has("road"): _gate_holds(q)
	_noticed()
	_comes_back()
	_run_away()
	_knocked_out()
	_drinks()
	_boss_skip()
	_title_and_back()
	_goals()


func say(what: String, ok: bool, more: Variant = "") -> void:
	print("%s %s %s" % ["ok  " if ok else "FAIL", what, more])
	if not ok: failed += 1
	for p in problems: print("   PROBLEM %s (%d)" % [p, problems[p]])
	failed += problems.size()
	problems = {}


func _nobody_home() -> void:
	for id in yard.d.groups: yard.cleared[id] = true
	yard.stand_up(-30, 98)


func _put(place: String, k: String) -> void: ## without a workbench
	game.owned[k] = true
	game.cond[k] = 100.0
	game.idle = {}
	game.worn[place] = k
	boy.wear(place, k)
	game.hud.pads()


func _gate_holds(q: Node) -> void: ## walking, dodging, and hitting it with every other arm must not open it
	var road: Array = yard.d.roads[q.k.road]
	var way := (Vector2(road[0], road[1]) - Vector2(q.px, q.pz)).normalized()
	var front := func(far: float) -> void:
		var a: Vector3 = q.at("")
		boy.px = a.x + way.x * far; boy.pz = a.y + way.y * far; boy.py = 0.0
		boy.act = null
	var bad: Array = []
	for side in [-0.8, -0.4, 0.01, 0.4, 0.8]:
		boy.px = q.px + way.x * 3.0 + way.y * side * q.width / 2.0; boy.pz = q.pz + way.y * 3.0 - way.x * side * q.width / 2.0
		boy.act = null
		for i in 240:
			steer(-way.x, -way.y)
			if i % 40 == 20:
				boy.dodge_wait = 0.0
				boy.dodge()
			tick()
		if (boy.px - q.px) * way.x + (boy.pz - q.pz) * way.y < 0.0: bad.append("walked through at %s" % side)
	stand()
	var opened := ""
	for k in ["human", "swift", "volt", "magnet", "breaker"]:
		if q.works(k): continue
		_put("R", k)
		front.call(1.6)
		hit_it("R", 2.5)
		if not q.alive: bad.append("opened by " + k)
	for k in q.arm:
		if not k in ["human", "swift", "volt", "magnet", "breaker"]: continue
		_put("R", k)
		front.call(1.6)
		var t: float = yard.clock
		while q.alive and yard.clock - t < 30.0:
			use("R")
			tick()
		opened = "%s in %.1f s" % [k, yard.clock - t]
		boy.release("R")
		rest(1.4)
		if q.alive: bad.append("not opened by " + k)
	if q.arm.has("breakerHead"):
		q.restore(); yard.open.erase(q.id); q.restore()
		_put("head", "breakerHead")
		front.call(1.6)
		boy.press("H")
		rest(2.0)
		if q.alive: bad.append("not opened by a headbutt")
		_put("head", "humanHead")
	say("gate " + q.id, bad.is_empty(), ", ".join(bad) if bad else opened)


func _noticed() -> void:
	var out: Array = []
	for l in [["human", "human", "humanLegs"], ["human", "swift", "humanLegs"], ["volt", "swift", "springLegs"]]:
		yard.cleared = {}; yard.open = {}
		_put("L", l[0]); _put("R", l[1])
		var legs: Array = game.choices("legs")
		_put("legs", legs[0] if l[2] == "humanLegs" else legs[1])
		yard.stand_up(-30, 101)
		var q: Node = yard.live.loader.robots[0]
		for i in 1500:
			if yard.live.loader.awake: break
			steer(q.px - boy.px, q.pz - boy.pz)
			tick()
		out.append(q.dist())
	stand()
	for s in game.worn: _put(s, _starter(s))
	say("the more robotic he is, the closer he gets", out[0] > out[1] + 1.0 and out[1] > out[2] + 1.0, "%.1f, %.1f, %.1f m" % out)


func _starter(s: String) -> String: return root.get_node("Data").starter(s)


func _comes_back() -> void: ## a robot beaten without taking its arm comes back after a rest
	for k in game.owned: game.owned[k] = false
	yard.cleared = {}
	yard.stand_up(-28, 90)
	yard.wake("loader")
	yard.live.loader.robots[0].hit("body", 9999.0, "human", 0.0)
	rest(5.0)
	var there: bool = yard.live.has("loader")
	var beaten: bool = yard.cleared.has("loader")
	walk(-23.6, 87.4)
	rest(0.5)
	dress([])
	say("beaten with no arm taken: it comes back after the workbench", not there and not beaten and yard.live.has("loader"))


func _run_away() -> void:
	game.owned.breaker = true
	yard.open = {"wall": true}; yard.cleared = {"loader": true}
	yard.stand_up(-25, 67)
	walk(-24.6, 63, 4)
	rest(1.0)
	var on: bool = yard.live.courier.awake
	boy.safe = 99.0
	walk(-25.5, 69, 8); walk(-28.4, 82, 8); walk(-30, 92, 8)
	rest(3.0)
	say("running away from a fight", on and not yard.live.courier.awake)


func _knocked_out() -> void:
	game.scrap = 21
	walk(-28.3, 83); walk(-25.5, 69); walk(-24.5, 60, 4)
	boy.safe = 0.0
	boy.hurt(999.0, Vector2(boy.px, boy.pz + 1.0), 1.0)
	rest(4.0)
	var down: bool = game.mode == "down"
	game.hud.retry_pressed.emit()
	rest(0.3)
	say("knocked out: back at the workbench with everything he had", down and game.mode == "fight" and yard.near_bench == "home" and boy.hp == 100.0 and game.scrap == 21 and yard.open.has("wall"))


func _drinks() -> void:
	_nobody_home()
	walk(-37.2, 96.4)
	var best := 0.0
	for i in 60 * 8:
		use("R")
		boy.hp = 30.0
		tick()
		best = maxf(best, boy.hp)
	boy.release("R")
	for i in 60:
		boy.hp = 30.0
		steer(-37.7 - boy.px, 96.8 - boy.pz)
		tick()
		best = maxf(best, boy.hp)
	stand()
	say("a can from the drinks machine", best > 70.0, "health 30, then %d" % best)


func _boss_skip() -> void:
	yard.cleared = {}
	yard.start()
	game.hud.pause(true)
	game.hud.boss_pressed.emit()
	var m: String = game.mode
	game.hud.next_pressed.emit()
	rest(0.4)
	tour([[3.4, 32.5], [2, 11], [1, 6]])
	rest(1.0)
	say("skip to the boss", m == "bench" and yard.live.has("boss") and not fight._crane.visible, ",".join(yard.live.keys()))


func _title_and_back() -> void:
	var owned: Dictionary = game.owned.duplicate()
	game.hud.pause(true)
	game.hud.title_pressed.emit()
	say("to the title", game.mode == "title" and game.yard == null and not yard.visible)
	game.hud.start_pressed.emit()
	if game.mode == "bench": game.hud.next_pressed.emit()
	rest(3.0)
	say("a practice fight has its own save", game.mode == "fight" and game.round_no == 1 and not game.owned.magnet and fight._plug.visible and boy.pz < 13.0)
	game.hud.pause(true)
	game.hud.title_pressed.emit()
	enter(false)
	rest(0.5)
	say("and back to the scrapyard", game.owned == owned and game.mode == "fight" and yard.near_bench == "power", yard.near_bench)
	# trying a part from a workbench out here
	yard.at_bench()
	rest(0.2)
	game.hud.use_pressed.emit()
	var before := JSON.stringify(game.pack())
	game.hud._panel.choose("legs")
	game.owned[game.choices("legs")[1]] = true
	before = JSON.stringify(game.pack())
	game.hud._panel.pick(game.choices("legs")[1])
	game.hud._panel._try()
	rest(3.0)
	var arena: bool = game.yard == null and game.robots.size() == 1 and game.mode == "fight" and not yard.visible
	game.hud.pause(true)
	game.hud.back_pressed.emit()
	say("trying a part: out to the arena and back to the same workbench", arena and game.yard == yard and yard.visible and game.mode == "bench" and JSON.stringify(game.pack()) == before)
	game.hud.next_pressed.emit()
	rest(0.2)
	say("and on", game.mode == "fight" and yard.near_bench == yard.bench)
	enter(true)
	say("start over", not game.owned.magnet and yard.open.is_empty() and boy.px == -30.0)


func _goals() -> void: ## what he is told to do next, all the way to the end
	game.new_game()
	yard.unpack({})
	var seen: Array = []
	for i in 20:
		var g: Dictionary = yard.goal()
		if g.is_empty(): break
		seen.append(g.until)
		if g.until == "done": yard.done = true
		elif game.owned.has(g.until): game.owned[g.until] = true
		elif yard.d.groups.has(g.until): yard.cleared[g.until] = true
		elif yard.d.things.any(func(q: Dictionary) -> bool: return q.get("id") == g.until): yard.open[g.until] = true
		else: yard.found[g.until] = true
	say("goals", seen == ["breaker", "wall", "swift", "cables", "volt", "gate", "boss", "done", "shutter", "battery2", "swiftEars", "voltEyes", "trackerEyes"], ", ".join(seen))
	game.owned.trackerEyes = false
	game.owned.breakerHead = true
	game.worn.head = "breakerHead"
	say("with a Breaker head he is still sent after things only ears can find", yard.goal().get("until") == "trackerEyes", yard.text())


# ---------- wander ----------
func wander() -> void: ## five minutes of running about at random with everything open and nobody home, then on the containers
	enter()
	_nobody_home()
	for q in yard.things:
		if not q.id: continue
		yard.open[q.id] = true
		q.open_up(true)
	var seen := {}
	var places: Array = yard.d.places.values()
	var a := 0.0
	var stuck := 0
	var inside := 0
	var was := Vector2.ZERO
	var low := 9.0
	for i in 60 * 300:
		if i % 90 == 0:
			if i and was.distance_to(Vector2(boy.px, boy.pz)) < 0.05: stuck += 1
			was = Vector2(boy.px, boy.pz)
			a = randf() * TAU
		if i % 1500 == 0:
			var q: Dictionary = places[i / 1500 % places.size()]
			boy.px = q.x; boy.py = 0.0; boy.pz = q.z
			yard.on = null
		steer(sin(a), cos(a))
		if randf() < 0.02:
			boy.dodge_wait = 0.0
			boy.dodge()
		if randf() < 0.01: game.view.look(randf_range(-2, 2), randf_range(-0.5, 0.5), 2.0, true)
		tick()
		if game.mode == "done": game.hud.keep_pressed.emit()
		for l in yard.ground.ledges.values():
			if l.holds(boy.px, boy.pz, -0.1) and boy.py < l.h - 0.1: inside += 1
		for q in places: if Vector2(boy.px - q.x, boy.pz - q.z).length() < q.r: seen[q.name] = true
		low = minf(low, game.view.position.y)
	say("wandering", seen.size() == places.size() and inside == 0 and low > 0.2, "%d of %d places, stood still %d times, lowest camera %.1f" % [seen.size(), places.size(), stuck, low])
	stand()
	rest(1.0)
	_put("R", "magnet")
	for id in yard.ground.ledges:
		var l: Object = yard.ground.ledges[id]
		var up := 0
		var fell := 0
		for k in 8:
			var p: Vector2 = l.outer(0.0, 5.0)
			boy.px = p.x; boy.py = 0.0; boy.pz = p.y
			boy.act = null
			yard.on = null
			rest(0.2)
			_up()
			if yard.on == l: up += 1
			for i in 90:
				steer(sin(k * TAU / 8.0), cos(k * TAU / 8.0))
				tick()
			stand()
			if game.mode == "done": game.hud.keep_pressed.emit()
			if yard.on: continue
			fell += 1
			rest(1.0)
			if yard.ground.gap(boy.px, boy.pz) > 0.05: problem(id + ": fell outside")
		say("container " + id, up == 8, "stepped off %d of 8 ways" % fell)
