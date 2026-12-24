extends SceneTree
## Plays the same scripted fights as the browser game did (data/check, written by tools/export.js) and compares every quarter second.
## Run it with: godot --headless --path godot --script res://test/parity.gd, and "-- volt three" after it for only those fights

const PLACES := ["L", "R", "legs", "head", "eyes", "ears"]

var fight: Node
var game: Node
var data: Node
var _stick := Vector2.ZERO


func _initialize() -> void:
	fight = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	_run.call_deferred()


func _run() -> void:
	await process_frame
	game = root.get_node("Game")
	data = root.get_node("Data")
	var bad := 0
	var all := 0
	var only := OS.get_cmdline_user_args()
	for file in DirAccess.get_files_at("res://data/check"):
		var c: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/check/" + file))
		if only.size() and c.name not in only: continue
		var log_ := _play(c)
		var names := _names(c)
		var first := ""
		var worst := 0.0
		for i in maxi(log_.size(), c.log.size()):
			all += 1
			if i >= log_.size() or i >= c.log.size():
				bad += 1
				if first == "": first = "one fight is longer: %d and %d" % [c.log.size(), log_.size()]
				continue
			var wrong := ""
			for k in names.size():
				var a: float = c.log[i].n[k]
				var b: float = log_[i].n[k]
				var off := absf(data.turn(a, b)) if names[k].ends_with("turn") else absf(a - b)
				worst = maxf(worst, off)
				if off > 0.01 and wrong == "": wrong = "%s: browser %s, Godot %s" % [names[k], a, b]
			if c.log[i].s != log_[i].s: wrong = "browser %s, Godot %s" % [c.log[i].s, log_[i].s]
			if wrong == "": continue
			bad += 1
			if first == "": first = "at %.2f s, %s\n   %s\n   %s" % [i * 0.25 + 0.25, wrong, c.log[i], log_[i]]
		print("%s: %d checkpoints, %s" % [c.name, c.log.size(), "the same (largest difference %.5f)" % worst if first == "" else "DIFFERENT " + first])
	print("%d of %d checkpoints agree" % [all - bad, all])
	quit(1 if bad else 0)


func _names(c: Dictionary) -> Array: ## what the numbers in the log are
	var o := ["boy x", "boy z", "boy turn", "health", "finisher", "camera turn"]
	for s in PLACES:
		if game.cond.has(c.worn[s]): o.append("condition of " + c.worn[s])
	for r in c.robots:
		for n in ["x", "z", "height", "turn"] + data.robots[r].hp.keys(): o.append("%s %s" % [r, n])
	return o


func _play(c: Dictionary) -> Array:
	data.fixed_dice = c.dice
	game.new_game()
	game.hints = {"move": true}
	for h in c.get("hints", []): game.hints[h] = true
	game.round_no = int(c.round)
	for k in game.owned: game.owned[k] = true
	game.worn = c.worn.duplicate()
	game.tune = c.get("tune", {}).duplicate()
	game.trait_of = c.get("trait", {}).duplicate()
	for f in data.fights: f.robots = c.robots
	var boy: Node = game.boy
	for s in game.worn: boy.wear(s, game.worn[s])
	boy.buffer = ""; boy.chain = {"L": null, "R": null, "H": null}; boy.dodge_wait = 0.0; boy.head_wait = 0.0; boy.calm = 0.0; boy.step = 0.0
	boy.press_time = {"L": -9.0, "R": -9.0}
	for n in data.JOINTS: boy.rot[n] = Vector3.ZERO
	game.time = 0.0
	game.clock = 1.0
	fight.start_fight()
	var log_ := []
	for i in 60 * int(c.get("time", 40)):
		_player(c, boy, i)
		fight.step(1.0 / 60.0)
		if game.mode not in ["fight", "won", "ko", "down"]: break
		if i % 15 == 14:
			var n := [boy.px, boy.pz, boy.yaw, boy.hp, boy.combo, game.view.yaw]
			var s := [game.mode, boy.doing() if boy.doing() else "-", game.part if game.foe else "-", "set-ups %d" % game.setups_done, _list(game.trait_of), _list(game.rival)]
			for p in PLACES:
				if game.cond.has(c.worn[p]): n.append(game.cond[c.worn[p]])
			for r in game.robots:
				n.append_array([r.px, r.pz, r.py, r.yaw])
				for k in r.d.hp: n.append(r.hp[k])
				var gone: Array = r.gone.keys().filter(func(k: String) -> bool: return r.gone[k])
				gone.sort()
				s.append_array([r.state, r.attack if r.attack else "-", "phase %d" % r.phase, "+".join(gone)])
			log_.append({"n": n, "s": s})
		if game.mode not in ["fight", "won", "ko"]: break
	_set_stick(Vector2.ZERO)
	return log_


