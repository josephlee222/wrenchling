class_name Fight
extends Node3D
## The world of scenes/main.tscn and the loop that moves it forward. A port of site/game.js and the fight part of screens.js.

var automatic := true            ## tests turn this off and call step() themselves
var _last := 0
var _tip := 0
var _cheered := false
var _scarves: Array[Scarf] = []
var _slow_frames := 0.0
var _frames := 0
var _pool: Array[Robot] = []     ## robots that were built before, used again in later fights
var _turn := 0.0                 ## how far he has turned at the workbench, to show off a part
var _senses := Senses.new()
var _yard: Yard                  ## built when he goes there for the first time
var _life: Life
var _away: Yard                  ## while he tries a part: the scrapyard he comes back to

@onready var _crane: Node3D = find_child("crane", true, false)
@onready var _sun: DirectionalLight3D = $Sun
@onready var _quay: Node3D = $Quay.find_child("yard", true, false)
@onready var _plug: Node3D = $Quay.find_child("plug", true, false) ## the heap that closes off the arena of the practice fights
@onready var _town: Node3D = $Quay.find_child("town", true, false)
@onready var _sky: Node3D = $Quay.find_child("sky", true, false)


func _enter_tree() -> void:
	Game.view = $View
	Game.fx = $Fx
	Game.hud = $Hud
	Game.loose_parts = $LooseParts
	Game.boy = $Boy


func _ready() -> void:
	Game.boy.setup(load("res://models/boy.glb").instantiate())
	add_child(_senses)
	for s in [[1.0, 1.05], [-1.0, 0.85]]:
		_scarves.append(Scarf.new(s[0], s[1]))
		add_child(_scarves[-1])
	var quay: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/quay.json"))
	add_child(Life.lines(quay.wires))
	_life = Life.new(quay.life)
	add_child(_life)
	if RenderingServer.get_current_rendering_method() == "gl_compatibility": _tone_down()
	Game.hud.start_pressed.connect(func() -> void:
		if Game.round_no > 1: open_bench("Welcome back. Pick your parts for the next fight.")
		else: start_fight())
	Game.hud.next_pressed.connect(func() -> void:
		if Game.yard and not Game.trying: Game.yard.leave_bench()
		else: start_fight())
	Game.hud.retry_pressed.connect(func() -> void:
		if Game.yard: Game.yard.at_bench()
		else: start_fight())
	Game.hud.rest_pressed.connect(func() -> void:
		if Game.yard: Game.yard.at_bench()
		open_bench("Patch yourself up and change your parts if you like."))
	Game.hud.explore_pressed.connect(func(fresh: bool) -> void:
		if _yard: enter_yard(fresh)
		else: Game.hud.wait("Opening the scrapyard…", enter_yard.bind(fresh))) # the first time takes a moment
	Game.hud.use_pressed.connect(func() -> void: Game.yard.use())
	Game.hud.keep_pressed.connect(func() -> void: Game.yard.keep_exploring())
	Game.hud.back_pressed.connect(stop_trying)
	Game.hud.title_pressed.connect(func() -> void:
		if Game.trying: Game.try_done()
		show_title())
	Game.hud.boss_pressed.connect(func() -> void:
		if Game.yard:
			Game.yard.skip_to_boss()
			return
		Game.round_no = Data.boss + 1
		Game.meet = []
		open_bench("Skipped to the boss, for testing."))
	Game.hud.skip_pressed.connect(func() -> void:
		Game.passed(Game.fight)
		open_bench("Skipped ahead, for testing."))
	Prefs.start()
	Sound.on = Prefs.now.sound
	if Prefs.now.full and not Page.here() and not Game.hud.phone: get_window().mode = Window.MODE_FULLSCREEN
	Page.start(func() -> void:
		if Game.mode == "title": Game.hud.layout())
	Page.bring_saves()
	Game.load_save()
	dress()
	show_title()
	_last = Time.get_ticks_usec()


func _tone_down() -> void: ## this renderer can't show anything brighter than white, so a glow round the lamps would only cost time
	$Air.environment.glow_enabled = false


func dress() -> void: ## shows the parts he wears
	for s in Game.worn: Game.boy.wear(s, Game.worn[s])
	Game.hud.pads()


func no_robots() -> void: ## they wait out of sight until they are needed again
	for r in _pool:
		r.visible = false
		r.hide_warnings()
	Game.robots = []


func robot(type: String) -> Robot: ## one that is not in use, or a new one
	for q in _pool: if q.type == type and q not in Game.robots: return q
	var r: Robot = Giant.new() if Data.robots[type].get("giant", false) else Robot.new()
	add_child(r)
	r.setup(type, load("res://models/%s.glb" % type).instantiate())
	_pool.append(r)
	return r


