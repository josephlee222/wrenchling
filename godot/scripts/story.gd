class_name Story
extends Node3D
## Tells the story in the scrapyard: decides when a scene plays, moves everyone through it, places the camera, and puts
## the words on the screen. What happens and what they say is data (data/story.json), so a new scene needs no code.
## Each step of a scene is one verb. The functions that begin with _do_ are all the verbs there are.

static var on := true            ## tests that only walk and fight turn the story off

var d: Dictionary
var seen := {}                   ## the scenes and talks he has had
var old := false                 ## his game was saved before there was a story
var eye := {}                    ## while a scene shows something: from, at, tall. See view.gd
var hush := false                ## no music while the chime plays

var _yard: Yard
var _fight: Fight
var _talk: Talk
var _cast := {}                  ## name -> Actor
var _props := {}                 ## name -> {node, and its entry in the data}
var _extra := {}                 ## things that only a scene shows
var _models: Node3D
var _scene := {}
var _i := 0
var _wait := 0.0
var _until := Callable()
var _reading := false
var _then := Callable()
var _was := {}                   ## where he stood before the scene
var _spot := Vector2.ZERO
var _rest := 0.0                 ## seconds before the next scene may start
var _notes: Array = []           ## notes he found and hasn't read yet
var _riding := {}                ## name -> [node, Transform3D]: who stands in the train
var _rails: Node3D
var _gone_for := -1.0            ## seconds since the train left
var _ahead := 0.0                ## and how far it was then
var _nine_at := ""               ## the workbench where Nine waits
var _loud := 0.0


func build(yard: Yard, fight: Fight) -> void:
	_yard = yard
	_fight = fight
	_talk = Game.hud.talk
	d = JSON.parse_string(FileAccess.get_file_as_string("res://data/story.json"))
	_talk.next.connect(func() -> void:
		if _scene: _on())
	_talk.skip.connect(func() -> void:
		if _scene: _end())
	_models = load("res://models/story.glb").instantiate()
	_models.visible = false
	add_child(_models)
	for p: Dictionary in d.props:
		var o := _take_out(p.name)
		add_child(o)
		if p.has("at"):
			o.position = Vector3(p.at[0], 0, p.at[1])
			o.rotation.y = p.turn
		_props[p.name] = {"node": o, "d": p}
	_rails = _props.railway.node.find_child("line", true, false)
	_park()


func _take_out(n: String) -> Node3D:
	var o: Node3D = _models.find_child(n, true, false).duplicate()
	o.transform = Transform3D.IDENTITY
	return o


# ---------- the saved game ----------
func pack() -> Dictionary: return {"seen": seen.keys(), "old": old}


func unpack(yard_save: Dictionary) -> void:
	var s: Dictionary = yard_save.get("story", {})
	seen = {}
	for id in s.get("seen", []): seen[id] = true
	old = s.get("old", false)
	if yard_save and s.is_empty(): # what he has already done without the story, he isn't told as if it were new
		old = true
		if Game.gone.size(): seen.first_part = true
		if _yard.cleared.has("boss"): seen.foreman = true
	_scene = {}
	_notes = []
	_rest = 0.0
	_nine_at = ""
	_gone_for = -1.0
	_park()
	for a: Actor in _cast.values(): a.visible = false


func reached(id: String) -> bool: return not on or seen.has(id) ## for the goals
func boss_waits() -> bool: return on and not seen.has("foreman") ## it speaks first


# ---------- when ----------
func _is(when: Dictionary) -> bool: ## are all of these true?
	for k in when:
		var v: Variant = when[k]
		var ok := false
		match k:
			"old": ok = old == v
			"seen": ok = seen.has(v)
			"cleared": ok = _yard.cleared.has(v)
			"uncleared": ok = not _yard.cleared.has(v) and not _yard.live.has(v)
			"open": ok = _yard.open.has(v)
			"shut": ok = not _yard.open.has(v)
			"owns": ok = Game.owned.get(v, false)
			"toys": ok = _yard.toys() >= v
			"robotic": ok = Game.worn.values().filter(func(p: String) -> bool: return not Data.is_human(p)).size() >= v
			"lost": ok = Game.gone.size() > 0
			"near": ok = _yard._from(v[0], v[1]) < v[2]
		if not ok: return false # "never" is never true: such a scene is started by hand
	return true


