extends "res://test/walker.gd"
## Plays through the story: every scene when it should, skipped and read, in a new game and in games that were saved before
## there was a story. Then Suzu's notes, Nine, and all the ways to press on.
## godot --headless --path godot --script res://test/story.gd

var tell: Node


func run(_args: PackedStringArray) -> void:
	tale = true
	enter()
	tell = yard.story
	_data()
	_opening()
	_in_a_row()
	_nine()
	_notes()
	_goals()
	_saved()
	for old in ["start", "some", "boss", "all"]: _old_save(old)
	_controls()
	_hot()
	_title()


func say(what: String, ok: bool, more: Variant = "") -> void:
	print("%s %s %s" % ["ok  " if ok else "FAIL", what, more])
	if not ok: failed += 1
	for p in problems: print("   PROBLEM %s (%d)" % [p, problems[p]])
	failed += problems.size()
	problems = {}


func frame(n := 1) -> void: for i in n: fight.step(1.0 / 60.0)


func read(most := 90.0) -> Array: ## reads a whole scene, and gives back every line
	var out: Array = []
	var t := 0.0
	while game.mode == "talk" and t < most:
		frame()
		t += 1.0 / 60.0
		if tell._talk.waits() and tell._talk._age > 0.4:
			var line: String = tell._talk.words()
			if out.is_empty() or out[-1] != line: out.append(line)
			tell._talk.press()
		var c: Vector3 = game.view.position
		if not (is_finite(c.x) and is_finite(c.y) and is_finite(c.z)): problem("the camera is nowhere")
		if game.mode == "talk" and tell.eye and c.y < 0.2: problem("the camera is under the ground")
	if game.mode == "talk": problem("the scene never ends")
	return out


func skip() -> void:
	frame(5)
	game.hud.act("pause", true)


func nobody() -> void:
	for id in yard.d.groups: yard.cleared[id] = true
	for id in yard.live.keys(): yard._clear(id)


func quiet(seconds := 6.0) -> bool: ## true if a scene starts in this time
	for i in int(seconds * 60):
		frame()
		if game.mode == "talk": return true
	return false


# ---------- the data ----------
func _data() -> void: ## nothing in it that doesn't exist
	var bad: Array = []
	var d: Dictionary = tell.d
	var all: Array = d.scenes.map(func(s: Dictionary) -> Array: return [s.id, s.steps]) + d.nine.talk.map(func(s: Dictionary) -> Array: return ["nine-" + s.id, s.steps])
	for i in d.nine.idle.size(): all.append(["idle %d" % i, d.nine.idle[i]])
	for q in all:
		for s: Dictionary in q[1]:
			var verb: String = s.keys()[0]
			if not tell.has_method("_do_" + verb): bad.append("%s: no verb %s" % [q[0], verb])
			for k in ["pose"]: if s.has(k) and verb != k and not d.poses.has(s[k]): bad.append("%s: no pose %s" % [q[0], s[k]])
			if verb == "pose" and not d.poses.has(s.as): bad.append("%s: no pose %s" % [q[0], s.as])
			var who: String = s.by if verb == "say" else s[verb] if verb in ["put", "go", "pose", "face", "turn"] else ""
			if who and not d.cast.has(who): bad.append("%s: nobody called %s" % [q[0], who])
			if verb in ["say", "face"]:
				var f: String = s.get("as", s.get("face", ""))
				if f and who == "tetta" and not boy._faces.has(f): bad.append("%s: he has no face %s" % [q[0], f])
				if f and who == "suzu" and f not in d.cast.suzu.faces: bad.append("%s: she has no face %s" % [q[0], f])
	for f: Dictionary in yard.d.finds: if f.kind == "toy" and (not d.notes.has(f.id) or f.id not in d.order): bad.append("no note for " + f.id)
	for id in yard.d.benches: if not tell._free(d.nine.posts[id][0], d.nine.posts[id][1]): bad.append("Nine can't stand at the workbench " + id)
	var font: Font = load("res://fonts/MPLUSRounded1c-ExtraBold.woff2")
	for c in JSON.stringify(d).split(""): if c.strip_edges() and not font.has_char(c.unicode_at(0)): bad.append("the font has no " + c)
	say("the data of the story", bad.is_empty(), ", ".join(bad))


