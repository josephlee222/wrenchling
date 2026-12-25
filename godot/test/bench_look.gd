extends SceneTree
## Saves pictures of the workbench in every state and of the set-ups in a fight, to look at. The size of the window decides the arrangement:
## xvfb-run -a godot --path godot --rendering-method gl_compatibility --resolution 1280x720 --script res://test/bench_look.gd -- /tmp/shots pc

var out := "/tmp"
var tag := ""
var a_part := ""                 ## "fight" for the set-ups only
var fight: Node
var game: Node


func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	if a.size(): out = a[0]
	if a.size() > 1: tag = a[1]
	if a.size() > 2: a_part = a[2]
	fight = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	_run.call_deferred()


func shot(n: String) -> void:
	for i in 4: await process_frame
	for i in 50: fight.step(1.0 / 60.0)
	await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("%s/%s-%s.png" % [out, tag, n])
	var bench: Control = game.hud._panel
	var room: Rect2 = Rect2(Vector2.ZERO, bench.size).grow(1)
	for c: Control in bench.find_children("*", "Button", true, false): # does everything fit on the screen?
		if c.is_queued_for_deletion(): continue
		if not room.encloses(c.get_global_rect()): print("%s-%s: outside the screen: %s %s in %s" % [tag, n, c.get_meta("id", "?"), c.get_global_rect(), room])
	if bench._last:
		var rows: Control = bench._sheet.get_child(0)
		var over: float = rows.get_global_rect().position.y + rows.get_combined_minimum_size().y - bench._last.get_global_rect().position.y
		var gap: float = bench._sheet.get_global_rect().end.y - bench._last.get_global_rect().end.y
		if gap < 18.0: print("%s-%s: the buttons are only %d from the edge of the sheet" % [tag, n, gap])
		if over > -6.0: print("%s-%s: the list ends only %d above the buttons under it" % [tag, n, -over])


func _run() -> void:
	await process_frame
	await process_frame
	game = root.get_node("Game")
	var data: Node = root.get_node("Data")
	var hud: Node = game.hud
	if tag.begins_with("phone"):
		hud.phone = true
		hud.uses = "touch"
		if root.size.y > root.size.x * 2: hud.notch.y = 53 # a tall phone has a hole for its camera at the top
		hud.layout()
	if a_part == "fight":
		game.new_game()
		for k in game.owned: game.owned[k] = true
		await _setups()
		return quit()
	game.new_game()
	for s in game.worn: game.boy.wear(s, game.worn[s])
	fight.open_bench("Robots scrapped.")
	await shot("first")
	for k in game.owned: game.owned[k] = k != "breakerHead"
	game.round_no = 7
	game.scrap = 60
	game.cond.breaker = 28.0
	game.cond.swiftLegs = 0.0
	game.worn = {"head": "humanHead", "eyes": "humanEyes", "ears": "humanEars", "R": "breaker", "L": "human", "legs": "breakerLegs"}
	game.tune = {"breaker": ["wide"], "volt": ["third", "deep"]}
	game.trait_of = {"breaker": "sturdy", "volt": "light", "swift": "sharp"}
	game.fresh = ["swift", "voltEyes"]
	game.count_gone()
	for s in game.worn: game.boy.wear(s, game.worn[s])
	for s in ["head", "eyes", "ears", "R", "L", "legs"]:
		game.slot = s
		fight.open_bench("You got a Swift arm and a Swift leg. Try them on.")
		await shot(s)
	game.slot = "L"
	fight.open_bench("Ready when you are.")
	await process_frame
	if hud._panel._desk:
		hud._panel._look_at("volt")
		await shot("hover-five")
		hud._panel._look_away("volt")
	hud._panel.pick("volt")
	await shot("ask")
	hud._panel.pick("volt", true)
	await shot("volt")
	if hud._panel._desk:
		hud._panel._look_at("swift")
		await shot("hover")
		hud._panel._look_away("swift")
	hud._panel.pick("volt")
	await shot("tune")
	hud._panel.turn()
	await shot("off")
	game.slot = "head"
	game.owned.breakerHead = true
	fight.open_bench("Ready when you are.")
	await process_frame
	hud._panel.pick("breakerHead")
	await shot("ask-head")
	hud._panel._try()
	for i in 200: fight.step(1.0 / 60.0)
	await still("try")
	hud.pause(true)
	await still("try-pause")
	hud.back_pressed.emit()
	await shot("tried")
	hud._panel.keep_own()
	game.slot = "eyes"
	fight.open_bench("Ready when you are.")
	await shot("together")
	game.slot = "L"
	game.rival = {"volt": "sturdy"}
	fight.open_bench("Clean tear! You have two Volt arms now.")
	await shot("two")
	await _setups()
	quit()


func _setups() -> void: ## a frozen robot, a limb that shatters loose, a clean tear, and bare wires
	game.rival = {}
	game.hints.move = 1
	game.setups_done = 0
	game.worn = {"head": "humanHead", "eyes": "humanEyes", "ears": "humanEars", "R": "volt", "L": "breaker", "legs": "humanLegs"}
	for s in game.worn: game.boy.wear(s, game.worn[s])
	game.cond.breaker = 100.0
	game.round_no = 1
	fight.start_fight()
	game.hud.pads()
	for i in 240: fight.step(1.0 / 60.0)
	var r: Node = game.robots[0]
	var boy: Node = game.boy
	boy.act = null
	boy.px = r.px + sin(r.yaw) * 2.4; boy.pz = r.pz + cos(r.yaw) * 2.4
	game.part = "armR"
	r.shock(4.0)
	for i in 6: fight.step(1.0 / 60.0)
	await create_timer(3.0).timeout # the name of the fight fades by the real clock
	await still("glow")
	boy.press("L")
	for i in 90: fight.step(1.0 / 60.0)
	boy.release("L")
	for i in 120:
		if game.setups_done: break
		fight.step(1.0 / 60.0)
	for i in 8: fight.step(1.0 / 60.0)
	await still("shatter")
	for i in 16: fight.step(1.0 / 60.0)
	await still("clean")
	boy.tear()
	for i in 200:
		boy.hp = 100.0
		fight.step(1.0 / 60.0)
	await still("torn")


func still(n: String) -> void:
	await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("%s/%s-%s.png" % [out, tag, n])