func update(dt: float) -> void: ## while he plays
	if not on: return
	_rest -= dt
	_place_props()
	_nine(dt)
	var boy: Boy = Game.boy
	if Game.mode != "fight" or boy.hp <= 0.0 or boy.act or _rest > 0.0: return
	if not seen.has("opening"): return play(scene("opening")) # before anything else, whoever is after him
	if _yard.hot: return
	if _notes.size() and _yard.calm > 0.7: return _show_note()
	if boy.py > 0.05 or _yard.on: return
	for s: Dictionary in d.scenes:
		if not seen.has(s.id) and _yard.calm >= s.get("calm", 1.5) and _is(s.when): return play(s)


func scene(id: String) -> Dictionary: return d.scenes.filter(func(s: Dictionary) -> bool: return s.id == id)[0]


func play(s: Dictionary, then := Callable()) -> void:
	var boy: Boy = Game.boy
	_scene = s
	_then = then
	_i = 0; _wait = 0.0; _until = Callable(); _reading = false
	_was = {"x": boy.px, "y": boy.py, "z": boy.pz, "yaw": boy.yaw}
	eye = {}
	Game.mode = "talk"
	Game.foe = null
	Game.clear_flying()
	Game.slow_time = 0.0
	Game.hud.talk_begins()
	_yard.hide_all()
	_talk.open(not s.has("note"))
	if s.has("note"): return
	var him := actor("tetta")
	him.from_him()
	if _cast.has("nine") and not s.get("stays", false): _cast.nine.visible = false
	if s.has("spot"): _spot = _spot_near(s.spot)
	for q: Dictionary in s.steps: # everyone gets ready now, or the picture would stand still when they come in
		if q.has("put") and not _cast.has(q.put): actor(q.put).visible = false
	_next()


func step(dt: float) -> void: ## a scene goes on. dt stands still during a hard hit
	_talk.update(dt)
	if _scene.has("note"): return
	for a: Actor in _cast.values(): if a.visible or a.boy: a.update(dt)
	_ride(dt)
	if eye: eye.t += dt
	if hush and _talk.chime <= 0.0: hush = false
	if _reading: return
	_wait -= dt
	if _wait > 0.0 or (_until.is_valid() and not _until.call()): return
	_until = Callable()
	_next()


func _next() -> void: ## the next steps, until one of them takes time
	while _scene and not _reading and _wait <= 0.0 and not _until.is_valid():
		if _i >= _scene.steps.size(): return _end()
		var s: Dictionary = _scene.steps[_i]
		_i += 1
		if s.has("if") and not _is(s.if): continue
		call("_do_" + s.keys()[0], s)


func _on() -> void: ## he has read it
	if _scene.has("note"): return _end()
	_reading = false
	_talk.clear()
	_wait = 0.0
	_next()


func _end() -> void:
	var s := _scene
	var boy: Boy = Game.boy
	_scene = {}
	eye = {}
	hush = false
	Sound.stop("chime")
	_talk.shut()
	for o: Node3D in _extra.values(): o.queue_free()
	_extra = {}
	Game.mode = "fight"
	_yard.calm = 0.0
	if s.has("note"):
		_rest = 0.8
		return
	for n in _cast:
		if n != "nine": _cast[n].visible = false
	_riding = {}
	if s.has("id"): seen[s.id] = true
	boy.mood = ""
	if s.has("end"):
		if old: _fight.stand(_was.x, _was.z, _was.yaw)
		else: _fight.stand(s.end[0], s.end[1], s.end[2])
	elif _was.y > 0.05: _fight.stand(_was.x, _was.z, _was.yaw, _was.y) # up on a container he goes back to where he stood
	else: _fight.stand(boy.px, boy.pz, boy.yaw)
	_rest = 3.0
	if s.has("banner"): Game.hud.banner(s.banner)
	if s.has("id"): _yard.told()
	Game.save()
	if _then.is_valid():
		var then := _then
		_then = Callable()
		then.call()


