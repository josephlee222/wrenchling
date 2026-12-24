extends SceneTree
## Pictures of robotic eyes and ears on a robotic head, from three sides, to see that they sit well on it.
## godot --path . --resolution 900x300 --script res://test/heads_look.gd -- <folder>

func _initialize() -> void:
	var out: String = OS.get_cmdline_user_args()[0]
	var fight: Node3D = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	await process_frame
	var game: Node = root.get_node("Game")
	var data: Node = root.get_node("Data")
	for k in game.owned: game.owned[k] = true
	fight.open_bench("")
	for head in data.lists.head:
		for set_ in [["voltEyes", "humanEars"], ["trackerEyes", "swiftEars"], ["humanEyes", "swiftEars"]]:
			for e in {"head": head, "eyes": set_[0], "ears": set_[1]}.keys():
				var k: String = {"head": head, "eyes": set_[0], "ears": set_[1]}[e]
				game.worn[e] = k
				game.boy.wear(e, k)
			for i in 5: fight.step(1.0 / 60.0)
			game.hud.visible = false
			var strip := Image.create(root.size.x, root.size.y, false, Image.FORMAT_RGB8)
			var w: int = root.size.x / 3
			for i in 3:
				var h: Node3D = game.boy.joints.head
				var a: float = [0.0, 0.75, 1.5708][i]
				var mid: Vector3 = h.to_global(Vector3(0, 0.3, 0))
				game.view.set_perspective(30, 0.05, 100)
				game.view.look_at_from_position(h.to_global(Vector3(sin(a) * 2.6, 0.45, cos(a) * 2.6)), mid)
				await process_frame
				await RenderingServer.frame_post_draw
				var pic := root.get_texture().get_image()
				pic.convert(Image.FORMAT_RGB8)
				strip.blit_rect(pic, Rect2i(w, 0, w, root.size.y), Vector2i(i * w, 0))
			strip.save_png("%s/%s-%s-%s.png" % [out, head, set_[0], set_[1]])
	quit()
