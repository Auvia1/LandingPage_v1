"""Records the calls in scripts/calls.py with Sarvam and mixes them like real phone calls.

Usage: SARVAM_API_KEY=... python3 scripts/build_calls.py [call ...]     (needs numpy and ffmpeg)
Writes public/calls/*.m4a and src/site/calls.json (who says what, when, and how loud).
Each line is recorded once to learn how fast the voice reads it, then a few times at the speed of a real phone call, and
the best take is kept. Takes stay in .voice/, so only changed lines cost money.
"""
import base64, difflib, hashlib, json, os, pathlib, re, subprocess, sys, tempfile, time, unicodedata, urllib.error, urllib.request, uuid, wave
from concurrent.futures import ThreadPoolExecutor

import numpy as np

from calls import CALLS

ROOT = pathlib.Path(__file__).resolve().parents[1]
TAKES, OUT, INDEX = ROOT / ".voice", ROOT / "public/calls", ROOT / "src/site/calls.json"
SR, STEP = 48000, 0.05  # one loudness value every 50 ms
TEMPERATURES = (.55, .7, .85)  # higher is livelier, and slips more often; the check below catches the slips
RATE = {"en": 5.0, "hi": 7.0, "te": 6.8, "ta": 6.0}  # syllables a second in an unhurried phone call; the voices read slower than this
FASTEST, PAUSE = 1.22, .22  # the most a voice is sped up, and the silence inside a line above which it is shortened
rng = np.random.default_rng(7)


def ask(path, body, kind):
    request = urllib.request.Request(f"https://api.sarvam.ai/{path}", body, {"api-subscription-key": os.environ["SARVAM_API_KEY"], "Content-Type": kind, "User-Agent": "curl/8"})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(request, timeout=60) as reply:
                return json.load(reply)
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503) or attempt == 5:
                raise SystemExit(f"Sarvam {error.code}: {error.read().decode()[:300]}")
            time.sleep(2 * (attempt + 1))


def code(lang):
    return "od-IN" if lang == "or" else f"{lang}-IN"


def record(line, temperature, pace, listen=True):
    words = line.get("say", line["text"])
    name = hashlib.sha1(f"{words}|{line['voice']}|{temperature}|{pace}".encode()).hexdigest()[:16]
    sound, heard = TAKES / f"{name}.wav", TAKES / f"{name}.txt"
    if not sound.exists():
        reply = ask("text-to-speech", json.dumps({
            "text": words, "language_code": code(line["lang"]), "speaker": line["voice"], "model": "bulbul:v4-flash", "pace": pace,
            "temperature": temperature, "speech_sample_rate": SR, "output_audio_codec": "wav"}).encode(), "application/json")
        sound.write_bytes(base64.b64decode(reply["audios"][0]))
    if listen and not heard.exists():
        cut = uuid.uuid4().hex
        field = lambda k, v: f'--{cut}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
        body = field("model", "saaras:v3") + field("language_code", code(line["lang"])) + field("mode", "codemix") + (
            f'--{cut}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n').encode() + sound.read_bytes() + f"\r\n--{cut}--\r\n".encode()
        heard.write_text(ask("speech-to-text", body, f"multipart/form-data; boundary={cut}")["transcript"])
    return sound, heard.read_text() if listen else ""


def samples(path, rate=SR, filters="anull"):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-af", filters, "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def melody(path):
    """How much the voice rises and falls, in semitones: a flat reading is what sounds like a machine."""
    x, found = samples(path, 16000), []
    for i in range(0, len(x) - 1600, 160):
        w = x[i:i + 1600]
        if np.sqrt(np.mean(w * w)) < .02:
            continue
        a = np.fft.irfft(np.abs(np.fft.rfft(w - w.mean(), 4096)) ** 2)[:240]
        lag = 38 + int(np.argmax(a[38:228]))
        if a[lag] > .45 * a[0]:
            found.append(16000 / lag)
    s = 12 * np.log2(np.array(found) / np.median(found)) if found else np.zeros(1)
    return float(np.std(s[np.abs(s) < 11]))


def syllables(text):
    n = 0
    for word in re.findall(r"[A-Za-z']+|[^\x00-\x7f]+", text):
        if word[0].isascii():
            n += max(1, len(re.findall(r"[aeiouy]+", re.sub(r"e$", "", word.lower()))))
        else:
            n += max(1, sum(unicodedata.category(c) == "Lo" for c in word) - sum(unicodedata.combining(c) == 9 for c in word))
    return n


def silences(x, rate):
    """Quiet stretches between the first and the last sound, as (start, end) in samples."""
    step = rate // 100
    loud = np.sqrt([np.mean(x[i:i + step] ** 2) for i in range(0, len(x) - step, step)])
    on = np.flatnonzero(loud > np.percentile(loud, 95) * .06)
    return [(int(a + 1) * step, int(b) * step) for a, b in zip(on, on[1:]) if b - a > 8], (int(on[0]) * step, int(on[-1] + 1) * step)


