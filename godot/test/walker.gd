extends SceneTree
## Walks, fights and changes parts in the scrapyard the way a player would. For the tests that play through it: yard.gd and yard_look.gd.

var fight: Node
var game: Node
var boy: Node
var yard: Node
var problems := {}
var failed := 0
var kos := 0
var tale := false                ## with the story
var told := {}                   ## the scenes he saw
var watch := Callable()          ## called after every frame


func _initialize() -> void:
	for f in ["yard.json", "trial.json"]: DirAccess.remove_absolute(ProjectSettings.globalize_path("user://" + f))
	fight = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	seed(7)
	_begin.call_deferred()


func _begin() -> void:
	await process_frame
	await process_frame
	game = root.get_node("Game")
	boy = game.boy
	await run(OS.get_cmdline_user_args())
	print("PASS" if failed == 0 else "%d PROBLEMS" % failed)
	quit(1 if failed else 0)


func run(_args: PackedStringArray) -> void: pass


func problem(t: String) -> void: problems[t] = problems.get(t, 0) + 1


func report(n: String, t: Variant) -> void:
	print("%s: %s | arms %s/%s, open %s, beaten %s, scrap %d, clock %d s" % [n, t, game.worn.L, game.worn.R, ",".join(yard.open.keys()), ",".join(yard.cleared.keys()), game.scrap, yard.clock])
	for p in problems.keys().slice(0, 5): print("   PROBLEM %s (%d)" % [p, problems[p]])
	failed += problems.size()
	problems = {}


func enter(fresh := true) -> void:
	load("res://scripts/story.gd").on = tale
	fight.enter_yard(fresh)
	yard = game.yard


# ---------- moving ----------
func steer(x: float, z: float) -> void:
	var v := Vector2(x, z).normalized()
	var c := cos(game.view.yaw)
	var s := sin(game.view.yaw)
	game.hud._pad_stick = Vector2(v.x * c - v.y * s, v.x * s + v.y * c)


func stand() -> void: game.hud._pad_stick = Vector2.ZERO


func tick() -> void:
	fight.step(1.0 / 60.0)
	if tale and game.mode == "talk": # somebody talks: he reads it all
		game.hud.talk.press()
		if yard.story._scene.has("id"): told[yard.story._scene.id] = true
	if yard and game.yard and not yard.on and boy.py < 0.1 and boy.doing() != "climb":
		var g: float = yard.ground.gap(boy.px, boy.pz)
		if g > 0.1: problem("outside by %.2f at %.1f,%.1f" % [g, boy.px, boy.pz])
	if not (is_finite(boy.px) and is_finite(boy.py) and is_finite(boy.pz) and is_finite(game.view.position.x)): problem("not a number")
	if watch.is_valid(): watch.call()


func walk(x: float, z: float, most := 14.0, near := 0.5) -> bool:
	var t := 0
	while t < most * 60:
		if Vector2(x - boy.px, z - boy.pz).length() < near: break
		steer(x - boy.px, z - boy.pz)
		tick()
		if game.mode != "talk": t += 1
	stand()
	return t < most * 60


func tour(l: Array) -> bool:
	for q in l:
		if not walk(q[0], q[1]):
			problem("stuck at %.1f,%.1f on the way to %s" % [boy.px, boy.pz, q])
			return false
	return true


func rest(seconds: float) -> void: for i in int(seconds * 60): tick()


# ---------- fighting ----------
func use(side: String) -> void: ## keeps attacking with one arm: a charged one is let go when it is full
	if boy.arm(side).has("charge") and not boy.is_broken(side):
		if boy.doing() == "charge":
			if boy.act.t > 0.62: boy.release(side)
		elif not boy.act: boy.press(side)
	elif not boy.held[side]: boy.press(side)


func hit_it(side: String, most := 6.0) -> void:
	for n in int(most * 60):
		var t: Node = yard.thing_near(4.0)
		use(side)
		tick()
		if n > 20 and not t and not boy.act: break
	boy.release(side)
	rest(1.4)


func let_go() -> void:
	boy.release("L")
	boy.release("R")


func bot(i: int, arms: Array, skill: float) -> void: ## walks in, keeps attacking, dodges late in each wind-up
	var all: Array = game.robots.filter(func(q: Node) -> bool: return q.ready_to_hit())
	all.sort_custom(func(a: Node, b: Node) -> bool: return a.dist() < b.dist())
	if all.is_empty() or boy.hp <= 0.0:
		let_go()
		return stand()
	var r: Node = all[0]
	var d: float = r.dist()
	var dx: float = (r.px - boy.px) / d
	var dz: float = (r.pz - boy.pz) / d
	for q: Node in all:
		if randf() * 20.0 < skill and ((q.state == "windup" and q.t > 0.72 * q.fast) or (q.state == "strike" and q.a.shape == "line")) and q.dist() < 6.0 and boy.dodge_wait <= 0.0 and boy.doing() != "dodge":
			let_go()
			steer(dz, -dx)
			game.stick = game.hud._pad_stick
			return boy.dodge()
	if d > 3.0: steer(dx, dz)
	else: stand()
	if boy.tearable(): return boy.tear()
	if boy.combo >= 100.0 and d < 4.0:
		let_go()
		boy.press("L")
		boy.press("R")
		return let_go()
	if d < 3.8:
		var a: String = arms[i / 50 % arms.size()]
		boy.release("R" if a == "L" else "L")
		use(a)


