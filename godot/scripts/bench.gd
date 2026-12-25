class_name Bench
extends Control
## The workbench screen: what he wears, the parts for one place on his body, their upgrades, repairs and the next fight.
## Two arrangements share the same pieces. On a phone, a sheet with cards or rows, and a tap on a part he wears opens its upgrades. On a big
## window ("desk"), a list on the right with everything at once: resting the mouse on a part shows what it does before you put it on.

const SHEET := 420.0             ## the least width of the list on a big window
const EDGE := 10.0               ## how far the sheet stays away from the edges of an upright phone
const GAP := 8.0                 ## between the parts on it
const SPOT := 95.0               ## how close to a place on his body a click has to be

var _told := ""
var _alert := false
var _tuning := ""                ## phone: the part whose upgrades are open
var _asking := ""                ## the part that would cost him a human one, until the player holds the button or keeps what he has
var _looking := ""               ## desk: the part the mouse or the focus rests on
var _room := Vector2.ZERO
var _desk := false
var _wide := false
var _tags := {}                  ## place -> Tag
var _sheet: PanelContainer
var _bubble: PanelContainer
var _purse: Control
var _last: Control               ## desk: repairs and the next fight, at the foot of the sheet
var _width := 0.0                ## of the sheet
var _pad := 14.0                 ## from the edge of the sheet to what is on it
var _details: VBoxContainer
var _near := ""                  ## the place on his body under the mouse


func _init(message: String, ask := "") -> void:
	_told = message
	_asking = ask
	var two: Array = Game.rival.keys()
	if two.size():
		Game.slot = _place_of(two[0])
		_tuning = two[0]
	elif not Game.hints.has("tuned") and message.length() < 70 and Game.scrap >= Data.tune_cost[0] and Game.parts_on().any(func(k: String) -> bool: return Data.tuning.has(k)):
		_told += " You have enough scrap to tune a part he has on."


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	rebuild()


# ---------- what the player does ----------
func choose(place: String) -> void: ## looks at another place on his body
	if Game.slot == place and _tuning == "" and _asking == "": return
	Game.slot = place
	_tuning = ""
	_asking = ""
	_looking = ""
	Sound.play("tap")
	rebuild()


func _step_place(way: int) -> void:
	var all: Array = Data.slots.keys()
	choose(all[posmod(all.find(Game.slot) + way, all.size())])


func pick(k: String, sure := false) -> void: ## puts a part on. Asks first if that costs him a human one
	var place := Game.slot
	if Game.worn[place] == k and not Game.idle.has(k):
		if _asking: return keep_own()
		if Data.tuning.has(k) and not _desk: _open_tuning(k)
		return
	if not Data.is_human(k) and not Game.owned[k]:
		_asking = ""
		Sound.play("tap")
		return _say(_how_to_get(k), true)
	var p := Game.plan(place, k)
	if p.no:
		_asking = ""
		Sound.play("tap")
		return _say(p.no, true)
	if p.lost.size() and not sure:
		_asking = k
		Sound.play("tap")
		return _say("This is for good. Hold the button if you are sure.", true)
	_asking = ""
	var before := Setups.ready_with(Game.parts_on())
	var note := Game.put_on(place, k)
	Sound.play("swing")
	if note: _tell(note, true)
	else:
		var together := Setups.ready_with(Game.parts_on()).filter(func(u: Dictionary) -> bool: return u not in before)
		_tell(together[0].tip if together.size() else "Ready when you are.")
	_done()


func keep_own() -> void: ## he would rather keep his human part
	_asking = ""
	Sound.play("tap")
	_say("Ready when you are.")


func _try() -> void: ## a short fight with the part, before he decides
	Game.try_on(Game.slot, _asking)
	Game.hud.next_pressed.emit()


func turn() -> void: ## switches the part he wears here off, or on again
	var k: String = Game.worn[Game.slot]
	if Data.is_human(k): return
	if Game.idle.has(k): return pick(k)
	Game.switch_off(Game.slot)
	_tuning = ""
	Sound.play("snap")
	_tell("The %s %s off. It uses no power, and works like a plain human %s." % [Data.full_name(k), "are" if Data.it_or_them(k) == "them" else "is", "one" if Data.it_or_them(k) == "it" else "pair"])
	_done()


func _open_tuning(k: String) -> void: ## phone: upgrades take the place of the cards. Nothing closes them
	_tuning = k
	Sound.play("tap")
	_say("Ready when you are." if k == "" else "Pick one of each two. You can undo it and get all your scrap back." if Game.scrap or Game.tune.get(k, []).size() else "Tuning costs scrap. Beat robots to get some.")


func _buy(k: String, i: int, id: String) -> void:
	var had: int = Game.tune.get(k, []).size()
	var no := Tuning.buy(k, i, id)
	if no:
		Sound.play("tap")
		return _say(no, true)
	Sound.play("fit")
	_show_off(k)
	var off := _settle(k)
	_tell(off if off else "Undone. You have your scrap back." if Game.tune.get(k, []).size() < had else "%s is on." % Data.tuning[k][i][id].name, off != "")
	_done()


func _keep(k: String, fresh: bool) -> void: ## which of two copies stays
	Tuning.keep(k, fresh)
	Sound.play("snap")
	_show_off(k)
	var off := _settle(k)
	_tell(off if off else "You kept the %s one." % Data.traits[Game.trait_of[k]].name, off != "")
	var left: Array = Game.rival.keys()
	if left.size():
		_tuning = left[0]
		Game.slot = _place_of(left[0])
	_done()


func _show_off(k: String) -> void:
	for s in Game.worn:
		if Game.worn[s] == k: Game.boy.fit[s] = 1.0
	Game.boy.glad_until = Game.time + 1.6


func _settle(k: String) -> String: ## an upgrade or a bonus changed how much power he uses: takes something off if it is too much now
	if Game.power_used() <= Game.power_max() or k not in Game.worn.values(): return ""
	return Game.put_on(Game.worn.find_key(k), k)


func _repair() -> void:
	if not Game.repair_cost() or not Game.scrap: return
	Game.repair_all()
	Sound.play("fit")
	_tell("Ready when you are.")
	_done()


func _done() -> void:
	Game.hud.pads()
	Game.save()
	rebuild()


