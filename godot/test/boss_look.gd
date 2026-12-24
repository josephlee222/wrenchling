extends SceneTree
## Saves pictures of the Foreman in every state and attack, and of the Magnet arm at work, to look at:
## xvfb-run -a godot --path godot --rendering-method gl_compatibility --resolution 1280x720 --script res://test/boss_look.gd -- /tmp/shots pc

var out := "/tmp"
var tag := ""
var fight: Node
var game: Node
var boy: Node


func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	if a.size(): out = a[0]
	if a.size() > 1: tag = a[1]
	fight = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	_run.call_deferred()


func shot(n: String) -> void:
	await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("%s/%s-%s.png" % [out, tag, n])


func go(seconds: float) -> void:
	for i in int(ceilf(seconds * 60)):
		boy.hp = 100.0
		fight.step(1.0 / 60.0)


func wear(parts: Dictionary) -> void:
	for s in parts:
		game.worn[s] = parts[s]
		boy.wear(s, parts[s])
	game.hud.pads()


func _run() -> void:
	await process_frame
	await process_frame
	game = root.get_node("Game")
	boy = game.boy
	if tag.begins_with("phone"):
		game.hud.phone = true
		game.hud.uses = "touch"
		game.hud.layout()
	game.new_game()
	fight.show_title(false)
	await go(0.3)
	await shot("title")
	for k in game.owned: game.owned[k] = k != "magnet"
	game.round_no = 8
	wear({"R": "breaker", "L": "volt"})
	fight.open_bench("Ready when you are.")
	await go(0.6)
	await shot("bench-before")
	fight.start_fight()
	await go(2.2)
	await shot("walks-in")
	await go(3.4)
	await create_timer(1.6).timeout
	await shot("arrives")
	var r: Node = game.robots[0]
	r.cool = 99.0
	await go(5.0)
	await shot("stands")
	for a in ["toss", "stomp", "sweep"]: await _attack(r, a)
	await _break(r, "legL")
	await shot("breaks")
	await go(1.2)
	await shot("down")
	await go(8.5)
	r.cool = 99.0
	for a in ["slam", "barrage"]: await _attack(r, a)
	await _break(r, "legR")
	await go(3.5)
	r.cool = 99.0
	await go(0.5)
	await shot("fallen")
	await _attack(r, "spin")
	boy.act = null
	r.cool = 99.0
	r.enter("idle")
	boy.px = r.at("body").x + 1.0; boy.pz = r.at("body").y + 1.9
	r.hit("body", 9999.0, "breaker", 0.0)
	await go(1.4)
	await shot("beaten")
	boy.tear()
	await go(0.6)
	await shot("pulls")
	await go(0.5)
	await shot("magnet-off")
	await go(0.9)
	await shot("bangs")
	await go(0.9)
	await shot("blows-up")
	for i in 400:
		if game.mode == "bench": break
		await go(0.05)
	await go(0.6)
	await shot("bench-after")
	game.slot = "L"
	fight.open_bench("Ready when you are.")
	await go(0.5)
	game.hud._panel.pick("magnet")
	await go(0.5)
	await shot("bench-magnet")
	game.round_no = 5
	wear({"R": "magnet", "L": "breaker"})
	fight.start_fight()
	await go(3.0)
	r = game.robots[0]
	for q in game.robots: q.cool = 99.0
	boy.px = r.px + 0.5; boy.pz = r.pz + 5.0; boy.act = null
	game.foe = r; game.part = "body"
	boy.press("R"); boy.release("R")
	await go(0.21)
	await shot("hook")
	await go(0.25)
	await shot("pulled")
	await go(4.0)
	r.enter("stagger")
	boy.act = null
	boy.press("R"); boy.release("R")
	await go(0.45)
	await shot("throw")
	await go(0.3)
	await shot("lands")
	game.hud.pause(true)
	await shot("pause")
	quit()


func _attack(r: Node, a: String) -> void:
	r.cancel()
	r.enter("idle")
	boy.act = null; boy.safe = 0.0
	boy.px = r.px + sin(r.yaw) * 5.2; boy.pz = r.pz + cos(r.yaw) * 5.2
	r.start(a, "L")
	while r.state == "windup" and r.t < r.a.windup * r.fast * 0.8: await go(0.017)
	await shot(a + "-1")
	while r.state == "windup": await go(0.017)
	while r.state == "strike" and not r.struck: await go(0.017)
	await go(0.05)
	await shot(a + "-2")
	await go(0.4)
	r.enter("idle")
	r.cool = 99.0


func _break(r: Node, leg: String) -> void:
	boy.act = null
	boy.px = r.at(leg).x; boy.pz = r.at(leg).y + 1.8
	game.foe = r; game.part = leg; game.aimed = game.time
	r.hit(leg, 9999.0, "breaker", 0.0)
	await go(0.2)
