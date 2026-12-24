extends SceneTree
## Plays a fight by itself and saves pictures of it, to look at:
## xvfb-run -a godot --path godot --rendering-method gl_compatibility --resolution 824x1560 --script res://test/look.gd -- /tmp/shots portrait

var out := "/tmp"
var tag := ""
var fight: Node
var game: Node
var frame := 0


func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	if a.size(): out = a[0]
	if a.size() > 1: tag = a[1]
	fight = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	_run.call_deferred()


func shot(n: String) -> void:
	fight.step(1.0 / 60.0)
	await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("%s/%s-%s.png" % [out, tag, n])


func go(seconds: float, plan := "") -> void:
	for i in int(seconds * 60):
		if plan != "": _play(plan)
		fight.step(1.0 / 60.0)
		frame += 1


func _play(part: String) -> void: ## walks in, keeps hitting one limb and steps aside late
	var r: Node = game.robots[0]
	var boy: Node = game.boy
	if not r.alive or r.state == "drop" or game.mode != "fight": return
	var d: float = r.dist()
	var to := Vector2(r.px - boy.px, r.pz - boy.pz) / d
	var cy := cos(game.view.yaw)
	var sy := sin(game.view.yaw)
	var go_ := func(v: Vector2) -> void: game.hud._pad_stick = Vector2(v.x * cy - v.y * sy, v.x * sy + v.y * cy)
	if not r.gone.get(part, false) and not r.is_loose(part): game.part = part
	if r.state == "windup" and r.t > 0.72 * r.a.windup * r.fast and d < 6.0 and boy.dodge_wait <= 0.0:
		boy.release("R")
		go_.call(Vector2(to.y, -to.x))
		game.stick = game.hud._pad_stick
		boy.dodge()
		return
	if d > 3.0: go_.call(to)
	else: game.hud._pad_stick = Vector2.ZERO
	if d < 3.8 and not boy.held.R: boy.press("R")


func _run() -> void:
	await process_frame
	await process_frame
	game = root.get_node("Game")
	if root.size.y > root.size.x: # a phone held upright
		game.hud.phone = true
		game.hud.uses = "touch"
		game.hud.layout()
	game.new_game()
	var fast := OS.get_cmdline_user_args().has("quick")
	await go(0.3)
	await shot("title")
	fight.start_fight()
	await go(4.0)
	await shot("start")
	if not fast:
		for i in 200:
			await go(0.1, "armR")
			if game.robots[0].state == "windup" and game.robots[0].t > 0.5: break
		await shot("warning")
		for i in 400:
			await go(0.1, "armR")
			if game.robots[0].is_loose("armR") and game.boy.tearable().size(): break
		game.boy.release("R")
		game.hud._pad_stick = Vector2.ZERO
		await shot("loose")
		game.boy.act = null
		game.boy.tear()
		await go(0.6)
		await shot("pull")
		await go(0.55)
		await shot("snap")
		for i in 400:
			await go(0.1, "body")
			if game.mode != "fight": break
		await go(0.25)
		await shot("boom")
		await go(0.8)
		await process_frame
		await shot("down")
		await go(4.0)
		game.put_on("R", "breaker")
		game.hud.bench("Hold to charge, let go to slam everything near you.")
		await go(0.5)
		await shot("bench")
		fight.start_fight()
		await go(4.0)
		game.boy.press("R")
		await go(1.0)
		await shot("charge")
		game.boy.release("R")
		await go(0.13)
		await shot("slam")
	if not fast: await _parts()
	quit()


func _parts() -> void: ## the other robots and parts, each at the moment that shows it best
	for k in game.owned: game.owned[k] = true
	for f in [["courier", 2], ["welder", 3]]:
		game.round_no = f[1]
		fight.start_fight()
		await go(3.0)
		await shot(f[0])
		var r: Node = game.robots[0]
		for a in r.d.attacks:
			if r.d.attacks[a].when.is_empty(): continue
			r.enter("idle")
			game.boy.hp = 100.0; game.boy.safe = 0.0; game.boy.act = null
			game.boy.px = r.px + sin(r.yaw) * 2.6; game.boy.pz = r.pz + cos(r.yaw) * 2.6
			r.start(a, "L")
			while r.state == "windup" and r.t < r.a.windup * r.fast * 0.7: await go(0.017)
			await shot("%s-%s-1" % [f[0], a])
			while r.state == "windup": await go(0.017)
			while r.state == "strike" and r.t < 0.12: await go(0.017)
			await go(0.05)
			await shot("%s-%s-2" % [f[0], a])
	game.round_no = 7
	for w in [{"R": "volt", "L": "human", "legs": "swiftLegs", "head": "humanHead", "eyes": "trackerEyes", "ears": "swiftEars"}, {"R": "swift", "L": "swift", "legs": "breakerLegs", "head": "humanHead", "eyes": "voltEyes", "ears": "humanEars"}]:
		game.worn = w
		for s in w: game.boy.wear(s, w[s])
		game.hud.pads()
		fight.start_fight()
		await go(3.5)
		await shot("three-%s" % w.R)
		game.boy.hp = 100.0; game.boy.act = null
		game.boy.press("R")
		for i in 200:
			game.boy.hp = 100.0; game.boy.safe = 1.0
			await go(0.017)
			if game.boy.act and game.boy.act.m and game.boy.act.step == root.get_node("Data").moves[w.R].size() - 1 and game.boy.act.did: break
		await shot("last-%s" % w.R)
		game.boy.release("R")
		await go(0.4)
		await shot("after-%s" % w.R)
	for s in ["head", "eyes", "ears", "R", "L", "legs"]:
		game.slot = s
		game.got = []
		fight.open_bench("Ready when you are.")
		await go(1.2)
		await process_frame
		await go(0.5)
		await shot("bench-" + s)