def tighten(x, most):
    """Takes out most of what a silence inside a line has over `most` seconds. Not all: pauses of one length sound like a machine."""
    n = int(.008 * SR)
    fade = np.linspace(0, 1, n)
    for a, b in reversed(silences(x, SR)[0]):
        extra = int(((b - a) - most * SR) * .65)
        if extra > n:
            i = (a + b - extra) // 2
            x = np.concatenate([x[:i], x[i:i + n] * (1 - fade) + x[i + extra:i + extra + n] * fade, x[i + extra + n:]])
    return x


def speed(line, path):
    """Syllables a second, once the silences are cut."""
    x = samples(path, 16000)
    quiet, (a, b) = silences(x, 16000)
    return syllables(line.get("say", line["text"])) / max((b - a - sum(max(0, q - p - PAUSE * 16000) * .65 for p, q in quiet)) / 16000, .2)


def plain(text):
    return "".join(c for c in unicodedata.normalize("NFC", text.lower()) if unicodedata.category(c)[0] in "LM")


def wanted_speed(line):
    return RATE.get(line["lang"], 6.3) * (.82 if syllables(line.get("say", line["text"])) < 7 else 1)  # short answers are never rushed


def pace_of(line, lines):
    """One pace for everything a person says in a call, so nobody speeds up from line to line; `feel` moves it a little."""
    mine = [l for l in lines if l["voice"] == line["voice"]]
    size = [syllables(l.get("say", l["text"])) for l in mine]
    takes = sum(n / speed(l, record(l, .7, 1.0, False)[0]) for n, l in zip(size, mine))
    pace = takes / sum(n / wanted_speed(l) for n, l in zip(size, mine))
    return round(float(np.clip(np.clip(pace, .95, FASTEST if sum(size) > 8 else 1.1) * line["feel"], .9, FASTEST + .06)), 2)


def best(line, lines):
    want, pace = wanted_speed(line) * line["feel"], pace_of(line, lines)
    takes = []
    for t in TEMPERATURES:
        path, heard = record(line, t, pace)
        right = difflib.SequenceMatcher(None, plain(line.get("say", line["text"])), plain(heard)).ratio()
        fast, tune = speed(line, path), melody(path)
        takes.append((round(right, 2), round(tune, 2), path, heard, round(fast, 1), pace, abs(np.log(fast / want)) * 3 + abs(tune - 3.2) / 3))
    top = max(t[0] for t in takes)
    return min((t for t in takes if t[0] >= top - .04), key=lambda t: t[6])  # neither flat nor sing-song, at the right speed


PHONE = "highpass=f=230,lowpass=f=5200,equalizer=f=1700:t=q:w=1:g=2.5,acompressor=threshold=-20dB:ratio=2:attack=8:release=120"
CLEAN = "highpass=f=70,equalizer=f=170:t=q:w=1:g=1.2,equalizer=f=4200:t=q:w=1.2:g=1.2,acompressor=threshold=-20dB:ratio=1.5:attack=12:release=160"
IN_ROOM = "highpass=f=75,equalizer=f=220:t=q:w=1:g=1,acompressor=threshold=-20dB:ratio=1.5:attack=12:release=160"


def voice(line, path):
    x = tighten(samples(path, filters=IN_ROOM if line.get("room") else CLEAN if line["who"] == "a" else PHONE), PAUSE)
    loud = np.flatnonzero(np.abs(x) > .012)
    return x[max(loud[0] - 900, 0):loud[-1] + 3000]


def level(lines, sounds):
    """One loudness for each person in a call, so a quiet word stays quieter than an excited one."""
    rms = [np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) for x in sounds]
    fade = np.linspace(0, 1, 480)
    for i, (line, x) in enumerate(zip(lines, sounds)):
        usual = np.median([r for l, r in zip(lines, rms) if l["who"] == line["who"]])
        x = x * (.12 / rms[i]) * np.clip(rms[i] / usual, .75, 1.3)
        x[:480] *= fade
        x[-480:] *= fade[::-1]
        yield x


def air(n, low, high):
    """Soft noise between two pitches: the sound of a line or a room with nobody talking."""
    spectrum = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    x = np.fft.irfft(spectrum * (f > low) * (f < high) / np.sqrt(np.maximum(f, 40)), n)
    return x / np.std(x)


def echo(x, seed):
    n = int(.32 * SR)
    r = np.random.default_rng(seed)
    room = r.standard_normal(n) * np.exp(-np.linspace(0, 7.5, n))
    room[:int(.006 * SR)] = 0
    size = len(x) + n
    wet = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(room / np.sqrt(np.sum(room ** 2)), size), size)[:len(x)]
    return wet


def ringing(secs):
    """The ringing tone heard in India: 400 Hz, softened by 25 Hz, 0.4 s on, 0.2 off, 0.4 on, then a pause."""
    t = np.arange(int(secs * SR)) / SR
    on = (np.mod(t, 3) < .4) | ((np.mod(t, 3) > .6) & (np.mod(t, 3) < 1))
    return .05 * np.sin(2 * np.pi * 400 * t) * (.6 + .4 * np.sin(2 * np.pi * 25 * t)) * np.convolve(on, np.ones(480) / 480, "same")


