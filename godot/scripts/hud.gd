class_name Hud
extends CanvasLayer
## Everything on the screen, and everything the player presses: touch, mouse, keyboard and gamepad.

signal start_pressed
signal next_pressed
signal retry_pressed
signal title_pressed

## The same action on every kind of control. To change a key, change it here.
## The mouse and the keys are the same as in the browser version (site/data/controls.js).
const KEYS := {KEY_J: "L", KEY_K: "R", KEY_F: "H", KEY_L: "H", KEY_SPACE: "dodge", KEY_E: "tear", KEY_R: "both", KEY_T: "aim", KEY_P: "pause", KEY_ESCAPE: "pause"}
const MOUSE := {MOUSE_BUTTON_LEFT: "L", MOUSE_BUTTON_RIGHT: "R", MOUSE_BUTTON_WHEEL_DOWN: "aim", MOUSE_BUTTON_WHEEL_UP: "aim back"}
const WALK := {KEY_W: Vector2.UP, KEY_S: Vector2.DOWN, KEY_A: Vector2.LEFT, KEY_D: Vector2.RIGHT, KEY_UP: Vector2.UP, KEY_DOWN: Vector2.DOWN, KEY_LEFT: Vector2.LEFT, KEY_RIGHT: Vector2.RIGHT}
const GAMEPAD := {JOY_BUTTON_A: "dodge", JOY_BUTTON_X: "L", JOY_BUTTON_Y: "R", JOY_BUTTON_B: "tear", JOY_BUTTON_LEFT_SHOULDER: "H", JOY_BUTTON_RIGHT_SHOULDER: "aim", JOY_BUTTON_START: "pause"}
const BADGES := {"touch": {}, "keys": {"L": "Left click", "R": "Right click", "dodge": "Space", "H": "F", "tear": " (E)", "both": " (R)"}, "pad": {"L": "X", "R": "Y", "dodge": "A", "H": "LB", "tear": " (B)", "both": " (X+Y)"}}
const POINT := {"stick": 0.8, "reach": 0.4, "settle": 3.0, "jump": 160.0, "wheel": 0.11} ## how the mouse picks a limb

var phone := OS.has_feature("mobile") or OS.has_feature("web_android") or OS.has_feature("web_ios")
var uses := "touch"              ## touch, keys or pad: whatever was used last, for the hints
var show_rate := true
var words := Control.new()
var _ui := Control.new()
var _fight := Control.new()
var _panel_holder := Control.new()
var _panel: Control
var _pads := {}
var _pressed_by := {}            ## finger -> pad
var _taps := {}
var _stick_finger := -1
var _stick_from := Vector2.ZERO
var _touch_stick := Vector2.ZERO
var _keys_down := {}
var _pad_stick := Vector2.ZERO
var _point := Vector2.ZERO       ## where the mouse is, seen from the limb he aims at
var _wheel_at := -9.0
var _held := false               ## the mouse belongs to the fight now, not to the menus
var _lost_at := -9.0
var _tries := 5
var _try_at := 0.0
var _me := Widgets.Meter.new(156, 20, Widgets.RED)
var _combo := Widgets.Meter.new(122, 12, Widgets.YELLOW)
var _meta := Widgets.text("", 14)
var _foe: Array = []
var _foe_type := ""
var _hint := PanelContainer.new()
var _hint_now := ""
var _hint_text := Widgets.text("", 16, Widgets.PLAIN, Widgets.INK, 0)
var _aim := Widgets.Aim.new()
var _stick := Widgets.Stick.new()
var _tear := Widgets.button("Tear!", false, Widgets.YELLOW)
var _both := Widgets.text("Press both!", 15)
var _pause := Widgets.button("II")
var _banner := Widgets.text("", 48, Widgets.SHOW, Color.WHITE, 16)
var _flash := ColorRect.new()
var _ouch := TextureRect.new()
var _lines := Widgets.SpeedLines.new()
var _say_time := 0.0
var _room := Vector2(412, 780)      ## the size of the screen, in the same units as a web page
var _paused_mode := ""


