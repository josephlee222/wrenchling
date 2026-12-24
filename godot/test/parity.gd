extends SceneTree
## Plays the same scripted fights as the browser game did (data/check, written by tools/export.js) and compares every quarter second.
## Run it with: godot --headless --path godot --script res://test/parity.gd

const KEYS := {"arm": "armR", "leg": "leg", "head": "head", "body": "body", "stand": "body"}
const NAMES := ["boy x", "boy z", "boy turn", "health", "finisher", "robot x", "robot z", "robot turn", "body", "left arm", "right arm", "leg", "head", "camera", "mode", "robot does", "boy does", "gone"]


func _initialize() -> void:
	var fight: Node = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	_run.call_deferred(fight)


func _run(fight: Node) -> void:
	await process_frame
	var game: Node = root.get_node("Game")
	var data: Node = root.get_node("Data")
	var bad := 0
	var all := 0
	for file in DirAccess.get_files_at("res://data/check"):
		var c: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/check/" + file))
		var log_ := _play(fight, game, data, c)
		var first := ""
		var worst := 0.0
		for i in maxi(log_.size(), c.log.size()):
			all += 1
			if i >= log_.size() or i >= c.log.size():
				bad += 1
				if first == "": first = "one fight is longer: %d and %d" % [c.log.size(), log_.size()]
				continue
			for k in NAMES.size():
				var a: Variant = c.log[i][k]
				var b: Variant = log_[i][k]
				var off := 0.0
				if c.log[i][14] == "over": break # the browser's log stops here, and this version walks on to the workbench
				if a is String: off = 0.0 if a == b else 99.0
				elif k in [2, 7, 13]: off = absf(data.turn(a, b))
				else: off = absf(a - b)
				if a is float: worst = maxf(worst, off)
				if off > 0.01:
					bad += 1
					if first == "": first = "at %.2f s, %s: browser %s, Godot %s\n   %s\n   %s" % [i * 0.25 + 0.25, NAMES[k], a, b, c.log[i], log_[i]]
					break
		print("%s: %d checkpoints, %s" % [c.name, c.log.size(), "the same (largest difference %.5f)" % worst if first == "" else "DIFFERENT " + first])
	print("%d of %d checkpoints agree" % [all - bad, all])
	quit(1 if bad else 0)


func _play(fight: Node, game: Node, data: Node, c: Dictionary) -> Array:
	data.fixed_dice = c.dice
	game.new_game()
	game.hints = {"move": true}
	game.round_no = int(c.round)
	for k in game.owned: game.owned[k] = true
	game.worn = {"L": c.arms[0], "R": c.arms[1], "legs": c.legs, "head": c.head}
	var boy: Node = game.boy
	for s in game.worn: boy.wear(s, game.worn[s])
	boy.buffer = ""; boy.chain = {"L": null, "R": null, "H": null}; boy.dodge_wait = 0.0; boy.head_wait = 0.0; boy.calm = 0.0; boy.step = 0.0
	boy.press_time = {"L": -9.0, "R": -9.0}
	for n in data.JOINTS: boy.rot[n] = Vector3.ZERO
	game.time = 0.0
	game.clock = 1.0
	fight.start_fight()
	var r: Node = game.robots[0]
	var log_ := []
	var part: String = KEYS[c.plan]
	for i in 60 * 40:
		var d: float = r.dist()
		var to := Vector2(r.px - boy.px, r.pz - boy.pz) / d
		var cy: float = cos(game.view.yaw)
		var sy: float = sin(game.view.yaw)
		var stick: Vector2 = _stick
		var go := func(v: Vector2) -> Vector2: return Vector2(v.x * cy - v.y * sy, v.x * sy + v.y * cy)
		if game.mode == "fight" and r.alive and r.state != "drop":
			var hand := "L" if (i / 90) % 2 else "R"
			var off := "R" if hand == "L" else "L"
			if game.foe and not r.gone.get(part, false) and not r.loose.get(part, 0.0) > 0.0: game.part = part
			if c.plan == "stand": stick = go.call(to) if d > 3.0 else Vector2.ZERO
			elif r.state == "windup" and r.t > 0.72 * r.a.windup * r.fast and d < 6.0 and boy.dodge_wait <= 0.0 and boy.doing() != "dodge":
				boy.release("L"); boy.release("R")
				stick = go.call(Vector2(to.y, -to.x))
				_set_stick(game, stick)
				boy.dodge()
			else:
				stick = go.call(to) if d > 3.0 else Vector2.ZERO
				_set_stick(game, stick)
				if boy.tearable().size(): boy.tear()
				elif boy.combo >= 100.0 and d < 4.0:
					boy.release("L"); boy.release("R"); boy.press("L"); boy.press("R"); boy.release("L"); boy.release("R")
				elif d < 3.8:
					if i % 240 == 0: boy.press("H")
					boy.release(off)
					if game.worn[hand] == "breaker":
						if boy.doing() == "charge":
							if boy.act.t > 0.62: boy.release(hand)
						elif not boy.act: boy.press(hand)
					elif not boy.held[hand]: boy.press(hand)
		_set_stick(game, stick)
		fight.step(1.0 / 60.0)
		if i % 15 == 14:
			var gone: Array = r.gone.keys().filter(func(k: String) -> bool: return r.gone[k])
			gone.sort()
			log_.append([boy.px, boy.pz, boy.yaw, boy.hp, boy.combo, r.px, r.pz, r.yaw, r.hp.body, r.hp.armL, r.hp.armR, r.hp.leg, r.hp.head, game.view.yaw, game.mode, r.state, boy.doing() if boy.doing() else "-", "+".join(gone)])
		if game.mode not in ["fight", "won", "ko"]: break
	_set_stick(game, Vector2.ZERO)
	return log_

var _stick := Vector2.ZERO


func _set_stick(game: Node, v: Vector2) -> void:
	_stick = v
	game.stick = v
	game.hud._pad_stick = v