# ---------- the verbs ----------
func _do_human(_s: Dictionary) -> void: ## before all of this: his own body
	for slot in Game.worn: Game.boy.wear(slot, Data.starter(slot))


func _do_wrench(s: Dictionary) -> void: Game.boy.show_wrench("hand" if s.wrench else "")


func _do_put(s: Dictionary) -> void:
	var a := actor(s.put)
	a.visible = true
	a.pose = s.get("pose", "stand")
	if s.has("in"): # it rides on something
		a.face = s.get("face", "calm")
		_riding[s.put] = [_props[s.in].node, Transform3D(Basis(Vector3.UP, s.yaw), Vector3(s.at[0], s.at[1], s.at[2]))]
		_ride(0.0)
		return
	var p := _spot if s.at is String else Vector2(s.at[0], s.at[1])
	a.put(p.x, p.y, s.get("y", 0.0))
	a.yaw = a.yaw if not s.has("face") else _way(a, s.face)
	a.place()
	a.settle()


func _do_hide(s: Dictionary) -> void: actor(s.hide).visible = false
func _do_pose(s: Dictionary) -> void: actor(s.pose).pose = s.as
func _do_face(s: Dictionary) -> void: actor(s.face).face = s.as
func _do_eyes(s: Dictionary) -> void: actor(s.eyes).eyes(Color(s.as))
func _do_wait(s: Dictionary) -> void: _wait = s.wait
func _do_sound(s: Dictionary) -> void: Sound.play(s.sound)
func _do_turn(s: Dictionary) -> void:
	var a := actor(s.turn)
	a.look = _way(a, s.to)


func _do_go(s: Dictionary) -> void:
	var a := actor(s.go)
	a.go(s.to[0], s.to[1], s.speed)
	a.pose = "stand" if a.d.get("model") != "loader" else "wake"


func _do_drop(s: Dictionary) -> void:
	var a := actor(s.drop)
	a.fly(a.px, a.pz, 0.0, 0.0, 0.55)


func _do_leap(s: Dictionary) -> void:
	actor(s.leap).fly(s.to[0], s.to[1], 0.0, s.high, s.time)


func _do_carry(s: Dictionary) -> void:
	actor(s.carry).held_by = actor(s.by)


func _do_boom(s: Dictionary) -> void: ## something heavy lands
	var p := Vector3(s.at[0], 0, s.at[1])
	Sound.play("punch" if s.get("soft", false) else "boom")
	Game.fx.kick(0.25 if s.get("soft", false) else 0.8)
	Game.fx.puff(p, 6 if s.get("soft", false) else 16, 0.9, 5)
	if not s.get("soft", false): Game.fx.ring(p, 3.2, Color("ffd9a0"), 0.4)
	Game.fx.word_at(s.boom, p + Vector3.UP * 1.6, "#ffc928", 1.7)


func _do_word(s: Dictionary) -> void: Game.fx.word(s.word, actor(s.on).joints.head, s.color, s.size)


func _do_prop(s: Dictionary) -> void:
	var o := _take_out(s.prop)
	add_child(o)
	o.position = Vector3(s.at[0], s.at[1], s.at[2])
	o.rotation = Vector3(s.turn[0], s.turn[1], s.turn[2])
	_extra[s.prop] = o


func _do_take(s: Dictionary) -> void:
	if _extra.has(s.take):
		_extra[s.take].queue_free()
		_extra.erase(s.take)
	Game.boy.show_wrench("hand")
	Sound.play("fit")


func _do_chime(s: Dictionary) -> void: ## the five o'clock chime: to hear, and to see
	Sound.play("chime", s.chime)
	_talk.chime = s.get("seconds", 6.0)
	hush = true


