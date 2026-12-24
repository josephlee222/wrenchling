class_name Setups
## Runs the set-ups in the data (site/data/setups.js): one part puts a robot in a bad spot, and another part makes the most of it.
## Which one a hit completes, what it does, and how the screen shows it is ready. A port of site/setups.js.
## A new state a robot can be in goes in is_on(), and in clear() if a hit can use it up.

const PADS := {"L": "L", "R": "R", "head": "H"} ## place -> button


static func is_on(state: String, r: Robot, part: String) -> bool: ## is the robot in that state, looking at one part of it
	match state:
		"frozen": return r.state == "frozen"
		"pulled": return r.pulled > Game.time
		"dazed": return r.state == "stagger" and not r.stun and not r.brief and r.flung <= Game.time
		"cut": return r.open.get(part, 0.0) > Game.time
	return false


static func clear(state: String, r: Robot) -> void:
	if state == "dazed": r.flung = Game.time + 4.0 # not again right away


static func ready_with(on: Array) -> Array: ## the ones he can do when these parts work
	return Data.setups.values().filter(func(u: Dictionary) -> bool: return on.any(func(k: String) -> bool: return k in u.from) and on.any(func(k: String) -> bool: return k in u.by))


static func completed(r: Robot, part: String, by: String, step: int) -> Dictionary: ## the set-up that this hit would complete, or nothing
	if r is Thing: return {}
	for u: Dictionary in Data.setups.values():
		if by in u.by and int(u.get("step", step)) == step and is_on(u.when, r, part): return u
	return {}


static func announce(u: Dictionary, r: Robot, part: String) -> void: ## the name pops up once for each time a robot gets into that state, not for every cut
	var key: String = u.name + part
	if Game.time < r.shown.get(key, 0.0): return
	r.shown[key] = Game.time + 1.6
	Game.hud.setup_name(u.name)
	Game.fx.sparks(r.part_at(part), 14, u.sparks, 6)
	Sound.play("full")
	Game.setups_done += 1


static func cut_open(r: Robot, part: String, n: float) -> void: ## blades lay the wires bare after a few hits on the same spot
	if r is Thing or not r.alive or r.gone.get(part, false): return
	if r.open.get(part, 0.0) <= Game.time:
		var before: Variant = r.cuts.get(part)
		r.cuts[part] = {"n": before.n + n if before and Game.time - before.t < 3.0 else n, "t": Game.time}
		if r.cuts[part].n < Data.cut.cuts: return
	r.open[part] = Game.time + Data.cut.time
	r.cuts.erase(part)


# ---------- throwing ----------
static func fling(r: Robot, f: Dictionary, by: String) -> void: ## up in an arc and down on the nearest other robot
	var to: Robot = null
	for q: Robot in Game.robots:
		if q != r and q.ready_to_hit() and not q.d.get("giant", false) and (not to or q.gap_to(r) < to.gap_to(r)): to = q
	var from := Vector2(r.px, r.pz)
	var far := to.gap_to(r) if to else 0.0
	var k := minf(1.0, 9.0 / far) if far else 0.0
	r.cancel()
	r.poise = 0.0; r.push_x = 0.0; r.push_z = 0.0
	r.air = {"from": from, "goal": from.lerp(Vector2(to.px, to.pz), k) if to else from, "high": 1.6 + far * 0.16, "to": to if k == 1.0 else null, "f": f, "by": by}
	r.enter("thrown")
	Game.fx.word("ブォンッ", r.crown(), "#ff8a7a", 1.4)
	Sound.play("hum")


static func crash(r: Robot) -> void: ## it comes down
	var f: Dictionary = r.air.f
	var by: String = r.air.by
	var fx: Fx = Game.fx
	var here := Vector3(r.px, 0, r.pz)
	r.air = {}
	r.py = 0.0
	fx.puff(here, 14, 1, 5)
	fx.ring(here, f.radius * 1.4, Color("ffd9a0"), 0.4)
	fx.star(here + Vector3.UP * 0.8, "heavy", 3.6)
	fx.kick(0.55)
	Sound.play("boom"); Sound.play("clang")
	fx.word("ドガシャッ", r.joints.core, "#ffc928", 1.6)
	Game.stop = 0.08
	r.enter("stagger")
	for q: Robot in Game.robots:
		if q != r and q.ready_to_hit() and q.gap_to(r) - q.d.radius < f.radius: q.hit(q.aim_part("body"), f.others, by, 99.0)
	r.hit("body", f.damage, by, 0.0)


static func update(dt: float) -> void: ## the button that would complete a set-up glows, and bare wires spark
	var r := Game.foe
	var on := ready_with(Game.parts_on())
	var cue := {}
	for s in PADS:
		var found := {}
		if r and r.ready_to_hit() and Game.mode == "fight" and Game.works(s):
			for u in on:
				if found.is_empty() and Game.worn[s] in u.by and is_on(u.when, r, Game.part): found = u
		if cue.is_empty(): cue = found
		Game.hud.ready_pad(PADS[s], not found.is_empty())
	if not cue.is_empty(): Game.hud.tell("setup-" + cue.when, cue.cue, 3)
	if not on.any(func(u: Dictionary) -> bool: return u.when == "cut"): return
	for q: Robot in Game.robots:
		if not q.alive: continue
		for n in q.open:
			if q.open[n] <= Game.time or q.gone.get(n, false) or randf() >= dt * 11.0: continue
			Game.fx.crackle(q.part_at(n), 0.42, 0.045)
			Game.fx.sparks(q.part_at(n), 1, ["#8ffff0", "#ffe14d"], 2.4)
