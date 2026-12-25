extends Node
## Plays the sounds in sounds/ by name, and the pieces of music.

var on := true
var _streams := {}
var _players: Array[AudioStreamPlayer] = []
var _next := 0
var _music := {}


func _ready() -> void:
	process_mode = PROCESS_MODE_ALWAYS
	AudioServer.add_bus_effect(0, AudioEffectHardLimiter.new())
	for n in ["swing", "punch", "clang", "boom", "charge", "full", "warn", "dodge", "hurt", "loose", "creak", "snap", "fit", "pick", "win", "lose", "tap", "cutair", "cut", "buzz", "zap", "shock", "hum", "ping", "horn", "step", "chime", "talk", "train"]:
		_streams[n] = load("res://sounds/%s.wav" % n)
	for i in 14:
		var p := AudioStreamPlayer.new()
		add_child(p)
		_players.append(p)
	for n in ["fight", "calm", "boss"]:
		var p := AudioStreamPlayer.new()
		var s: AudioStreamWAV = load("res://sounds/music_%s.wav" % n)
		s.loop_mode = AudioStreamWAV.LOOP_FORWARD
		s.loop_end = int(round(s.get_length() * s.mix_rate))
		p.stream = s
		add_child(p)
		_music[n] = p


func play(sound: String, pitch := 1.0) -> void:
	if not on or not _streams.has(sound): return
	var p := _players[_next]
	_next = (_next + 1) % _players.size()
	p.stream = _streams[sound]
	p.pitch_scale = randf_range(0.97, 1.03) if sound in ["clang", "punch", "pick"] else pitch
	p.play()


func stop(sound: String) -> void:
	for p in _players: if p.playing and p.stream == _streams[sound]: p.stop()


func music(which: String) -> void: ## "fight", "calm", "boss" or "" for silence
	for n in _music:
		var p: AudioStreamPlayer = _music[n]
		if (n == which and on) != p.playing:
			if p.playing: p.stop()
			else: p.play()


func mute(quiet: bool) -> void:
	on = not quiet
	if quiet: music("")
