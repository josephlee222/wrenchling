class_name Actor
extends Node3D
## Someone who plays a part in the story: Suzu, Nine, a robot, or the boy himself. The story tells it where to go and which
## pose and face to take, and it gets there smoothly. The poses are in data/story.json, written like all others (see data.gd).

const JOINTS := ["torso", "body", "head", "armL", "foreL", "armR", "foreR", "legL", "shinL", "legR", "shinR"]

var d: Dictionary                ## its entry under "cast" in the data
var boy: Boy                     ## set if this is him: then his own body is moved
var px := 0.0
var py := 0.0
var pz := 0.0
var yaw := 0.0
var pose := "stand"
var face := "calm"
var to: Variant = null           ## Vector2 it is walking to
var look: Variant = null         ## the direction it turns to
var speed := 4.0
var air := {}                    ## a fall or a leap that is going on
var held_by: Actor               ## it is being carried
var riding := false              ## something else moves it
var joints := {}
var _poses: Dictionary
var _rot := {}
var _hips := 0.0                 ## how high they are when it stands
var _face: ShaderMaterial
var _faces := {}
var _eye: ShaderMaterial
var _step := 0.0
var _go := 0.0                   ## 0 standing, 1 running
var _blink := 2.0
var _t := 0.0


func setup(cast: Dictionary, poses: Dictionary, him: Boy = null) -> void:
	d = cast
	_poses = poses
	boy = him
	if boy:
		joints = boy.joints
		return
	var model: Node3D = load("res://models/%s.glb" % d.model).instantiate()
	add_child(model)
	for n in JOINTS + ["hips", "tipL", "tipR"]:
		var o: Node3D = model.find_child(n, true, false)
		if o: joints[n] = o
	for n in JOINTS: _rot[n] = Vector3.ZERO
	_hips = joints.hips.position.y
	for m: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
		if m.name == "face":
			_face = m.mesh.surface_get_material(0).duplicate()
			m.set_surface_override_material(0, _face)
		elif m.name == "eye":
			_eye = m.mesh.surface_get_material(0).duplicate()
			m.set_surface_override_material(0, _eye)
	for f in d.get("faces", []): _faces[f] = load("res://textures/%s_%s.png" % [d.model, f])


func put(x: float, z: float, y := 0.0) -> void: ## there at once
	px = x; py = y; pz = z
	to = null; look = null; air = {}; held_by = null; riding = false
	_go = 0.0
	place()


func from_him() -> void: ## takes over where the player left him
	px = boy.px; py = boy.py; pz = boy.pz; yaw = boy.yaw
	to = null; look = null; air = {}
	pose = "stand"; face = "calm"
	_go = minf(1.0, boy.run / 5.4)


func go(x: float, z: float, fast: float) -> void:
	to = Vector2(x, z)
	speed = fast
	look = null


func settle() -> void: ## in its pose at once
	for i in 12: _strike(_pose_now(), 0.2)


func turn(x: float, z: float) -> void: look = atan2(x - px, z - pz)
func eyes(c: Color) -> void: if _eye: _eye.set_shader_parameter("tint", c)


func fly(x: float, z: float, y: float, high: float, seconds: float, then := Callable()) -> void: ## a leap, or a fall from high up
	air = {"from": Vector3(px, py, pz), "to": Vector3(x, y, z), "high": high, "time": seconds, "t": 0.0, "then": then}


func busy() -> bool: return to != null or not air.is_empty()
func spot() -> Vector3: return Vector3(px, py, pz)
func top() -> Vector3: ## where its voice comes from
	return joints.head.to_global(Vector3(0, d.get("mouth", 0.2), 0))