func _tell(t: String, alert := false) -> void:
	_told = t
	_alert = alert


func _say(t: String, alert := false) -> void:
	_tell(t, alert)
	rebuild()


func key(e: InputEvent) -> bool: ## shortcuts for a keyboard and a gamepad. The rest is moving between the buttons, which Godot does
	if not e.is_pressed() or e.is_echo(): return false
	if e is InputEventKey:
		var n: int = e.physical_keycode - KEY_1
		if n >= 0 and n < Data.slots.size(): choose(Data.slots.keys()[n])
		elif e.physical_keycode == KEY_R: _repair()
		elif e.physical_keycode == KEY_X: turn()
		elif e.physical_keycode == KEY_ESCAPE and _asking: keep_own()
		elif e.physical_keycode == KEY_ESCAPE and _tuning and not _desk: _open_tuning("")
		elif e.physical_keycode in [KEY_ESCAPE, KEY_E] and Game.yard: Game.hud.next_pressed.emit() # out again with the key that opened it
		else: return false
		return true
	if e is InputEventJoypadButton:
		match e.button_index:
			JOY_BUTTON_LEFT_SHOULDER: _step_place(-1)
			JOY_BUTTON_RIGHT_SHOULDER: _step_place(1)
			JOY_BUTTON_Y: _repair()
			JOY_BUTTON_X: turn()
			JOY_BUTTON_B:
				if _asking:
					keep_own()
					return true
				if not _tuning or _desk: return false
				_open_tuning("")
			_: return false
		return true
	return false


func _gui_input(e: InputEvent) -> void: ## his body can be clicked too
	if e is InputEventMouseMotion:
		var now := _spot_at(e.position)
		if now == _near: return
		_near = now
		mouse_default_cursor_shape = CURSOR_POINTING_HAND if now else CURSOR_ARROW
		for s in _tags: _tags[s].set_near(s == now)
	elif e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		var s := _spot_at(e.position)
		if s: choose(s)


func _spot_at(p: Vector2) -> String:
	var least := SPOT
	var found := ""
	for s in Data.slots:
		var far := Game.view.unproject_position(Game.boy.spot_of(s)).distance_to(p)
		if far < least:
			least = far
			found = s
	return found


# ---------- words ----------
func _place_of(k: String) -> String: ## where he wears it, or where it would go
	var on: Variant = Game.worn.find_key(k)
	return on if on else Data.home[k]


func _how_to_get(k: String) -> String:
	for r in Data.robots.values():
		for l in r.limbs.values():
			if l.get("drop") == k: return "Tear %s off the %s to get %s." % ["the head" if l.get("head", false) else "a leg" if l.get("leg", false) else "an arm", r.name, "these" if Data.it_or_them(k) == "them" else "this"]
	if Game.yard and Data.parts[k].has("where"): return Data.parts[k].where + "."
	for i in Data.fights.size():
		if Data.fights[i].get("find") == k: return "Win fight %d to find %s." % [i + 1, "these" if Data.it_or_them(k) == "them" else "this"]
	return "You have not found this yet."


func _name_of(k: String, place: String) -> String:
	var p: Dictionary = Data.parts[k]
	return Data.rules.built_in.name if _built_in(k, place) else Data.sided(p.label, place) if p.has("label") else p.name


func _built_in(k: String, place: String) -> bool: return Data.is_human(k) and Game.built_in(place) ## not his own any more, but what his head came with


func _note(k: String, place: String) -> Array: ## what else changes if he puts it on, and the same in few words for a card
	var p := Game.plan(place, k)
	if p.no: return ["In use: %s" % Data.slots[Game.worn.find_key(k)].name.to_lower(), "In use"] if Game.worn.find_key(k) else ["", ""]
	if p.swap: return ["Swaps with %s" % Data.slots[p.swap].name.to_lower(), "Swaps sides"]
	if p.off.is_empty(): return ["", ""]
	return ["Switches off %s" % " and ".join(p.off), "Turns off %s" % (p.off[0].split(" ")[0] if p.off.size() == 1 else "%d parts" % p.off.size())]


func _part(k: String, place: String) -> Dictionary: ## everything a tag, a card or a row shows about a part
	var p := Game.tuned(k)
	var starter: bool = p.get("starter", false)
	var mine: bool = starter or Game.owned[k]
	var on: bool = Game.worn[place] == k
	var bonus: Dictionary = Data.traits.get(Game.trait_of.get(k, ""), {}) if mine else {}
	var note: Array = _note(k, place) if mine and not on else ["", ""]
	return {
		"name": _name_of(k, place), "icon": Data.sided(p.icon, place) if mine else "lock", "color": Color(Data.parts[Game.worn.head].color if _built_in(k, place) else p.get("pick", p.color)), "mine": mine, "on": on, "starter": starter,
		"fresh": k in Game.fresh, "power": int(p.power), "cond": -1.0 if starter or not mine else Game.cond[k], "bonus": bonus.get("name", ""),
		"steps": Game.tune.get(k, []).size() if Data.tuning.has(k) else -1, "broken": mine and not starter and Game.cond[k] <= 0.0, "off": on and Game.idle.has(k),
		"from": "" if mine else _source(k), "note": note[0], "short": note[1]}


func _source(k: String) -> String:
	var from := Data.droppers(k)
	if from.size(): return "From the %s" % " or ".join(from)
	if Game.yard and Data.parts[k].has("where"): return "Buried in the yard"
	for i in Data.fights.size():
		if Data.fights[i].get("find") == k: return "After fight %d" % (i + 1)
	return "Not found yet"