func boss_bot(i: int, arms: Array) -> void: ## goes to whatever it aims at, and leaves the red ground after a moment
	var r: Node = game.robots.filter(func(q: Node) -> bool: return q.d.get("giant", false)).front()
	if not r or not r.alive or boy.hp <= 0.0:
		let_go()
		return stand()
	if (r.state == "windup" or (r.state == "strike" and not r.struck)) and r.t > (0.45 if r.state == "windup" else 0.0) and boy.doing() != "tear":
		var way := Vector2.ZERO
		var from := Vector2(boy.px - r.px, boy.pz - r.pz)
		if r.a.shape == "fan":
			if from.length() > r.a.inner - 0.4 and from.length() < r.a.reach + 0.6: way = -from if from.length() < (r.a.inner + r.a.reach) / 2.0 - 0.6 else from
		elif r.hit_at != null:
			var to: Vector2 = Vector2(boy.px, boy.pz) - r.hit_at
			if to.length() < r.a.radius + 0.5:
				way = to if to.length() > 0.2 else Vector2.RIGHT
				if Vector2(boy.px, boy.pz).length() > 11.5: way = Vector2(-way.y, way.x)
		if way:
			let_go()
			steer(way.x, way.y)
			if boy.dodge_wait <= 0.0 and r.state == "windup" and r.t > r.a.windup * r.fast * 0.66:
				game.stick = game.hud._pad_stick
				boy.dodge()
			return
	if boy.tearable():
		let_go()
		return boy.tear()
	var foe: Node = boy.aim_at()
	if not foe: return
	var q: Vector3 = foe.at(game.part)
	var gap: float = boy.gap_to(foe, game.part)
	if boy.combo >= 100.0 and gap < 2.2 and not foe.shut(game.part):
		let_go()
		boy.press("L")
		boy.press("R")
		return let_go()
	if gap > 1.1: steer(q.x - boy.px, q.y - boy.pz)
	else: stand()
	if gap >= 2.2: return let_go()
	var a: String = arms[i / 50 % arms.size()]
	boy.release("R" if a == "L" else "L")
	use(a)


func beat(id: String, arms := ["R", "L"], most := 90.0) -> String: ## one try
	var i := 0
	while i < most * 60 and yard.live.has(id) and not yard.live[id].beaten():
		if game.mode == "down":
			kos += 1
			let_go()
			return "knocked out"
		var r: Node = game.foe
		if r and not r.d.get("giant", false) and game.part == "body":
			for n in r.arm_names:
				if not r.gone.get(n, false) and not r.is_loose(n) and not game.owned.get(r.d.limbs[n].get("drop", ""), true):
					game.part = n
					break
		if yard.live[id].g.get("boss", false): boss_bot(i, arms)
		else: bot(i, arms, 0.9)
		tick()
		i += 1
	stand()
	let_go()
	var lost: bool = yard.live.has(id) and not yard.live[id].beaten()
	rest(3.5)
	return "still going" if lost else "%d s, health %d" % [i / 60, boy.hp]


func win(id: String, back: Array, arms := ["R", "L"]) -> String: ## tries again after a knock-out, as often as it takes
	for n in 8:
		var r := beat(id, arms, 200.0 if id == "boss" else 90.0)
		if r != "knocked out": return r + (", after %d knock-outs" % n if n else "")
		rest(1.0)
		game.hud.retry_pressed.emit()
		mend()
		tour(back)
	return "never"


# ---------- the workbench ----------
func dress(l: Array) -> String: ## place and part, one after the other
	if yard.near_bench == "":
		problem("no workbench here")
		return "nothing"
	game.hud.use_pressed.emit()
	if game.mode != "bench": problem("the workbench did not open")
	for q in l:
		var no: Variant = game.plan(q[0], q[1]).get("no")
		if no: problem("could not wear %s: %s" % [q[1], no])
		else: game.hud._panel.pick(q[1], true) if game.slot == q[0] else _choose(q)
		if game.worn[q[0]] != q[1]: problem("not wearing " + q[1])
	var used: int = game.power_used()
	game.hud.next_pressed.emit()
	if game.mode != "fight": problem("did not get back to the yard")
	rest(0.3)
	return "fitted, power %d of %d" % [used, game.power_max()]


func _choose(q: Array) -> void:
	game.hud._panel.choose(q[0])
	game.hud._panel.pick(q[1], true)


func mend() -> void: ## what a person would do after a knock-out
	rest(0.3)
	if yard.near_bench == "": return
	game.hud.use_pressed.emit()
	if game.scrap >= game.repair_cost(): game.repair_all()
	game.hud.next_pressed.emit()
	rest(0.2)