# ---------- a new game ----------
func _opening() -> void:
	frame(2)
	var starts: bool = game.mode == "talk" and tell._scene.id == "opening"
	var lines := read()
	var where := Vector2(boy.px, boy.pz)
	say("a new game begins with the opening", starts and lines.size() == 12 and game.mode == "fight" and tell.seen.has("opening"), "%d lines" % lines.size())
	say("he has the wrench and can walk", boy.model.find_child("wrench_hand", true, false).visible and yard.live.loader.robots[0].alive and walk(-26, 95), where)
	enter()
	skip()
	say("skipped", game.mode == "fight" and Vector2(boy.px, boy.pz).distance_to(where) < 0.1 and boy.model.find_child("wrench_hand", true, false).visible and tell._extra.is_empty() and tell._cast.suzu.visible == false and tell._cast.thief.visible == false)
	say("and it doesn't come again", not quiet(4.0))


func _in_a_row() -> void: ## the rest, in the order of the game
	enter()
	skip()
	nobody()
	game.owned.breaker = true
	yard.cleared.erase("courier"); yard.cleared.erase("boss")
	game.worn.R = "breaker"
	game.count_gone()
	fight.dress()
	walk(-23.6, 88.0)
	say("the first robotic part", quiet() and tell._scene.id == "first_part" and read().size() == 3 and game.worn.R == "breaker" and boy.model.find_child("breaker_armR", true, false).visible)
	for w in ["wall", "cables"]: yard.open[w] = true
	for q in yard.things: q.restore()
	walk(-28.3, 82); walk(-25.5, 69); walk(-24.5, 60)
	yard.cleared.courier = true
	yard.fell.courier = Vector2(-26, 56)
	say("Nine", quiet() and tell._scene.id == "nine" and read().size() == 14 and tell._cast.nine.visible)
	yard.open.gate = true
	for q in yard.things: q.restore()
	yard.stand_up(2.0, 14)
	yard.calm = 9.0
	walk(1.0, 5.0, 4.0)
	quiet(4.0)
	var first: bool = game.mode == "talk" and not yard.live.has("boss")
	var id: String = tell._scene.get("id", "")
	read()
	rest(0.5)
	say("the Foreman speaks before it comes", first and id == "foreman" and yard.live.has("boss"), id)
	for r in yard.live.boss.robots: r.alive = false
	yard._clear("boss")
	yard.cleared.boss = true
	game.owned.magnet = true
	var goal: String = yard.goal().until
	walk(2, 6); walk(0.3, -0.8, 5.0)
	var there := quiet(8.0)
	id = tell._scene.get("id", "")
	var said := read()
	say("the order in the chime", goal == "order" and there and id == "order" and said.size() == 9 and yard.goal().until == "done", "%s, %s, %d lines" % [goal, id, said.size()])
	yard.open.shutter = true
	for q in yard.things: q.restore()
	yard.stand_up(-4, 88)
	say("the depot", quiet(8.0) and tell._scene.id == "depot" and read().size() == 4)
	var l: Object = yard.ground.ledges.quay
	yard.stand_up(-7, 4)
	boy.px = l.x; boy.pz = l.z; boy.py = l.h
	yard.stand_on(l)
	for i in 600:
		if game.mode != "fight": break
		steer(-l.s, -l.c)
		frame()
	stand()
	id = tell._scene.get("id", "")
	var lines := read()
	var over: bool = game.mode == "done" and yard.done
	game.hud.keep_pressed.emit()
	rest(0.5)
	say("the train", id == "train" and lines.size() == 5 and over and game.mode == "fight" and yard.on != null and not tell._props.train.node.visible, "%s, %d lines" % [id, lines.size()])
	for i in 600:
		if game.mode != "fight": break
		steer(-l.s, -l.c)
		frame()
	stand()
	say("the second time only the panel", game.mode == "done" and tell._scene.is_empty())
	game.hud.keep_pressed.emit()


# ---------- Nine ----------
func _nine() -> void:
	yard.stand_up(-24, 58)
	var posts: Dictionary = tell.d.nine.posts
	var bad: Array = []
	for id in posts:
		var b: Array = yard.d.benches[id]
		boy.px = b[0]; boy.pz = b[1]; boy.py = 0.0
		rest(4.0)
		if game.mode != "fight": read()
		var a: Node = tell._cast.nine
		if not a.visible or Vector2(a.px, a.pz).distance_to(Vector2(posts[id][0], posts[id][1])) > 0.1: bad.append(id)
		if yard.near_bench != id or tell.near_nine(): bad.append("the workbench does not come first at " + id)
	say("Nine waits at every workbench", bad.is_empty(), ", ".join(bad))
	var heard := {}
	for i in 14:
		boy.px = posts.lanes[0] + 0.0; boy.pz = posts.lanes[1] + 1.6
		rest(3.5)
		if not tell.near_nine():
			problem("not near Nine")
			break
		var new: bool = tell.calls() != null
		game.hud.act("tear", true)
		if game.mode != "talk": problem("no talk")
		var id: String = tell._scene.get("id", "")
		if new != (id != ""): problem("the sign over Nine is wrong")
		read()
		if id: heard[id] = true
	say("Nine has something to say, and then small talk", heard.size() == 5, ", ".join(heard.keys()))
	boy.px = posts.lanes[0]; boy.pz = posts.lanes[1] + 3.0
	for i in 200:
		steer(posts.lanes[0] - boy.px, posts.lanes[1] - boy.pz)
		tick()
	stand()
	say("he can't walk through Nine", Vector2(boy.px - posts.lanes[0], boy.pz - posts.lanes[1]).length() > 0.6)


