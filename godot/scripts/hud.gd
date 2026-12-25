class_name Hud
extends CanvasLayer
## Everything on the screen, and everything the player presses: touch, mouse, keyboard and gamepad.

signal start_pressed
signal next_pressed
signal retry_pressed
signal title_pressed
signal skip_pressed
signal boss_pressed
signal back_pressed              ## from trying a part
signal rest_pressed              ## to the workbench, after he was knocked out
signal explore_pressed(fresh: bool) ## into the scrapyard
signal use_pressed               ## the workbench he stands at
signal keep_pressed              ## stay in the scrapyard, although he found the way out

## The same action on every kind of control. To change a key, change it here.
## The mouse and the keys are the same as in the browser version (site/data/controls.js).
const KEYS := {KEY_J: "L", KEY_K: "R", KEY_F: "H", KEY_L: "H", KEY_SPACE: "dodge", KEY_E: "tear", KEY_R: "both", KEY_T: "aim", KEY_Q: "robot", KEY_P: "pause", KEY_ESCAPE: "pause"}
const MOUSE := {MOUSE_BUTTON_LEFT: "L", MOUSE_BUTTON_RIGHT: "R", MOUSE_BUTTON_WHEEL_DOWN: "aim", MOUSE_BUTTON_WHEEL_UP: "aim back"}
const WALK := {KEY_W: Vector2.UP, KEY_S: Vector2.DOWN, KEY_A: Vector2.LEFT, KEY_D: Vector2.RIGHT, KEY_UP: Vector2.UP, KEY_DOWN: Vector2.DOWN, KEY_LEFT: Vector2.LEFT, KEY_RIGHT: Vector2.RIGHT}
const GAMEPAD := {JOY_BUTTON_A: "dodge", JOY_BUTTON_X: "L", JOY_BUTTON_Y: "R", JOY_BUTTON_B: "tear", JOY_BUTTON_LEFT_SHOULDER: "H", JOY_BUTTON_RIGHT_SHOULDER: "aim", JOY_BUTTON_RIGHT_STICK: "robot", JOY_BUTTON_DPAD_RIGHT: "robot", JOY_BUTTON_START: "pause"}
const BADGES := {"touch": {}, "keys": {"L": "Left click", "R": "Right click", "dodge": "Space", "H": "F", "tear": " (E)", "both": " (R)"}, "pad": {"L": "X", "R": "Y", "dodge": "A", "H": "LB", "tear": " (B)", "both": " (X+Y)"}}
const SAY := {"keys": {"L": "the left mouse button", "R": "the right mouse button", "dodge": "Space", "head": "F", "tear": "E", "pause": "Esc"}, "pad": {"L": "X", "R": "Y", "dodge": "A", "head": "LB", "tear": "B", "pause": "Start"}} ## how a hint names them
const POINT := {"stick": 0.8, "reach": 0.4, "settle": 3.0, "jump": 160.0, "wheel": 0.11} ## how the mouse picks a limb
const LOOK := {"mouse": 0.0028, "finger": 0.0075, "pad": 2.6, "follow": 8.0, "soon": 1.4} ## looking round in the scrapyard, and for how many seconds the view then stays that way

var phone := OS.has_feature("mobile") or OS.has_feature("web_android") or OS.has_feature("web_ios")
var uses := "touch"              ## touch, keys or pad: whatever was used last, for the hints
var clicked := false             ## his last attack came from a mouse button
var words := Control.new()
var _ui := Control.new()
var _fight := Control.new()
var talk := Talk.new()               ## the words of the story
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
var _pad_look := Vector2.ZERO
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
var _weak := Widgets.Weak.new()
var _sensors := {"eyes": Widgets.Sensor.new(), "ears": Widgets.Sensor.new()}
var _tear := Widgets.button("Tear!", false, Widgets.YELLOW)
var _use := Widgets.button("Workbench", false, Widgets.YELLOW)
var _call := Widgets.Call.new()
var _dark := ColorRect.new()
var _both := Widgets.text("Press both!", 15)
var _pause := Widgets.button("II")
var _banner := Widgets.text("", 48, Widgets.SHOW, Color.WHITE, 16)
var _setup := Widgets.text("", 31, Widgets.SHOW, Widgets.YELLOW, 14)
var _setup_move: Tween
var _tear_clean := false
var _flash := ColorRect.new()
var _ouch := TextureRect.new()
var _lines := Widgets.SpeedLines.new()
var _say_time := 0.0
var edge := Vector2.ZERO             ## what a camera hole or a rounded corner takes away at the left and the top
var foot := 0.0                      ## the same at the bottom, such as the bar for going home
var notch := Vector3.ZERO            ## tests pretend a phone has these: left, top and bottom
var _room := Vector2(412, 780)      ## the size of the screen, in the same units as a web page
var _paused_mode := ""