# ---------- putting the screen together ----------
func rebuild() -> void:
	var focus := get_viewport().gui_get_focus_owner()
	var was: String = "hold" if _asking else focus.get_meta("id", "") if focus and is_ancestor_of(focus) else "start"
	for c in get_children(): c.queue_free()
	_room = Game.hud.room()
	_wide = _room.x > _room.y
	_desk = not Game.hud.phone and _room.x >= 960.0 and _room.y >= 600.0
	_width = clampf(_room.x * 0.38, SHEET, 520.0) if _desk else minf(_room.x * 0.52, 540.0) if _wide else _room.x - 2.0 * EDGE
	_pad = 20.0 if _desk else 14.0
	_last = null
	if not was.begins_with("step"): _looking = ""
	_tags = {}
	add_child(Wires.new(self))
	_header()
	for i in Data.slots.size():
		var s: String = Data.slots.keys()[i]
		var look := _part(Game.worn[s], s)
		look.fresh = s != Game.slot and Game.fresh.any(func(k: String) -> bool: return Data.lists[s].has(k))
		var t := Tag.new(Data.slots[s].name, look, s == Game.slot, _desk, str(i + 1) if _desk and Game.hud.uses == "keys" else "")
		_tags[s] = _button(t, "place " + s, choose.bind(s))
		add_child(t)
	_sheet = PanelContainer.new()
	_sheet.add_theme_stylebox_override("panel", Widgets.box(Widgets.PAPER, 4, 20, int(_pad)))
	add_child(_sheet)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8 if _desk else 6 if _wide else 10)
	_sheet.add_child(v)
	if _desk: _fill_desk(v)
	else: _fill_phone(v)
	_sheet.minimum_size_changed.connect(_place, CONNECT_DEFERRED)
	_place()
	if Game.hud.uses != "touch": _focus.call_deferred(was)


func _button(b: Button, id: String, what: Callable) -> Button:
	b.set_meta("id", id)
	b.pressed.connect(what)
	return b


func buttons() -> Array: ## those on the screen now. The ones from before a redraw are still there for the rest of the frame
	var out: Array = []
	for c in get_children():
		if c.is_queued_for_deletion(): continue
		if c is Button: out.append(c)
		out.append_array(c.find_children("*", "Button", true, false))
	return out


func _focus(id: String) -> void: ## the same button as before, so that a keyboard or a gamepad can go on from there
	var all := buttons()
	for wanted in [id, "part " + Game.worn[Game.slot], "start"]:
		for b: Button in all:
			if b.get_meta("id", "") == wanted and not b.disabled: return b.grab_focus(Game.hud.uses != "pad" and not Input.is_anything_pressed())


func _header() -> void:
	var small := _wide and not _desk
	var t := Widgets.text("Workbench", 30 if _desk else 21 if small else 26, Widgets.SHOW, Color.WHITE, 12)
	t.rotation_degrees = -2
	t.position = Vector2(20 if _desk else 14 + Game.hud.edge.x, (16.0 if _desk else 8.0) + Game.hud.edge.y)
	add_child(t)
	_bubble = PanelContainer.new()
	_bubble.add_theme_stylebox_override("panel", Widgets.box(Widgets.YELLOW if _alert else Widgets.PAPER, 3, 12, 8))
	_bubble.mouse_filter = MOUSE_FILTER_IGNORE
	_bubble.add_child(Widgets.text("", 16 if _desk else 14, Widgets.PLAIN, Widgets.INK, 0))
	add_child(_bubble)
	_purse = Widgets.Purse.new("%d scrap" % Game.scrap, 17 if _desk else 15)
	add_child(_purse)


func _place() -> void: ## where everything goes, once the sheet knows how big it is
	var e: Vector2 = Game.hud.edge
	_sheet.custom_minimum_size = Vector2(_width, _room.y - 16.0 if _desk else _room.y if _wide else 0.0)
	_sheet.reset_size()
	_sheet.position = Vector2(_room.x - _width - 8.0, 8) if _desk else Vector2(_room.x - _width, 0) if _wide else Vector2(EDGE, _room.y - _sheet.size.y - EDGE - Game.hud.foot)
	if _last:
		_last.size = Vector2(_width - 2.0 * _pad, 0) # as tall as its words need, and as far from the bottom as from the sides
		_last.position = _sheet.position + Vector2(_pad, _sheet.custom_minimum_size.y - _pad - _last.size.y)
	var free := _free()
	_purse.position = Vector2(free.end.x - _purse.size.x - (18.0 if _desk else 12.0), (20.0 if _desk else 10.0) + e.y)
	var most := minf(free.size.x - 24.0 - e.x, 560.0)
	var text: Label = _bubble.get_child(0)
	text.text = Widgets.wrap(Game.hud.in_words(_told), Widgets.PLAIN, 16 if _desk else 14, most - 18.0)
	_bubble.reset_size()
	_bubble.position = Vector2(18.0 if _desk else 12.0 + e.x, (66.0 if _desk else 38.0 if _wide else 46.0) + e.y)
	var stage_ := stage()
	var size_ := Vector2(156, 66) if _desk else Vector2(104, 44) if _wide else Vector2(108, 56)
	for side in ["left", "right"]:
		var all: Array = Data.slots.keys().filter(func(s: String) -> bool: return Data.slots[s].side == side)
		var gap := stage_.size.y / all.size()
		for i in all.size():
			var t: Tag = _tags[all[i]]
			t.size = size_
			var x := 18.0 if _desk else 12.0 + e.x
			t.position = Vector2(x if side == "left" else free.end.x - x - size_.x, stage_.position.y + gap * (i + 0.5) - size_.y / 2.0)


func _free() -> Rect2: ## the part of the screen that the sheet leaves free
	if _desk: return Rect2(0, 0, _sheet.position.x, _room.y)
	return Rect2(0, 0, _sheet.position.x, _room.y) if _wide else Rect2(0, 0, _room.x, clampf(_sheet.position.y, _room.y * 0.4, _room.y))


func stage() -> Rect2: ## where he stands
	var free := _free()
	var top := _bubble.position.y + _bubble.size.y + 8.0
	return Rect2(0, top, free.size.x, maxf(120.0, free.size.y - top - (20.0 if _desk else 10.0)))


func between() -> float: ## the width that the tags leave for him
	return maxf(120.0, stage().size.x - 2.0 * (174.0 if _desk else 116.0))


func _title_row(t: String) -> Control:
	var row := HBoxContainer.new()
	var name_ := Widgets.text(t, 23 if _desk else 20, Widgets.SHOW, Widgets.INK, 0)
	name_.size_flags_horizontal = SIZE_EXPAND_FILL
	row.add_child(name_)
	row.add_child(Widgets.text("Power", 16 if _desk else 15, Widgets.PLAIN, Widgets.INK, 0))
	var all := Game.power_max()
	row.add_child(Widgets.Bolts.new(maxi(all, Game.power_used()), Game.power_used(), 24 if _desk else 21))
	return row