# ---------- the notes ----------
func _notes() -> void:
	yard.found = {}
	var n := 0
	for f: Dictionary in yard.d.finds.filter(func(q: Dictionary) -> bool: return q.kind == "toy"):
		boy.px = -24; boy.pz = 58; boy.py = 0.0
		yard.drop("toy", -24, 58, 0.0, f.id)
		if not quiet(8.0): problem("no note with " + f.id)
		if tell._talk.kind != "card": problem("not a note but " + tell._talk.kind)
		var lines := read()
		if lines == [tell.d.notes[f.id]]: n += 1
	say("a note in every tin robot", n == 8 and tell.notes().size() == 8, n)
	say("all eight", quiet(8.0) and tell._scene.id == "toys" and read().size() == 3)
	game.hud.pause(true)
	var b: Array = game.hud._panel.find_children("*", "Button", true, false).filter(func(q: Button) -> bool: return q.text == "Suzu's notes")
	b[0].pressed.emit()
	var seen := {}
	for i in 8:
		for l in game.hud._panel.find_children("*", "Label", true, false): if l.text in tell.d.notes.values(): seen[l.text] = true
		game.hud._panel.find_children("*", "Button", true, false).filter(func(q: Button) -> bool: return q.text == "Next note")[0].pressed.emit()
	game.hud._panel.find_children("*", "Button", true, false).filter(func(q: Button) -> bool: return q.text == "Done")[0].pressed.emit()
	var back: bool = game.mode == "pause"
	game.hud.pause(false)
	say("to read again from the pause screen", seen.size() == 8 and back and game.mode == "fight")


func _goals() -> void:
	game.new_game()
	yard.unpack({})
	var all: Array = []
	for i in 20:
		var g: Dictionary = yard.goal()
		if g.is_empty(): break
		all.append(g.until)
		if g.until == "done": yard.done = true
		elif g.until == "order": tell.seen.order = true
		elif game.owned.has(g.until): game.owned[g.until] = true
		elif yard.d.groups.has(g.until): yard.cleared[g.until] = true
		elif yard.d.things.any(func(q: Dictionary) -> bool: return q.get("id") == g.until): yard.open[g.until] = true
		else: yard.found[g.until] = true
	say("goals", all.slice(6, 9) == ["boss", "order", "done"] and all.size() == 14, ", ".join(all))


# ---------- saved games ----------
func _saved() -> void:
	enter()
	skip()
	tell.seen["nine-tins"] = true
	game.save()
	var before := JSON.stringify(game.pack())
	fight.show_title()
	enter(false)
	say("saved and loaded again", JSON.stringify(game.pack()) == before and not quiet(3.0))