func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS
	uses = "touch" if phone else "keys"
	add_child(_ui)
	for c in [_ui, words, _fight, _panel_holder, _flash, _ouch, _lines]:
		c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for c in [_lines, _fight, words, _ouch, _flash, _banner, _panel_holder]: _ui.add_child(c)
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(Widgets.RED, 0), Color(Widgets.RED, 0), Color(Widgets.RED, 0.9)])
	g.offsets = PackedFloat32Array([0, 0.55, 1])
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1, 1)
	_ouch.texture = t
	_ouch.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	for c in [_flash, _ouch, _lines, _banner]: c.modulate.a = 0.0
	_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_theme_stylebox_override("panel", Widgets.box(Widgets.PAPER, 3, 12, 8))
	_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hint_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_child(_hint_text)
	for k in [["L", 86.0, "fist"], ["R", 86.0, "wrench"], ["dodge", 66.0, "dodge"], ["H", 62.0, "butt"]]: _pads[k[0]] = Widgets.Pad.new(k[1], k[2])
	_pads.dodge.fill = Color("c9d6f2")
	_tear.add_theme_font_override("font", Widgets.SHOW)
	_tear.add_theme_font_size_override("font_size", 25)
	for b in [_tear, _pause]:
		b.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.focus_mode = Control.FOCUS_NONE
	for c in [_aim, _me, _combo, _meta, _hint, _stick, _pads.dodge, _pads.L, _pads.R, _pads.H, _tear, _both, _pause]: _fight.add_child(c)
	_both.add_theme_color_override("font_color", Widgets.YELLOW)
	Game.fx.use_layer(words)
	get_window().size_changed.connect(layout)
	layout()


func layout() -> void: ## puts everything in its place for this screen. Sizes are the same as in the browser version
	var win := get_window()
	var px := Vector2(win.size)
	var tall := px.y > px.x
	var dots := DisplayServer.screen_get_scale()
	var scale_by := clampf(minf(px.x / 1000.0, px.y / 700.0), 1.0, 3.0) if not phone else clampf(px.x / 412.0 if tall else px.y / 400.0, 0.5, 6.0)
	if win.content_scale_size != Vector2i.ZERO: win.content_scale_size = Vector2i.ZERO # else Godot also scales by the window size in the project settings
	if not is_equal_approx(win.content_scale_factor, scale_by): win.content_scale_factor = scale_by
	if phone: get_viewport().scaling_3d_scale = minf(1.0, 2.0 / maxf(1.0, dots)) # the browser version draws at most twice as fine as the page
	var room := px / scale_by
	var safe := Rect2(DisplayServer.get_display_safe_area())
	var top := 0.0
	var left := 0.0
	if OS.has_feature("mobile"):
		top = safe.position.y / scale_by
		left = safe.position.x / scale_by
	_room = room
	_me.position = Vector2(14 + left, 12 + top)
	_combo.position = Vector2(12 + left, 36 + top)
	_meta.position = Vector2(12 + left, 50 + top)
	_pause.position = Vector2(room.x - 58 - left, 12 + top)
	_pause.size = Vector2(46, 46)
	var foe_top := top + (76.0 if tall else 12.0)
	var wide := minf(300.0, room.x * (0.86 if tall else 0.38))
	var x := (room.x - wide) / 2.0
	for b: Widgets.PartButton in _foe:
		var w := (wide - 5.0 * (_foe.size() - 1)) * (1.5 if b.part == "body" else 1.0) / (_foe.size() + 0.5)
		b.position = Vector2(x, foe_top)
		b.size = Vector2(w, 44)
		x += w + 5.0
	_hint.position.y = foe_top + 56.0
	var corner := room - Vector2(14 + left, 18)
	_pads.R.position = corner + Vector2(-90, -116)
	_pads.L.position = corner + Vector2(-190, -86)
	_pads.dodge.position = corner + Vector2(-152, -170)
	_pads.H.position = corner + Vector2(-68, -190)
	_tear.position = corner + Vector2(-128, -290) if tall else corner + Vector2(-330, -210)
	_tear.size = Vector2(124 if phone else 170, 58)
	if not phone: _tear.position = Vector2((room.x - 170.0) / 2.0, room.y - 154.0)
	_tear.pivot_offset = _tear.size / 2.0
	_both.position = corner + Vector2(-104, -226)
	_banner.position = Vector2(0, room.y * 0.34)
	_banner.size = Vector2(room.x, 60)
	_banner.pivot_offset = _banner.size / 2.0
	_banner.add_theme_font_size_override("font_size", int(clampf(room.x * 0.09, 30, 64)))
	if _stick_finger < 0: _stick.position = Vector2(36 + left, room.y - 130)
	if _panel and _panel.has_meta("build"): _panel.get_meta("build").call()


