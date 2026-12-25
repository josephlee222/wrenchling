extends SceneTree
## Pictures of every phone screen other than the workbench (test/bench_look.gd has that one). Says so if a button is outside the screen.
## godot --path godot --resolution 412x898 --script res://test/phone_look.gd -- <folder> <name>

var fight: Node3D
var game: Node
var hud: Node
var out: String


func shot(n: String) -> void:
	for i in 4: await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("%s-%s.png" % [out, n])
	if not hud._panel: return
	var room := Rect2(Vector2.ZERO, hud.room()).grow(1)
	for c: Button in hud._panel.find_children("*", "Button", true, false):
		if not c.is_queued_for_deletion() and not room.encloses(c.get_global_rect()): print("%s: outside the screen: %s %s" % [n, c.text, c.get_global_rect()])


func steps(n: int) -> void:
	for i in n: fight.step(1.0 / 60.0)


func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	out = "%s/%s" % [args[0], args[1]]
	fight = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	await process_frame
	game = root.get_node("Game")
	hud = game.hud
	hud.phone = true
	hud.uses = "touch"
	if root.size.y > root.size.x * 2: hud.notch = Vector3(0, 53, 0) # the hole for the camera
	elif root.size.x > root.size.y * 2: hud.notch = Vector3(53, 0, 0)
	hud.layout()
	steps(3)
	await shot("title")

	game.new_game()
	for k in game.owned: game.owned[k] = true
	game.worn = {"head": "breakerHead", "eyes": "voltEyes", "ears": "swiftEars", "R": "volt", "L": "breaker", "legs": "swiftLegs"}
	for s in game.worn: game.boy.wear(s, game.worn[s])
	game.hints.move = 1
	game.round_no = 6
	game.meet = []
	fight.start_fight()
	hud.pads()
	steps(240)
	game.boy.combo = 100.0
	steps(10)
	await create_timer(2.5).timeout # the big words have to fade
	await shot("fight")
	hud.pause(true)
	await shot("pause")
	hud.pause(false)
	game.mode = "down"
	hud.down("Watch for the red circle on the ground and dodge before it closes. Wait for the swing to end, then hit back.")
	await shot("down")

	fight.show_title()
	load("res://scripts/story.gd").on = false # story.gd tests that
	fight.enter_yard(true)
	steps(60)
	await create_timer(2.5).timeout
	await shot("yard")
	hud.pause(true)
	await shot("yardpause")
	hud.pause(false)
	hud.finished(["Toys found: 3 of 8", "Robots scrapped: 14", "Time: 23 minutes"])
	await shot("done")
	quit()