# ---------- a big window ----------
func _fill_desk(v: VBoxContainer) -> void:
	var place := Game.slot
	v.add_child(_title_row(Data.slots[place].name))
	var tall: float = {2: 66.0, 3: 60.0, 4: 48.0}.get(Game.choices(place).size(), 38.0)
	for k: String in Game.choices(place):
		var row := Row.new(_part(k, place), tall)
		v.add_child(_button(row, "part " + k, pick.bind(k)))
		for s in ["mouse_entered", "focus_entered"]: row.connect(s, _look_at.bind(k))
		row.mouse_exited.connect(_look_away.bind(k))
		row.focus_exited.connect(_leave.bind(k), CONNECT_DEFERRED) # by then it is known where the focus went
	_details = VBoxContainer.new()
	_details.add_theme_constant_override("separation", 6)
	v.add_child(_details)
	_fill_details()
	_last = _last_row(18, 57)
	add_child(_last)


func _look_at(k: String) -> void:
	if _looking == k or _asking: return
	_looking = k
	_fill_details()


func _leave(k: String) -> void: ## a keyboard or a gamepad can go on from a part to its upgrades
	var now := get_viewport().gui_get_focus_owner() if is_inside_tree() else null
	if not now or not _details.is_ancestor_of(now): _look_away(k)


func _look_away(k: String) -> void:
	if _looking != k: return
	_looking = ""
	_fill_details()


func _fill_details() -> void: ## about the part under the mouse, or else about the one he wears
	for c in _details.get_children():
		_details.remove_child(c)
		c.queue_free()
	if _asking: return _add_all(_details, _question())
	var k: String = _looking if _looking else Game.worn[Game.slot]
	var about := _pros(k, 15)
	about.custom_minimum_size.y = 84
	_details.add_child(about)
	if Game.rival.has(k): return _add_all(_details, _two_copies(k))
	if not Data.tuning.has(k): # room to spare, so it says what his parts can do together
		_details.add_child(_words("These can't be tuned. A robotic pair can." if _built_in(k, Game.slot) else "Human parts can't be tuned, and once one is replaced it never comes back.", 14, 0, Color("5d5668")))
		for u in Setups.ready_with(Game.parts_on()):
			_details.add_child(Widgets.text(u.name.trim_suffix("!"), 17, Widgets.SHOW, Widgets.INK, 0))
			_details.add_child(_words(u.tip, 14))
		return
	var head := HBoxContainer.new()
	var t := Widgets.text("Upgrades", 17, Widgets.SHOW, Widgets.INK, 0)
	t.size_flags_horizontal = SIZE_EXPAND_FILL
	head.add_child(t)
	if k == Game.worn[Game.slot]: head.add_child(_switch(k, 13, 28))
	else: head.add_child(Widgets.text("Pick one of each two" if Game.owned[k] else _how_to_get(k), 13, Widgets.PLAIN, Color("5d5668"), 0))
	_details.add_child(head)
	_add_all(_details, _steps(k))


# ---------- a phone ----------
func _fill_phone(v: VBoxContainer) -> void:
	var place := Game.slot
	if _wide: v.alignment = BoxContainer.ALIGNMENT_CENTER
	if _tuning:
		v.add_child(_title_row("%s %s" % [Data.parts[_tuning].name, Data.slots[Data.home[_tuning]].noun]))
		if Game.rival.has(_tuning): _add_all(v, _two_copies(_tuning))
		else: _add_all(v, _bonus_line(_tuning) + _steps(_tuning))
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		var back := _slim(Widgets.button("Back"), 16, 54 if _wide else 58)
		back.size_flags_stretch_ratio = 0.5
		row.add_child(_button(back, "back", _open_tuning.bind("")))
		if _tuning in Game.worn.values(): row.add_child(_switch(_tuning, 14, 54 if _wide else 58))
		row.add_child(_next_button(54 if _wide else 58))
		return v.add_child(row)
	v.add_child(_title_row(Data.slots[place].name))
	if _wide:
		var cards := HBoxContainer.new()
		cards.add_theme_constant_override("separation", 7)
		for k: String in Game.choices(place): cards.add_child(_button(Card.new(_part(k, place), 130.0), "part " + k, pick.bind(k)))
		v.add_child(cards)
	else: v.add_child(_upright(place))
	if _asking: return _add_all(v, _question())
	var about: Control = _pros(Game.worn[place], 14)
	about.custom_minimum_size.y = 66
	v.add_child(about)
	v.add_child(_last_row(16, 54 if _wide else 58))


func _upright(place: String) -> Control: ## the parts for this place, on a phone held upright. Always as tall, so that nothing moves away under a thumb
	var all := Game.choices(place)
	var tall := 176.0 if _room.y - Game.hud.edge.y - Game.hud.foot > 790.0 else 164.0
	var many := all.size() > 3   # up to three get a row each, as wide as the sheet. More stand side by side
	var grid := GridContainer.new()
	grid.columns = 1 if not many else 2 if all.size() == 4 else 3
	var lines := ceilf(all.size() / float(grid.columns))
	for way in ["h", "v"]: grid.add_theme_constant_override(way + "_separation", int(GAP))
	for k: String in all:
		var p := _part(k, place)
		p.note = p.short
		if p.off: p.hint = "Off. Tap to switch on"
		elif p.on and p.steps >= 0 and not p.broken: p.hint = "Tap to tune"
		var h := minf(92.0, (tall - GAP * (lines - 1.0)) / lines)
		var b: Button = Tile.new(p, h) if many else Row.new(p, h)
		b.size_flags_horizontal = SIZE_EXPAND_FILL
		grid.add_child(_button(b, "part " + k, pick.bind(k)))
	return grid


# ---------- pieces that both share ----------
func _add_all(to: Control, what: Array) -> void:
	for c in what: to.add_child(c)


