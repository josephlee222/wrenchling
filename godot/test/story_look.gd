extends "res://test/walker.gd"
## Pictures of the story, one for every line that is said, to look at.
## xvfb-run -a godot --path godot --rendering-method gl_compatibility --resolution 412x898 --script res://test/story_look.gd -- <folder> [scene ...]

var _out := ""
var _n := 0
var _of := ""


func run(args: PackedStringArray) -> void:
	_out = args[0]
	game.hud.phone = root.size.x < root.size.y or root.size.y < 500
	if game.hud.phone: game.hud.uses = "touch"
	game.hud.layout()
	tale = true
	enter()
	var all: Array = yard.story.d.scenes.map(func(s: Dictionary) -> String: return s.id)
	for id: String in (Array(args.slice(1)) if args.size() > 1 else all + ["talk", "note"]): await _show(id)


func _show(id: String) -> void:
	_of = id
	_n = 0
	var s: Node = yard.story
	s._scene = {}
	game.mode = "fight"
	for q: Dictionary in s.d.scenes: s.seen[q.id] = true
	for g in yard.d.groups: yard.cleared[g] = true
	for g in ["wall", "cables", "gate", "shutter"]: yard.open[g] = true
	if id == "foreman": yard.cleared.erase("boss")
	if id == "train": s.seen.erase("train")
	var spot: Array = {"opening": [-30, 98], "first_part": [-23, 88.5], "nine": [-22, 60], "foreman": [2, 6], "order": [2, 0], "depot": [1, 87], "toys": [-24, 58], "train": [-11, 6.4], "talk": [-14.2, 56.0], "note": [-24, 58]}[id]
	if id != "opening":
		for w in [["R", "swift"], ["L", "breaker"]]:
			game.owned[w[1]] = true
			game.worn[w[0]] = w[1]
	yard.stand_up(spot[0], spot[1])
	fight.dress()
	yard.fell.courier = Vector2(-25, 57)
	fight.sleeper()
	if id == "train":
		boy.py = 2.5
		var l: Object = yard.ground.ledges.quay
		var p: Vector2 = l.outer(0.0, -9.0)
		boy.px = p.x; boy.pz = p.y
		s.play(s.scene("train"))
	elif id == "talk":
		for i in 30: fight.step(0.05)
		await _picture("near")
		s.play({"stays": true, "steps": [{"turn": "tetta", "to": "nine"}] + s.d.nine.talk[1].steps})
	elif id == "note":
		yard.found.toy3 = true
		s._notes = ["toy3"]
		s._show_note()
	else: s.play(s.scene(id))
	var t := 0.0
	var reading := false
	while game.mode == "talk":
		fight.step(1.0 / 30.0)
		t += 1.0 / 30.0
		if s._talk.waits() and not reading:
			for i in 14: fight.step(1.0 / 30.0)
			s._talk._shown = 999
			await _picture("say")
			reading = true
			s._talk.press()
			reading = false
			t = 0.0
		elif t > 0.5 and not s._talk.waits():
			t = 0.0
			await _picture("act")
	await _picture("after")


func _picture(what: String) -> void:
	_n += 1
	await process_frame
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png("%s/%s_%02d_%s.png" % [_out, _of, _n, what])