func _bring(types: Array) -> void: ## the robots for this scene
	no_robots()
	for type: String in types: Game.robots.append(robot(type))


func sleeper() -> void: ## the sleeping crane by the sea is the boss itself, so it is gone once he has met it
	if Data.boss < 0: return
	if Game.yard:
		_crane.visible = not Game.yard.cleared.has("boss") and not Game.yard.live.has("boss")
		return
	var type: String = Data.fights[Data.boss].robots[0]
	_crane.visible = Game.mode == "title" or ((Game.mode == "bench" or type not in Game.fight.get("robots", [])) and (type not in Game.loners() or type in Game.meet))


# ---------- screens ----------
func enter_yard(fresh: bool) -> void: ## fresh: from the beginning
	if not _yard:
		_yard = Yard.new()
		_yard.build(self)
		add_child(_yard)
	var s := {} if fresh else Game.read_save(Game.SAVE_YARD)
	Game.new_game()
	if s: Game.unpack(s)
	Game.hints = {"move": true} if s else {}
	Game.yard = _yard
	_yard.unpack(s.get("yard", {}))
	dress()
	_show_yard(true)
	if s: _yard.at_bench()
	else: _yard.start()
	Game.save()


func _show_yard(on: bool) -> void: ## swaps between the scrapyard and the single arena of the practice fights
	if _yard: _yard.visible = on
	_plug.visible = not on
	_town.position = Vector3(-14, 0, 100) if on else Vector3.ZERO
	if not on: look_from(0.0, 0.0)


func look_from(x: float, z: float) -> void: ## the sky comes along, and far from the quay the walls hide it
	_sky.position = Vector3(x, 0, z)
	_quay.visible = Vector2(x, z).length() < 58.0


func stand_up(x: float, z: float) -> void: ## he is in the scrapyard, rested and ready
	Game.hud.close()
	Game.mode = "fight"
	_ready_boy(x, z, PI)
	Game.keep_fresh()
	Game.got = []; Game.foe = null; Game.part = "body"; Game.smashed = ""
	Game.boy.calm = 9.0
	Game.view.yaw = 0.0
	Game.view.behind()
	Game.hud.quiet()
	sleeper()
	_settle()


func stand(x: float, z: float, yaw: float, y := 0.0) -> void: ## a scene is over: he goes on from here
	var boy := Game.boy
	boy.px = x; boy.py = y; boy.pz = z; boy.yaw = yaw
	boy.act = null; boy.run = 0.0; boy.safe = 1.0; boy.buffer = ""; boy.queue = []
	dress()
	Game.view.yaw = yaw + PI
	Game.view.behind()
	Game.yard.look_round()
	_settle()


func _settle() -> void: ## his scarf and the camera are where they belong at once
	Game.boy.place()
	Game.boy.force_update_transform()
	for s in _scarves: s.reset(_neck())
	Game.view.update(0, true)


func _ready_boy(x: float, z: float, yaw: float) -> void:
	var boy := Game.boy
	boy.hp = 100.0; boy.combo = 0.0; boy.act = null; boy.buffer = ""; boy.queue = []; boy.safe = 1.0; boy.yaw = yaw; boy.run = 0.0
	boy.held = {"L": false, "R": false}
	boy.extra = 0; boy.sharp = 0.0
	boy.px = x; boy.py = 0.0; boy.pz = z
	Game.clear_flying()
	Game.slow = 1.0; Game.slow_time = 0.0; Game.stop = 0.0
	Game.hud.pads()


func show_title() -> void:
	if Game.yard or _away: # back to the saved practice fights
		Game.yard = null
		_away = null
		Game.new_game()
		Game.load_save()
		dress()
	_show_yard(false)
	Game.mode = "title"
	Game.foe = null
	Game.clear_flying()
	Engine.time_scale = 1.0
	var boy := Game.boy
	boy.act = null
	boy.px = 0.55; boy.py = 0.0; boy.pz = 4.6; boy.yaw = 0.15
	_senses.rest()
	_bring([Data.fights[0].robots[0]])
	var r := Game.robots[0]
	r.reset(1, -1.9, -1.4, 0.0)
	r.py = 0.0; r.yaw = 0.35
	r.place()
	r.joints.armL.rotation = Vector3(-0.5, 0, 0.25)
	r.joints.armR.rotation = Vector3(-1.1, 0, -0.3)
	r.joints.foreR.rotation.x = -0.7
	for i in 40: boy.apply_pose(Data.poses.hero, 20, 0.05)
	boy.joints.hips.rotation = Vector3.ZERO
	boy.place()
	for s in _scarves: s.reset(_neck())
	sleeper()
	Game.hud.title()
	Game.view.update(0, true)


