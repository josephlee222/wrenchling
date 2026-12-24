extends SceneTree
## Every robotic part goes with every other one, also those that are added later:
## godot --headless --path godot --script res://test/fits.gd
## Puts on every combination there is, one part at a time, first with the head and then with the head last.

func _initialize() -> void: _run.call_deferred()


func _run() -> void:
	var game: Node = root.get_node("Game")
	var data: Node = root.get_node("Data")
	var fight: Node = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	await process_frame
	var places: Array = data.slots.keys()
	var back := places.duplicate()
	back.reverse()
	var sets: Array = [{}]
	for s in places:
		var more: Array = []
		for had: Dictionary in sets:
			for k: String in data.lists[s]:
				if k not in had.values() and not data.is_human(k): more.append(had.merged({s: k}))
		sets = more
	var bad := 0
	for want: Dictionary in sets:
		for order: Array in [places, back]:
			game.new_game()
			game.cells = 20
			for k in game.owned: game.owned[k] = true
			for s: String in order:
				var p: Dictionary = game.plan(s, want[s])
				if p.no: print("FAIL %s: %s" % [want, p.no])
				else: game.put_on(s, want[s])
			var on: Array = game.parts_on()
			if game.worn != want or not want.values().all(func(k: String) -> bool: return k in on) or game.power_used() != int(want.values().reduce(func(n: float, k: String) -> float: return n + game.tuned(k).power, 0.0)):
				bad += 1
				print("FAIL %s became %s" % [want, game.worn])
			for s in ["eyes", "ears"]: # and the free ones that a robotic head brings can always be put back
				if game.plan(s, data.starter(s)).no: bad += 1
	print("%s %d combinations of robotic parts, in two orders" % ["ok  " if not bad else "FAIL", sets.size()])
	quit(1 if bad else 0)
