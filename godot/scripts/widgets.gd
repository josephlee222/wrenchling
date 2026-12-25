class_name Widgets
## The drawn pieces of the screen: round buttons, bars and the ink-and-paper look they share.

const INK := Color("1c1a2b")
const PAPER := Color("fff7e6")
const RED := Color("e5323b")
const YELLOW := Color("ffc928")
const GREEN := Color("38d98a")
const SHOW := preload("res://fonts/DelaGothicOne-Regular.woff2")
const PLAIN := preload("res://fonts/MPLUSRounded1c-ExtraBold.woff2")


static func text(t: String, size: int, font: Font = PLAIN, color := Color.WHITE, outline := 6) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_override("font", font)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.add_theme_color_override("font_outline_color", INK)
	l.add_theme_constant_override("outline_size", outline)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l


static func wrap(t: String, font: Font, size: int, most: float) -> String: ## breaks a text into lines that fit
	var lines: PackedStringArray = [""]
	for word in t.split(" "):
		var longer := word if lines[-1] == "" else lines[-1] + " " + word
		if lines[-1] != "" and font.get_string_size(longer, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x > most: lines.append(word)
		else: lines[-1] = longer
	return "\n".join(lines)


static func diamond(c: Vector2, r: float) -> PackedVector2Array:
	return PackedVector2Array([c + Vector2(0, -r), c + Vector2(r, 0), c + Vector2(0, r), c + Vector2(-r, 0)])


static func box(fill: Color, border := 4, corner := 14, pad := 12) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = fill
	s.border_color = INK
	s.set_border_width_all(border)
	s.set_corner_radius_all(corner)
	s.set_content_margin_all(pad)
	s.anti_aliasing = true
	return s


static func button(t: String, big := false, fill: Variant = null) -> Button:
	var b := Button.new()
	b.text = t
	paint(b, fill if fill != null else RED if big else PAPER, 4 if big else 3, 14 if big else 12)
	b.add_theme_font_override("font", PLAIN)
	b.add_theme_font_size_override("font_size", 19 if big else 16)
	for k in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]: b.add_theme_color_override(k, Color.WHITE if big else INK)
	b.add_theme_color_override("font_disabled_color", Color("6b6472"))
	b.custom_minimum_size.y = 54 if big else 46
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	return b


static func paint(b: Button, fill: Color, border := 3, corner := 12, pad := 10) -> void: ## paper with an ink edge. It gets lighter under the mouse and goes down when pressed
	for k in ["normal", "hover", "pressed"]:
		var s := box(fill if k != "hover" else fill.lerp(Color.WHITE, 0.25) if fill.get_luminance() < 0.75 else fill.lerp(YELLOW, 0.3), border, corner, pad)
		s.shadow_color = INK
		s.shadow_size = 1
		s.shadow_offset = Vector2(0, 4 if k != "pressed" else 1)
		if k == "pressed": s.expand_margin_top = -2
		b.add_theme_stylebox_override(k, s)
	var focus := box(Color.TRANSPARENT, 4, corner + 2, pad)
	focus.draw_center = false
	focus.border_color = Color("17bfae")
	focus.set_expand_margin_all(4)
	b.add_theme_stylebox_override("focus", focus)
	b.add_theme_stylebox_override("disabled", box(Color("c9bfae"), 3, corner, pad))


static func flat(b: Button) -> void: ## for something he can't use yet: no shadow, and a softer edge
	for k in ["normal", "hover", "pressed"]:
		var s: StyleBoxFlat = b.get_theme_stylebox(k)
		s.shadow_size = 0
		s.shadow_color = Color.TRANSPARENT
		s.border_color = Color("8c8071")


static func outline(color: Color, wide: int, corner: int) -> StyleBoxFlat:
	var s := box(Color.TRANSPARENT, wide, corner, 0)
	s.border_color = color
	s.draw_center = false
	return s


static func paragraph(t: String, size: int, color := INK) -> Label:
	var l := text(t, size, PLAIN, color, 0)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size.x = 100
	return l


# ---------- for a _draw() ----------
static func write(c: CanvasItem, p: Vector2, t: String, size: int, color := INK) -> void:
	c.draw_string(PLAIN, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, size, color)


static var _pictures := {} ## a drawing does not keep its picture loaded, so this does


static func picture(c: CanvasItem, icon: String, r: Rect2, alpha := 1.0) -> void:
	if not _pictures.has(icon): _pictures[icon] = load("res://icons/%s.svg" % icon)
	c.draw_texture_rect(_pictures[icon], r, false, Color(1, 1, 1, alpha))


