class_name Terrain
extends RefCounted
## The shape of the scrapyard: where he can walk, what he bumps into, and what the camera has to stay out of.
## All of it comes from data/yard.json. A port of the walking half of site/yard.js. Knows nothing about robots, gates or finds.

class Area: ## a round yard, or a straight road between two of them
	var name := ""
	var x := 0.0
	var z := 0.0
	var r := 0.0
	var road := false
	var x2 := 0.0                ## where a road ends
	var z2 := 0.0

	func middle(px: float, pz: float) -> Vector2: ## the point in the middle of it that is closest
		return Terrain.near_line(px, pz, x, z, x2, z2) if road else Vector2(x, z)

	func gap(px: float, pz: float) -> float: ## how far outside it a point is. Below 0: inside
		return Vector2(px, pz).distance_to(middle(px, pz)) - r


class Box: ## something with straight sides, turned any way
	var x := 0.0
	var z := 0.0
	var w := 0.0
	var d := 0.0
	var turn := 0.0
	var c := 1.0
	var s := 0.0

	func place(at_x: float, at_z: float, wide: float, deep: float, turned: float) -> void:
		x = at_x; z = at_z; w = wide; d = deep; turn = turned
		c = cos(turned); s = sin(turned)

	func inner(px: float, pz: float) -> Vector2: ## a point seen from its middle: how far to the side, and how far to the front
		var dx := px - x
		var dz := pz - z
		return Vector2(dx * c - dz * s, dx * s + dz * c)

	func outer(a: float, b: float) -> Vector2: ## and back again
		return Vector2(x + a * c + b * s, z - a * s + b * c)

	func holds(px: float, pz: float, more := 0.0) -> bool:
		var q := inner(px, pz)
		return absf(q.x) < w / 2.0 + more and absf(q.y) < d / 2.0 + more


class Ledge extends Box: ## a container he can climb with the Magnet arm
	var name := ""
	var h := 0.0
	var way_out := false         ## a bridge starts at the back of it

	func on_bridge(q: Vector2) -> bool: return way_out and absf(q.x) < 0.9 and q.y < 0.0 and q.y > -d / 2.0 - 14.4


const WIDE := 0.42               ## how much room he needs around him

var areas: Array[Area] = []
var bumps: Array[Vector3] = []   ## x, z and how thick: barrels, tyres and posts
var shelters: Array[Box] = []
var ledges := {}                 ## name -> Ledge


func _init(d: Dictionary) -> void:
	for n in d.places:
		var a := Area.new()
		a.name = n; a.x = d.places[n].x; a.z = d.places[n].z; a.r = d.places[n].r
		areas.append(a)
	for n in d.roads:
		var q: Array = d.roads[n]
		var a := Area.new()
		a.name = n; a.x = q[0]; a.z = q[1]; a.x2 = q[2]; a.z2 = q[3]; a.r = q[4]; a.road = true
		areas.append(a)
	for q: Array in d.solid: bumps.append(Vector3(q[0], q[1], q[2]))
	for q: Dictionary in d.shelters:
		var b := Box.new()
		b.place(q.x, q.z, q.w, q.d, q.turn)
		shelters.append(b)
	for n in d.ledges:
		var o: Dictionary = d.ledges[n]
		var l := Ledge.new()
		l.name = n; l.h = o.h; l.way_out = o.get("exit", false)
		l.place(o.at[0], o.at[1], o.w, o.d, atan2(d.places[o.place].x - o.at[0], d.places[o.place].z - o.at[1])) # they face the middle of their yard
		ledges[n] = l