func _pros(k: String, size_: int) -> VBoxContainer:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 4)
	var p := Game.tuned(k)
	if _built_in(k, Game.slot):
		p = p.duplicate()
		p.merge(Data.rules.built_in[Game.slot], true)
		p.pro = p.pro % Data.parts[Game.worn.head].name
	var con: String = Data.sided(p.con, Game.slot)
	if Data.parts[k].power != p.power: con = con.replace("takes %d power" % int(Data.parts[k].power), "takes %d power" % int(p.power))
	v.add_child(_point(Game.hud.in_words(Data.sided(p.pro, Game.slot), Game.slot), true, size_))
	v.add_child(_point(con, false, size_))
	if _desk: _add_all(v, _bonus_line(k))
	return v


func _point(t: String, good: bool, size_: int) -> Control: ## a plus or a minus, and what it is about
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	row.add_child(Widgets.Mark.new(good))
	row.add_child(_words(t, size_, 26))
	return row


func _words(t: String, size_: int, less := 0.0, color := Widgets.INK) -> Label: ## text as wide as the sheet, less what stands beside it
	return Widgets.text(Widgets.wrap(t, Widgets.PLAIN, size_, _width - 2.0 * _pad - 4.0 - less), size_, Widgets.PLAIN, color, 0)


func _question() -> Array: ## what he gives up for good. A tap is not enough to say yes: the button has to be held
	var p := Game.plan(Game.slot, _asking)
	var lost: Array = p.lost.map(func(s: String) -> String: return Data.slots[s].name.to_lower())
	var own := "his own %s" % (lost[0] if lost.size() == 1 else "%s and %s" % [", ".join(lost.slice(0, -1)), lost[-1]])
	var text: String = Data.rules.gone[Game.slot]
	if p.off.size(): text += " This also switches off: %s." % " and ".join(p.off)
	var title := "Gone for good: %s" % own
	var size_ := 17
	while size_ > 12 and Widgets.SHOW.get_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, -1, size_).x > _width - 2.0 * _pad - 4.0: size_ -= 1
	var out: Array = [Widgets.text(title, size_, Widgets.SHOW, Color("b3202a"), 0), _words(text, 14)]
	var row := _pair()
	var no := _button(_slim(Widgets.button("Keep %s" % ("them" if lost.size() > 1 or Data.slots[Game.slot].get("many", false) or Data.slots[Game.slot].get("pair", false) else "it")), 15, 54), "keep", keep_own)
	var tries := _button(_slim(Widgets.button("Try it first"), 15, 54), "try", _try)
	var yes := Hold.new("Hold to replace", Data.rules.hold)
	yes.set_meta("id", "hold")
	yes.held.connect(pick.bind(_asking, true))
	no.size_flags_stretch_ratio = 0.62
	tries.size_flags_stretch_ratio = 0.8
	for b: Button in [no, tries, _slim(yes, 15, 54)]: row.add_child(b)
	return out + [row]


func _switch(k: String, size_: int, tall: float) -> Button: ## a part that is off uses no power
	var key_ := "" if not _desk else " (X)" if Game.hud.uses != "touch" else ""
	var b := _slim(Widgets.button(("Switch on" if Game.idle.has(k) else "Switch off") + key_), size_, tall)
	b.size_flags_stretch_ratio = 0.7
	for s in ["normal", "hover", "pressed"]: if tall < 40.0: b.get_theme_stylebox(s).set_content_margin_all(4)
	if tall < 40.0: b.size_flags_horizontal = SIZE_SHRINK_END
	return _button(b, "switch", turn)


func _bonus_line(k: String) -> Array:
	if not Game.trait_of.has(k): return []
	var t: Dictionary = Data.traits[Game.trait_of[k]]
	var row := HBoxContainer.new()
	row.add_child(Widgets.Gem.new())
	row.add_theme_constant_override("separation", 8)
	row.add_child(_words("%s: %s" % [t.name, t.text.left(1).to_lower() + t.text.substr(1)], 14, 26))
	return [row]


func _pair() -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	return row


func _steps(k: String) -> Array: ## two steps of upgrades, and a choice between two in each
	var out: Array = []
	var now: Array = Game.tune.get(k, [])
	var mine: bool = Game.owned[k]
	var tall := 78.0 if _desk or _wide else 92.0
	for i in Data.tuning[k].size():
		var row := _pair()
		for id: String in Data.tuning[k][i]:
			var u: Dictionary = Data.tuning[k][i][id]
			var on: bool = i < now.size() and now[i] == id
			var cost := int(Data.tune_cost[i])
			var foot: String = Game.hud.in_words("On. [Tap|Click] to undo") if on else "Swap for free" if i < now.size() else "After the first" if i > now.size() else "%d scrap" % cost
			var c := Choice.new(u.name, u.text, foot if mine else "%d scrap" % cost, on, _color(k), tall, i > now.size() or not mine, i == now.size() and Game.scrap < cost)
			row.add_child(_button(c, "step %d %s" % [i, id], _buy.bind(k, i, id) if mine else func() -> void: _say(_how_to_get(k), true)))
		out.append(row)
	return out


func _two_copies(k: String) -> Array: ## he tore off a second one with another bonus, and has to choose
	var s: Dictionary = Data.slots[Data.home[k]]
	var p: Dictionary = Data.parts[k]
	var many: bool = s.get("pair", false) or s.get("many", false)
	var row := _pair()
	for e in [[Game.trait_of[k], false, "The one you had"], [Game.rival[k], true, "Just torn off"]]:
		var t: Dictionary = Data.traits[e[0]]
		row.add_child(_button(Choice.new(t.name, t.text, e[2], false, _color(k), 84.0), "keep %s" % e[1], _keep.bind(k, e[1])))
	return [_words("You have two %s%s %s. Keep one. The other becomes %d scrap, and your tuning stays." % ["sets of " if many else "", p.name, s.noun if many else s.noun + "s", p.spare], 14), row]


func _color(k: String) -> Color:
	return Color(Data.parts[k].get("pick", Data.parts[k].color))


func _slim(b: Button, size_: int, tall: float) -> Button: ## for a row of buttons that share the width
	b.add_theme_font_size_override("font_size", size_)
	b.custom_minimum_size.y = tall
	b.size_flags_horizontal = SIZE_EXPAND_FILL
	return b


