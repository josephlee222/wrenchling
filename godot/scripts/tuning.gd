class_name Tuning
## Upgrades at work: a part as it is after tuning, and what a part comes with after a clean tear.
## The upgrades themselves are data (site/data/tuning.js), and each one is a list of [what, how, amount]. A port of site/tuning.js.

static var _built := {}          ## each part as it was last worked out


static func alter(o: Variant, path: Array, how: String, amount: Variant) -> Variant: ## a copy of o with one thing changed. Everything else is shared, so the data never changes
	var list := o is Array
	if not list and not o is Dictionary: return o
	var rest := path.slice(1)
	var out: Variant = o.duplicate()
	if str(path[0]) == "*":
		for i in out.size(): out = alter(out, [i] + rest, how, amount)
		return out
	var i: Variant = path[0]
	if list: i = o.size() - 1 if str(i) == "last" else int(i)
	var there: bool = i >= 0 and i < o.size() if list else o.has(i)
	if rest.size():
		if there: out[i] = alter(o[i], rest, how, amount)
		return out
	match how:
		"drop": out.remove_at(i)
		"=": out[i] = amount
		"+": out[i] = (o[i] if there else 0.0) + amount
		"*": if there: out[i] = o[i] * amount
	return out


static func part(k: String) -> Dictionary: ## a part with its bonus and its upgrades worked in. Its attack, if it has one, is in "hits"
	var bought: Array = Game.tune.get(k, [])
	var bonus: String = Game.trait_of.get(k, "")
	if bought.is_empty() and bonus == "": return Data.parts[k]
	var key := "%s %s" % [bonus, ",".join(bought)]
	if _built.has(k) and _built[k].key == key: return _built[k].part
	var p: Dictionary = Data.parts[k].duplicate()
	var attack: Variant = p.use.move if p.has("use") else p.get("moves")
	if attack is String: p.hits = Data.moves[attack]
	var all: Array = [Data.traits[bonus]] if bonus else []
	for i in bought.size(): all.append(Data.tuning[k][i][bought[i]])
	for u in all:
		for c in u.change: p = alter(p, Array(String(c[0]).split(".")), c[1], c[2] if c.size() > 2 else null)
	_built[k] = {"key": key, "part": p}
	return p


static func hits_of(attack: String, k: String) -> Array: ## the steps of an attack, as this part does them
	return Data.moves[attack] if attack == "broken" else Game.tuned(k).get("hits", Data.moves[attack])


# ---------- tuning with scrap ----------
static func buy(k: String, i: int, id: String) -> String: ## buys, swaps or undoes one step. Returns what to say if it can't be done
	var now: Array = Game.tune.get(k, []).duplicate()
	if i > now.size(): return "Pick one of the first two before these."
	if i < now.size() and now[i] == id: # undo, with everything built on top of it
		for j in range(i, now.size()): Game.scrap += int(Data.tune_cost[j])
		Game.tune[k] = now.slice(0, i)
		return ""
	if i == now.size():
		var cost := int(Data.tune_cost[i])
		if Game.scrap < cost: return "You need %d more scrap for that." % (cost - Game.scrap)
		Game.scrap -= cost
		now.append(id)
	else: now[i] = id # swapping one for the other is free
	Game.tune[k] = now
	Game.hints.tuned = true
	return ""


# ---------- parts that differ ----------
static func traits_for(k: String) -> Array: ## the bonuses it can come with
	return Data.traits.keys().filter(func(t: String) -> bool: return Data.slots[Data.home[k]].noun in Data.traits[t].on and Data.parts[k].power >= Data.traits[t].get("power", 0.0))


static func is_clean(r: Robot, limb: String) -> bool: ## would tearing it off right now be a clean tear?
	return r.state == "frozen" or r.clean > Game.time or Game.boy.sharp > Game.time or r.d.limbs[limb].get("last", false)


static func take(k: String, clean: bool, more := "") -> String: ## a part comes off in one piece. Returns what to tell the player
	var p: Dictionary = Data.parts[k]
	var s: Dictionary = Data.slots[Data.home[k]]
	var it := "%s %s" % [p.name, s.noun]
	var could: Array = traits_for(k).filter(func(t: String) -> bool: return t != Game.trait_of.get(k) and t != Game.rival.get(k)) if clean else []
	var id: String = could[int(Data.dice() * could.size())] if could.size() else ""
	var bonus: Dictionary = Data.traits.get(id, {})
	if not Game.owned[k]:
		Game.owned[k] = true
		Game.got.append(k)
		if id == "": return "You got the %s!%s" % [it, more]
		Game.trait_of[k] = id
		return "Clean tear! You got the %s. Bonus: %s. %s" % [it, bonus.name, bonus.text]
	if id == "":
		Game.scrap += int(p.spare)
		return "%s %s %s. Stripped for %d scrap." % ["Spare" if s.get("many", false) else "A spare", p.name, s.one, p.spare]
	if not Game.trait_of.has(k) or Game.rival.has(k): Game.scrap += int(p.spare) # the copy that has to go
	if Game.trait_of.has(k):
		Game.rival[k] = id
		return "Clean tear! Bonus: %s. Choose which %s to keep at the workbench." % [bonus.name, it]
	Game.trait_of[k] = id
	Game.cond[k] = 100.0
	return "Clean tear! Bonus: %s. %s The plain one is now %d scrap." % [bonus.name, bonus.text, p.spare]


static func keep(k: String, fresh: bool) -> void: ## of two copies, one stays and the other becomes scrap
	if not Game.rival.has(k): return
	if fresh:
		Game.trait_of[k] = Game.rival[k]
		Game.cond[k] = 100.0
	Game.rival.erase(k)
	Game.scrap += int(Data.parts[k].spare)
