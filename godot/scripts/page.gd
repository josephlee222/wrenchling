class_name Page
## The web page around the game, in the browser version only: old saves, offline play, new versions, the home screen
## icon and the full screen. The page's own half is tools/page.html. On a phone app or as a Windows program none of it is there.

const OLD := {"wrenchling-first-fight": Game.SAVE, "wrenchling-scrapyard": Game.SAVE_YARD} ## the saves of the first browser game -> ours
const PLACES := ["head", "eyes", "ears", "legs"] ## the first game kept these by name, and the two arms apart

static var _page: JavaScriptObject
static var _changed: JavaScriptObject ## has to be kept, or the page can't call it any more


static func here() -> bool: return OS.has_feature("web")


static func start(changed: Callable) -> void: ## changed: called when the page has something new to say
	if not here(): return
	_page = JavaScriptBridge.get_interface("wrench")
	if not _page: return
	_changed = JavaScriptBridge.create_callback(func(_args: Array) -> void: changed.call())
	_page.changed = _changed


static func note() -> String: return str(_page.note) if _page else ""      ## such as "Ready to play offline"
static func has(what: String) -> bool: return bool(_page[what]) if _page else false ## update, install, full: what can be done now
static func please(what: String) -> void: ## does it
	if _page: _page.please(what)


# ---------- saves of the first browser game ----------
static func kept(key: String) -> String: ## what the first game wrote down in this browser under that name
	if not here(): return ""
	var t: Variant = JavaScriptBridge.eval("(() => { try { return localStorage.getItem(%s) || '' } catch (e) { return '' } })()" % JSON.stringify(key))
	return t if t is String else ""


static func bring_saves(read := kept) -> Array: ## takes them over once. Ours stay as they are, and so do the old ones. Returns what it wrote
	var brought := []
	for key: String in OLD:
		if Game.read_save(OLD[key]): continue
		var text: String = read.call(key)
		var s := convert_save(JSON.parse_string(text)) if text else {}
		if not s: continue
		var f := FileAccess.open(OLD[key], FileAccess.WRITE)
		if not f: continue
		f.store_string(JSON.stringify(s))
		brought.append(OLD[key])
	return brought


static func convert_save(old: Variant) -> Dictionary: ## nothing if it is broken
	if not old is Dictionary or not _number(old.get("round")) or old.round < 1: return {}
	var s := {"round": old.round, "scrap": old.scrap if _number(old.get("scrap")) else 0, "met": old.met if old.get("met") is Array else ["loader", "courier"], "worn": {}}
	for k in ["owned", "cond", "tune", "trait", "rival"]: s[k] = _dict(old, k)
	for k in s.cond.keys():
		if not _number(s.cond[k]): s.cond.erase(k)
	for k in s.tune.keys():
		if not s.tune[k] is Array: s.tune.erase(k)
	var arms := _dict(old, "arms")
	for place in ["L", "R"]:
		if arms.get(place) is String: s.worn[place] = arms[place]
	for place in PLACES:
		if old.get(place) is String: s.worn[place] = old[place]
	if old.get("yard") is Dictionary:
		var y: Dictionary = old.yard
		s.yard = {"bench": y.bench if y.get("bench") is String else "home", "done": bool(y.get("done", false)), "time": y.time if _number(y.get("time")) else 0, "scrapped": y.scrapped if _number(y.get("scrapped")) else 0}
		for k in ["open", "cleared", "found"]: s.yard[k] = _dict(y, k)
	return s


static func _dict(from: Dictionary, k: String) -> Dictionary: return from[k] if from.get(k) is Dictionary else {}
static func _number(v: Variant) -> bool: return v is float or v is int
