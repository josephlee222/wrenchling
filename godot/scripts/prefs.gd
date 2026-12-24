class_name Prefs
## The player's settings, kept apart from the saved games so that starting over leaves them alone.

const FILE := "user://settings.json"
const FIRST := {"mouse": 5, "sound": true, "rate": false, "full": false} ## mouse: 1 to MOUSE.most
const MOUSE := {"most": 9, "middle": 5, "step": 1.25} ## each step turns the view that much faster
const OLD := "wrenchling-settings" ## where the first browser game kept them

static var now := {}


static func start() -> void:
	now = FIRST.duplicate()
	var text := FileAccess.get_file_as_string(FILE) if FileAccess.file_exists(FILE) else Page.kept(OLD)
	var s: Variant = JSON.parse_string(text) if text else null
	if not s is Dictionary: return
	for k in now:
		if s.has(k) and (s[k] is bool) == (now[k] is bool) and (s[k] is bool or s[k] is float): now[k] = s[k]
	now.mouse = clampi(int(now.mouse), 1, MOUSE.most)


static func put(k: String, v: Variant) -> void:
	now[k] = v
	var f := FileAccess.open(FILE, FileAccess.WRITE)
	if f: f.store_string(JSON.stringify(now))


static func mouse_rate() -> float: return pow(MOUSE.step, now.mouse - MOUSE.middle)