func start_fight() -> void:
	Game.hud.close()
	Game.mode = "fight"
	if Game.yard: # he tries a part from a workbench in the scrapyard: out to the practice arena, and back afterwards
		_away = Game.yard
		Game.yard = null
		_show_yard(false)
	_ready_boy(0.0, 5.5, PI)
	Game.got = []; Game.smashed = ""
	Game.view.yaw = -0.3
	Game.view.behind()
	_cheered = false
	Game.fight = {"robots": [Data.rules.try_robot]} if Game.trying else Game.next_fight()
	_bring(Game.fight.robots)
	var n := Game.robots.size()
	for i in n: Game.robots[i].reset(1 if Game.trying else Game.round_no, (i - (n - 1) / 2.0) * 5.0, -2.5 - (i % 2) * 2.0, 0.35 + i * 0.5)
	Game.foe = Game.robots[0]
	Game.part = "body"
	Game.aimed = -9.0
	sleeper()
	if Game.trying: Game.hud.say("You are trying the %s. Nothing you do here is kept. Press [the pause button|<pause>] to go back." % Data.full_name(Game.trying.part), 7)
	Game.hud.banner("Try it out" if Game.trying else "Boss" if n == 1 and Game.robots[0].d.get("giant", false) else "Fight %d" % Game.round_no)
	_settle()


func open_bench(message: String, ask := "") -> void: ## ask: a part that he may want to put on for good
	Game.mode = "bench"
	Game.foe = null
	Game.clear_flying()
	Engine.time_scale = 1.0
	if not Game.yard: no_robots()
	_senses.rest()
	Game.keep_fresh()
	if Game.got.size(): Game.slot = Data.home[Game.got[-1]] # starts with what he just took
	var boy := Game.boy
	boy.act = null; boy.queue = []; boy.hp = 100.0
	var spot := View.BENCH
	if Game.yard: spot = Vector3(Game.yard.d.benches[Game.yard.bench][0], 0, Game.yard.d.benches[Game.yard.bench][1])
	Game.view.bench = spot
	boy.px = spot.x; boy.py = 0.0; boy.pz = spot.z; boy.yaw = -0.35
	boy.joints.hips.rotation = Vector3.ZERO
	boy.place()
	for s in _scarves: s.reset(_neck())
	sleeper()
	Game.hud.bench(message, ask)
	Game.view.update(0, true)
	Game.save()


func stop_trying() -> void: ## back to the workbench, with the question whether he wants the part still open
	if not Game.trying: return
	var k := Game.try_done()
	if _away:
		Game.yard = _away
		_away = null
		_show_yard(true)
		Game.yard.at_bench()
	open_bench("You tried the %s. Everything is as it was before." % Data.full_name(k), k)


func win() -> void:
	if Game.trying: return stop_trying()
	var missed := {}             # the first limb he doesn't own yet, and the robot that had it
	for r in Game.robots:
		for n in r.limbs:
			if missed.is_empty() and r.d.limbs[n].has("drop") and not Game.owned[r.d.limbs[n].drop]: missed = {"name": r.d.name, "limb": r.d.limbs[n]}
	Game.passed(Game.fight)
	var t := ""
	if Game.got.size():
		var pair: bool = Game.got.size() == 1 and Data.slots[Data.home[Game.got[0]]].get("pair", false)
		t = "You got %s%s" % [" and ".join(Game.got.map(Data.one_of)), " and built its twin. Try them on." if pair else ". Try them on." if Game.got.size() > 1 else " in one piece. Try %s on." % Data.it_or_them(Game.got[0])]
	elif missed.is_empty(): t = "Robots scrapped." if Game.robots.size() > 1 else "%s scrapped." % Game.robots[0].d.name
	elif Game.smashed: t = "You smashed the %s, so you only got scrap. Next time, press [Tear|<tear>] when it comes loose." % Game.smashed
	elif missed.limb.get("leg", false): t = "The %s still had its legs. Next time, aim for one and tear it off." % missed.name
	elif missed.limb.get("head", false): t = "The %s still had its head. Next time, aim for it and tear it off." % missed.name
	else: t = "The %s blew up with its arms still on. Next time, tear one off first." % missed.name
	var find: String = Game.fight.get("find", "")
	if find and not Game.owned[find]:
		Game.owned[find] = true
		Game.fresh.append(find)
		t += " There %s %s on the bench too." % ["were" if Data.slots[Data.home[find]].get("many", false) else "was", Data.one_of(find)]
	t += Game.robots[0].d.get("outro", "")
	Sound.play("win")
	open_bench(t)