func _old_save(which: String) -> void: ## a game from before the story, at several points
	enter()
	skip()
	nobody()
	var done := {"start": [], "some": ["loader", "courier"], "boss": ["loader", "courier", "welder", "ambush", "pack", "boss"], "all": yard.d.groups.keys()}
	yard.cleared = {}
	for id in done[which]: yard.cleared[id] = true
	if which != "start":
		for k in ["breaker", "swift"]: game.owned[k] = true
		game.worn.R = "swift"; game.worn.L = "breaker"
		game.count_gone()
		yard.open = {"wall": true, "cables": true}
		yard.bench = "lanes"
	if which in ["boss", "all"]:
		game.owned.magnet = true
		yard.open.gate = true
		yard.bench = "quay"
	if which == "all":
		yard.done = true
		for f in yard.d.finds: yard.found[f.id] = true
		yard.open.shutter = true
	game.scrap = 77
	var s: Dictionary = game.pack()
	s.yard.erase("story")
	var f := FileAccess.open(game.SAVE_YARD, FileAccess.WRITE)
	f.store_string(JSON.stringify(s))
	f.close()
	fight.show_title()
	enter(false)
	var at := Vector2(boy.px, boy.pz)
	frame(2)
	var starts: bool = game.mode == "talk" and tell._scene.id == "opening"
	var human: bool = boy.model.find_child("human_armR", true, false).visible
	var lines := read()
	var same: bool = game.scrap == 77 and Vector2(boy.px, boy.pz).distance_to(at) < 0.1 and game.worn.R == s.worn.R and boy.model.find_child("%s_armR" % s.worn.R, true, false).visible and JSON.stringify(game.pack().owned) == JSON.stringify(s.owned) and game.pack().yard.open == s.yard.open
	var next: Array = []
	for i in 6:
		if which in ["boss", "all"] and i == 1: walk(0.6, -1.0)
		if not quiet(7.0): break
		next.append(tell._scene.get("id", "note"))
		read()
	var want: Array = {"start": [], "some": ["nine"], "boss": ["nine", "order"], "all": ["nine", "order", "toys"]}[which]
	next.sort()
	want.sort()
	say("an old save (%s): told once, and nothing is lost" % which, starts and human and lines.size() == 13 and same and next == want, "%d lines, then %s" % [lines.size(), next])


# ---------- the controls ----------
func _controls() -> void: ## one press shows the whole line, the next goes on
	var ways := {
		"finger": func() -> void:
			game.hud._touch(0, Vector2(200, 500), true)
			game.hud._touch(0, Vector2(200, 500), false),
		"mouse": func() -> void: _mouse(Vector2(300, 300)),
		"Space": func() -> void: _key(KEY_SPACE), "E": func() -> void: _key(KEY_E), "Enter": func() -> void: _key(KEY_ENTER),
		"gamepad A": func() -> void: _joy(JOY_BUTTON_A)}
	for n in ways:
		enter()
		frame(30)
		var line: String = tell._talk.words()
		var early: bool = tell._talk._shown < tell._talk._all
		ways[n].call()
		var whole: bool = tell._talk._shown == tell._talk._all and tell._talk.words() == line
		ways[n].call()
		say("on with " + n, early and whole and tell._talk.words() != line and game.mode == "talk")
	var out := {
		"the Skip button": func() -> void: game.hud._touch(0, tell._talk._skip.position + Vector2(20, 20), true),
		"a click on Skip": func() -> void: _mouse(tell._talk._skip.position + Vector2(20, 20)),
		"Esc": func() -> void: _key(KEY_ESCAPE), "Start": func() -> void: _joy(JOY_BUTTON_START),
		"the back button of Android": func() -> void: game.hud._notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST)}
	for n in out:
		enter()
		frame(30)
		game.hud._held = false
		out[n].call()
		say("skipped with " + n, game.mode == "fight" and tell.seen.has("opening"))
		game.hud._touch(0, Vector2(1, 1), false)
	enter()
	game.hud._touch(1, Vector2(100, 600), true)
	game.hud._touch(1, Vector2(100, 600), false)
	frame(30)
	game.hud._notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
	say("leaving the app doesn't disturb a scene", game.mode == "talk")
	skip()


func _key(k: Key) -> void:
	for down in [true, false]:
		var e := InputEventKey.new()
		e.physical_keycode = k; e.keycode = k; e.pressed = down
		game.hud._input(e)


func _mouse(p: Vector2) -> void:
	for down in [true, false]:
		var e := InputEventMouseButton.new()
		e.button_index = MOUSE_BUTTON_LEFT; e.position = p; e.pressed = down
		game.hud._input(e)


func _joy(b: JoyButton) -> void:
	for down in [true, false]:
		var e := InputEventJoypadButton.new()
		e.button_index = b; e.pressed = down
		game.hud._input(e)


func _hot() -> void: ## nobody talks in the middle of a fight
	enter()
	skip()
	game.worn.R = "breaker"; game.owned.breaker = true
	game.count_gone()
	yard.stand_up(-28, 90)
	tell._rest = 0.0
	yard.wake("loader")
	boy.safe = 99.0
	var talked := false
	for i in 300:
		boy.safe = 99.0
		frame()
		talked = talked or game.mode == "talk"
	say("nobody talks during a fight", yard.hot and not talked)


func _title() -> void: ## off to the practice fights and back
	game.hud.pause(true)
	game.hud.title_pressed.emit()
	game.hud.start_pressed.emit()
	if game.mode == "bench": game.hud.next_pressed.emit()
	for i in 120: fight.step(1.0 / 60.0)
	say("the practice fights have no story", game.mode == "fight" and game.yard == null and not tell._talk.visible)
