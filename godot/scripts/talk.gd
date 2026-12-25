class_name Talk
extends Control
## What the screen shows while the story plays: speech bubbles, captions, Suzu's notes and the notes of the chime.
## It only shows. story.gd decides what comes next, and hud.gd passes on what the player presses.

signal next                      ## he has read it
signal skip                      ## he wants to go on playing

const SPEED := 60.0              ## letters a second
const DEAF := 0.3                ## seconds in which a press doesn't count yet, so that nothing is tapped away by accident
const SIZE := 19
const NOTE := Color("fff3cf")

var kind := ""                   ## say, tell or card. Nothing: no words at all
var chime := 0.0                 ## seconds that notes keep drifting past
var _who := ""
var _color := Widgets.PAPER
var _title := ""
var _lines: PackedStringArray = []
var _all := 0                    ## letters
var _shown := 0.0
var _age := 0.0
var _pitch := 0.0
var _at := Callable()            ## where the voice comes from, in the world
var _skip := Widgets.button("Skip")
var _can_skip := false
var _t := 0.0


func _init() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	visible = false
	_skip.mouse_filter = MOUSE_FILTER_IGNORE
	_skip.focus_mode = FOCUS_NONE
	add_child(_skip)


func open(can_skip: bool) -> void:
	visible = true
	_can_skip = can_skip
	_skip.visible = can_skip
	clear()


func shut() -> void:
	visible = false
	chime = 0.0
	clear()


func clear() -> void:
	kind = ""
	queue_redraw()


func say(who: String, color: Color, text: String, pitch: float, at: Callable) -> void:
	_who = who; _color = color; _pitch = pitch; _at = at
	_begin("say", text)


func tell(text: String) -> void: ## a caption, with nobody speaking
	_pitch = 0.0
	_begin("tell", text)


func card(title: String, text: String) -> void: ## a note on paper
	_title = title
	_pitch = 0.0
	_begin("card", text)
	_shown = _all


func _begin(what: String, text: String) -> void:
	kind = what
	_lines = Widgets.wrap(text, Widgets.PLAIN, _size(), _wide() - (44.0 if what == "card" else 46.0)).split("\n")
	_all = text.length()
	_shown = 0.0
	_age = 0.0
	queue_redraw()


func words() -> String: return " ".join(_lines) if kind else ""
func waits() -> bool: return kind != ""


func press() -> void: ## a tap anywhere: first all of the text, then on
	if kind == "" or _age < DEAF: return
	if _shown < _all:
		_shown = _all
		return
	Sound.play("tap")
	next.emit()


func on_skip(p: Vector2) -> bool: return _can_skip and Rect2(_skip.position, _skip.size).grow(10).has_point(p)


func update(dt: float) -> void:
	if not visible: return
	_t += dt
	_age += dt
	chime = maxf(0.0, chime - dt)
	var room := Game.hud.room()
	_skip.text = "Skip" + {"touch": "", "keys": " (Esc)", "pad": " (Start)"}[Game.hud.uses]
	_skip.size = Vector2(_skip.get_minimum_size().x, 46)
	_skip.position = Vector2(room.x - _skip.size.x - 12.0 - Game.hud.edge.x, 12.0 + Game.hud.edge.y)
	if kind and _shown < _all:
		var was := int(_shown / 4.0)
		_shown = minf(_all, _shown + SPEED * dt)
		if _pitch and int(_shown / 4.0) != was: Sound.play("talk", _pitch * randf_range(0.92, 1.08))
	queue_redraw()


# ---------- drawing ----------
func _size() -> int: return SIZE if Game.hud.room().y > 460.0 else 17
func _wide() -> float: return minf(Game.hud.room().x - 28.0, 540.0)


func _draw() -> void:
	if chime > 0.0: _music()
	match kind:
		"say": _bubble()
		"tell": _caption()
		"card": _paper()


func _box(pad := 18.0) -> Rect2: ## where the words are, above the thumbs
	var room := Game.hud.room()
	var h := _lines.size() * _line() + pad * 2.0 - 4.0
	var low := Game.hud.foot + (46.0 if room.y > room.x and room.y > 700.0 else 18.0)
	return Rect2((room.x - _wide()) / 2.0, room.y - low - h, _wide(), h)


func _line() -> float: return _size() * 1.42


func _write(at: Vector2, color: Color) -> void: ## as far as it has been said
	var left := int(_shown)
	for i in _lines.size():
		if left <= 0: return
		draw_string(Widgets.PLAIN, at + Vector2(0, _size() + i * _line()), _lines[i].substr(0, left), HORIZONTAL_ALIGNMENT_LEFT, -1, _size(), color)
		left -= _lines[i].length() + 1


func _more(r: Rect2, color: Color) -> void: ## there is more
	if _shown < _all or _age < DEAF: return
	var p := r.end - Vector2(24, 17 - sin(_t * 6.0) * 2.5)
	draw_colored_polygon(PackedVector2Array([p + Vector2(-7, -5), p + Vector2(7, -5), p + Vector2(0, 5)]), color)