# ---------- the loop ----------
func _process(_delta: float) -> void:
	if not automatic: return
	var now := Time.get_ticks_usec()
	var real := (now - _last) / 1e6
	_last = now
	step(real)
	_keep_up(real)


func step(real: float) -> void: ## real: seconds since the last frame
	if Game.mode == "pause":
		Engine.time_scale = 0.0001
		return Game.hud.update(0.0)
	Game.clock += real
	var dt := minf(real, 0.05)
	var short := dt
	if Game.stop > 0.0:
		Game.stop -= dt
		dt = 0.0
	elif Game.slow_time > 0.0:
		Game.slow_time -= dt
		dt *= Game.slow
	Engine.time_scale = maxf(0.0001, dt / short) if short > 0.0 else 1.0 # the flying pieces slow down too
	Game.time += dt
	var boy := Game.boy
	if dt > 0.0:
		if Game.mode == "title":
			boy.apply_pose(Data.poses.hero, 8, dt)
			var r := Game.robots[0]
			r.joints.body.rotation.x = sin(Game.time * 1.5) * 0.02
			r.joints.head.rotation.y = sin(Game.time * 0.6) * 0.25
		elif Game.mode == "bench":
			var s: Dictionary = Data.slots[Game.slot]
			_turn = Data.damp(_turn, s.turn, 6, dt)
			boy.rotation.y = boy.yaw + _turn + sin(Game.time * 0.6) * 0.06
			boy.apply_pose(Data.poses[s.look], 8, dt)
		elif Game.mode == "talk":
			Game.yard.story.step(dt)
			Game.update_flying(dt)
		elif Game.mode not in ["down", "done"]:
			if Game.yard: Game.yard.update(dt)
			for r: Robot in Game.robots.duplicate():
				if r.awake or r.visible: r.update(dt)
			if Game.mode != "talk": boy.update(dt)
			Game.update_flying(dt)
		for i in Game.fx.update(dt, Vector3(boy.px, 0.9, boy.pz)):
			Game.scrap += 1
			Sound.play("pick")
		var back := Vector3(0.75, 0, -0.3) if Game.mode in ["title", "bench"] else Vector3(-sin(boy.yaw), 0, -cos(boy.yaw))
		for s in _scarves: s.update(dt, _neck(), back, Game.view.global_position)
		_life.update(Game.time)
		if Game.yard: Game.yard.breathe(Game.time)
	if Game.mode == "won":
		Game.end_time += real
		if Game.end_time > 0.5 and not _cheered:
			_cheered = true
			Game.hud.banner("Robots down" if Game.robots.size() > 1 else "%s down" % Game.robots[0].d.name)
		if Game.end_time > 2.7: win()
	elif Game.mode == "ko":
		Game.end_time += real
		if Game.end_time > 1.5 and Game.trying: stop_trying()
		elif Game.end_time > 1.5:
			Game.mode = "down"
			_tip += 1
			Game.hud.down(Data.tips[_tip % Data.tips.size()])
	Game.view.update(short)
	if Game.yard: Game.yard.see_through(short)
	if dt > 0.0 and Game.mode in ["fight", "won", "ko"]: _senses.update(dt)
	if dt > 0.0 and Game.mode in ["fight", "won"]: Setups.update(dt)
	Game.hud.update(short)
	var boss := Game.robots.any(func(r: Robot) -> bool: return r.d.get("giant", false))
	Sound.music("" if Game.mode == "talk" and Game.yard.story.hush else "calm" if Game.mode != "fight" or (Game.yard and not Game.yard.hot) else "boss" if boss else "fight")


func _keep_up(real: float) -> void: ## draws a little less finely when the phone can't keep up, as the browser version does
	if real <= 0.0 or real > 0.2 or Game.mode != "fight": return
	_frames += 1
	_slow_frames += real
	if _frames < 80: return
	var average := _slow_frames / _frames
	_frames = 0
	_slow_frames = 0.0
	if average <= 0.025: return
	var v := get_viewport()
	if v.scaling_3d_scale > 0.45: v.scaling_3d_scale = maxf(0.4, v.scaling_3d_scale * 0.8)
	elif average > 0.03: _sun.shadow_enabled = false


func _neck() -> Vector3:
	return Game.boy.joints.head.global_position - Vector3(sin(Game.boy.yaw) * 0.17, 0.02, cos(Game.boy.yaw) * 0.17)