# ---------- messages ----------
func say(t: String, seconds: float) -> void:
	_set_hint(t)
	_say_time = seconds


func tell(key: String, t: String, seconds: float) -> void: ## only the first time
	if Game.hints.has(key): return
	Game.hints[key] = true
	say(t, seconds)


func _set_hint(t: String) -> void:
	if _hint_now == t: return
	_hint_now = t
	_hint_text.text = Widgets.wrap(t, Widgets.PLAIN, 16, minf(_room.x * 0.88, 430.0) - 22.0)
	_hint.visible = t != ""
	_hint.reset_size()
	_hint.position.x = (_room.x - _hint.size.x) / 2.0


func _fade(c: CanvasItem, from: float, seconds: float) -> void:
	c.modulate.a = from
	create_tween().set_ignore_time_scale(true).tween_property(c, "modulate:a", 0.0, seconds)


func flash() -> void: _fade(_flash, 0.85, 0.28)
func ouch() -> void: _fade(_ouch, 0.85, 0.45)
func lines() -> void:
	_lines.queue_redraw()
	_fade(_lines, 0.9, 0.38)


func banner(t: String) -> void:
	_banner.text = t
	_banner.rotation_degrees = -4
	_banner.scale = Vector2.ONE * 1.7
	var tw := create_tween().set_ignore_time_scale(true)
	tw.tween_property(_banner, "modulate:a", 1.0, 0.18)
	tw.parallel().tween_property(_banner, "scale", Vector2.ONE, 0.2)
	tw.tween_interval(1.1)
	tw.tween_property(_banner, "modulate:a", 0.0, 0.35)


func charge(side: String, u: float) -> void:
	_pads[side].charge = u


func pads() -> void: ## the buttons take the colour and the picture of what he wears
	for s in ["L", "R"]:
		var a := Game.boy.arm(s)
		_pads[s].icon = load("res://icons/%s.svg" % Data.sided(a.icon, s))
		_pads[s].fill = Color(a.color)
		_pads[s].broken = Game.boy.is_broken(s)
	_pads.dodge.fill = Color(Data.legs[Game.worn.legs].color)
	_pads.dodge.broken = not Game.boy.works("legs")
	_pads.H.visible = Data.heads[Game.worn.head].has("use")
	_pads.H.fill = Color(Data.heads[Game.worn.head].color)
	_pads.H.broken = not Game.boy.works("head")