func _ready() -> void:
	var a := InputEventJoypadButton.new() # Godot leaves out that A on a gamepad presses the button in focus
	a.button_index = JOY_BUTTON_A
	a.device = -1
	InputMap.action_add_event("ui_accept", a)
	process_mode = PROCESS_MODE_ALWAYS
	uses = "touch" if phone else "keys"
	add_child(_ui)
	for c in [_ui, words, _fight, talk, _panel_holder, _flash, _ouch, _lines]:
		c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for c in [_lines, _fight, words, talk, _ouch, _flash, _banner, _panel_holder]: _ui.add_child(c)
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
	_ui.add_child(_setup)
	_ui.move_child(_setup, _panel_holder.get_index()) # under the menus
	_hint.visible = false
	for c in [_flash, _ouch, _lines, _banner, _setup]: c.modulate.a = 0.0
	_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_theme_stylebox_override("panel", Widgets.box(Widgets.PAPER, 3, 12, 8))
	_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hint_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_child(_hint_text)
	for k in [["L", 86.0, "fist"], ["R", 86.0, "wrench"], ["dodge", 66.0, "dodge"], ["H", 62.0, "butt"]]: _pads[k[0]] = Widgets.Pad.new(k[1], k[2])
	_pads.dodge.fill = Color("c9d6f2")
	_tear.add_theme_font_override("font", Widgets.SHOW)
	_tear.add_theme_font_size_override("font_size", 25)
	_use.add_theme_font_size_override("font_size", 20)
	_dark.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_dark.material = ShaderMaterial.new()
	_dark.material.shader = preload("res://shaders/dark.gdshader")
	_dark.visible = false
	_dark.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for b in [_tear, _use, _pause]:
		b.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.focus_mode = Control.FOCUS_NONE
	for c in [_dark, _call, _weak, _aim, _sensors.eyes, _sensors.ears, _me, _combo, _meta, _hint, _stick, _pads.dodge, _pads.L, _pads.R, _pads.H, _tear, _use, _both, _pause]: _fight.add_child(c)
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
	var top := notch.y
	var left := notch.x
	foot = notch.z
	if OS.has_feature("mobile"):
		top = safe.position.y / scale_by
		left = safe.position.x / scale_by
		foot = maxf(0.0, (px.y - safe.end.y) / scale_by)
	_room = room
	edge = Vector2(left, top)
	_me.position = Vector2(14 + left, 12 + top)
	_combo.position = Vector2(12 + left, 36 + top)
	_meta.position = Vector2(12 + left, (54 if tall else 50) + top)
	_pause.position = Vector2(room.x - 58 - left, 12 + top)
	_pause.size = Vector2(46, 46)
	var foe_top := top + (84.0 if tall else 12.0)
	var wide := minf(300.0, room.x * (0.86 if tall else 0.38))
	var x := (room.x - wide) / 2.0
	for b: Widgets.PartButton in _foe:
		var w := (wide - 5.0 * (_foe.size() - 1)) * (1.5 if b.part == "body" else 1.0) / (_foe.size() + 0.5)
		b.position = Vector2(x, foe_top)
		b.size = Vector2(w, 44)
		x += w + 5.0
	_hint.position.y = foe_top + 56.0
	var low := foot + (30.0 if tall and room.y > 800.0 else 18.0) # a tall phone has round corners, and room for thumbs
	var corner := room - Vector2(14 + left, low)
	_pads.R.position = corner + Vector2(-90, -116)
	_pads.L.position = corner + Vector2(-190, -86)
	_pads.dodge.position = corner + Vector2(-152, -170)
	_pads.H.position = corner + Vector2(-68, -190)
	var up := 130.0
	for s in _sensors:
		_sensors[s].position = corner + Vector2(-202, -up)
		up += 41.0
	_tear.position = corner + Vector2(-160, -290) if tall else corner + Vector2(-354, -210)
	_tear.size = Vector2(148 if phone else 170, 58)
	if not phone: _tear.position = Vector2((room.x - 170.0) / 2.0, room.y - 154.0)
	_tear.pivot_offset = _tear.size / 2.0
	_use.position = _tear.position
	_use.size = _tear.size
	_both.position = corner + Vector2(-104, -226)
	_banner.position = Vector2(0, room.y * 0.34)
	_banner.size = Vector2(room.x, 60)
	_banner.pivot_offset = _banner.size / 2.0
	_banner.add_theme_font_size_override("font_size", int(clampf(room.x * 0.09, 30, 64)))
	_setup.position = Vector2(16 + left, top + (222.0 if tall else 142.0))
	if _stick_finger < 0: _stick.position = Vector2(36 + left, room.y - 112 - low)
	if _panel is Bench: _panel.rebuild()
	elif _panel and _panel.has_meta("build"): _panel.get_meta("build").call()


# ---------- messages ----------
func in_words(t: String, side := "R") -> String: ## a text such as "[Tap it|Press <tear>]" says the first half for touch, and names the button in the second
	var out := t
	while out.contains("["):
		var a := out.find("[")
		var b := out.find("]", a)
		var half := out.substr(a + 1, b - a - 1).split("|")
		out = out.substr(0, a) + (half[0] if uses == "touch" else half[1]) + out.substr(b + 1)
	if uses != "touch":
		out = out.replace("<arm>", SAY[uses].get(side, SAY[uses].R))
		for k in SAY[uses]: out = out.replace("<%s>" % k, SAY[uses][k])
	return out


func say(t: String, seconds: float) -> void:
	_set_hint(in_words(t))
	_say_time = seconds


func quiet() -> void: ## nothing left to say
	_say_time = 0.0
	_set_hint("")


