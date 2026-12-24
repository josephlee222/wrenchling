extends "res://test/walker.gd"
## Takes the same scripted walks through the scrapyard as the browser game did (data/walks, written by tools/export.js) and compares
## every quarter second: godot --headless --path godot --script res://test/walks.gd, and "-- home climb" after it for only those walks


func run(args: PackedStringArray) -> void:
	var data := root.get_node("Data")
	var all := 0
	var bad := 0
	for file in DirAccess.get_files_at("res://data/walks"):
		var c: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/walks/" + file))
		if args.size() and c.name not in args: continue
		data.fixed_dice = 0.5
		var log_ := _go(c)
		var first := ""
		var worst := 0.0
		for i in maxi(log_.size(), c.log.size()):
			all += 1
			var wrong := ""
			if i >= log_.size() or i >= c.log.size(): wrong = "one is longer: %d and %d" % [c.log.size(), log_.size()]
			elif log_[i].s != c.log[i].s: wrong = "not the same"
			else:
				for k in c.log[i].n.size():
					if k == 6 and i < c.log.size() - 1: continue # scrap flies to him in its own time, but in the end he has the same
					var a: float = c.log[i].n[k]
					var b: float = log_[i].n[k]
					var off := absf(data.turn(a, b)) if k in [3, 5] or (k > 6 and (k - 6) % 3 == 0) else absf(a - b)
					worst = maxf(worst, off)
					if off > 0.01: wrong = "number %d" % k
			if wrong == "": continue
			bad += 1
			if first == "": first = "at %.2f s, %s\n   browser %s\n   Godot   %s" % [i * 0.25 + 0.25, wrong, c.log[mini(i, c.log.size() - 1)], log_[mini(i, log_.size() - 1)]]
		print("%s: %d checkpoints, %s" % [c.name, c.log.size(), "the same (largest difference %.5f)" % worst if first == "" else "DIFFERENT " + first])
	print("%d of %d checkpoints agree" % [all - bad, all])
	failed = bad


func _go(c: Dictionary) -> Array:
	let_go()
	stand()
	enter()
	for k in game.owned: game.owned[k] = true
	game.worn = c.worn.duplicate()
	for s in game.worn: boy.wear(s, game.worn[s])
	boy.buffer = ""; boy.chain = {"L": null, "R": null, "H": null}; boy.dodge_wait = 0.0; boy.head_wait = 0.0; boy.calm = 0.0; boy.step = 0.0
	boy.press_time = {"L": -9.0, "R": -9.0}
	game.hints = {"move": true}
	game.time = 0.0
	game.scrap = 0
	yard.cleared = {}; yard.open = {}; yard.found = {}
	for k in c.get("cleared", []): yard.cleared[k] = true
	for k in c.get("open", []): yard.open[k] = true
	yard.stand_up(c.from[0], c.from[1])
	for n in root.get_node("Data").JOINTS: boy.rot[n] = Vector3.ZERO
	var log_ := []
	var n := 0
	var i := 0
	var t := 0
	while n < c.do.size():
		var d: Array = c.do[n]
		var over := false
		if d[0] is float:
			var to := Vector2(d[0] - boy.px, d[1] - boy.pz)
			over = to.length() < 0.5 or i > 540
			if not over: steer(to.x, to.y)
		else:
			over = i >= d[1] * 60
			stand()
			if not over: _do(c, d, c.do[n + 1] if n + 1 < c.do.size() else [], i)
		if over:
			let_go()
			stand()
			n += 1
			i = -1
		game.stick = game.hud._pad_stick
		fight.step(1.0 / 60.0)
		if t % 15 == 14: log_.append(_note())
		if game.mode not in ["fight", "ko"]: break
		t += 1
		i += 1
	return log_


func _do(_c: Dictionary, d: Array, next: Array, i: int) -> void:
	match d[0]:
		"run": steer(d[2], d[3])
		"dodge":
			if i: return
			if next.size() and next[0] is float: steer(next[0] - boy.px, next[1] - boy.pz)
			else: steer(0, 1)
			game.stick = game.hud._pad_stick
			boy.dodge()
		"L", "R": use(d[0])


func _note() -> Dictionary:
	var near: Array = game.robots.filter(func(r: Node) -> bool: return r.awake and r.dist() < 20.0)
	var list := func(l: Array) -> String:
		l.sort()
		return "+".join(l)
	var n := [boy.px, boy.pz, boy.py, boy.yaw, boy.hp, game.view.yaw, game.scrap]
	for r in near: n.append_array([r.px, r.pz, r.yaw])
	return {"n": n, "s": [game.mode, boy.doing() if boy.doing() else "-", "+".join(yard.live.keys().filter(func(k: String) -> bool: return yard.live[k].awake)), list.call(yard.open.keys()), list.call(yard.found.keys()), yard.near_bench if yard.near_bench else "-", "+".join(near.map(func(r: Node) -> String: return r.state))]}