# ---------- every frame ----------
func update(dt: float) -> void:
	var boy: Boy = Game.boy
	_fight.visible = Game.mode in ["fight", "won", "ko"]
	Game.stick = _move()
	_hold_mouse(dt)
	if not _fight.visible: return
	var beat := fmod(Game.clock, 0.3) < 0.15
	_me.value = boy.hp / 100.0; _me.queue_redraw()
	_combo.value = boy.combo / 100.0; _combo.blink = boy.combo >= 100.0 and beat; _combo.queue_redraw()
	_meta.text = "Fight %d, scrap %d" % [Game.round_no, Game.scrap]
	if show_rate: _meta.text += ", %d frames a second" % Engine.get_frames_per_second()
	_both.visible = boy.combo >= 100.0
	var names := {"L": "L", "R": "R", "dodge": "legs", "H": "head"}
	var keys: Dictionary = BADGES[uses]
	_tear.text = "Tear!" + keys.get("tear", "")
	_both.text = "Press both!" + keys.get("both", "")
	for k in _pads:
		var p: Widgets.Pad = _pads[k]
		var worn: String = Game.worn[names[k]]
		p.note = "" if Data.parts[worn].get("starter", false) else "%d%%" % ceili(Game.cond[worn])
		p.key = keys.get(k, "")
		p.glow = k in ["L", "R"] and boy.combo >= 100.0 and beat
		if k == "H" and Data.heads[worn].has("use"): p.charge = clampf(boy.head_wait / Data.heads[worn].use.wait, 0.0, 1.0)
		p.queue_redraw()
	_stick.visible = uses == "touch"
	_stick.nub = _touch_stick
	_stick.queue_redraw()
	var r: Robot = Game.foe
	if r and _foe_type != r.type: _build_foe(r)
	for b: Widgets.PartButton in _foe:
		b.visible = r != null and r.state != "drop"
		if not r: continue
		b.value = maxf(0.0, r.hp[b.part] / r.max_hp[b.part])
		b.gone = r.gone.get(b.part, false)
		b.loose = r.is_loose(b.part)
		b.aimed = Game.part == b.part
		b.blink = beat
		b.queue_redraw()
	_aim.visible = r != null and r.state != "drop" and boy.doing() != "tear" and not Game.view.is_position_behind(r.part_at(Game.part))
	if _aim.visible:
		_aim.position = Game.view.unproject_position(r.part_at(Game.part)) - _aim.size / 2.0
		_aim.rotation += dt * TAU / 5.0
		_aim.color = Widgets.YELLOW if r.is_loose(Game.part) else Widgets.RED
		_aim.queue_redraw()
	_tear.visible = boy.tearable().size() > 0 and boy.doing() != "tear"
	_tear.scale = Vector2.ONE * (1.0 + 0.09 * absf(sin(Game.clock * TAU)))
	_say_time -= dt
	if _say_time <= 0.0: _set_hint(_lesson() if Game.mode == "fight" else "")


func _lesson() -> String: ## teaches one thing at a time
	var h: Dictionary = Game.hints
	var r: Robot = Game.foe
	var worn: Dictionary = Game.worn
	if not h.has("move"):
		if Game.moved > 0.5: h.move = true
		return {"touch": "Drag anywhere on the left to move.", "keys": "Move with W A S D.", "pad": "Move with the left stick."}[uses]
	if not h.has("aim") and r:
		if Game.part != "body": h.aim = true
		return {"touch": "Tap the Loader's arm, leg or head to aim at it.", "keys": "Move the mouse to an arm, a leg or the head to aim at it, or turn the wheel.", "pad": "Press RB to aim at an arm, a leg or the head."}[uses]
	if not h.has("loose"): return "Hit one limb until it comes loose. Dodge when the ground turns red."
	if not h.has("tear") and Game.boy.tearable().size(): return "A limb is loose. Get close and press Tear!"
	if Game.boy.combo >= 100.0 and not h.has("both"): return "Finisher ready. Press both arm buttons together!" if uses != "keys" else "Finisher ready. Press R!"
	if "breaker" in [worn.L, worn.R] and Game.cond.breaker > 0.0 and not h.has("breaker"): return "Hold %s to charge, let go to slam." % ("the orange button" if uses == "touch" else BADGES[uses]["R" if worn.R == "breaker" else "L"].to_lower())
	if worn.legs == "breakerLegs" and Game.cond.breakerLegs > 0.0 and not h.has("breakerLegs"): return "Dodge towards a robot. Your Breaker legs stomp when you land."
	if worn.head == "breakerHead" and Game.cond.breakerHead > 0.0 and not h.has("breakerHead"): return "Press %s to charge in head first." % ("the small orange button" if uses == "touch" else BADGES[uses].H)
	return ""


func _build_foe(r: Robot) -> void: ## one button per part, in the order you see them when it faces you
	_foe_type = r.type
	for b in _foe: b.queue_free()
	_foe = []
	var l: Dictionary = r.d.limbs
	var order: Array = r.arm_names.filter(func(n: String) -> bool: return l[n].side < 0) + ["body"] + r.limbs.filter(func(n: String) -> bool: return l[n].get("head", false)) + r.limbs.filter(func(n: String) -> bool: return l[n].get("leg", false)) + r.arm_names.filter(func(n: String) -> bool: return l[n].side >= 0)
	for n in order:
		var b := Widgets.PartButton.new()
		b.part = n
		b.label = "Body" if n == "body" else l[n].label
		b.color = Color("8fa59b") if n == "body" else Color(Data.parts[l[n].drop].color)
		_fight.add_child(b)
		_foe.append(b)
	layout()