func update(dt: float) -> void:
	_t += dt
	if to != null:
		var way: Vector2 = to - Vector2(px, pz)
		var far := speed * dt
		if way.length() <= far:
			px = to.x; pz = to.y
			to = null
		else:
			yaw += Data.turn(yaw, atan2(way.x, way.y)) * minf(1.0, dt * 14.0)
			way = way.normalized() * far
			px += way.x; pz += way.y
	elif look != null: yaw += Data.turn(yaw, look) * minf(1.0, dt * 9.0)
	if air:
		air.t += dt
		var u := minf(1.0, air.t / air.time)
		var p: Vector3 = air.from.lerp(air.to, u if air.high else u * u)
		px = p.x; pz = p.z; py = p.y + 4.0 * u * (1.0 - u) * air.high
		if u >= 1.0:
			var then: Callable = air.then
			air = {}
			if then.is_valid(): then.call()
	_go = Data.damp(_go, minf(1.0, speed / 5.0) if to != null else 0.0, 12, dt)
	_step += dt * speed * d.get("stride", 2.5) * minf(1.0, _go * 2.0)
	_blink -= dt
	if _blink < -0.11: _blink = randf_range(1.6, 4.6)
	_strike(_pose_now(), dt)
	place()


func _pose_now() -> Dictionary:
	var p: Dictionary = _poses[pose]
	var chest: String = "torso" if joints.has("torso") else "body"
	var out := {}
	var a := sin(_step)
	var c := cos(_step)
	var big: float = d.get("gait", 1.0)
	var run := {chest: [0.3 * big, a * 0.12, 0], "head": [-0.2 * big, -a * 0.08, 0], "armL": [a * big, 0, 0.16], "foreL": [-1.0 * big], "armR": [-a * big, 0, -0.16], "foreR": [-1.0 * big],
		"legL": [-a * big - 0.1], "legR": [a * big - 0.1], "shinL": [0.35 + maxf(0.0, c) * 1.1 * big], "shinR": [0.35 + maxf(0.0, -c) * 1.1 * big], "hipY": absf(c) * 0.06 - 0.05}
	for n in JOINTS + ["hipY"]: out[n] = Data.mix(p.get("torso" if n == "body" and not p.has("body") else n), run.get(n), _go if not held_by else 0.0, n)
	var b: float = sin(_t * p.get("rate", 3.0)) * p.get("sway", 0.03)
	out[chest] = [Data.at(out[chest], 0) + b, Data.at(out[chest], 1), Data.at(out[chest], 2)]
	if p.has("kick"): # she struggles
		for e in [["legL", 1.0], ["legR", -1.0], ["armL", -1.0], ["armR", 1.0]]: out[e[0]] = [Data.at(out[e[0]], 0) + sin(_t * 13.0) * e[1] * p.kick, Data.at(out[e[0]], 1), Data.at(out[e[0]], 2)]
	return out


func _strike(p: Dictionary, dt: float) -> void:
	var k := 12.0
	if boy:
		boy.mood = face
		boy.apply_pose(p, k, dt)
		return
	for n in JOINTS:
		if not joints.has(n): continue
		var r: Vector3 = _rot[n]
		_rot[n] = Vector3(Data.damp(r.x, Data.at(p.get(n), 0), k, dt), Data.damp(r.y, Data.at(p.get(n), 1), k, dt), Data.damp(r.z, Data.at(p.get(n), 2), k, dt))
		joints[n].rotation = _rot[n]
	joints.hips.position.y = Data.damp(joints.hips.position.y, _hips * (1.0 + p.get("hipY", 0.0)), k, dt)
	if _face: _face.set_shader_parameter("map", _faces["shut" if _blink < 0.0 and face != "shout" else face])


func place() -> void:
	if boy:
		boy.px = px; boy.py = py; boy.pz = pz; boy.yaw = yaw
		boy.joints.hips.rotation = Vector3.ZERO
		return boy.place()
	if held_by:
		var h: Dictionary = held_by.d.holds
		transform = held_by.transform * Transform3D(Basis.from_euler(Vector3(h.turn[0], h.turn[1], h.turn[2])), Vector3(h.at[0], h.at[1], h.at[2]))
		return
	if riding: return
	position = Vector3(px, py, pz)
	rotation = Vector3(0, yaw, 0)
