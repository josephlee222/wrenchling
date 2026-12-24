extends "res://test/walker.gd"
## Saves pictures of the scrapyard, to look at:
## xvfb-run -a godot --path godot --rendering-method gl_compatibility --resolution 824x1560 --script res://test/yard_look.gd -- /tmp/shots phone [names]

const PLACES := {"home": [-30, 98, 0.0], "wall": [-27.9, 79.8, 0.0], "lanes": [-25, 66, 0.0], "lanes2": [-20, 50, 2.6], "power": [-4, 46, -0.9], "gate": [3.6, 33, 0.0], "quay": [2, 11, 0.0], "quay2": [3, -7, 3.0], "shed": [-44, 94, 1.5], "stacks": [-41, 60, 1.5], "store": [20, 44.6, -1.6], "depot": [-7, 89, -1.6], "bench": [-23.6, 87.4, -1.0], "shelter": [-22, 88, -0.8], "machine": [-37.4, 96.8, 1.8], "ledge": [-7.6, 4.4, 0.9]}
var out := "/tmp"
var tag := ""
var names: Array = []


func shot(n: String) -> void:
	if names.size() and n not in names and "panels" not in names: return
	tick()
	await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("%s/%s-%s.png" % [out, tag, n])
	var count := func(type: int) -> int: return root.get_render_info(type, Viewport.RENDER_INFO_PRIMITIVES_IN_FRAME)
	print("%s: %d triangles, and %d for shadows, %d draw calls" % [n, count.call(Viewport.RENDER_INFO_TYPE_VISIBLE), count.call(Viewport.RENDER_INFO_TYPE_SHADOW), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)])


func run(args: PackedStringArray) -> void:
	out = args[0]; tag = args[1]
	names = Array(args.slice(2))
	if tag.begins_with("phone"):
		game.hud.phone = true
		game.hud.uses = "touch"
		game.hud.layout()
	game.hud.show_rate = false
	await shot("title")
	var t := Time.get_ticks_msec()
	enter()
	print("scrapyard built in %d ms" % (Time.get_ticks_msec() - t))
	await shot("start")
	for n in PLACES:
		if names.size() and n not in names: continue
		_stand(PLACES[n])
		await create_timer(2.5).timeout # the name of the yard has faded
		await shot(n)
	await _panels()
	await _fights()
	await _senses()


func _stand(q: Array) -> void:
	yard.stand_up(q[0], q[1])
	boy.yaw = q[2] + PI
	game.view.yaw = q[2]
	rest(0.7)
	game.view.yaw = q[2]
	game.view.update(0.0, true)


func _panels() -> void:
	if names.size() and "panels" not in names: return
	yard.cleared.loader = true
	_stand([-23.6, 88.4, -1.0])
	await shot("use")
	game.hud.pause(true)
	await shot("pause")
	game.hud.pause(false)
	game.owned.breaker = true
	game.hud.use_pressed.emit()
	await shot("bench-yard")
	game.hud.next_pressed.emit()
	game.hud.down("Watch the red marks on the ground.")
	await shot("down")
	game.hud.finished(["Time: 3 minutes 20 seconds", "Robots scrapped: 7", "Tin robots found: 3 of 8", "Batteries found: 1 of 2"])
	await shot("done")
	game.save()
	fight.show_title()
	await shot("title-yard")
	enter()


func _fights() -> void:
	if names.size() and "fight" not in names: return
	_stand([-28, 92, 0.0])
	walk(-28, 88, 2)
	rest(1.0)
	await shot("fight")


func _senses() -> void:
	if names.size() and "eyes" not in names: return
	for q in [["head", "humanHead"], ["eyes", "voltEyes"], ["ears", "swiftEars"]]:
		game.owned[q[1]] = true
		game.worn[q[0]] = q[1]
		boy.wear(q[0], q[1])
	_stand([-28.5, 83, 0.0])
	await shot("eyes")
	_stand([-26.5, 73.5, 3.0])
	await shot("eyes-far")
	_stand([-7, 89, -1.6])
	await shot("eyes-dark")
	yard.cleared.loader = true
	_stand([-33, 92, 0.9])
	rest(1.0)
	await shot("ears")