# ---------- what the player presses ----------
func _move() -> Vector2:
	if _stick_finger >= 0: return _touch_stick
	var v := _pad_stick
	for k in _keys_down: v += WALK[k]
	return v.limit_length(1.0)


func act(what: String, down: bool) -> void:
	if what == "pause":
		if down and Time.get_ticks_msec() / 1000.0 - _lost_at > 0.3: pause(Game.mode != "pause")
		return
	if Game.mode not in ["fight", "won"]:
		if not down and what in ["L", "R"]: Game.boy.release(what)
		return
	match what:
		"L", "R":
			if down: Game.boy.press(what)
			else: Game.boy.release(what)
		"H": if down: Game.boy.press("H")
		"dodge": if down: Game.boy.dodge()
		"tear": if down: Game.boy.tear()
		"both": if down and Game.mode == "fight" and Game.boy.combo >= 100.0 and Game.boy.doing() != "tear" and Game.foe: Game.boy.finisher()
		"aim": if down: _next_limb(1)
		"aim back": if down: _next_limb(-1)
	if _pads.has(what): _pads[what].down = down


func _next_limb(way: int) -> void:
	if not Game.foe: return
	var o: Array = (["body"] + Game.foe.limbs).filter(func(n: String) -> bool: return not Game.foe.gone.get(n, false))
	_aim_at(Game.foe, o[posmod(o.find(Game.part) + way, o.size())])


func _aim_at(r: Robot, part: String) -> void:
	_point = Vector2.ZERO
	Game.foe = r
	Game.part = part
	Sound.play("tap")


func _point_by(d: Vector2) -> void: ## the mouse is an invisible pointer that rests on the limb he aims at. Move it closer to another limb and he aims at that one
	var r: Robot = Game.foe
	if not r or not r.ready_to_hit() or Game.boy.doing() == "tear": return
	_point = (_point + d.limit_length(POINT.jump)).limit_length(_room.y * POINT.reach)
	var at := Game.view.unproject_position(r.part_at(Game.part)) + _point
	var least := _point.length() * float(POINT.stick)
	var found := ""
	var spot := Vector2.ZERO
	for n: String in ["body"] + r.limbs:
		if n == Game.part or r.gone.get(n, false): continue
		var there := Game.view.unproject_position(r.part_at(n))
		if there.distance_to(at) < least:
			least = there.distance_to(at)
			found = n
			spot = there
	if found:
		_aim_at(r, found)
		_point = (at - spot) * 0.5


func _hold_mouse(dt: float) -> void: ## hides the mouse and keeps it in the window during a fight
	_point *= exp(-POINT.settle * dt)
	var want: bool = uses != "touch" and Game.mode in ["fight", "won", "ko"]
	var has := Input.mouse_mode == Input.MOUSE_MODE_CAPTURED
	if want and _held and not has and OS.has_feature("web"): # Esc in a browser frees the mouse, and the game never sees the key
		_held = false
		_lost_at = Time.get_ticks_msec() / 1000.0
		if Game.mode == "fight": pause(true)
	elif want and not has and _tries > 0 and Game.mode != "ko" and Time.get_ticks_msec() / 1000.0 > _try_at:
		_tries -= 1 # a browser can refuse, and wants a moment after Esc
		_try_at = Time.get_ticks_msec() / 1000.0 + 0.5
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	elif not want and has: Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	if not want: _tries = 5
	_held = want and has