static func bar(c: CanvasItem, r: Rect2, cond: float) -> void: ## how worn a part is, 0 to 100
	c.draw_style_box(box(Color.WHITE, 2, 5, 0), r)
	var w := (r.size.x - 4.0) * cond / 100.0
	if w > 1.0: c.draw_style_box(box(RED if cond < 35.0 else Color("3fae5a"), 0, 3, 0), Rect2(r.position + Vector2(2, 2), Vector2(w, r.size.y - 4.0)))


static func bolts(c: CanvasItem, p: Vector2, all: int, on: int, size: float) -> void: ## what a part costs, or what he has
	for i in all:
		var shape := PackedVector2Array()
		for v: Vector2 in [Vector2(14, 2), Vector2(5, 14), Vector2(11, 14), Vector2(10, 22), Vector2(19, 10), Vector2(13, 10)]: shape.append(p + Vector2(i * size * 0.92, 0) + v * size / 24.0)
		c.draw_colored_polygon(shape, YELLOW if i < on else Color.WHITE)
		shape.append(shape[0])
		shape.append(shape[1])
		c.draw_polyline(shape, INK, size / 11.0, true)


static func pill(c: CanvasItem, right_top: Vector2, t: String, color: Color) -> void:
	var w := PLAIN.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x + 14.0
	c.draw_style_box(box(color, 0, 7, 0), Rect2(right_top - Vector2(w, 0), Vector2(w, 19)))
	write(c, right_top + Vector2(7 - w, 14), t, 12, Color.WHITE)


static func gem(c: CanvasItem, p: Vector2, r: float) -> void: ## marks a part with a bonus
	c.draw_colored_polygon(diamond(p, r + 2.5), INK)
	c.draw_colored_polygon(diamond(p, r - 0.5), Color("8ffff0"))


static func dot(c: CanvasItem, p: Vector2, on: bool, r := 5.0) -> void: ## one step of upgrades, bought or not
	c.draw_circle(p, r + 1.5, INK, true, -1.0, true)
	c.draw_circle(p, r, YELLOW if on else Color("8c8794"), true, -1.0, true)


class Bolts extends Control:
	var _all := 0
	var _on := 0
	var _size := 20.0

	func _init(all: int, on: int, size_px: float) -> void:
		_all = all; _on = on; _size = size_px
		custom_minimum_size = Vector2(all * size_px * 0.92 + 2, size_px)
		size_flags_vertical = SIZE_SHRINK_CENTER
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void: Widgets.bolts(self, Vector2.ZERO, _all, _on, _size)


class Mark extends Control: ## a green plus or a red minus
	var _good := false

	func _init(good: bool) -> void:
		_good = good
		custom_minimum_size = Vector2(18, 20)
		size_flags_vertical = SIZE_SHRINK_BEGIN
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var c := Vector2(9, 11)
		draw_circle(c, 9, Color("3fae5a") if _good else RED, true, -1.0, true)
		draw_line(c - Vector2(4.5, 0), c + Vector2(4.5, 0), Color.WHITE, 2.5)
		if _good: draw_line(c - Vector2(0, 4.5), c + Vector2(0, 4.5), Color.WHITE, 2.5)


class Gem extends Control:
	func _init() -> void:
		custom_minimum_size = Vector2(18, 20)
		size_flags_vertical = SIZE_SHRINK_BEGIN
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void: Widgets.gem(self, Vector2(9, 11), 6)


class Purse extends Control: ## how much scrap he has
	var _text := ""
	var _size := 15

	func _init(t: String, size_px: int) -> void:
		_text = t; _size = size_px
		size = Vector2(PLAIN.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, size_px).x + 24.0, size_px + 13.0)
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void:
		draw_style_box(Widgets.box(INK, 0, 9, 0), Rect2(Vector2.ZERO, size))
		Widgets.write(self, Vector2(12, size.y / 2.0 + _size * 0.36), _text, _size, YELLOW)