func _do_train(s: Dictionary) -> void: ## the train pulls out. from: it is already so far away, and has been going for so long
	_gone_for = s.get("after", 0.0)
	_ahead = s.get("from", 0.0) - _pulled_out(_gone_for)


func _do_shot(s: Dictionary) -> void:
	eye = {"from": _v(s.shot), "at": _v(s.at), "tall": s.tall, "t": 0.0, "to": _v(s.move) if s.has("move") else null}


func _do_look(s: Dictionary) -> void: _frame(actor(s.look), s.get("tall", 2.1))


func _do_window(s: Dictionary) -> void: ## close to someone in the train
	var a := actor(s.window)
	var out := a.global_basis.z
	var h := a.top() - Vector3.UP * 0.1
	eye = {"from": h + out * 3.4 + Vector3(0, 0.3, 0) + a.global_basis.x * -0.8, "at": h, "tall": 2.1, "t": 0.0, "to": null, "with": a, "was": a.spot()}


func _do_tell(s: Dictionary) -> void:
	_talk.tell(s.tell)
	_reading = true


func _do_say(s: Dictionary) -> void:
	var c: Dictionary = d.cast[s.by]
	var at: Callable
	if c.has("at"): at = func() -> Vector3: return _v(c.at)
	else:
		var a := actor(s.by)
		at = a.top
		if s.has("pose"): a.pose = s.pose
		if s.has("face"): a.face = s.face
		if s.has("shot"): _do_shot(s)
		elif not s.get("keep", false): _frame(a)
	_talk.say(c.name, Color(c.color), s.say, c.voice, at)
	_reading = true


# ---------- who ----------
func actor(n: String) -> Actor:
	if _cast.has(n): return _cast[n]
	var a := Actor.new()
	add_child(a)
	a.setup(d.cast[n], d.poses, Game.boy if n == "tetta" else null)
	if d.cast[n].has("eyes"): a.eyes(Color(d.cast[n].eyes))
	_cast[n] = a
	return a


func _way(a: Actor, to: Variant) -> float: ## the direction from someone to a place, or to someone else
	var p := Vector2(actor(to).px, actor(to).pz) if to is String else Vector2(to[0], to[1])
	return atan2(p.x - a.px, p.y - a.pz)


func _v(a: Array) -> Vector3: return Vector3(a[0], a[1], a[2])


func _free(x: float, z: float) -> bool: ## could somebody stand here?
	return _yard.ground.gap(x, z) < -0.4 and _yard.ground.push(Vector2(x, z), 0.5, 0.0, _yard.things).distance_to(Vector2(x, z)) < 0.01


func _spot_near(s: Dictionary) -> Vector2: ## a free place a few steps from him, towards where that robot fell
	var boy: Boy = Game.boy
	var from: Vector2 = _yard.fell.get(s.group, Vector2(boy.px + sin(boy.yaw), boy.pz + cos(boy.yaw)))
	var way := atan2(from.x - boy.px, from.y - boy.pz)
	for far in [s.far, s.far * 0.75, s.far * 1.4]:
		for a in [0.0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3, PI]:
			var p := Vector2(boy.px + sin(way + a) * far, boy.pz + cos(way + a) * far)
			if _free(p.x, p.y): return p
	return Vector2(boy.px + sin(boy.yaw) * 1.5, boy.pz + cos(boy.yaw) * 1.5)


# ---------- the camera ----------
func _frame(a: Actor, tall := 0.0) -> void: ## shows who is speaking, a little from the side, from wherever there is room
	var h := Vector3(a.px, a.py, a.pz) + Vector3.UP * (1.3 if a.boy else 1.32 if a.d.get("model") == "suzu" else 1.75)
	if tall: h.y -= 0.55
	else: tall = a.d.get("tall", 2.0)
	var yaw := a.yaw if a.look == null else float(a.look)
	var best := Vector3.ZERO
	for t in [0.5, -0.5, 0.8, -0.8, 0.2, -0.2, 1.2, -1.2]:
		for far in [3.1, 2.4]:
			var p := h + Vector3(sin(yaw + t) * far, 0.12, cos(yaw + t) * far)
			if best == Vector3.ZERO: best = p
			if not _clear(h, p, a): continue
			eye = {"from": p, "at": h, "tall": tall, "t": 0.0, "to": null, "with": a, "was": a.spot()}
			return
	eye = {"from": best, "at": h, "tall": tall, "t": 0.0, "to": null, "with": a, "was": a.spot()}


