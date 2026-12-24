class_name View
extends Camera3D
## The camera: keeps the boy and the robot in sight, and shakes when something heavy lands. A port of site/view.js.

const BENCH := Vector3(8.4, 0, -8.2)
const BACK := 9.0 ## the furthest it goes back at the workbench

var yaw := 0.0
var _d := 7.0
var _h := 3.0
var _at := Vector3.ZERO
var _to := Vector3.ZERO
var _cutting := 0 ## frames in which it still jumps to its place instead of gliding there


func update(dt: float, cut := false) -> void:
	if cut: _cutting = 3
	elif _cutting > 0 and Game.mode == "bench": # the workbench panel only knows its size a moment after it opens
		_cutting -= 1
		cut = true
	var size := get_viewport().get_visible_rect().size
	var wide := size.x > size.y
	var boy: Boy = Game.boy
	var k := 7.0
	var angle := 46.0 if wide else 58.0
	var at: Vector3
	var to: Vector3
	h_offset = 0.0
	v_offset = 0.0
	if Game.mode == "title":
		var s := sin(Game.time * 0.35) * 0.25
		at = Vector3(1.35 + s, 1.0, 8.6) if wide else Vector3(1.0 + s, 1.1, 9.4)
		to = Vector3(-1.0, 1.75, 0) if wide else Vector3(-0.1, 1.75, 0)
		angle = 40.0 if wide else 52.0
	elif Game.mode == "bench": # he stands in the space beside or above the panel, and the small parts on his head are shown from closer by
		angle = 40.0
		var free: Rect2 = Game.hud.stage()
		var tall_as := minf(free.size.y, Game.hud.stage_width() * 1.45) # he needs room for his arms between the tags
		var s: Dictionary = Data.slots[Game.slot]
		var d: float = size.y * 2.05 / (2.0 * tan(deg_to_rad(20.0)) * tall_as) * s.get("zoom", 1.0)
		if d > BACK: # from further away something would stand between them, so it widens its view instead
			angle = rad_to_deg(2.0 * atan(tan(deg_to_rad(20.0)) * d / BACK))
			d = BACK
		var high: float = s.get("high", 0.92)
		var a := -0.28 + sin(Game.time * 0.5) * 0.03
		at = BENCH + Vector3(sin(a) * d, high + 0.23, cos(a) * d)
		to = BENCH + Vector3(0, high, 0)
		k = 5.0
		var tall := 2.0 * d * tan(deg_to_rad(angle / 2.0))
		h_offset = tall * (size.x / 2.0 - free.get_center().x) / size.y
		v_offset = tall * (free.get_center().y - size.y / 2.0) / size.y
	else:
		var tearing := boy.doing() == "tear"
		var r: Robot = boy.act.robot if tearing else Game.foe
		var big: Dictionary = r.d.get("cam", {}) if r else {} # giants are seen from further away
		if wide: big = big.get("wide", big)
		var mid: float = big.get("mid", 0.42)
		var want := yaw
		var dist := 6.2 if wide else 7.6
		var high := 2.7 if wide else 3.6
		if r:
			var gap := Vector2(boy.px - r.px, boy.pz - r.pz)
			if gap.length() > 1.0: want = atan2(gap.x, gap.y) - 0.3
			dist += big.get("dist", 0.0) * (0.5 if tearing else 1.0) + clampf((gap.length() - 3.0) * 0.32, 0.0, 3.0)
			high += big.get("h", 0.0)
			if tearing:
				dist = 4.6 if wide else 5.8
				high = 1.9
				want += 0.5
				k = 9.0
		if boy.act and boy.act.fin: dist *= 0.86
		if Game.mode in ["ko", "down"]:
			dist = 4.4
			high = 1.7
		yaw += Data.turn(yaw, want) * (1.0 if cut else 1.0 - exp(-2.6 * dt))
		_d = dist if cut else Data.damp(_d, dist, 4, dt)
		_h = high if cut else Data.damp(_h, high, 4, dt)
		to = Vector3(boy.px, 1.25, boy.pz)
		if r: to = Vector3(lerpf(boy.px, r.px, mid), 1.45 + minf(1.5, r.py * 0.15) + big.get("look", 0.0) * (0.3 if r.low() else 1.0), lerpf(boy.pz, r.pz, mid))
		at = Vector3(boy.px + sin(yaw) * _d, _h, boy.pz + cos(yaw) * _d)
		var q := Vector2(at.x, at.z).length()
		if q > 16.5: at = Vector3(at.x * 16.5 / q, at.y + (q - 16.5) * 0.35, at.z * 16.5 / q)
	_at = at if cut else _at.lerp(at, 1.0 - exp(-k * dt))
	_to = to if cut else _to.lerp(to, 1.0 - exp(-(k + 2.0) * dt))
	look_at_from_position(_at, _to)
	fov = angle
	var s: float = Game.fx.shake
	if s > 0.003:
		position += Vector3(randf() - 0.5, randf() - 0.5, 0) * s * 0.7
		rotation.z += (randf() - 0.5) * s * 0.06
		Game.fx.shake *= exp(-9.0 * dt)