func _last_row(size_: int, tall: float) -> Control: ## repairs, and on to the next fight
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	var need := Game.repair_cost()
	var fix := _slim(Widgets.button("All repaired" if not need else "Repair all\n%d scrap" % mini(need, Game.scrap) if Game.scrap else "Repair all\nneeds scrap"), size_ - 2, tall)
	fix.disabled = not need or not Game.scrap
	fix.size_flags_stretch_ratio = 0.62
	row.add_child(_button(fix, "repair", _repair))
	row.add_child(_next_button(tall, size_))
	if _desk: # two lines of large words, so less paper above and under them
		for b: Button in [fix, row.get_child(1)]:
			for k in ["normal", "hover", "pressed", "disabled", "focus"]:
				for side in [SIDE_TOP, SIDE_BOTTOM]: b.get_theme_stylebox(k).set_content_margin(side, 6)
	return row


func _next_button(tall: float, size_ := 16) -> Button:
	if Game.yard:
		var need := Game.yard.needs_part()
		return _start_button("Back to the yard", "Put on the %s" % Data.full_name(need) if need else "Beaten robots stay beaten", tall, size_)
	var foes: Array = Game.next_fight().robots.map(func(t: String) -> String: return Data.robots[t].name)
	var who: String = foes[0] if foes.size() == 1 else "%s and %s" % [", ".join(foes.slice(0, -1)), foes[-1]]
	var boss: bool = foes.size() == 1 and Data.robots[Game.next_fight().robots[0]].get("giant", false)
	return _start_button("Fight the boss" if boss else "Start fight %d" % Game.round_no, who, tall, size_)


func _start_button(big: String, small: String, tall: float, size_: int) -> Button:
	var t := "%s\n%s" % [big, small]
	var free := (_width - 2.0 * _pad - 10.0) * (0.55 if _tuning and not _desk else 1.0 / 1.62) - 22.0
	while size_ > 11 and Widgets.PLAIN.get_multiline_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, size_).x > free: size_ -= 1
	return _button(_slim(Widgets.button(t, true), size_, tall), "start", func() -> void: Game.hud.next_pressed.emit())


# ---------- drawn pieces ----------
class Hold extends Button: ## a button for something that can't be undone: it has to be held until it is full
	signal held
	var _need := 1.0
	var _so_far := 0.0
	var _down := false

	func _init(t: String, seconds: float) -> void:
		_need = seconds
		text = t
		Widgets.paint(self, Widgets.RED, 4, 14)
		add_theme_font_override("font", Widgets.PLAIN)
		for k in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]: add_theme_color_override(k, Color.WHITE)
		mouse_default_cursor_shape = CURSOR_POINTING_HAND
		button_down.connect(func() -> void:
			_down = true
			Sound.play("charge"))
		button_up.connect(func() -> void: _down = false)

	func _process(dt: float) -> void:
		var was := _so_far
		_so_far = clampf(_so_far + (dt if _down else -dt * 3.0), 0.0, _need)
		if was != _so_far: queue_redraw()
		if _so_far < _need or not _down: return
		_down = false
		held.emit()

	func _draw() -> void:
		if _so_far <= 0.0: return
		var bar := Rect2(7, size.y - 14, size.x - 14, 8)
		draw_style_box(Widgets.box(Widgets.INK, 0, 4, 0), bar)
		draw_style_box(Widgets.box(Widgets.YELLOW, 0, 4, 0), Rect2(bar.position, Vector2(maxf(8.0, bar.size.x * _so_far / _need), 8)))


class Tag extends Button: ## a place on his body, and what he wears there
	var _place := ""
	var _look: Dictionary
	var _on := false
	var _big := false
	var _key := ""
	var _hot := false

	func _init(place: String, look: Dictionary, on: bool, big: bool, key_name: String) -> void:
		_place = place; _look = look; _on = on; _big = big; _key = key_name
		Widgets.paint(self, look.color if on else Widgets.PAPER, 3, 12, 4)
		mouse_default_cursor_shape = CURSOR_POINTING_HAND

	func set_near(yes: bool) -> void: ## the mouse is on that place of his body
		_hot = yes
		queue_redraw()

	func _draw() -> void:
		var all := Rect2(Vector2.ZERO, size)
		if _on or _hot:
			draw_style_box(Widgets.outline(Widgets.INK, 3, 17), all.grow(7))
			draw_style_box(Widgets.outline(Widgets.YELLOW if _on else Color.WHITE, 4, 14), all.grow(4))
		var tight := size.y < 50.0
		var x := 9.0
		var small := 13 if _big else 12
		if not tight: Widgets.write(self, Vector2(x, (18 if _big else 16) + (0.0 if _look.cond >= 0.0 else 4.0)), _place, small, Widgets.INK if _on else Color("5d5668"))
		var y := 31.0 if _big else 27.0 if not tight else 17.0
		var down := 0.0 if _look.cond >= 0.0 else 5.0 # without a bar under it, the name moves to the middle
		y += down
		var s := 24.0 if _big else 21.0
		Widgets.picture(self, _look.icon, Rect2(x - 1, y - s / 2.0 + (2 if not _big else 2), s, s))
		Widgets.write(self, Vector2(x + s + 4, y + (8 if _big else 7)), _look.name, 17 if _big else 15)
		if _look.cond >= 0.0: Widgets.bar(self, Rect2(x, size.y - 14 if _big else size.y - 12, size.x - 18, 8 if _big else 7), _look.cond)
		if _look.off: Widgets.pill(self, Vector2(size.x + 5, -8), "Off", Color("5d5668"))
		elif _look.get("fresh", false): Widgets.pill(self, Vector2(size.x + 5, -8), "New", Widgets.RED)
		if _key and not _look.off and not _look.get("fresh", false):
			var c := Vector2(size.x - 16, 15)
			draw_style_box(Widgets.outline(Color("5d5668"), 2, 5), Rect2(c - Vector2(9, 9), Vector2(18, 18)))
			draw_string(Widgets.PLAIN, c + Vector2(-9, 5), _key, HORIZONTAL_ALIGNMENT_CENTER, 18, 12, Color("5d5668"))