func _input(e: InputEvent) -> void:
	if e is InputEventMouse and e.device == InputEvent.DEVICE_ID_EMULATION: return # Godot also reports a finger as a mouse, for the buttons in the panels
	if e is InputEventKey and not e.echo:
		var k: Key = e.physical_keycode
		if WALK.has(k):
			if e.pressed: _keys_down[k] = true
			else: _keys_down.erase(k)
		if e.pressed and (WALK.has(k) or KEYS.has(k)): uses = "keys"
		if KEYS.has(k):
			act(KEYS[k], e.pressed)
			if Game.mode == "fight": get_viewport().set_input_as_handled()
	elif e is InputEventJoypadButton and GAMEPAD.has(e.button_index):
		uses = "pad"
		act(GAMEPAD[e.button_index], e.pressed)
	elif e is InputEventJoypadMotion:
		if e.axis == JOY_AXIS_LEFT_X: _pad_stick.x = e.axis_value if absf(e.axis_value) > 0.2 else 0.0
		if e.axis == JOY_AXIS_LEFT_Y: _pad_stick.y = e.axis_value if absf(e.axis_value) > 0.2 else 0.0
		if _pad_stick.length() > 0.3: uses = "pad"
	elif e is InputEventMouseButton:
		if e.pressed: uses = "keys"
		if not MOUSE.has(e.button_index) or not Game.mode in ["fight", "won", "ko"]:
			if not e.pressed and MOUSE.has(e.button_index): act(MOUSE[e.button_index], false)
			return
		_tries = maxi(_tries, 1)
		get_viewport().set_input_as_handled()
		if String(MOUSE[e.button_index]).begins_with("aim"): # one notch, one limb
			if Game.clock - _wheel_at < POINT.wheel: return
			_wheel_at = Game.clock
		act(MOUSE[e.button_index], e.pressed)
	elif e is InputEventMouseMotion:
		if uses == "keys" and Game.mode == "fight": _point_by(e.relative)
	elif e is InputEventScreenTouch: _touch(e.index, e.position, e.pressed)
	elif e is InputEventScreenDrag: _drag(e.index, e.position)


func _touch(finger: int, p: Vector2, down: bool) -> void:
	if not down:
		if _pressed_by.has(finger):
			act(_pressed_by[finger], false)
			_pressed_by.erase(finger)
		if finger == _stick_finger:
			_stick_finger = -1
			_touch_stick = Vector2.ZERO
			layout()
		if _taps.has(finger):
			var tap: Dictionary = _taps[finger]
			_taps.erase(finger)
			if not tap.moved and Game.clock - tap.t < 0.32 and Game.mode == "fight": _pick(p)
		return
	if not Game.mode in ["fight", "won"]: return
	uses = "touch"
	if Rect2(_pause.position, _pause.size).grow(6).has_point(p): return pause(true)
	if _tear.visible and Rect2(_tear.position, _tear.size).grow(10).has_point(p): return Game.boy.tear()
	for b: Widgets.PartButton in _foe:
		if b.visible and not b.gone and Rect2(b.position, b.size).grow(3).has_point(p):
			Game.part = b.part
			Sound.play("tap")
			return
	for k in ["H", "dodge", "L", "R"]:
		if _pads[k].holds(p):
			_pressed_by[finger] = k
			act(k, true)
			return
	_taps[finger] = {"at": p, "t": Game.clock, "moved": false}
	if _stick_finger < 0 and p.x < _room.x * 0.55:
		_stick_finger = finger
		_stick_from = p


func _drag(finger: int, p: Vector2) -> void:
	if _taps.has(finger) and p.distance_to(_taps[finger].at) > 14.0: _taps[finger].moved = true
	if finger != _stick_finger: return
	var d := p - _stick_from
	if d.length() < 8.0 and _touch_stick == Vector2.ZERO: return
	if d.length() > 75.0: # the stick follows the thumb
		_stick_from += d * (1.0 - 75.0 / d.length())
		d = p - _stick_from
	_touch_stick = d.normalized() * minf(1.0, d.length() / 50.0)
	_stick.position = _stick_from - _stick.size / 2.0


func _pick(p: Vector2) -> void: ## a tap aims at the closest limb, with generous room for thumbs
	var least := 95.0
	for r: Robot in Game.robots:
		if not r.ready_to_hit(): continue
		for n in ["body"] + r.limbs:
			if r.gone.get(n, false): continue
			var spots := [r.part_at(n)]
			if n != "body" and not r.d.limbs[n].has("lift"): spots.append(r.joints[r.d.limbs[n].mid].global_position)
			for s in spots:
				var far: float = Game.view.unproject_position(s).distance_to(p)
				if far < least:
					least = far
					Game.foe = r
					Game.part = n
	if least < 95.0: Sound.play("tap")