class Pad extends Control: ## a round button for a thumb
	var icon: Texture2D
	var fill := PAPER
	var down := false
	var glow := false
	var broken := false
	var ready_now := false       ## it would complete a set-up
	var charge := 0.0            ## the red ring round it, 0 to 1
	var note := ""               ## condition, along its lower edge
	var key := ""                ## the key that does the same, on a computer

	func _init(size_px: float, picture: String) -> void:
		custom_minimum_size = Vector2.ONE * size_px
		size = custom_minimum_size
		icon = load("res://icons/%s.svg" % picture)
		mouse_filter = MOUSE_FILTER_IGNORE

	func holds(p: Vector2) -> bool: return is_visible_in_tree() and p.distance_to(global_position + size / 2.0) < size.x / 2.0 + 9.0

	func _draw() -> void:
		var c := size / 2.0
		var r := size.x / 2.0
		var lift := Vector2(0, 3) if down else Vector2.ZERO
		if charge > 0.0: draw_arc(c + lift, r + 6.0, -PI / 2.0, -PI / 2.0 + TAU * charge, 48, RED, 7.0, true)
		if ready_now:
			draw_arc(c + lift, r + 6.0, 0, TAU, 48, INK, 11.0, true)
			draw_arc(c + lift, r + 6.0, 0, TAU, 48, YELLOW if fmod(Time.get_ticks_msec() / 1000.0, 0.26) < 0.13 else Color.WHITE, 6.0, true)
		draw_circle(c + Vector2(0, 4), r, INK, true, -1.0, true)
		draw_circle(c + lift, r, INK, true, -1.0, true)
		draw_circle(c + lift, r - 4.0, Color("8c8794") if broken else Color.WHITE if glow else fill.lightened(0.25) if down else fill, true, -1.0, true)
		var w := size.x * 0.56
		draw_texture_rect(icon, Rect2(c + lift - Vector2.ONE * w / 2.0, Vector2.ONE * w), false)
		for e in [[note, Vector2(0, size.y + 5)], [key, Vector2(0, 5)]]:
			if e[0]:
				draw_string_outline(PLAIN, e[1], e[0], HORIZONTAL_ALIGNMENT_CENTER, size.x, 14, 6, INK)
				draw_string(PLAIN, e[1], e[0], HORIZONTAL_ALIGNMENT_CENTER, size.x, 14, Color.WHITE)


class Meter extends Control: ## a slanted bar
	var value := 1.0
	var color := RED
	var blink := false

	func _init(w: float, h: float, c: Color) -> void:
		size = Vector2(w, h)
		color = c
		mouse_filter = MOUSE_FILTER_IGNORE

	func _slab(from: float, to: float, top: float, bottom: float, c: Color) -> void:
		var lean := 0.18 * size.y
		var at := func(x: float, y: float) -> Vector2: return Vector2(x + lean * (1.0 - 2.0 * y / size.y), y)
		draw_colored_polygon(PackedVector2Array([at.call(from, top), at.call(to, top), at.call(to, bottom), at.call(from, bottom)]), c)

	func _draw() -> void:
		_slab(0, size.x, 0, size.y, INK)
		_slab(3, size.x - 3, 3, size.y - 3, Color("5a4b5c"))
		if value > 0.005:
			var to := 3.0 + (size.x - 6.0) * value
			_slab(3, to, 3, size.y - 3, color.lightened(0.6) if blink else color)
			_slab(3, to, 3, size.y / 2.0, Color(1, 1, 1, 0.22))


class PartButton extends Control: ## one part of the robot: its condition, and a tap aims at it
	var part := ""
	var label := ""
	var color := Color("ff7f1f")
	var value := 1.0
	var aimed := false
	var weak := false            ## its weak spot, for eyes that can find one
	var loose := false
	var gone := false
	var lost := "Gone"           ## what it says then
	var shut := false            ## out of reach right now
	var blink := false

	func _init() -> void:
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var all := Rect2(Vector2.ZERO, size)
		if aimed: draw_style_box(Widgets.box(RED, 0, 12, 0), all.grow(5))
		draw_style_box(Widgets.box(Color("3c4152") if gone else Color("5a4b5c"), 3, 9, 0), all)
		if not gone:
			var w := (size.x - 6.0) * (1.0 if loose else value)
			var c := Color("fff0c0") if loose and blink else YELLOW if loose else color
			if shut: c = c.darkened(0.45)
			if w > 1.0:
				draw_rect(Rect2(3, 3, w, size.y - 6), c)
				draw_rect(Rect2(3, 3, w, size.y / 2.0 - 3), Color(1, 1, 1, 0.25))
			draw_style_box(_edge(), all)
		if weak and not gone:
			draw_style_box(_edge(GREEN, 4), all.grow(-3))
			draw_colored_polygon(Widgets.diamond(Vector2(size.x - 9, 9), 8), INK)
			draw_colored_polygon(Widgets.diamond(Vector2(size.x - 9, 9), 5), GREEN)
		var t := lost if gone else "Loose" if loose else label
		var y := size.y / 2.0 + 5.0
		draw_string_outline(PLAIN, Vector2(0, y), t, HORIZONTAL_ALIGNMENT_CENTER, size.x, 14, 6, INK)
		draw_string(PLAIN, Vector2(0, y), t, HORIZONTAL_ALIGNMENT_CENTER, size.x, 14, Color.WHITE)

	func _edge(color_ := INK, wide := 3) -> StyleBoxFlat:
		var s := Widgets.box(Color.TRANSPARENT, wide, 9, 0)
		s.border_color = color_
		s.draw_center = false
		return s