class Row extends Button: ## a part in the list on a big window
	var _p: Dictionary

	func _init(p: Dictionary, tall: float) -> void:
		_p = p
		custom_minimum_size.y = floorf(tall)
		mouse_default_cursor_shape = CURSOR_POINTING_HAND
		Widgets.paint(self, p.color if p.on else Color.WHITE if p.mine else Color("e6dac4"), 3, 12, 4)
		if not p.mine: Widgets.flat(self)

	func _draw() -> void:
		var ink: Color = Widgets.INK if _p.mine else Color("6b6472")
		if _p.on: draw_style_box(Widgets.outline(Widgets.INK, 3, 9), Rect2(Vector2.ZERO, size).grow(-3))
		var middle := size.y / 2.0
		var half := minf(19.0, middle - 4.0)
		var chip := Rect2(30.0 - half, middle - half, half * 2.0, half * 2.0)
		var paper := Widgets.box(Color.WHITE if _p.on else _p.color if _p.mine else Color("d6c9b0"), 2, 9, 0)
		draw_style_box(paper, chip)
		Widgets.picture(self, _p.icon, chip.grow(-5), 1.0 if _p.mine else 0.6)
		var under: String = _p.from if not _p.mine else _p.hint if _p.has("hint") else "Switched off" if _p.off else "Broken" if _p.broken else _p.note if _p.note else "Bonus: %s" % _p.bonus if _p.bonus else ""
		var close := 2.0 if size.y < 44.0 else 0.0 # five parts leave less room for each
		var y := middle + 6.0 if under == "" else middle - 4.0 + close
		var x := 60.0
		Widgets.write(self, Vector2(x, y), _p.name, 18 - int(close), ink)
		x += Widgets.PLAIN.get_string_size(_p.name, HORIZONTAL_ALIGNMENT_LEFT, -1, 18 - int(close)).x + 9.0
		if _p.bonus:
			Widgets.gem(self, Vector2(x + 5, y - 6), 6)
			x += 19.0
		if _p.on or _p.fresh: Widgets.pill(self, Vector2(x + (32 if _p.on else 38), y - 17), ("Off" if _p.off else "On") if _p.on else "New", Widgets.INK if _p.on else Widgets.RED)
		if under: Widgets.write(self, Vector2(60, middle + 15 - close), under, 13, Color("b3202a") if _p.note or _p.broken or _p.off else ink if _p.on or not _p.mine else Color("5d5668"))
		if not _p.mine: return
		var right := size.x - 14.0
		if _p.steps >= 0:
			for i in 2: Widgets.dot(self, Vector2(right - 124.0 + i * 15.0, middle - 9), i < _p.steps)
		if _p.power: Widgets.bolts(self, Vector2(right - _p.power * 19.0, middle - 20 + close), _p.power, 0 if _p.off else _p.power, 20)
		else: draw_string(Widgets.PLAIN, Vector2(right - 90, middle + (6 if _p.cond < 0.0 else -4)), "Free", HORIZONTAL_ALIGNMENT_RIGHT, 90, 14, Widgets.INK)
		if _p.cond >= 0.0:
			Widgets.bar(self, Rect2(right - 128, middle + 7 - close, 84, 9), _p.cond)
			draw_string(Widgets.PLAIN, Vector2(right - 42, middle + 17 - close), "%d%%" % ceili(_p.cond), HORIZONTAL_ALIGNMENT_RIGHT, 42, 14, Widgets.INK)


class Card extends Button: ## a part on a phone held sideways
	var _p: Dictionary

	func _init(p: Dictionary, tall: float) -> void:
		_p = p
		custom_minimum_size = Vector2(66, tall)
		size_flags_horizontal = SIZE_EXPAND_FILL
		Widgets.paint(self, p.color if p.on else Color.WHITE if p.mine else Color("e6dac4"), 3, 14, 4)
		if not p.mine: Widgets.flat(self)

	func _draw() -> void:
		var ink: Color = Widgets.INK if _p.mine else Color("6b6472")
		var c := size.x / 2.0
		var y := 7.0 if size.y > 120.0 else 4.0
		if _p.on: draw_style_box(Widgets.outline(Widgets.INK, 3, 11), Rect2(Vector2.ZERO, size).grow(-3))
		if not _p.mine: y += 14.0
		var s := 31.0 if size.y > 120.0 else 26.0
		Widgets.picture(self, _p.icon, Rect2(c - s / 2.0, y, s, s), 1.0 if _p.mine else 0.6)
		y += s + 16.0
		var letters := 14 if _p.bonus and size.x < 100.0 else 16
		var wide := Widgets.PLAIN.get_string_size(_p.name, HORIZONTAL_ALIGNMENT_LEFT, -1, letters).x
		Widgets.write(self, Vector2(c - wide / 2.0 + (7 if _p.bonus else 0), y), _p.name, letters, ink)
		if _p.bonus: Widgets.gem(self, Vector2(c - wide / 2.0 - 4, y - 5), 5)
		y += 5.0
		if not _p.mine: return _lines(_p.from, y + 13, 13 if size.x > 80.0 else 11, ink)
		if _p.power: Widgets.bolts(self, Vector2(c - _p.power * 9.0, y), _p.power, 0 if _p.off else _p.power, 18)
		else: draw_string(Widgets.PLAIN, Vector2(0, y + 14), "Free", HORIZONTAL_ALIGNMENT_CENTER, size.x, 13, ink)
		y += 21.0
		if _p.cond >= 0.0:
			Widgets.bar(self, Rect2(size.x * 0.1, y, size.x * 0.8, 8), _p.cond)
			y += 11.0
		if _p.off: _lines("Switch on", y + 12, 12, Color("b3202a"))
		elif _p.broken: _lines("Broken", y + 12, 12, Color("b3202a"))
		elif _p.on and _p.steps >= 0: _tune(y)
		elif _p.note: _lines(_p.short, y + 12, 12, Color("b3202a"))
		if _p.on or _p.fresh: Widgets.pill(self, Vector2(size.x + 5, -9), ("Off" if _p.off else "On") if _p.on else "New", Widgets.INK if _p.on else Widgets.RED)

	func _tune(y: float) -> void: ## a tap on it opens its upgrades
		var w := 66.0
		draw_style_box(Widgets.box(Widgets.INK, 0, 8, 0), Rect2(size.x / 2.0 - w / 2.0, y + 1, w, 19))
		Widgets.write(self, Vector2(size.x / 2.0 - w / 2.0 + 6, y + 15), "Tune", 12, Color.WHITE)
		for i in 2: Widgets.dot(self, Vector2(size.x / 2.0 + 11.0 + i * 12.0, y + 10.5), i < _p.steps, 4.0)

	func _lines(t: String, y: float, size_: int, color: Color) -> void:
		draw_multiline_string(Widgets.PLAIN, Vector2(5, y), t, HORIZONTAL_ALIGNMENT_CENTER, size.x - 10, size_, 3, color)