static func near_line(px: float, pz: float, x1: float, z1: float, x2: float, z2: float) -> Vector2: ## the closest point on a line between two others
	var dx := x2 - x1
	var dz := z2 - z1
	var t := clampf(((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz), 0.0, 1.0)
	return Vector2(x1 + dx * t, z1 + dz * t)


func gap(x: float, z: float) -> float: ## below 0: he can stand there
	var least := 99.0
	for a in areas: least = minf(least, a.gap(x, z))
	return least


func inside(p: Vector2) -> Vector2: ## back into the yard, if it is outside
	var least := INF
	var near: Area
	for a in areas:
		var g := a.gap(p.x, p.y)
		if g < least:
			least = g
			near = a
	if least <= 0.0: return p
	var m := near.middle(p.x, p.y)
	return m + (p - m) * (near.r / p.distance_to(m))


func push(p: Vector2, room: float, high: float, things: Array[Thing]) -> Vector2: ## out of anything solid
	for q in bumps: p = _round(p, Vector2(q.x, q.y), q.z + room)
	for s in shelters: p = _boxed(p, s, room)
	for l: Ledge in ledges.values():
		if high <= l.h - 0.25: p = _boxed(p, l, room)
	for q in things:
		if not q.blocks() or q.kind == "plate" or q.block == 0.0: continue
		if not q.width:
			p = _round(p, Vector2(q.px, q.pz), q.block + room - WIDE)
			continue
		var m := q.along(p.x, p.y)
		var r := 0.55 + room
		if p.distance_to(m) >= r: continue
		if p.distance_to(m) < 0.05: # right in the middle of a gate
			p += Vector2(sin(q.yaw), cos(q.yaw)) * r * (-1.0 if sin(q.yaw) * (p.x - m.x) + cos(q.yaw) * (p.y - m.y) < 0.0 else 1.0)
		else: p = _round(p, m, r)
	return p


func _round(p: Vector2, middle: Vector2, r: float) -> Vector2:
	var far := p.distance_to(middle)
	if far >= r: return p
	return middle + (p - middle) / (far if far > 0.0 else 0.001) * r


func _boxed(p: Vector2, b: Box, room: float) -> Vector2: ## out through the closest side
	if not b.holds(p.x, p.y, room): return p
	var q := b.inner(p.x, p.y)
	var ex := b.w / 2.0 + room - absf(q.x)
	var ez := b.d / 2.0 + room - absf(q.y)
	if ex < ez: q.x += (signf(q.x) if q.x else 1.0) * ex
	else: q.y += (signf(q.y) if q.y else 1.0) * ez
	return b.outer(q.x, q.y)


# ---------- the camera ----------
func solid_at(x: float, y: float, z: float, things: Array[Thing]) -> bool: ## would a low camera end up inside of something here?
	if y < 1.7:
		for q in bumps: if Vector2(x - q.x, z - q.y).length() < q.z + 0.2: return true
	for l: Ledge in ledges.values(): if y < l.h + 0.2 and l.holds(x, z, 0.3): return true
	return gate_at(x, y, z, things)


func gate_at(x: float, y: float, z: float, things: Array[Thing]) -> bool: ## the same for a gate that is shut
	if y > 3.4: return false
	return things.any(func(q: Thing) -> bool: return q.width > 0.0 and q.blocks() and q.along(x, z).distance_to(Vector2(x, z)) < 0.7)


func room_for_camera(at: Vector3, him: Vector3, low: bool, things: Array[Thing]) -> float: ## how much of the way from him to the camera is free, .3 to 1. at.y is measured from his feet
	for i in range(3, 15):
		var u := i / 14.0
		var x := lerpf(him.x, at.x, u)
		var z := lerpf(him.z, at.z, u)
		var y := lerpf(1.25, at.y, u)
		if gap(x, z) > (lerpf(0.1, 2.1, clampf((y - 1.6) / 1.1, 0.0, 1.0)) if low else 2.1): return maxf(0.3, (i - 1) / 14.0)
		if solid_at(x, y + him.y, z, things) if low else gate_at(x, y + him.y, z, things): return maxf(0.3, (i - 1) / 14.0)
	return 1.0


static func through_box(a: Vector3, b: Vector3, half: Vector3) -> bool: ## does the line from a to b pass through a box round the origin?
	var from := 0.0
	var to := 1.0
	for i in 3:
		var d := b[i] - a[i]
		if absf(d) < 1e-6:
			if absf(a[i]) > half[i]: return false
			continue
		var u := (-half[i] - a[i]) / d
		var v := (half[i] - a[i]) / d
		from = maxf(from, minf(u, v))
		to = minf(to, maxf(u, v))
	return from <= to