func _bubble() -> void:
	var r := _box()
	var pop := 1.0 - 0.06 * maxf(0.0, 1.0 - _age / 0.12)
	draw_set_transform(r.get_center() * (1.0 - pop), 0.0, Vector2.ONE * pop)
	draw_style_box(Widgets.box(Widgets.PAPER, 4, 22, 0), r)
	var p: Variant = _at.call() if _at.is_valid() else null
	if p != null and not Game.view.is_position_behind(p): # the tail points to who is speaking
		var to := Game.view.unproject_position(p)
		if to.y < r.position.y - 20.0:
			var x := clampf(to.x, r.position.x + 60.0, r.end.x - 60.0)
			var tip := Vector2(x + clampf(to.x - x, -26.0, 26.0) + (to.x - x) * 0.05, r.position.y - minf(30.0, (r.position.y - to.y) * 0.5))
			var a := Vector2(x - 15, r.position.y + 5)
			var b := Vector2(x + 15, r.position.y + 5)
			draw_colored_polygon(PackedVector2Array([a, tip, b]), Widgets.PAPER)
			draw_polyline(PackedVector2Array([a + Vector2(-1, -3), tip, b + Vector2(1, -3)]), Widgets.INK, 4.0, true)
	var w := Widgets.SHOW.get_string_size(_who, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x + 24.0
	var tag := Rect2(r.position + Vector2(16, -17), Vector2(w, 30))
	draw_style_box(Widgets.box(_color, 3, 9, 0), tag)
	draw_string(Widgets.SHOW, tag.position + Vector2(12, 21), _who, HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Widgets.INK if _color.get_luminance() > 0.45 else Color.WHITE)
	_write(r.position + Vector2(18, 15), Widgets.INK)
	_more(r, Widgets.INK)
	draw_set_transform(Vector2.ZERO)


func _caption() -> void:
	var r := _box()
	draw_style_box(Widgets.box(Color(Widgets.INK, 0.9), 0, 14, 0), r)
	_write(r.position + Vector2(18, 13), Color.WHITE)
	_more(r, Widgets.YELLOW)


func _paper() -> void: ## one of Suzu's notes, folded small enough for a tin robot
	var room := Game.hud.room()
	draw_rect(Rect2(Vector2.ZERO, room), Color(Widgets.INK, 0.45))
	var h := _lines.size() * _line() + 112.0
	var r := Rect2((room.x - _wide()) / 2.0, (room.y - h) / 2.0, _wide(), h)
	var up := 1.0 - pow(1.0 - minf(1.0, _age / 0.25), 3.0)
	draw_set_transform(room / 2.0 + Vector2(0, (1.0 - up) * 60.0), deg_to_rad(-1.6 * up), Vector2.ONE)
	r.position -= room / 2.0
	draw_style_box(Widgets.box(Widgets.INK, 0, 5, 0), Rect2(r.position + Vector2(5, 7), r.size))
	draw_style_box(Widgets.box(NOTE, 3, 5, 0), r)
	for i in _lines.size() + 1: draw_line(r.position + Vector2(18, 58 + i * _line()), Vector2(r.end.x - 18, r.position.y + 58 + i * _line()), Color("bcd3df"), 1.5)
	draw_line(Vector2(r.position.x + 3, r.get_center().y), Vector2(r.end.x - 3, r.get_center().y), Color(Widgets.INK, 0.08), 5.0)
	draw_string(Widgets.SHOW, r.position + Vector2(20, 34), _title, HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Widgets.RED)
	_write(r.position + Vector2(22, 48), Widgets.INK)
	draw_string(Widgets.SHOW, Vector2(r.position.x, r.end.y - 20), "Suzu", HORIZONTAL_ALIGNMENT_RIGHT, r.size.x - 50.0, 19, Color("33509c"))
	_more(r, Widgets.INK)
	draw_set_transform(Vector2.ZERO)


func _music() -> void: ## the chime, for everyone who plays without sound
	var room := Game.hud.room()
	for i in 7:
		var u := fmod(_t * 0.16 + i / 7.0, 1.0)
		var p := Vector2(lerpf(-40.0, room.x + 40.0, u), Game.hud.edge.y + room.y * (0.08 + 0.03 * (i % 3)) + sin(u * 9.0 + i) * 14.0)
		var a := minf(1.0, chime) * sin(u * PI)
		for e in [[Color(Widgets.INK, a), 5.0], [Color(Widgets.YELLOW, a), 0.0]]:
			var more: float = e[1]
			draw_circle(p, 9.0 + more * 0.7, e[0], true, -1.0, true)
			draw_line(p + Vector2(7, 2), p + Vector2(7, -30), e[0], 4.0 + more, true)
			if i % 2: draw_line(p + Vector2(7, -29), p + Vector2(18, -18), e[0], 5.0 + more, true)
			else:
				draw_line(p + Vector2(7, -29), p + Vector2(30, -34), e[0], 6.0 + more, true)
				draw_line(p + Vector2(30, -34), p + Vector2(30, -5), e[0], 4.0 + more, true)
				draw_circle(p + Vector2(23, -3), 9.0 + more * 0.7, e[0], true, -1.0, true)