func tell(key: String, t: String, seconds: float) -> void: ## only the first time
	if Game.hints.has(key): return
	Game.hints[key] = true
	say(t, seconds)


func _set_hint(t: String) -> void:
	if _hint_now == t: return
	_hint_now = t
	_hint_text.text = Widgets.wrap(t, Widgets.PLAIN, 16, minf(_room.x * 0.88, 430.0) - 22.0)
	_hint.visible = t != "" and _panel == null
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


func setup_name(t: String) -> void: ## the name of a set-up that worked, at the edge of the screen
	_setup.text = t
	_setup.rotation_degrees = -4
	_setup.scale = Vector2.ONE * 1.9
	_setup.modulate.a = 1.0
	if _setup_move: _setup_move.kill()
	_setup_move = create_tween().set_ignore_time_scale(true)
	_setup_move.tween_property(_setup, "scale", Vector2.ONE, 0.15)
	_setup_move.tween_interval(0.85)
	_setup_move.tween_property(_setup, "modulate:a", 0.0, 0.3)


func ready_pad(pad: String, on: bool) -> void: ## this button would complete a set-up now
	_pads[pad].ready_now = on


func charge(side: String, u: float) -> void:
	_pads[side].charge = u


func pads() -> void: ## the buttons take the colour and the picture of what he wears
	for s in ["L", "R"]:
		var a := Game.boy.arm(s)
		_pads[s].icon = load("res://icons/%s.svg" % (Data.rules.plain.icon if Game.is_off(s) else Data.sided(a.icon, s)))
		_pads[s].fill = Color(a.color)
		_pads[s].broken = Game.boy.is_broken(s)
	_pads.dodge.fill = Color(Data.legs[Data.starter("legs") if Game.is_off("legs") else Game.worn.legs].color)
	_pads.dodge.broken = not Game.works("legs") and not Game.is_off("legs")
	_pads.H.visible = Data.parts[Game.worn.head].has("use")
	_pads.H.fill = Color(Data.parts[Game.worn.head].color)
	_pads.H.broken = not Game.works("head")
	for s in _sensors:
		var p: Dictionary = Data.parts[Game.worn[s]]
		_sensors[s].visible = not p.get("starter", false)
		_sensors[s].icon = load("res://icons/%s.svg" % p.icon)
		_sensors[s].fill = Color(p.color)
		_sensors[s].broken = not Game.works(s)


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
	_meta.text = Game.yard.meta() if Game.yard else "Trying a part" if Game.trying else "Fight %d, scrap %d" % [Game.round_no, Game.scrap]
	if Prefs.now.rate: _meta.text += ", %d frames a second" % Engine.get_frames_per_second()
	_both.visible = boy.combo >= 100.0
	var names := {"L": "L", "R": "R", "dodge": "legs", "H": "head"}
	var keys: Dictionary = BADGES[uses]
	_both.text = "Press both!" + keys.get("both", "")
	for k in _pads:
		var p: Widgets.Pad = _pads[k]
		var worn: String = Game.worn[names[k]]
		p.note = "" if Data.is_human(worn) else "Off" if Game.idle.has(worn) else "%d%%" % ceili(Game.cond[worn])
		p.key = keys.get(k, "")
		p.glow = k in ["L", "R"] and boy.combo >= 100.0 and beat
		if k == "H" and Game.tuned(worn).has("use"): p.charge = clampf(boy.head_wait / Game.tuned(worn).use.wait, 0.0, 1.0)
		p.queue_redraw()
	for s in _sensors:
		if not _sensors[s].visible: continue
		_sensors[s].value = Game.cond[Game.worn[s]] / 100.0
		_sensors[s].queue_redraw()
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
		b.shut = r.shut(b.part)
		b.label = r.label_of(b.part)
		b.loose = r.is_loose(b.part)
		b.aimed = Game.part == b.part
		b.weak = r.weak == b.part
		b.blink = beat
		b.queue_redraw()
	_aim.visible = r != null and r.state != "drop" and boy.doing() != "tear" and not Game.view.is_position_behind(r.part_at(Game.part))
	if _aim.visible:
		_aim.position = Game.view.unproject_position(r.part_at(Game.part)) - _aim.size / 2.0
		_aim.rotation += dt * TAU / 5.0
		_aim.color = Widgets.YELLOW if r.is_loose(Game.part) else Widgets.RED
		_aim.queue_redraw()
	_weak.visible = r != null and r.weak != "" and boy.doing() != "tear" and not Game.view.is_position_behind(r.part_at(r.weak))
	if _weak.visible:
		_weak.position = Game.view.unproject_position(r.part_at(r.weak)) - _weak.size / 2.0
		_weak.scale = Vector2.ONE * (1.0 + 0.1 * sin(Game.clock * TAU / 0.8))
	var loose := boy.tearable()
	_tear.visible = loose.size() > 0 and boy.doing() != "tear"
	if loose.size():
		var clean := Tuning.is_clean(loose[0], loose[1])
		_tear.text = ("Clean tear!" if clean else "Tear!") + keys.get("tear", "")
		if clean != _tear_clean:
			_tear_clean = clean
			Widgets.paint(_tear, Color("8ffff0") if clean else Widgets.YELLOW)
			_tear.add_theme_font_size_override("font_size", (16 if phone else 19) if clean else 25)
	_tear.scale = Vector2.ONE * (1.0 + 0.09 * absf(sin(Game.clock * TAU)))
	var nine: bool = Game.yard != null and Game.yard.story.near_nine()
	_use.visible = Game.yard != null and (Game.yard.near_bench != "" or nine) and not Game.yard.hot
	if _use.visible: _use.text = ("Talk to Nine" if nine else "Workbench") + keys.get("tear", "")
	var from: Variant = Game.yard.story.calls() if Game.yard else null
	_call.visible = from != null and not Game.view.is_position_behind(from)
	if _call.visible: _call.position = Game.view.unproject_position(from) - _call.size / 2.0 + Vector2(0, sin(Game.clock * 5.0) * 3.0)
	_say_time -= dt
	if _say_time <= 0.0: _set_hint(in_words(_lesson()) if Game.mode == "fight" else "")