func _list(d: Dictionary) -> String: ## "swift warm+volt sharp"
	var k := d.keys()
	k.sort()
	return "+".join(k.map(func(n: String) -> String: return "%s %s" % [n, d[n]]))


func _player(c: Dictionary, boy: Node, i: int) -> void: ## presses the buttons by the same rules as scripted() in tools/export.js
	var alive: Array = game.robots.filter(func(q: Node) -> bool: return q.alive)
	if game.mode != "fight" or alive.is_empty() or alive[0].state == "drop": return _set_stick(_stick)
	var r: Node = alive[0]
	var plan: Array = c.get("plan", [])
	var left: Array = plan.filter(func(n: String) -> bool: return not r.gone.get(n, false))
	var part: String = left[0] if left.size() else "body"
	var big: bool = r.d.get("giant", false)
	var at: Vector3 = r.at(r.aim_part(part)) if big else Vector3(r.px, r.pz, 0)
	var to := Vector2(at.x - boy.px, at.y - boy.pz)
	var d := to.length()
	to /= d
	var cy: float = cos(game.view.yaw)
	var sy: float = sin(game.view.yaw)
	var go := func(v: Vector2) -> void: _set_stick(Vector2(v.x * cy - v.y * sy, v.x * sy + v.y * cy))
	var idle: bool = c.get("stand", false) or (c.has("far") and plan.all(func(n: String) -> bool: return r.gone.get(n, false)))
	var stay: float = c.far if idle and c.has("far") else at.z + 1.1 if big else 3.0
	var walk := func() -> void:
		if d > stay: go.call(to)
		elif idle and c.has("far") and d < c.far - 1.0: go.call(-to)
		else: _set_stick(Vector2.ZERO)
	if idle:
		boy.release("L"); boy.release("R")
		return walk.call()
	var hand := "L" if (i / 90) % 2 else "R"
	var off := "R" if hand == "L" else "L"
	if not r.loose.get(part, 0.0) > 0.0:
		game.foe = r
		game.part = part
		game.aimed = -9.0
	var danger: Array = game.robots.filter(func(q: Node) -> bool: return q.alive and q.state == "windup" and q.t > 0.72 * q.a.windup * q.fast and q.dist() < (12.0 if q.d.get("giant", false) else 6.0))
	if danger.size() and ((boy.dodge_wait <= 0.0 and boy.doing() != "dodge") or (boy.extra > 0 and boy.act and boy.act.t > 0.2)):
		boy.release("L"); boy.release("R")
		var e: float = danger[0].dist()
		go.call(Vector2((danger[0].pz - boy.pz) / e, -(danger[0].px - boy.px) / e))
		return boy.dodge()
	walk.call()
	if boy.tearable().size(): boy.tear()
	elif boy.combo >= 100.0 and d < 4.0:
		boy.release("L"); boy.release("R"); boy.press("L"); boy.press("R"); boy.release("L"); boy.release("R")
	elif d < (5.5 if c.worn[hand] == "magnet" else 5.0 if c.worn[hand] == "volt" else at.z + 2.4 if big else 3.8):
		if i % 240 == 0 or r.state == "frozen": boy.press("H")
		boy.release(off)
		if c.worn[hand] == "breaker":
			if boy.doing() == "charge":
				if boy.act.t > 0.62: boy.release(hand)
			elif not boy.act: boy.press(hand)
		elif not boy.held[hand]: boy.press(hand)


func _set_stick(v: Vector2) -> void:
	_stick = v
	game.stick = v
	game.hud._pad_stick = v