func _notification(what: int) -> void:
	if what in [NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_WINDOW_FOCUS_OUT]:
		_let_go()
		if Game.mode == "fight" and Game.hud == self: pause(true)
	elif what == NOTIFICATION_WM_GO_BACK_REQUEST:
		if Game.mode == "fight": pause(true)
		else: get_tree().quit()


func _let_go() -> void:
	_keys_down = {}; _pressed_by = {}; _taps = {}
	_stick_finger = -1
	_touch_stick = Vector2.ZERO
	for k in _pads: _pads[k].down = false
	if Game.boy:
		Game.boy.release("L")
		Game.boy.release("R")


# ---------- panels ----------
func close() -> void:
	if _panel: _panel.queue_free()
	_panel = null
	_let_go()


func _open(build: Callable) -> void: ## build: makes the panel again whenever the screen turns
	close()
	var redo := func() -> void:
		if _panel: _panel.queue_free()
		_panel = build.call()
		_panel_holder.add_child(_panel)
	redo.call()
	_panel.set_meta("build", func() -> void:
		var again: Callable = _panel.get_meta("build")
		redo.call()
		_panel.set_meta("build", again))
	if uses != "touch": _focus.call_deferred()


func _focus() -> void:
	if not _panel: return
	for b in _panel.find_children("*", "Button", true, false):
		if b.has_meta("first"): b.grab_focus()


func _press(b: Button, what: Callable, first := false) -> Button:
	b.pressed.connect(what)
	if first: b.set_meta("first", true)
	return b


func _middle(title: String, lines_: Array, buttons: Array) -> Control: ## a panel in the middle of the screen
	var c := CenterContainer.new()
	c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", Widgets.box(Widgets.PAPER, 4, 20, 20))
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	v.custom_minimum_size.x = minf(_room.x * 0.9, 410.0) - 40.0
	v.add_child(Widgets.text(title, 25, Widgets.SHOW, Widgets.INK, 0))
	for t in lines_: v.add_child(_paragraph(t, 15))
	for b in buttons: v.add_child(b)
	p.add_child(v)
	c.add_child(p)
	return c


func _paragraph(t: String, size: int) -> Label:
	var l := Widgets.text(t, size, Widgets.PLAIN, Widgets.INK, 0)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size.x = 100
	return l


func title(again: bool) -> void:
	_open(func() -> Control:
		var m := MarginContainer.new()
		m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		for s in ["left", "right", "top", "bottom"]: m.add_theme_constant_override("margin_" + s, 30)
		var v := VBoxContainer.new()
		var name_ := Widgets.text("Wrenchling", int(clampf(minf(_room.x * 0.14, _room.y * 0.12), 40, 96)), Widgets.SHOW, Color.WHITE, 22)
		v.add_child(name_)
		v.add_child(Widgets.text("Godot trial: the first fight", 18, Widgets.PLAIN, Color.WHITE, 8))
		var gap := Control.new()
		gap.size_flags_vertical = Control.SIZE_EXPAND_FILL
		v.add_child(gap)
		v.add_theme_constant_override("separation", 14)
		var b := _press(Widgets.button("Workbench and fight %d" % Game.round_no if again else "Fight the Loader", true), func() -> void: start_pressed.emit(), true)
		b.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
		b.custom_minimum_size.x = 230
		v.add_child(b)
		if again:
			var f := _press(Widgets.button("Start over"), func() -> void:
				Game.new_game()
				for s in Game.worn: Game.boy.wear(s, Game.worn[s])
				Game.save()
				start_pressed.emit())
			f.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
			v.add_child(f)
		m.add_child(v)
		return m)


func down(tip: String) -> void:
	_open(func() -> Control: return _middle("Knocked out", [tip], [_press(Widgets.button("Try again", true), func() -> void: retry_pressed.emit(), true)]))