func _lesson() -> String: ## teaches one thing at a time
	var h: Dictionary = Game.hints
	var r: Robot = Game.foe
	var worn: Dictionary = Game.worn
	if r and r.d.get("giant", false): return in_words(r.guide())
	if not h.has("move"):
		if Game.moved > 0.5: h.move = true
		return {"touch": "Drag anywhere on the left to move.", "keys": "Move with W A S D." + (" Look round with the mouse." if Game.yard else ""), "pad": "Move with the left stick." + (" Look round with the right one." if Game.yard else "")}[uses]
	if Game.yard and not (r and r.awake): return Game.yard.hint()
	if not h.has("aim") and r:
		if Game.part != "body": h.aim = true
		var names: Array = []
		for n in r.limbs:
			var l: String = r.d.limbs[n].label.to_lower()
			if l not in names: names.append(l)
		var what := "the %s's %s or %s" % [r.d.name, ", ".join(names.slice(0, -1)), names[-1]]
		return {"touch": "Tap %s to aim at it.", "keys": "Move the mouse to %s to aim at it, or turn the wheel.", "pad": "Press RB to aim at %s."}[uses] % what
	if not h.has("loose"): return "Hit one limb until it comes loose. Dodge when the ground turns red."
	if not h.has("tear") and Game.robots.any(func(q: Robot) -> bool: return q.alive and q.limbs.any(func(n: String) -> bool: return q.is_loose(n))): return "A limb is loose. Get close and press [Tear|<tear>]!"
	if Game.boy.combo >= 100.0 and not h.has("both"): return "Finisher ready. Press both arm buttons together!" if uses != "keys" else "Finisher ready. Press R!"
	for s in ["L", "R", "head", "eyes", "ears", "legs"]: # how to use a part he hasn't mastered yet
		var k: String = worn[s]
		var l: Variant = Game.tuned(k).get("lesson")
		if l == null or h.has(k) or not Game.works(s): continue
		if l is Dictionary and l.has("step") and Game.boy.doing() == k and Game.boy.act.step >= l.step: h[k] = true
		return in_words(l.text if l is Dictionary else l, s if s in ["L", "R"] else "R")
	if Game.round_no == 1 and h.has("tear") and r and not Game.yard: return "Now finish the %s." % r.d.name
	return ""


func _build_foe(r: Robot) -> void: ## one button per part, in the order you see them when it faces you
	_foe_type = r.type
	for b in _foe: b.queue_free()
	_foe = []
	var l: Dictionary = r.d.limbs
	var order: Array = r.d.panel if r.d.has("panel") else r.arm_names.filter(func(n: String) -> bool: return l[n].side < 0) + ["body"] + r.limbs.filter(func(n: String) -> bool: return l[n].get("head", false)) + r.limbs.filter(func(n: String) -> bool: return l[n].get("leg", false)) + r.arm_names.filter(func(n: String) -> bool: return l[n].side >= 0)
	for n in order:
		var b := Widgets.PartButton.new()
		b.part = n
		b.color = Color("8fa59b") if n == "body" else Color(Data.parts[l[n].drop].color) if l[n].has("drop") else Color("f0ab2c")
		if n != "body" and l[n].get("breaks", false): b.lost = "Broken"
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
	if Game.mode == "talk":
		if not down: return
		if what == "pause": talk.skip.emit()
		elif what in ["dodge", "tear", "L", "R"]: talk.press()
		return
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
		"tear":
			if down and _use.visible: use_pressed.emit()
			elif down: Game.boy.tear()
		"both": if down and Game.mode == "fight" and Game.boy.combo >= 100.0 and Game.boy.doing() != "tear" and Game.foe: Game.boy.finisher()
		"aim": if down: _next_limb(1)
		"aim back": if down: _next_limb(-1)
		"robot": if down: _next_robot()
	if _pads.has(what): _pads[what].down = down


func _next_limb(way: int) -> void:
	if not Game.foe: return _next_robot()
	var o: Array = (["body"] + Game.foe.limbs).filter(func(n: String) -> bool: return not Game.foe.gone.get(n, false) and not Game.foe.shut(n))
	if o.is_empty(): return
	_aim_at(Game.foe, o[posmod(o.find(Game.part) + way, o.size())])