class Tile extends Button: ## a part on a phone held upright, when there are too many for a row each
	var _p: Dictionary

	func _init(p: Dictionary, tall: float) -> void:
		_p = p
		custom_minimum_size = Vector2(66, floorf(tall))
		Widgets.paint(self, p.color if p.on else Color.WHITE if p.mine else Color("e6dac4"), 3, 13, 4)
		if not p.mine: Widgets.flat(self)

	func _draw() -> void:
		var ink: Color = Widgets.INK if _p.mine else Color("6b6472")
		if _p.on: draw_style_box(Widgets.outline(Widgets.INK, 3, 10), Rect2(Vector2.ZERO, size).grow(-3))
		var low := size.y < 82.0
		var side := 11.0
		var y := 9.0
		Widgets.picture(self, _p.icon, Rect2(side - 1.0, y + 2.0, 27, 27), 1.0 if _p.mine else 0.6)
		var x := side + 32.0
		_fit(_p.name, x, y + 13.0, 15, ink)
		if not _p.mine:
			draw_multiline_string(Widgets.PLAIN, Vector2(x, y + 28.0), _p.from, HORIZONTAL_ALIGNMENT_LEFT, size.x - x - 6.0, 12, 3, ink)
			return
		if _p.power: Widgets.bolts(self, Vector2(x - 2.0, y + 16.0), _p.power, 0 if _p.off else _p.power, 17)
		else: Widgets.write(self, Vector2(x, y + 30.0), "Free", 13, ink)
		if _p.bonus: Widgets.gem(self, Vector2(size.x - side - 6.0, y + 25.0), 6)
		y += 35.0 if low else 38.0
		if _p.cond >= 0.0: Widgets.bar(self, Rect2(side, y, size.x - 2.0 * side, 8), _p.cond)
		y += 21.0 if low else 24.0
		var red := Color("b3202a")
		if _p.off: _fit("Switch on", side, y, 12, red)
		elif _p.broken: _fit("Broken", side, y, 12, red)
		elif _p.on and _p.steps >= 0:
			Widgets.write(self, Vector2(side, y), "Tune", 13, ink)
			for i in 2: Widgets.dot(self, Vector2(size.x - side - 20.0 + i * 14.0, y - 4.5), i < _p.steps, 4.5)
		elif _p.note: _fit(_p.short, side, y, 12, red)
		if _p.on or _p.fresh: Widgets.pill(self, Vector2(size.x + 4, -8), ("Off" if _p.off else "On") if _p.on else "New", Widgets.INK if _p.on else Widgets.RED)

	func _fit(t: String, x: float, y: float, size_: int, color: Color) -> void: ## smaller letters if it is too long
		while size_ > 9 and Widgets.PLAIN.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, size_).x > size.x - x - 8.0: size_ -= 1
		Widgets.write(self, Vector2(x, y), t, size_, color)


class Choice extends Button: ## one upgrade, or one of two copies of a part
	var _name := ""
	var _text := ""
	var _foot := ""
	var _on := false
	var _off := false
	var _short := false

	func _init(name_: String, text_: String, foot: String, on: bool, color: Color, tall: float, off := false, short := false) -> void:
		_name = name_; _text = text_; _foot = foot; _on = on; _off = off; _short = short
		custom_minimum_size = Vector2(120, tall)
		size_flags_horizontal = SIZE_EXPAND_FILL
		size_flags_stretch_ratio = 1.0
		mouse_default_cursor_shape = CURSOR_POINTING_HAND
		Widgets.paint(self, color if on else Color("e6dac4") if off else Color.WHITE, 3, 13, 4)
		if off: Widgets.flat(self)

	func _draw() -> void:
		var ink: Color = Color("6b6472") if _off else Widgets.INK
		if _on: draw_style_box(Widgets.outline(Widgets.INK, 3, 10), Rect2(Vector2.ZERO, size).grow(-3))
		var room := 3.0 if size.y > 88.0 else 0.0
		Widgets.write(self, Vector2(12, 21 + room), _name, 16, ink)
		draw_multiline_string(Widgets.PLAIN, Vector2(12, 37 + room), _text, HORIZONTAL_ALIGNMENT_LEFT, size.x - 20, 12, 2, ink)
		Widgets.write(self, Vector2(12, size.y - 9 - room), _foot, 12, Color("b3202a") if _short else ink if _on else Color("5d5668"))


class Wires extends Control: ## a line from every tag to its place on his body
	var _bench: Bench

	func _init(bench: Bench) -> void:
		_bench = bench
		mouse_filter = MOUSE_FILTER_IGNORE

	func _process(_dt: float) -> void: queue_redraw()

	func _draw() -> void:
		var order: Array = Data.slots.keys().filter(func(s: String) -> bool: return s != Game.slot) + [Game.slot] # the chosen one on top
		for s in order:
			var t: Tag = _bench._tags.get(s)
			if not t or Game.view.is_position_behind(Game.boy.spot_of(s)): continue
			var left: bool = Data.slots[s].side == "left"
			var from := t.position + Vector2(t.size.x if left else 0.0, t.size.y / 2.0)
			var bend := from + Vector2(12.0 if left else -12.0, 0)
			var to := Game.view.unproject_position(Game.boy.spot_of(s))
			var color := Widgets.YELLOW if s == Game.slot else Color.WHITE
			for e in [[Widgets.INK, 9.0], [color, 5.0], [Widgets.INK, 2.0]]: draw_polyline(PackedVector2Array([from, bend, to]), e[0], e[1], true)
			draw_circle(to, 7.5, Widgets.INK, true, -1.0, true)
			draw_circle(to, 5.0, color, true, -1.0, true)