func _clear(h: Vector3, p: Vector3, a: Actor) -> bool: ## nothing between the camera and the one it looks at
	for u in [0.35, 0.6, 0.8, 1.0, 1.1]:
		var q := h.lerp(p, u)
		if _yard.ground.gap(q.x, q.z) > 0.6 or _yard.ground.solid_at(q.x, q.y - a.py, q.z, _yard.things): return false
		if _yard.things.any(func(t: Thing) -> bool: return t.kind in ["crate", "drinks"] and t.alive and Vector2(t.px - q.x, t.pz - q.z).length() < 0.9): return false
		for o: Actor in _cast.values():
			if o != a and (o.visible or o.boy) and Vector2(o.px - q.x, o.pz - q.z).length() < o.d.get("wide", 0.65): return false
	return true


func shot() -> Dictionary: ## where the camera is now: from, at, and how much it shows from top to bottom. Moves a little, so that it feels alive
	var u := clampf(eye.t / 4.0, 0.0, 1.0)
	u = u * (2.0 - u)
	var from: Vector3 = eye.from.lerp(eye.to, u) if eye.to != null else eye.from.lerp(eye.at, 0.05 * u)
	var at: Vector3 = eye.at
	if eye.has("with"): # it goes along with whoever it shows
		from += eye.with.spot() - eye.was
		at += eye.with.spot() - eye.was
	return {"from": from, "at": at, "angle": rad_to_deg(2.0 * atan(eye.tall / 2.0 / maxf(0.5, eye.from.distance_to(eye.at))))}


# ---------- what is there ----------
func _place_props() -> void:
	for n in _props:
		var p: Dictionary = _props[n].d
		var near: Array = p.near
		_props[n].node.visible = _yard._from(near[0], near[1]) - near[2] < 46.0 and _there(p)


func _there(p: Dictionary) -> bool: return (not p.has("after") or _yard.cleared.has(p.after)) and not (p.has("until") and seen.has(p.until))


func push(p: Vector2, room: float) -> Vector2: ## out of these things, and out of Nine
	if not on: return p
	for q in _props.values():
		if q.d.has("thick") and _there(q.d): p = _yard.ground.away(p, Vector2(q.d.at[0], q.d.at[1]), q.d.thick + room - 0.1)
	if _cast.has("nine") and _cast.nine.visible and _cast.nine.air.is_empty(): p = _yard.ground.away(p, Vector2(_cast.nine.px, _cast.nine.pz), 0.35 + room)
	return p


func _park() -> void: ## the train stands in the station
	var at: Array = d.train.line
	_props.train.node.transform = _rails.transform * Transform3D(Basis(), Vector3(at[0], at[1], at[2] - _run()))


func _run() -> float: return 0.0 if _gone_for < 0.0 else _ahead + _pulled_out(_gone_for) ## how far it has gone
func _pulled_out(t: float) -> float: ## it gains speed until it is as fast as it gets
	var long: float = d.train.speed / d.train.gains
	return d.train.gains * minf(t, long) * minf(t, long) / 2.0 + d.train.speed * maxf(0.0, t - long)


func _ride(dt: float) -> void:
	if _gone_for >= 0.0:
		_gone_for += dt
		_park()
	for n in _riding:
		var t: Transform3D = _riding[n][0].global_transform * _riding[n][1]
		_cast[n].transform = t
		_cast[n].px = t.origin.x; _cast[n].py = t.origin.y; _cast[n].pz = t.origin.z
		_cast[n].riding = true