func _next_robot() -> void: ## the next one round, closest first
	var all: Array = Game.robots.filter(func(r: Robot) -> bool: return r.ready_to_hit() and (not Game.yard or r.dist() < (16.0 if r.awake else 9.0)))
	all.sort_custom(func(x: Robot, y: Robot) -> bool: return x.dist() < y.dist())
	if all.is_empty() or (Game.mode != "fight" and not Game.foe): return
	if Game.foe and not Game.foe.awake and all.back() == Game.foe: # it hasn't seen him, so he can still leave it alone
		Game.foe = null
		Sound.play("tap")
		return
	var next: Robot = all[(all.find(Game.foe) + 1) % all.size()]
	if next != Game.foe: _aim_at(next, "body")


func _in_sight(r: Robot) -> bool: return r.ready_to_hit() and (not Game.yard or r.dist() < 14.0) ## close enough to pick


func _aim_at(r: Robot, part: String) -> void:
	_point = Vector2.ZERO
	Game.foe = r
	Game.part = part
	Game.aimed = Game.time
	Sound.play("tap")


func _point_by(d: Vector2) -> void: ## the mouse is an invisible pointer that rests on the limb he aims at. Move it closer to another limb and he aims at that one
	var r: Robot = Game.foe
	if not r or not r.ready_to_hit() or Game.boy.doing() == "tear": return
	_point = (_point + d).limit_length(_room.y * POINT.reach)
	var at := Game.view.unproject_position(r.part_at(Game.part)) + _point
	var least := _point.length() * float(POINT.stick)
	var found := ""
	var on: Robot = null
	var spot := Vector2.ZERO
	for q: Robot in Game.robots:
		if not _in_sight(q): continue
		for n: String in ["body"] + q.limbs:
			if (q == r and n == Game.part) or q.gone.get(n, false) or q.shut(n) or Game.view.is_position_behind(q.part_at(n)): continue
			var there := Game.view.unproject_position(q.part_at(n))
			if there.distance_to(at) < least:
				least = there.distance_to(at)
				found = n
				on = q
				spot = there
	if found:
		_aim_at(on, found)
		_point = (at - spot) * 0.5


func _hold_mouse(dt: float) -> void: ## hides the mouse and keeps it in the window during a fight
	_point *= exp(-POINT.settle * dt)
	if _pad_look and Game.yard and Game.mode == "fight" and not Game.foe: Game.view.look(_pad_look.x * LOOK.pad * dt, _pad_look.y * LOOK.pad * 0.5 * dt, LOOK.follow)
	var want: bool = uses != "touch" and Game.mode in ["fight", "won", "ko", "talk"]
	var has := Input.mouse_mode == Input.MOUSE_MODE_CAPTURED
	if want and _held and not has and OS.has_feature("web"): # Esc in a browser frees the mouse, and the game never sees the key
		_held = false
		_lost_at = Time.get_ticks_msec() / 1000.0
		if Game.mode == "fight": pause(true)
		elif Game.mode == "talk": talk.skip.emit() # that was Esc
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
		if _bench_key(e): return
		if Game.mode == "talk" and k in [KEY_ENTER, KEY_KP_ENTER] and e.pressed: talk.press()
		if k == KEY_F11 and e.pressed and not Page.here(): full_screen()
		if KEYS.has(k):
			if e.pressed: clicked = false
			act(KEYS[k], e.pressed)
			if Game.mode in ["fight", "talk"]: get_viewport().set_input_as_handled()
	elif e is InputEventJoypadButton and GAMEPAD.has(e.button_index):
		uses = "pad"
		clicked = false
		if _bench_key(e): return
		act(GAMEPAD[e.button_index], e.pressed)
	elif e is InputEventJoypadMotion:
		if e.axis == JOY_AXIS_LEFT_X: _pad_stick.x = e.axis_value if absf(e.axis_value) > 0.2 else 0.0
		if e.axis == JOY_AXIS_LEFT_Y: _pad_stick.y = e.axis_value if absf(e.axis_value) > 0.2 else 0.0
		if e.axis == JOY_AXIS_RIGHT_X: _pad_look.x = e.axis_value if absf(e.axis_value) > 0.2 else 0.0
		if e.axis == JOY_AXIS_RIGHT_Y: _pad_look.y = e.axis_value if absf(e.axis_value) > 0.2 else 0.0
		if maxf(_pad_stick.length(), _pad_look.length()) > 0.3: uses = "pad"
	elif e is InputEventMouseButton:
		if e.pressed: uses = "keys"
		if Game.mode == "talk":
			get_viewport().set_input_as_handled()
			_tries = maxi(_tries, 1)
			if e.pressed and e.button_index == MOUSE_BUTTON_LEFT: _tell_on(e.position)
			return
		if not MOUSE.has(e.button_index) or not Game.mode in ["fight", "won", "ko"]:
			if not e.pressed and MOUSE.has(e.button_index): act(MOUSE[e.button_index], false)
			return
		_tries = maxi(_tries, 1)
		get_viewport().set_input_as_handled()
		if String(MOUSE[e.button_index]).begins_with("aim"): # one notch, one limb
			if Game.clock - _wheel_at < POINT.wheel: return
			_wheel_at = Game.clock
		if e.pressed: clicked = true
		act(MOUSE[e.button_index], e.pressed)
	elif e is InputEventMouseMotion:
		if uses != "keys" or Game.mode != "fight": return
		var moved: Vector2 = e.relative.clamp(-Vector2.ONE * POINT.jump, Vector2.ONE * POINT.jump) * Prefs.mouse_rate()
		if Game.foe: _point_by(moved)
		elif Game.yard:
			var by := moved * float(LOOK.mouse)
			Game.view.look(by.x, by.y * 0.7, LOOK.follow, true)
	elif e is InputEventScreenTouch: _touch(e.index, e.position, e.pressed)
	elif e is InputEventScreenDrag: _drag(e.index, e.position)