def ping():
    t = np.arange(int(.7 * SR)) / SR
    return .055 * sum(np.where(t > at, np.sin(2 * np.pi * f * (t - at)) * np.exp(-np.maximum(t - at, 0) * 11), 0) for f, at in ((1046.5, 0), (1568, .11)))


def build(name, lines, takes):
    placed, turns, scenes, extra, at = [], [], [], [], 0.0  # extra: (when, sound) for the rings and pings
    for line, x in zip(lines, level(lines, [voice(line, take[2]) for line, take in zip(lines, takes)])):
        start = at + line["gap"]
        if "scene" in line:  # the picture moves on while nobody is talking
            scenes.append([line["scene"], round(0 if not scenes else at + min(line["gap"], 1.2) * .4, 2)])
        if "ping" in line:
            extra.append((start + (line["ping"] * len(x) / SR if line["ping"] > 0 else line["ping"]), ping()))
        placed.append((start, x, line.get("room")))
        at = start + len(x) / SR
        turns.append({"who": line["who"], "from": round(start, 2), "to": round(at, 2), "text": line["text"].replace("'", "’"), "en": line.get("en", ""), "lang": line["lang"]})
    n = int((at + (1.4 if scenes else .35)) * SR)
    pings = [round(when, 2) for when, _ in extra]
    dry, left, right = np.zeros(n), np.zeros(n), np.zeros(n)
    for start, x, room in placed:
        i = int(start * SR)
        dry[i:i + len(x)] += x
        left[i:i + len(x)] += x + (echo(x, 1) * .16 if room else 0)
        right[i:i + len(x)] += x + (echo(x, 2) * .16 if room else 0)
    if scenes:
        extra.append((.2, ringing(1.1)))
    for start, x in extra:
        i = int(start * SR)
        left[i:i + len(x)] += x
        right[i:i + len(x)] += x
    if not name.startswith("hello"):
        left += air(n, 90, 3200) * .0018
        right += air(n, 90, 3200) * .0018
    step = int(SR * STEP)
    rms = np.sqrt([np.mean(dry[i:i + step] ** 2) for i in range(0, n, step)])
    env = np.clip(rms / np.percentile(rms[rms > .005], 95), 0, 1)
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as f:
            f.setnchannels(2), f.setsampwidth(2), f.setframerate(SR)
            f.writeframes((np.clip(np.stack([left, right], 1), -1, 1) * 32767).astype(np.int16).tobytes())
        aim = "loudnorm=I=-17:TP=-1.5:LRA=11"
        heard = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp.name, "-af", f"{aim}:print_format=json", "-f", "null", "-"], capture_output=True, text=True, check=True).stderr
        m = json.JSONDecoder().raw_decode(heard[heard.rindex("{"):])[0]
        gain = min(-17 - float(m["input_i"]), -1.5 - float(m["input_tp"]) + 4)  # one gain for the whole call: nothing pumps between the lines
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp.name, "-af", f"volume={gain}dB,alimiter=limit=0.84:attack=3:release=60:level=0", "-ar", "48000", "-c:a", "aac", "-b:a", "144k", "-movflags", "+faststart", OUT / f"{name}.m4a"], check=True)
    assert all(a["from"] < b["from"] and a["to"] <= b["from"] + .4 for a, b in zip(turns, turns[1:])), name  # a "yeah" may start before the other has finished
    return {"v": hashlib.sha1((OUT / f"{name}.m4a").read_bytes()).hexdigest()[:8], "secs": round(n / SR, 2), "env": [int(round(v * 99)) for v in env], "turns": turns, **({"scenes": scenes, "pings": pings} if scenes else {})}


if __name__ == "__main__":
    TAKES.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = {k: v for k, v in CALLS.items() if not sys.argv[1:] or k in sys.argv[1:]}
    with ThreadPoolExecutor(10) as pool:
        list(pool.map(lambda line: record(line, .7, 1.0, False), {f"{l.get('say', l['text'])}|{l['voice']}": l for lines in wanted.values() for l in lines}.values()))
        jobs = {k: [pool.submit(best, line, lines) for line in lines] for k, lines in wanted.items()}
        takes = {k: [j.result() for j in js] for k, js in jobs.items()}
        done = {k: pool.submit(build, k, wanted[k], takes[k]) for k in wanted}
        old = json.loads(INDEX.read_text()) if INDEX.exists() else {}
        result = {k: done[k].result() if k in done else old[k] for k in CALLS if k in done or k in old}
    INDEX.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
    for k, rows in takes.items():
        print(k, result[k]["secs"])
        for line, (right, tune, _, heard, fast, pace, _) in zip(wanted[k], rows):
            print(f"   {'CHECK' if right < .88 or tune < 1.5 else '     '} right {right} melody {tune} speed {fast} pace {pace}  {line.get('say', line['text'])}" + (f"  ->  {heard}" if right < .88 else ""))