# ---------- Suzu's notes ----------
func found(id: String) -> void: ## a tin robot, with its note
	if on and d.notes.has(id): _notes.append(id)


func notes() -> Array: return d.order.filter(func(id: String) -> bool: return _yard.found.has(id)) ## the ones he has


func _show_note() -> void:
	var id: String = _notes.pop_front()
	play({"note": id})
	_talk.card("Tin robot %d of %d" % [_yard.toys() - _notes.size(), _yard.toys_all], d.notes[id])
	Sound.play("pick")


# ---------- Nine ----------
func _nine(dt: float) -> void: ## waits near the closest workbench he can get to, and hops out of the way of a fight
	if not seen.has("nine"): return
	var a := actor("nine")
	_loud = 1.5 if _yard.hot else maxf(0.0, _loud - dt)
	var best := ""
	for id in d.nine.posts:
		var b: Array = _yard.d.benches[id]
		if b.size() > 2 and not _yard.open.has(b[2]) and not _yard.cleared.has(b[2]): continue
		if best == "" or _yard._from(b[0], b[1]) < _yard._from(_yard.d.benches[best][0], _yard.d.benches[best][1]): best = id
	var post := Vector2(d.nine.posts[best][0], d.nine.posts[best][1])
	if a.visible and a.air.is_empty() and (_loud > 0.0 or Vector2(a.px, a.pz).distance_to(post) > 1.0):
		a.pose = "fall"
		a.fly(a.px, a.pz, 18.0, 0.0, 0.7, func() -> void: a.visible = false)
		if _yard._from(a.px, a.pz) < 20.0: Sound.play("dodge")
	elif not a.visible and _loud <= 0.0:
		a.visible = true
		a.put(post.x, post.y, 0.0)
		if _nine_at == best and _yard._from(post.x, post.y) < 24.0: # he sees it come back
			a.py = 18.0
			a.pose = "fall"
			a.fly(post.x, post.y, 0.0, 0.0, 0.7, func() -> void:
				a.pose = "nine"
				Game.fx.puff(Vector3(post.x, 0, post.y), 6, 0.4, 3))
		else: a.pose = "nine"
		_nine_at = best
	if not a.visible: return
	if a.air.is_empty():
		a.look = atan2(Game.boy.px - a.px, Game.boy.pz - a.pz) if _yard._from(a.px, a.pz) < 9.0 else null
		if _yard._from(a.px, a.pz) > 30.0: return
	a.update(dt)


func near_nine() -> bool: ## close enough to talk. If a workbench is closer, that comes first
	if not on or not seen.has("nine") or not _cast.has("nine") or not _cast.nine.visible or _cast.nine.air or _yard.hot or Game.boy.py > 0.5: return false
	var far: float = _yard._from(_cast.nine.px, _cast.nine.pz)
	return far < 2.4 and (_yard.near_bench == "" or far < _yard._from(_yard.d.benches[_yard.near_bench][0], _yard.d.benches[_yard.near_bench][1]))


func news() -> Dictionary: ## what Nine still wants to tell him
	for t: Dictionary in d.nine.talk:
		if not seen.has("nine-" + t.id) and _is(t.when): return t
	return {}


func calls() -> Variant: ## where to show that it has something to say
	if not on or not _cast.has("nine") or not _cast.nine.visible or _cast.nine.air or _yard.hot or not seen.has("nine") or _yard._from(_cast.nine.px, _cast.nine.pz) > 16.0 or news().is_empty(): return null
	return _cast.nine.top() + Vector3.UP * 0.75


func talk_to_nine() -> void:
	var t := news()
	var s := {"stays": true, "steps": [{"turn": "tetta", "to": "nine"}, {"turn": "nine", "to": "tetta"}]}
	if t:
		s.id = "nine-" + t.id
		s.steps = s.steps + t.steps
	else: s.steps = s.steps + d.nine.idle.pick_random()
	play(s)
