extends SceneTree
## Presses the real touch, mouse, key and gamepad events, and checks what they do:
## godot --headless --path godot --script res://test/input.gd

var fight: Node
var game: Node
var hud: Node
var failed := 0


func _initialize() -> void:
	fight = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	_run.call_deferred()


func check(what: String, ok: bool) -> void:
	if not ok: failed += 1
	print("%s %s" % ["ok  " if ok else "FAIL", what])


func send(e: InputEvent) -> void:
	Input.parse_input_event(e)
	Input.flush_buffered_events()


func at(p: Vector2) -> Vector2: return root.get_final_transform() * p


func finger(i: int, p: Vector2, down: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = i; e.position = at(p); e.pressed = down
	send(e)


func drag(i: int, p: Vector2) -> void:
	var e := InputEventScreenDrag.new()
	e.index = i; e.position = at(p)
	send(e)


func key(k: Key, down: bool) -> void:
	var e := InputEventKey.new()
	e.physical_keycode = k; e.keycode = k; e.pressed = down
	send(e)


func click(b: MouseButton, down: bool, p := Vector2(600, 300)) -> void:
	var e := InputEventMouseButton.new()
	e.button_index = b; e.pressed = down; e.position = at(p); e.global_position = e.position
	send(e)


func move(d: Vector2) -> void:
	var e := InputEventMouseMotion.new()
	e.relative = d; e.position = at(Vector2(600, 300))
	send(e)


func pad(b: JoyButton, down: bool) -> void:
	var e := InputEventJoypadButton.new()
	e.button_index = b; e.pressed = down
	send(e)


func stick(x: float, y: float) -> void:
	for a in [[JOY_AXIS_LEFT_X, x], [JOY_AXIS_LEFT_Y, y]]:
		var e := InputEventJoypadMotion.new()
		e.axis = a[0]; e.axis_value = a[1]
		send(e)


func go(seconds: float) -> void: for i in int(seconds * 60): fight.step(1.0 / 60.0)


func fresh() -> void: ## a new fight, with the Loader standing still
	hud._let_go()
	game.new_game()
	fight.start_fight()
	await process_frame
	go(4.0)
	game.boy.hp = 100.0
	for n in game.robots[0].hp: game.robots[0].hp[n] = game.robots[0].max_hp[n]


func middle(c: Control) -> Vector2: return c.position + c.size / 2.0


func button(id: String) -> Button: ## a button of the workbench
	for c in hud._panel.buttons(): if c.get_meta("id", "") == id: return c
	return null


func press(id: String, touch := false) -> void: ## clicks or taps it where it is on the screen
	var b := button(id)
	if not b: return check("there is a button: %s" % id, false)
	var p: Vector2 = b.get_global_transform_with_canvas() * (b.size / 2.0)
	if touch: finger(0, p, true)
	click(MOUSE_BUTTON_LEFT, true, p)
	click(MOUSE_BUTTON_LEFT, false, p)
	if touch: finger(0, p, false)
	await settle()


func hold(id: String, seconds: float, touch := false) -> void: ## presses it and stays on it
	var b := button(id)
	if not b: return check("there is a button: %s" % id, false)
	var p: Vector2 = b.get_global_transform_with_canvas() * (b.size / 2.0)
	if touch: finger(0, p, true)
	click(MOUSE_BUTTON_LEFT, true, p)
	await create_timer(seconds).timeout
	click(MOUSE_BUTTON_LEFT, false, p)
	if touch: finger(0, p, false)
	await settle()


func data_turn(a: float, b: float) -> float: return root.get_node("Data").turn(a, b)


func settle() -> void: for i in 3: await process_frame


func says() -> String: return hud._panel._told


func _run() -> void:
	await process_frame
	game = root.get_node("Game")
	hud = game.hud
	var boy: Node = game.boy

	print("Touch")
	hud.phone = true
	root.size = Vector2i(824, 1560)
	hud.layout()
	await fresh()
	var was := Vector2(boy.px, boy.pz)
	finger(0, Vector2(80, 600), true); drag(0, Vector2(80, 540)); go(0.4)
	check("dragging on the left walks", Vector2(boy.px, boy.pz).distance_to(was) > 0.8)
	check("hints talk about touch", hud.uses == "touch")
	finger(1, middle(hud._pads.R), true); go(0.05)
	check("a second finger attacks while walking", boy.held.R and boy.doing() != "")
	finger(1, middle(hud._pads.R), false); finger(0, Vector2(80, 540), false); go(0.05)
	check("letting go stops both", not boy.held.R and game.stick == Vector2.ZERO)
	go(1.0)
	finger(0, middle(hud._pads.dodge), true); finger(0, middle(hud._pads.dodge), false)
	check("the blue button dodges", boy.doing() == "dodge" or boy.safe > 0.0)
	await fresh()
	var spot: Vector2 = game.view.unproject_position(game.robots[0].part_at("head"))
	finger(0, spot, true); go(0.05); finger(0, spot, false)
	check("a tap on the head aims at it (%s)" % game.part, game.part == "head")
	finger(0, middle(hud._foe[0]), true); finger(0, middle(hud._foe[0]), false)
	check("a tap on a bar at the top aims at that arm", game.part == hud._foe[0].part)
	finger(0, middle(hud._pads.R), true); finger(1, middle(hud._pads.L), true); go(0.05)
	check("both arm buttons are held together", boy.held.L and boy.held.R)
	finger(0, middle(hud._pads.R), false); finger(1, middle(hud._pads.L), false)
	finger(0, middle(hud._pause), true)
	check("the pause button pauses", game.mode == "pause")

	print("Mouse and keys")
	hud.pause(false)
	hud.phone = false
	root.size = Vector2i(1280, 720)
	hud.layout()
	await fresh()
	was = Vector2(boy.px, boy.pz)
	key(KEY_W, true); go(0.4); key(KEY_W, false); go(0.02)
	check("W walks, and stops", Vector2(boy.px, boy.pz).distance_to(was) > 0.8 and game.stick == Vector2.ZERO)
	check("hints talk about keys", hud.uses == "keys")
	click(MOUSE_BUTTON_LEFT, true); go(0.05)
	check("left click is the left arm", boy.held.L)
	click(MOUSE_BUTTON_LEFT, false); check("and lets go", not boy.held.L)
	click(MOUSE_BUTTON_RIGHT, true); check("right click is the right arm", boy.held.R); click(MOUSE_BUTTON_RIGHT, false)
	await fresh()
	check("he starts by aiming at the body", game.part == "body")
	click(MOUSE_BUTTON_WHEEL_DOWN, true); check("the wheel aims at the next limb", game.part != "body"); go(0.3)
	click(MOUSE_BUTTON_WHEEL_UP, true); check("and back", game.part == "body")
	var up: Vector2 = game.view.unproject_position(game.robots[0].part_at("head")) - game.view.unproject_position(game.robots[0].part_at("body"))
	for i in 10: move(up / 10.0)
	check("moving the mouse up aims at the head (%s)" % game.part, game.part == "head")
	for i in 10: move(-up / 10.0)
	check("and down again at the body (%s)" % game.part, game.part == "body")
	key(KEY_T, true); key(KEY_T, false); check("T aims at the next limb", game.part != "body")
	go(1.0); key(KEY_SPACE, true); key(KEY_SPACE, false); check("Space dodges", boy.doing() == "dodge" or boy.safe > 0.0)
	await fresh()
	boy.combo = 100.0
	key(KEY_R, true); key(KEY_R, false); check("R is the finisher", boy.combo < 100.0)
	await fresh()
	var r: Node = game.robots[0]
	r.hit("armR", 999.0, "human", 0.0)
	r.state = "idle"; r.t = 0.0
	boy.px = r.px; boy.pz = r.pz + 2.0; boy.act = null
	go(0.05)
	check("a loose arm can be torn", r.is_loose("armR") and boy.tearable().size() > 0)
	key(KEY_E, true); key(KEY_E, false); check("E tears", boy.doing() == "tear")
	key(KEY_ESCAPE, true); key(KEY_ESCAPE, false); check("Esc pauses", game.mode == "pause")
	key(KEY_ESCAPE, true); key(KEY_ESCAPE, false); check("Esc goes on", game.mode == "fight")
	key(KEY_W, true); hud._notification(Node.NOTIFICATION_WM_WINDOW_FOCUS_OUT)
	check("another window: it pauses and lets go of every key", game.mode == "pause" and hud._move() == Vector2.ZERO)
	hud.pause(false)

	print("More than one robot, and the workbench")
	await fresh()
	game.round_no = 7
	fight.start_fight()
	await process_frame
	go(4.0)
	check("fight 7 has three robots", game.robots.size() == 3)
	var first: Node = game.foe
	var seen := {}
	for i in 3:
		key(KEY_Q, true); key(KEY_Q, false)
		seen[game.foe] = true
	check("Q goes round all three", seen.size() == 3)
	first = game.foe
	pad(JOY_BUTTON_DPAD_RIGHT, true); pad(JOY_BUTTON_DPAD_RIGHT, false)
	check("the D-pad goes to the next robot", game.foe != first)

	print("The scrapyard")
	DirAccess.remove_absolute(ProjectSettings.globalize_path("user://yard.json"))
	load("res://scripts/story.gd").on = false # story.gd tests that
	fight.enter_yard(true)
	var yard: Node = game.yard
	go(1.5)
	was = Vector2(boy.px, boy.pz)
	key(KEY_W, true); go(0.3); key(KEY_W, false); go(0.02)
	check("W walks", Vector2(boy.px, boy.pz).distance_to(was) > 0.6)
	var turn: float = game.view.yaw
	move(Vector2(100, 0)); go(0.02)
	check("moving the mouse looks round (%.2f)" % (game.view.yaw - turn), absf(game.view.yaw - turn + 0.28) < 0.03)
	var prefs: GDScript = load("res://scripts/prefs.gd")
	turn = game.view.yaw
	prefs.now.mouse = 8
	move(Vector2(100, 0)); go(0.02)
	prefs.now.mouse = 5
	check("a faster mouse turns it further (%.2f)" % (game.view.yaw - turn), absf(game.view.yaw - turn + 0.28 * 1.953) < 0.06)
	turn = game.view.yaw
	go(3.0)
	check("and it stays that way while he stands still", absf(game.view.yaw - turn) < 0.01)
	var high: float = game.view.position.y
	move(Vector2(0, 100)); go(0.1)
	check("up and down too (%.1f, %.1f)" % [high, game.view.position.y], game.view.position.y > high + 0.3)
	for e in [[JOY_AXIS_RIGHT_X, 1.0], [JOY_AXIS_RIGHT_X, 0.0]]:
		turn = game.view.yaw
		var m := InputEventJoypadMotion.new()
		m.axis = e[0]; m.axis_value = e[1]
		send(m)
		go(0.3)
		check("the right stick looks round, or doesn't", (absf(game.view.yaw - turn) > 0.5) == (e[1] != 0.0))
	boy.yaw = 0.0
	game.view.yaw = 1.2; game.view.behind(); boy.act = null
	click(MOUSE_BUTTON_LEFT, true); click(MOUSE_BUTTON_LEFT, false); go(0.05)
	check("a click hits where he looks (%.2f)" % boy.yaw, absf(data_turn(boy.yaw, game.view.yaw + PI)) < 0.3)
	yard.cleared.loader = true
	yard.stand_up(-23.6, 87.4); go(0.1)
	check("there is a workbench button", hud._use.visible and hud._use.text.contains("E"))
	key(KEY_E, true); key(KEY_E, false); await settle()
	check("E goes to the workbench", game.mode == "bench")
	key(KEY_ESCAPE, true); key(KEY_ESCAPE, false); await settle()
	check("Esc goes back to the yard", game.mode == "fight" and game.yard == yard)
	go(0.1)
	pad(JOY_BUTTON_B, true); pad(JOY_BUTTON_B, false); await settle()
	check("B on a gamepad does too", game.mode == "bench")
	hud.next_pressed.emit(); go(0.1)
	hud.phone = true; hud.uses = "touch"; root.size = Vector2i(824, 1560); hud.layout(); go(0.05)
	finger(0, middle(hud._use), true); finger(0, middle(hud._use), false); await settle()
	check("and so does a tap", game.mode == "bench")
	hud.next_pressed.emit(); go(0.1)
	turn = game.view.yaw
	finger(0, Vector2(300, 400), true); drag(0, Vector2(330, 400)); drag(0, Vector2(360, 400)); go(0.02); finger(0, Vector2(360, 400), false)
	check("a drag on the right looks round (%.2f)" % (game.view.yaw - turn), game.view.yaw - turn < -0.1)
	yard.cleared = {}
	yard.stand_up(-30, 101); go(0.2)
	spot = game.view.unproject_position(yard.live.loader.robots[0].part_at("body"))
	finger(0, spot, true); go(0.05); finger(0, spot, false)
	check("a robot far away can't be picked", game.foe == null)
	for p in [["L", "volt"], ["R", "swift"], ["legs", "swiftLegs"]]: game.worn[p[0]] = p[1] # they notice him later now
	yard.stand_up(-28, 92.0); go(0.1)
	key(KEY_Q, true); key(KEY_Q, false)
	check("Q picks one that is close", game.foe != null)
	key(KEY_Q, true); key(KEY_Q, false)
	check("and lets go of it, as long as it hasn't seen him", game.foe == null)
	hud.pause(true); await settle()
	hud.pause(false)
	fight.show_title()
	check("the title is the practice game again", game.yard == null and game.mode == "title")
	game.new_game() # whatever an earlier test has saved
	hud.phone = false; hud.uses = "keys"; root.size = Vector2i(1280, 720); hud.layout()

	print("The workbench with a mouse and keys")
	var data: Node = root.get_node("Data")
	for k in game.owned: game.owned[k] = true
	fight.open_bench("")
	await settle()
	check("a big window has the list beside him", hud._panel._desk)
	for e in [["R", "breaker"], ["legs", "swiftLegs"], ["eyes", "voltEyes"], ["ears", "swiftEars"], ["head", "breakerHead"]]:
		var s: String = e[0]
		var own: String = game.worn[s]
		await press("place " + s)
		check("a click opens the place: %s" % s, game.slot == s)
		await press("part " + e[1])
		check("a click on %s only asks" % e[1], game.worn[s] == own and button("hold") != null)
		await hold("hold", 0.4)
		check("letting go early changes nothing", game.worn[s] == own and not game.gone.has(s))
		await hold("hold", 1.3)
		check("holding it puts it on", game.worn[s] == e[1] and game.gone.has(s))
		check("his own is no longer in the list", button("part " + own) == null)
		check("he never uses more power than he has (%d)" % game.power_used(), game.power_used() <= data.power)
	await press("place eyes")
	check("his robotic eyes stay on the Breaker head", game.worn.eyes == "voltEyes")
	await press("part trackerEyes")
	check("others fit there as well (%s)" % says(), game.worn.eyes == "trackerEyes" and game.works("eyes"))
	await press("part humanEyes")
	check("and so do the simple ones that it came with", game.worn.eyes == "humanEyes" and button("part humanEyes") != null)

	print("A human part never comes back")
	game.new_game()
	for k in game.owned: game.owned[k] = true
	game.slot = "R"
	fight.open_bench("")
	await settle()
	await press("part breaker")
	key(KEY_ESCAPE, true); key(KEY_ESCAPE, false)
	await settle()
	check("Esc keeps his own arm", button("hold") == null and game.worn.R == "human" and game.gone.is_empty())
	await press("part breaker"); await press("keep")
	check("so does the button", button("hold") == null and game.worn.R == "human")
	await press("part breaker"); await hold("hold", 1.3)
	await press("part swift")
	check("one robotic arm swaps for another with a click", game.worn.R == "swift")
	await press("place L"); await press("part swift")
	check("the arm he wears can't leave a hole (%s)" % says(), game.worn.R == "swift" and game.worn.L == "human" and button("hold") == null)
	await press("part breaker"); await hold("hold", 1.3); await press("part swift")
	check("two robotic arms change sides", game.worn.L == "swift" and game.worn.R == "breaker")
	await press("place legs"); await press("part breakerLegs"); await hold("hold", 1.3)
	check("too much power switches a part off (%s)" % says(), game.worn.legs == "breakerLegs" and game.idle.size() == 1 and game.power_used() <= data.power)
	game.slot = "R"; fight.open_bench(""); await settle()
	var before: int = game.power_used()
	key(KEY_X, true); key(KEY_X, false); await settle()
	var after: int = game.power_used()
	check("X switches the Breaker arm off (%d, %d)" % [before, after], game.is_off("R") and after == before - 2)
	check("it punches like a human arm", boy.moves_of("R") == "fist" and boy.used_by("R") == "human" and not boy.arm("R").has("charge"))
	await press("switch")
	check("the button switches it on again", not game.is_off("R") and boy.moves_of("R") == "breaker")
	game.cond.breaker = 0.0
	check("a broken arm still has its weak punch", boy.moves_of("R") == "broken")
	game.cond.breaker = 100.0
	game.switch_off("R")
	var saved: Dictionary = JSON.parse_string(JSON.stringify(game.pack()))
	game.new_game(); game.unpack(saved)
	check("a saved game keeps the rule", game.gone.has("R") and game.gone.has("L") and not game.gone.has("eyes") and game.is_off("R") and game.worn.L == "swift")
	saved.erase("gone"); saved.erase("idle")
	game.new_game(); game.unpack(saved)
	check("in an older save, what is human still counts as human", game.gone.has("R") and game.gone.has("legs") and not game.gone.has("head"))

	print("Trying a part first")
	game.slot = "eyes"; game.scrap = 12
	fight.open_bench(""); await settle()
	var old: String = JSON.stringify(game.pack())
	await press("part trackerEyes"); await press("try"); await settle()
	check("a short fight with the part on", game.mode == "fight" and game.worn.eyes == "trackerEyes" and game.robots.size() == 1)
	go(4.0)
	boy.safe = 0.0
	boy.hurt(20.0, Vector2(boy.px, boy.pz - 1.0), 1.0, 0.0)
	check("his parts don't wear down in it", game.cond.trackerEyes == 100.0 and game.cond.swift == 100.0)
	hud.pause(true); await settle()
	check("the pause menu leads back", hud._panel.find_children("*", "Button", true, false).any(func(b: Button) -> bool: return b.text == "Back to the workbench"))
	hud.pause(false)
	r = game.robots[0]
	r.hit("body", 9999.0, "breaker", 0.0)
	go(6.0); await settle()
	check("winning it leads back too, and nothing has changed", game.mode == "bench" and JSON.stringify(game.pack()) == old)
	check("and the question is still open", button("hold") != null)
	await press("try"); await settle()
	go(4.0); boy.safe = 0.0
	boy.hurt(500.0, Vector2(boy.px, boy.pz - 1.0), 1.0, 0.0)
	go(6.0); await settle()
	check("and so does losing it", game.mode == "bench" and JSON.stringify(game.pack()) == old and game.trying.is_empty())
	await press("keep")
	for i in 6:
		key(KEY_1 + i, true); key(KEY_1 + i, false)
		check("key %d opens %s" % [i + 1, data.slots.keys()[i]], game.slot == data.slots.keys()[i])
	await settle()
	go(3.0)
	var body: Vector2 = game.view.unproject_position(boy.spot_of("ears"))
	click(MOUSE_BUTTON_LEFT, true, body); click(MOUSE_BUTTON_LEFT, false, body)
	check("a click on his ear opens the ears", game.slot == "ears")
	game.worn = {"head": "humanHead", "eyes": "humanEyes", "ears": "humanEars", "R": "swift", "L": "human", "legs": "humanLegs"}
	game.idle = {}; game.gone = {}; game.count_gone()
	game.slot = "R"
	game.tune = {}
	game.scrap = 60
	fight.open_bench("")
	await settle()
	button("part volt").mouse_entered.emit()
	check("the mouse on a part shows its upgrades before he wears it", button("step 0 " + data.tuning.volt[0].keys()[0]) != null and game.worn.R == "swift")
	button("part volt").mouse_exited.emit()
	var a: Array = data.tuning.swift[0].keys()
	var b: Array = data.tuning.swift[1].keys()
	await press("step 1 " + b[0])
	check("the second upgrade waits for the first (%s)" % says(), game.scrap == 60 and game.tune.get("swift", []).is_empty())
	await press("step 0 " + a[0])
	check("an upgrade costs 20 scrap", game.scrap == 40 and game.tune.swift == [a[0]])
	await press("step 0 " + a[1])
	check("its other choice is free", game.scrap == 40 and game.tune.swift == [a[1]])
	await press("step 1 " + b[0])
	check("the second one costs 35", game.scrap == 5 and game.tune.swift == [a[1], b[0]])
	await press("step 0 " + a[1])
	check("undoing gives scrap back (%d left, %s)" % [game.scrap, game.tune.get("swift", [])], game.scrap + (20 if game.tune.get("swift", []).size() == 1 else 0) == 60)
	game.cond.swift = 50.0
	game.scrap = 60
	key(KEY_R, true); key(KEY_R, false)
	await settle()
	check("R repairs", game.cond.swift == 100.0 and game.scrap < 60)
	game.trait_of.swift = "sharp"
	game.rival = {"swift": "sturdy"}
	fight.open_bench("")
	await settle()
	await press("keep true")
	check("he can keep the new one of two", game.trait_of.swift == "sturdy" and game.rival.is_empty())

	print("The workbench with a gamepad")
	pad(JOY_BUTTON_RIGHT_SHOULDER, true); pad(JOY_BUTTON_RIGHT_SHOULDER, false)
	await settle()
	check("RB goes to the next place", game.slot == "L")
	check("a button is in focus: %s" % (root.gui_get_focus_owner().get_meta("id", "?") if root.gui_get_focus_owner() else "none"), root.gui_get_focus_owner() != null)
	button("part human").grab_focus()
	pad(JOY_BUTTON_DPAD_DOWN, true); pad(JOY_BUTTON_DPAD_DOWN, false)
	await settle()
	var focus: String = root.gui_get_focus_owner().get_meta("id", "?")
	check("down goes to the next part (%s)" % focus, focus == "part swift")
	pad(JOY_BUTTON_DPAD_DOWN, true); pad(JOY_BUTTON_DPAD_DOWN, false)
	await settle()
	pad(JOY_BUTTON_A, true); pad(JOY_BUTTON_A, false)
	await settle()
	focus = root.gui_get_focus_owner().get_meta("id", "?") if root.gui_get_focus_owner() else "none"
	check("A on a part asks, and the button to hold is in focus (%s)" % focus, focus == "hold" and game.worn.L == "human")
	pad(JOY_BUTTON_B, true); pad(JOY_BUTTON_B, false)
	await settle()
	check("B keeps his own", button("hold") == null and game.worn.L == "human")
	button("part breaker").grab_focus()
	pad(JOY_BUTTON_A, true); pad(JOY_BUTTON_A, false)
	await settle()
	pad(JOY_BUTTON_A, true)
	await create_timer(1.3).timeout
	pad(JOY_BUTTON_A, false)
	await settle()
	check("holding A puts it on", game.worn.L == "breaker")
	button("part swift").grab_focus()
	pad(JOY_BUTTON_A, true); pad(JOY_BUTTON_A, false)
	await settle()
	focus = root.gui_get_focus_owner().get_meta("id", "?") if root.gui_get_focus_owner() else "none"
	check("A puts it on (%s), and it stays in focus (%s)" % [game.worn.L, focus], game.worn.L == "swift" and focus == "part swift")

	button("part magnet").grab_focus()
	for i in 2:
		pad(JOY_BUTTON_DPAD_DOWN, true); pad(JOY_BUTTON_DPAD_DOWN, false)
		await settle()
	focus = root.gui_get_focus_owner().get_meta("id", "?") if root.gui_get_focus_owner() else "none"
	check("below the last part are the upgrades (%s)" % focus, focus.begins_with("step") or focus == "switch")

	print("The workbench on a phone")
	hud.phone = true
	hud.uses = "touch"
	root.size = Vector2i(824, 1560)
	hud.layout()
	game.scrap = 60
	game.tune = {}
	fight.open_bench("")
	await settle()
	check("a phone has cards", not hud._panel._desk and button("back") == null)
	await press("place legs", true); await press("part swiftLegs", true)
	await hold("hold", 1.3, true)
	check("a tap puts legs on", game.worn.legs == "swiftLegs")
	await press("part swiftLegs", true)
	check("a second tap opens the upgrades", button("back") != null)
	await press("step 0 " + data.tuning.swiftLegs[0].keys()[0], true)
	check("a tap buys one, and they stay open", game.scrap == 40 and button("back") != null)
	await press("back", true)
	check("Back shows the cards again", button("part swiftLegs") != null)
	await press("start", true)
	check("the red button starts the fight", game.mode == "fight")
	hud.phone = false
	root.size = Vector2i(1280, 720)
	hud.layout()

	print("Gamepad")
	await fresh()
	was = Vector2(boy.px, boy.pz)
	stick(0, -1); go(0.4); stick(0, 0); go(0.02)
	check("the stick walks, and stops", Vector2(boy.px, boy.pz).distance_to(was) > 0.8 and game.stick == Vector2.ZERO)
	check("hints talk about the gamepad", hud.uses == "pad")
	pad(JOY_BUTTON_Y, true); check("Y is the right arm", boy.held.R); pad(JOY_BUTTON_Y, false)
	pad(JOY_BUTTON_RIGHT_SHOULDER, true); check("RB aims at the next limb", game.part != "body")
	pad(JOY_BUTTON_START, true); check("Start pauses", game.mode == "pause")
	print("PASS" if not failed else "%d FAILED" % failed)
	quit(1 if failed else 0)