func _tell_on(p: Vector2) -> void: ## a tap or a click while somebody talks
	if talk.on_skip(p) and not _held: talk.skip.emit()
	else: talk.press()


func talk_begins() -> void:
	_let_go()
	_pad_stick = Vector2.ZERO
	_banner.text = ""
	quiet()


func _bench_key(e: InputEvent) -> bool:
	if Game.mode != "bench" or not _panel is Bench or not _panel.key(e): return false
	get_viewport().set_input_as_handled()
	return true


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
	if Game.mode == "talk":
		uses = "touch"
		return _tell_on(p)
	if not Game.mode in ["fight", "won"]: return
	uses = "touch"
	clicked = false
	if Rect2(_pause.position, _pause.size).grow(6).has_point(p): return pause(true)
	if _tear.visible and Rect2(_tear.position, _tear.size).grow(10).has_point(p): return Game.boy.tear()
	if _use.visible and Rect2(_use.position, _use.size).grow(10).has_point(p):
		use_pressed.emit()
		return
	for b: Widgets.PartButton in _foe:
		if b.visible and not b.gone and Rect2(b.position, b.size).grow(3).has_point(p):
			Game.part = b.part
			Game.aimed = Game.time
			Sound.play("tap")
			return
	for k in ["H", "dodge", "L", "R"]:
		if _pads[k].holds(p):
			_pressed_by[finger] = k
			act(k, true)
			return
	_taps[finger] = {"at": p, "last": p.x, "t": Game.clock, "moved": false}
	if _stick_finger < 0 and p.x < _room.x * 0.55:
		_stick_finger = finger
		_stick_from = p


func _drag(finger: int, p: Vector2) -> void:
	if _taps.has(finger) and p.distance_to(_taps[finger].at) > 14.0: _taps[finger].moved = true
	if finger != _stick_finger: # the other thumb looks round
		if _taps.has(finger):
			if _taps[finger].moved and Game.yard: Game.view.look((p.x - _taps[finger].last) * LOOK.finger, 0.0, LOOK.soon)
			_taps[finger].last = p.x
		return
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
		if not _in_sight(r): continue
		for n in ["body"] + r.limbs:
			if r.gone.get(n, false) or (n != "body" and r.shut(n)) or Game.view.is_position_behind(r.part_at(n)): continue
			var spots := [r.part_at(n)]
			if n != "body" and not r.d.limbs[n].has("lift"): spots.append(r.joints[r.d.limbs[n].mid].global_position)
			for s in spots:
				var far: float = Game.view.unproject_position(s).distance_to(p)
				if far < least:
					least = far
					Game.foe = r
					Game.part = n
	if least < 95.0:
		Game.aimed = Game.time
		Sound.play("tap")


func _notification(what: int) -> void:
	if what in [NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_WINDOW_FOCUS_OUT]:
		_let_go()
		if Game.mode == "fight" and Game.hud == self: pause(true)
	elif what == NOTIFICATION_WM_GO_BACK_REQUEST:
		if Game.mode == "fight": pause(true)
		elif Game.mode == "talk": talk.skip.emit()
		else: get_tree().quit()


func _let_go() -> void:
	_keys_down = {}; _pressed_by = {}; _taps = {}
	_stick_finger = -1
	_touch_stick = Vector2.ZERO
	_pad_look = Vector2.ZERO
	for k in _pads: _pads[k].down = false
	if Game.boy:
		Game.boy.release("L")
		Game.boy.release("R")


# ---------- panels ----------
func close() -> void:
	if _panel: _panel.queue_free()
	_panel = null
	_hint.visible = _hint_now != ""
	_let_go()


func _open(build: Callable) -> void: ## build: makes the panel again whenever the screen turns
	close()
	_hint.visible = false # it would peep out from behind the panel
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
		if b.has_meta("first"): b.grab_focus(uses != "pad") # the ring shows once the player uses the arrow keys or a gamepad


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
	var flat := _room.y < 460.0 and _room.x > 600.0 and lines_.size() > 2 # a phone held sideways: the buttons go beside the text
	for t in lines_: v.add_child(Widgets.paragraph(t, 14 if flat else 15))
	var acts := HFlowContainer.new() # side by side where there is room, or a long list is taller than a phone held sideways
	acts.add_theme_constant_override("h_separation", 8)
	acts.add_theme_constant_override("v_separation", 8)
	for b: Control in buttons:
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		acts.add_child(b)
	if flat:
		v.custom_minimum_size.x = _room.x * 0.46
		v.add_theme_constant_override("separation", 7)
		acts.custom_minimum_size.x = _room.x * 0.36
		acts.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		var both := HBoxContainer.new()
		both.add_theme_constant_override("separation", 18)
		both.add_child(v)
		both.add_child(acts)
		p.add_child(both)
	else:
		v.add_child(acts)
		p.add_child(v)
	c.add_child(p)
	return c