class Aim extends Control: ## the mark on the part he is going for
	var color := RED

	func _init() -> void:
		size = Vector2.ONE * 64
		pivot_offset = size / 2.0
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var c := size / 2.0
		draw_arc(c, 18.5, 0, TAU, 40, color, 4.0, true)
		for i in 4:
			var v := Vector2.RIGHT.rotated(i * PI / 2.0)
			draw_line(c + v * 15.0, c + v * 27.0, color, 4.0, true)


class Weak extends Control: ## the green mark on a robot's weak spot
	func _init() -> void:
		size = Vector2.ONE * 54
		pivot_offset = size / 2.0
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var c := size / 2.0
		for e in [[INK, 9.0], [GREEN, 5.0]]:
			var d := Widgets.diamond(c, 21)
			d.append(d[0])
			d.append(d[1])
			draw_polyline(d, e[0], e[1], true)
			for v: Vector2 in [Vector2.RIGHT, Vector2.DOWN]: draw_line(c - v * 8.0, c + v * 8.0, e[0], e[1], true)


class Call extends Control: ## somebody has something to tell him
	func _init() -> void:
		size = Vector2.ONE * 34
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var c := size / 2.0
		for e in [[INK, 17.0, 27.0], [YELLOW, 13.5, 21.5]]:
			draw_colored_polygon(PackedVector2Array([c + Vector2(-7, 9), c + Vector2(7, 9), c + Vector2(0, e[2])]), e[0])
			draw_circle(c, e[1], e[0], true, -1.0, true)
		draw_line(c + Vector2(0, -8), c + Vector2(0, 2), INK, 4.5, true)
		draw_circle(c + Vector2(0, 7.5), 2.7, INK, true, -1.0, true)


class Sensor extends Control: ## robotic eyes or ears that he wears: a small round sign that empties as they wear out
	var icon: Texture2D
	var fill := PAPER
	var value := 1.0
	var broken := false

	func _init() -> void:
		size = Vector2.ONE * 36
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var c := size / 2.0
		draw_circle(c, 18, INK, true, -1.0, true)
		draw_circle(c, 15, Color("8c8794") if broken else PAPER, true, -1.0, true)
		if not broken and value > 0.97: draw_circle(c, 15, fill, true, -1.0, true)
		elif not broken and value > 0.02: # filled up to the level of its condition
			var a := acos(clampf(1.0 - 2.0 * value, -1.0, 1.0))
			var p := PackedVector2Array()
			for i in 33: p.append(c + Vector2.DOWN.rotated(lerpf(-a, a, i / 32.0)) * 15.0)
			draw_colored_polygon(p, fill)
		draw_texture_rect(icon, Rect2(c - Vector2.ONE * 11.0, Vector2.ONE * 22.0), false)


class Stick extends Control: ## where the left thumb is
	var nub := Vector2.ZERO

	func _init() -> void:
		size = Vector2.ONE * 112
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var c := size / 2.0
		draw_circle(c, 54, Color(PAPER, 0.32))
		draw_arc(c, 54, 0, TAU, 64, Color(INK, 0.6), 4.0, true)
		draw_circle(c + nub * 42.0, 26, INK, true, -1.0, true)
		draw_circle(c + nub * 42.0, 22, PAPER, true, -1.0, true)


class SpeedLines extends Control: ## manga speed lines from the edges, for a big hit
	func _init() -> void:
		mouse_filter = MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var c := size / 2.0
		var far := size.length() * 0.6
		for i in 56:
			var w := i * TAU / 56.0 + randf() * 0.08
			var near := far * randf_range(0.5, 0.72)
			var wide := randf_range(0.006, 0.022)
			draw_colored_polygon(PackedVector2Array([c + Vector2.from_angle(w) * near, c + Vector2.from_angle(w - wide) * far, c + Vector2.from_angle(w + wide) * far]), Color(1, 1, 1, 0.85) if i % 3 else Color(INK, 0.85))