func pause(on: bool) -> void:
	if on and Game.mode in ["fight", "won"]:
		_paused_mode = Game.mode
		Game.mode = "pause"
		var how: Array = {"touch": ["Drag on the left: move. Arm buttons: attack, or hold.", "Blue button: dodge. Tap a limb, or its bar at the top: aim.", "Both arms when the yellow bar is full: finisher."],
			"keys": ["W A S D: move. Move the mouse, or turn the wheel: aim.", "Left and right click: left and right arm, or hold.", "Space: dodge. E: tear a loose limb. F: a robotic head.", "Both buttons, or R, when the yellow bar is full: finisher."],
			"pad": ["Left stick: move. X and Y: left and right arm, or hold.", "A: dodge. B: tear. RB: aim. LB: a robotic head.", "X and Y together when the yellow bar is full: finisher."]}[uses]
		_open(func() -> Control: return _middle("Paused", how, [
			_press(Widgets.button("Keep fighting", true), func() -> void: pause(false), true),
			_press(Widgets.button("Sound is on" if Sound.on else "Sound is off"), func() -> void:
				Sound.mute(Sound.on)
				layout()),
			_press(Widgets.button("Hide the frame rate" if show_rate else "Show the frame rate"), func() -> void:
				show_rate = not show_rate
				layout()),
			_press(Widgets.button("Title screen"), func() -> void: title_pressed.emit())]))
	elif not on and Game.mode == "pause":
		Game.mode = _paused_mode
		close()


func bench(message: String) -> void: ## a small workbench: put on what he tore off, and repair it
	var told := [message]
	_open(func() -> Control:
		var wide := _room.x > _room.y
		var p := PanelContainer.new()
		p.add_theme_stylebox_override("panel", Widgets.box(Widgets.PAPER, 4, 20, 14))
		p.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE if wide else Control.PRESET_BOTTOM_WIDE)
		p.grow_horizontal = Control.GROW_DIRECTION_BEGIN
		p.grow_vertical = Control.GROW_DIRECTION_BEGIN if not wide else Control.GROW_DIRECTION_BOTH
		var v := VBoxContainer.new()
		if wide: v.custom_minimum_size.x = minf(_room.x * 0.5, 460.0)
		v.alignment = BoxContainer.ALIGNMENT_CENTER
		v.add_theme_constant_override("separation", 7)
		var head := HBoxContainer.new()
		var name_ := Widgets.text("Workbench", 24, Widgets.SHOW, Widgets.INK, 0)
		name_.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		head.add_child(name_)
		head.add_child(Widgets.text("Power %d of %d" % [Game.power_used(), Data.power], 15, Widgets.PLAIN, Widgets.INK, 0))
		v.add_child(head)
		v.add_child(_paragraph(told[0], 15))
		var redraw := func() -> void: _panel.get_meta("build").call()
		for s in Game.PLACES:
			var row := HBoxContainer.new()
			row.add_theme_constant_override("separation", 8)
			var l := Widgets.text(Data.slots[s].name, 15, Widgets.PLAIN, Widgets.INK, 0)
			l.custom_minimum_size.x = 78
			row.add_child(l)
			for k in Game.options(s):
				var part: Dictionary = Data.parts[k]
				var mine: bool = part.get("starter", false) or Game.owned[k]
				var on: bool = Game.worn[s] == k
				var words_: String = (Data.sided(part.label, s) if part.has("label") else part.name) if part.get("starter", false) else "%s %d%%" % [part.name, ceili(Game.cond[k])] if mine else "Not yet"
				var b := _press(Widgets.button(words_, false, Color(part.get("pick", part.color)) if on else Color.WHITE), func() -> void:
					if Game.worn[s] == k: return
					Sound.play("swing")
					var note := Game.put_on(s, k)
					told[0] = note if note else Data.sided(part.pro, s)
					Game.save()
					redraw.call())
				b.disabled = not mine
				b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				b.clip_text = true
				row.add_child(b)
			v.add_child(row)
		var last := HBoxContainer.new()
		last.add_theme_constant_override("separation", 10)
		var need := Game.repair_cost()
		var fix := _press(Widgets.button("All repaired" if not need else "Repair: %d of %d scrap" % [mini(need, Game.scrap), Game.scrap] if Game.scrap else "Repair needs scrap"), func() -> void:
			Game.repair_all()
			Sound.play("fit")
			Game.save()
			redraw.call())
		fix.disabled = not need or not Game.scrap
		last.add_child(fix)
		var next := _press(Widgets.button("Start fight %d" % Game.round_no, true), func() -> void: next_pressed.emit(), true)
		next.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		last.add_child(next)
		v.add_child(last)
		p.add_child(v)
		return p)