func wait(what: String, then: Callable) -> void: ## says what is going on while the game is busy and can't draw, then does it
	_open(func() -> Control:
		var c := CenterContainer.new()
		c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		var back := ColorRect.new()
		back.color = Widgets.INK
		back.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		var all := Control.new()
		all.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		c.add_child(Widgets.text(what, 25, Widgets.SHOW, Color.WHITE, 0))
		all.add_child(back)
		all.add_child(c)
		return all)
	for i in 2: await RenderingServer.frame_post_draw # the first frame may already be under way
	then.call()


func full_screen() -> void:
	if Page.here(): return Page.please("full")
	var w := get_window()
	w.mode = Window.MODE_WINDOWED if is_full() else Window.MODE_FULLSCREEN
	Prefs.put("full", is_full())


func is_full() -> bool: return get_window().mode in [Window.MODE_FULLSCREEN, Window.MODE_EXCLUSIVE_FULLSCREEN]


func _mouse_speed() -> Control: ## slower, the number, faster
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	var number := Widgets.text("", 17, Widgets.PLAIN, Widgets.INK, 0)
	number.custom_minimum_size.x = 26
	number.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	number.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var less := Widgets.button("−")
	var more := Widgets.button("+")
	var show := func() -> void:
		number.text = str(Prefs.now.mouse)
		less.disabled = Prefs.now.mouse <= 1
		more.disabled = Prefs.now.mouse >= Prefs.MOUSE.most
	var by := func(n: int) -> void:
		Prefs.put("mouse", clampi(Prefs.now.mouse + n, 1, Prefs.MOUSE.most))
		show.call()
	_press(less, by.bind(-1))
	_press(more, by.bind(1))
	var name_ := Widgets.text("Mouse speed", 17, Widgets.PLAIN, Widgets.INK, 0)
	name_.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	for c: Control in [name_, less, number, more]: row.add_child(c)
	show.call()
	return row


func title() -> void:
	var again := Game.round_no > 1
	var yard := not Game.read_save(Game.SAVE_YARD).is_empty()
	_open(func() -> Control:
		var m := MarginContainer.new()
		m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		for s in [["left", edge.x], ["right", edge.x], ["top", edge.y], ["bottom", foot]]: m.add_theme_constant_override("margin_" + s[0], int(28 + s[1]))
		var v := VBoxContainer.new()
		var name_ := Widgets.text("Wrenchling", int(clampf(minf(_room.x * 0.128, _room.y * 0.12), 40, 96)), Widgets.SHOW, Color.WHITE, 22)
		v.add_child(name_)
		v.add_child(Widgets.text("Tear parts off robots. Wear them.", 18, Widgets.PLAIN, Color.WHITE, 8))
		var gap := Control.new()
		gap.size_flags_vertical = Control.SIZE_EXPAND_FILL
		v.add_child(gap)
		v.add_theme_constant_override("separation", 14)
		var go := _press(Widgets.button("Back to the scrapyard" if yard else "Enter the scrapyard", true), func() -> void: explore_pressed.emit(false), true)
		var over := Widgets.button("Start over")
		_press(over, func() -> void: # erases a saved game, so it asks once more
			if over.has_meta("sure"): return explore_pressed.emit(true)
			over.set_meta("sure", true)
			over.text = in_words("[Tap|Press] again to erase it"))
		var fights := _press(Widgets.button("Practice fights: workbench" if again else "Practice fights"), func() -> void: start_pressed.emit())
		var first := _press(Widgets.button("Practice from fight 1"), func() -> void:
			Game.new_game()
			for s in Game.worn: Game.boy.wear(s, Game.worn[s])
			Game.save()
			start_pressed.emit())
		for line in [[go] + ([over] if yard else []), [fights] + ([first] if again else [])]:
			var row := HFlowContainer.new()
			row.add_theme_constant_override("h_separation", 12)
			row.add_theme_constant_override("v_separation", 10)
			for b: Button in line: row.add_child(b)
			v.add_child(row)
		var about := HFlowContainer.new() # what the web page can do
		about.add_theme_constant_override("h_separation", 12)
		about.add_theme_constant_override("v_separation", 10)
		if Page.has("update"): about.add_child(_press(Widgets.button(in_words("New version: [tap|click] to update"), false, Widgets.YELLOW), func() -> void: Page.please("update")))
		if Page.has("install"): about.add_child(_press(Widgets.button(in_words("[Add to home screen|Install on this PC]")), func() -> void: Page.please("install")))
		if Page.note():
			var note := Widgets.text(Page.note(), 15, Widgets.PLAIN, Color.WHITE, 6)
			note.size_flags_vertical = Control.SIZE_SHRINK_CENTER
			about.add_child(note)
		if about.get_child_count(): v.add_child(about)
		else: about.free()
		m.add_child(v)
		return m)


