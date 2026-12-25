extends SceneTree
## Saves of the first browser game, good and broken, and the settings:
## godot --headless --path godot --script res://test/saves.gd
## The saves below are what site/core.js writes. test/godot_site.js does the same with the real page.

const YARD := {"met": ["loader", "courier"], "round": 1, "scrap": 57, "best": 0, "arms": {"L": "breaker", "R": "human"}, "legs": "swiftLegs", "head": "human", "eyes": "own", "ears": "own",
	"owned": {"breaker": true, "swiftLegs": true, "volt": false}, "cond": {"breaker": 41.5, "swiftLegs": 88}, "tune": {"breaker": []}, "trait": {}, "rival": {},
	"yard": {"open": {"wall": true}, "cleared": {"first": true}, "found": {"battery": true}, "bench": "home", "done": false, "time": 431, "scrapped": 5}}

var game: Node
var failed := 0


func _initialize() -> void: _run.call_deferred()


func check(what: String, ok: bool) -> void:
	if not ok: failed += 1
	print("%s %s" % ["ok  " if ok else "FAIL", what])


func clear() -> void:
	for f in ["trial", "yard", "settings"]: DirAccess.remove_absolute(ProjectSettings.globalize_path("user://%s.json" % f))


func _run() -> void:
	game = root.get_node("Game")
	var data := root.get_node("Data")
	var page: GDScript = load("res://scripts/page.gd")
	var prefs: GDScript = load("res://scripts/prefs.gd")
	clear()
	var s := YARD.duplicate(true)
	for place in ["head", "eyes", "ears"]: s[place] = data.starter(place)
	s.arms.R = data.starter("R")
	var first: String = data.tuning.breaker[0].keys()[0]
	s.tune.breaker = [first]
	var fights := s.duplicate(true)
	fights.erase("yard")
	fights.round = 6
	var kept := {"wrenchling-first-fight": JSON.stringify(fights), "wrenchling-scrapyard": JSON.stringify(s)}
	var read := func(k: String) -> String: return kept.get(k, "")
	check("both saves come over", page.bring_saves(read).size() == 2)
	game.new_game()
	check("the practice fights go on", game.load_save() and game.round_no == 6 and game.scrap == 57)
	check("with his parts, their wear and their upgrades", game.worn.L == "breaker" and game.worn.legs == "swiftLegs" and game.worn.R == data.starter("R") and is_equal_approx(game.cond.breaker, 41.5) and game.tune.breaker == [first])
	check("what was robotic has no human part any more, and the rest still has", game.gone.has("L") and game.gone.has("legs") and not game.gone.has("R") and not game.gone.has("head"))

	var fight: Node = load("res://scenes/main.tscn").instantiate()
	fight.automatic = false
	root.add_child(fight)
	await process_frame
	load("res://scripts/story.gd").on = false # story.gd tests that
	fight.enter_yard(false)
	check("the scrapyard goes on: gates, robots, finds", game.yard.open.has("wall") and game.yard.cleared.has("first") and game.yard.found.has("battery") and game.yard.scrapped == 5 and game.cells == 1)
	fight.show_title()

	var full := s.duplicate(true)   # robotic eyes and ears under a Breaker head used to do nothing, and cost nothing
	full.erase("yard")
	full.merge({"worn": {"head": "breakerHead", "eyes": "voltEyes", "ears": "swiftEars", "R": "swift", "L": data.starter("L"), "legs": data.starter("legs")}, "owned": {"breakerHead": true, "voltEyes": true, "swiftEars": true, "swift": true}, "gone": {"head": true, "eyes": true, "ears": true, "R": true}}, true)
	game.new_game()
	game.unpack(full); game.keep_to_limit()
	check("robotic eyes and ears work again on a Breaker head, within his power (%d of %d)" % [game.power_used(), game.power_max()], game.power_used() == game.power_max() and game.worn.eyes == "voltEyes" and game.worn.ears == "swiftEars" and game.idle.size() == 1)
	game.new_game()

	kept["wrenchling-scrapyard"] = JSON.stringify(fights)
	check("only once: a save of this version is never written over", page.bring_saves(read).is_empty())

	for bad: Variant in ["", "{", "null", "[]", "7", "\"x\"", "{}", '{"round":0}', '{"round":"4"}']:
		clear()
		kept["wrenchling-first-fight"] = bad
		kept.erase("wrenchling-scrapyard")
		check("nothing from a broken save: %s" % bad, page.bring_saves(read).is_empty() and game.read_save(game.SAVE).is_empty())
	clear()
	kept["wrenchling-first-fight"] = '{"round":3,"scrap":"many","met":3,"arms":[],"legs":{},"head":"nothing","owned":null,"cond":{"breaker":"x"},"tune":{"breaker":5,"volt":["gone"]},"trait":7,"rival":{"breaker":"none"}}'
	kept["wrenchling-scrapyard"] = '{"round":1,"arms":{"L":"no such arm"},"yard":{"open":[],"cleared":{"nobody":true},"found":5,"bench":"moon","time":"late"}}'
	page.bring_saves(read)
	game.new_game()
	check("a save that is half broken keeps what can be read", game.load_save() and game.round_no == 3 and game.scrap == 0 and game.worn.head == data.starter("head"))
	load("res://scripts/story.gd").on = false # story.gd tests that
	fight.enter_yard(false)
	check("in the scrapyard too", game.worn.L == data.starter("L") and game.yard.bench == "home")
	fight.show_title()

	clear()
	prefs.start()
	check("settings start in the middle", prefs.now.mouse == 5 and is_equal_approx(prefs.mouse_rate(), 1.0) and prefs.now.sound)
	prefs.put("mouse", 7)
	prefs.put("sound", false)
	prefs.start()
	check("and are kept", prefs.now.mouse == 7 and not prefs.now.sound and is_equal_approx(prefs.mouse_rate(), 1.5625))
	var f := FileAccess.open(prefs.FILE, FileAccess.WRITE)
	f.store_string('{"mouse":99,"sound":"loud"}')
	f.close()
	prefs.start()
	check("nonsense in them does no harm", prefs.now.mouse == 9 and prefs.now.sound)
	clear()
	print("all good" if not failed else "%d FAILED" % failed)
	quit(1 if failed else 0)