func down(tip: String) -> void:
	_open(func() -> Control: return _middle("Knocked out", [tip], [_press(Widgets.button("Try again", true), func() -> void: retry_pressed.emit(), true), _press(Widgets.button("Workbench"), func() -> void: rest_pressed.emit())]))


func finished(lines_: Array) -> void: ## he found the way out of the scrapyard
	_open(func() -> Control: return _middle("End of chapter one" if Story.on else "Out of the scrapyard", ["Suzu's train is on its way to the rail hub. That is where the story goes on, in a later version." if Story.on else "You made it over the wall. The rail hub is next, in a later version."] + lines_, [_press(Widgets.button("Keep exploring", true), func() -> void: keep_pressed.emit(), true), _press(Widgets.button("Title screen"), func() -> void: title_pressed.emit())]))


func darkness(power: float, sees: bool, at: Vector3) -> void: ## at: him, the only thing there is light for
	_dark.visible = power > 0.01
	if not _dark.visible: return
	for p in [["power", power * (0.5 if sees else 1.0)], ["sees", sees], ["room", _room], ["at", Game.view.unproject_position(at)]]: _dark.material.set_shader_parameter(p[0], p[1])


func notes(at := 0) -> void: ## Suzu's notes, to read again
	var all: Array = Game.yard.story.notes()
	_open(func() -> Control: return _middle("Suzu's notes", ["%d of %d" % [at + 1, all.size()], Game.yard.story.d.notes[all[at]]],
		([] if all.size() < 2 else [_press(Widgets.button("Back one"), func() -> void: notes(posmod(at - 1, all.size()))), _press(Widgets.button("Next note"), func() -> void: notes((at + 1) % all.size()))])
		+ [_press(Widgets.button("Done", true), _menu, true)]))


func pause(on: bool) -> void:
	if on and Game.mode in ["fight", "won"]:
		_paused_mode = Game.mode
		Game.mode = "pause"
		_menu()
	elif not on and Game.mode == "pause":
		Game.mode = _paused_mode
		close()


func _menu() -> void: ## what the pause button brings
	var how: Array = {"touch": ["Drag on the left: move%s. Arm buttons: attack, or hold." % (", on the right: look round" if Game.yard else ""), "Blue button: dodge. Tap a limb, or its bar at the top: aim.", "Both arms when the yellow bar is full: finisher."],
		"keys": ["W A S D: move. Move the mouse: %saim. The wheel: next limb." % ("look round, and in a fight " if Game.yard else ""), "Left and right click: left and right arm, or hold.", "Space: dodge. E: tear a loose limb. F: a robotic head. Q: next robot.", "Both buttons, or R, when the yellow bar is full: finisher."],
		"pad": ["Left stick: move%s. X and Y: left and right arm, or hold." % (", right stick: look round" if Game.yard else ""), "A: dodge. B: tear. RB: aim. LB: a robotic head. D-pad right: next robot.", "X and Y together when the yellow bar is full: finisher."]}[uses]
	if Game.yard: how.push_front(Game.yard.text())
	for u in Setups.ready_with(Game.parts_on()): how.append("%s %s" % [u.name, u.tip])
	_open(func() -> Control: return _middle("Paused", how, [
		_press(Widgets.button("Keep going" if Game.yard else "Keep fighting", true), func() -> void: pause(false), true),
		_press(Widgets.button("Sound is on" if Sound.on else "Sound is off"), func() -> void:
			Sound.mute(Sound.on)
			Prefs.put("sound", Sound.on)
			layout()),
		_press(Widgets.button("Hide the frame rate" if Prefs.now.rate else "Show the frame rate"), func() -> void:
			Prefs.put("rate", not Prefs.now.rate)
			layout()),
		] + ([] if not Game.yard or Game.yard.story.notes().is_empty() or not Story.on else [_press(Widgets.button("Suzu's notes"), func() -> void: notes())]) + ([] if not (Page.has("full") if Page.here() else not phone) else [_press(Widgets.button("Leave full screen" if not Page.here() and is_full() else "Full screen"), func() -> void:
			full_screen()
			layout())]) + ([_press(Widgets.button("Back to the workbench"), func() -> void: back_pressed.emit())] if Game.trying else [] if Game.yard else [_press(Widgets.button("Skip this fight"), func() -> void: skip_pressed.emit())]) + ([] if not _boss_ahead() else [_press(Widgets.button("Skip to the boss"), func() -> void: boss_pressed.emit())]) + [
		_press(Widgets.button("Title screen"), func() -> void: title_pressed.emit())] + ([] if uses != "keys" else [_mouse_speed()])))


func _boss_ahead() -> bool:
	if Game.trying or Data.boss < 0: return false
	if Game.yard: return not Game.yard.cleared.has("boss") and not Game.yard.live.has("boss")
	return not Game.robots[0].d.get("giant", false)


func bench(message: String, ask := "") -> void:
	close()
	_panel = Bench.new(message, ask)
	_panel_holder.add_child(_panel)


func room() -> Vector2: return _room
func stage() -> Rect2: return _panel.stage() if _panel is Bench else Rect2(Vector2.ZERO, _room) ## where he stands at the workbench
func stage_width() -> float: return _panel.between() if _panel is Bench else _room.x
