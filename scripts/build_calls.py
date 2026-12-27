"""Records the calls in scripts/calls.py with Sarvam and mixes them like real phone calls.

Usage: SARVAM_API_KEY=... python3 scripts/build_calls.py [call ...]     (needs numpy and ffmpeg)
Writes public/calls/*.m4a and src/site/calls.json (who says what, when, and how loud).
Each line is recorded a few times and the best take is kept. Takes stay in .voice/, so only changed lines cost money.
"""
import base64, difflib, hashlib, json, os, pathlib, re, subprocess, sys, tempfile, time, unicodedata, urllib.error, urllib.request, uuid, wave
from concurrent.futures import ThreadPoolExecutor

import numpy as np

from calls import CALLS

ROOT = pathlib.Path(__file__).resolve().parents[1]
TAKES, OUT, INDEX = ROOT / ".voice", ROOT / "public/calls", ROOT / "src/site/calls.json"
SR, STEP = 48000, 0.05  # one loudness value every 50 ms
TEMPERATURES = (.6, .75, .9)  # higher is livelier, and slips more often; the check below catches the slips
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


def record(line, temperature):
    words = line.get("say", line["text"])
    name = hashlib.sha1(f"{words}|{line['voice']}|{temperature}".encode()).hexdigest()[:16]
    sound, heard = TAKES / f"{name}.wav", TAKES / f"{name}.txt"
    if not sound.exists():
        reply = ask("text-to-speech", json.dumps({
            "text": words, "language_code": code(line["lang"]), "speaker": line["voice"], "model": "bulbul:v4-flash", "pace": 1.0,
            "temperature": temperature, "speech_sample_rate": SR, "output_audio_codec": "wav"}).encode(), "application/json")
        sound.write_bytes(base64.b64decode(reply["audios"][0]))
    if not heard.exists():
        cut = uuid.uuid4().hex
        field = lambda k, v: f'--{cut}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
        body = field("model", "saaras:v3") + field("language_code", code(line["lang"])) + field("mode", "codemix") + (
            f'--{cut}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n').encode() + sound.read_bytes() + f"\r\n--{cut}--\r\n".encode()
        heard.write_text(ask("speech-to-text", body, f"multipart/form-data; boundary={cut}")["transcript"])
    return sound, heard.read_text()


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


def plain(text):
    return "".join(c for c in unicodedata.normalize("NFC", text.lower()) if unicodedata.category(c)[0] in "LM")


def best(line):
    takes = []
    for t in TEMPERATURES:
        path, heard = record(line, t)
        right = difflib.SequenceMatcher(None, plain(line.get("say", line["text"])), plain(heard)).ratio()
        takes.append((round(right, 2), round(melody(path), 2), path, heard))
    top = max(t[0] for t in takes)
    return max((t for t in takes if t[0] >= top - .04), key=lambda t: min(t[1], 5.0))


PHONE = "highpass=f=230,lowpass=f=5200,equalizer=f=1700:t=q:w=1:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=5:release=90"
CLEAN = "highpass=f=70,equalizer=f=170:t=q:w=1:g=1.2,equalizer=f=4200:t=q:w=1.2:g=1.2,acompressor=threshold=-21dB:ratio=2.2:attack=8:release=140"
IN_ROOM = "highpass=f=75,equalizer=f=220:t=q:w=1:g=1,acompressor=threshold=-21dB:ratio=2:attack=8:release=140"


def voice(line, path):
    x = samples(path, filters=IN_ROOM if line.get("room") else CLEAN if line["who"] == "a" else PHONE)
    loud = np.flatnonzero(np.abs(x) > .012)
    x = x[max(loud[0] - 900, 0):loud[-1] + 3600]
    level = np.sqrt(np.mean(x[np.abs(x) > .02] ** 2))
    x = x * (.12 / level)
    fade = np.linspace(0, 1, 480)
    x[:480] *= fade
    x[-480:] *= fade[::-1]
    return x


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
    for line, take in zip(lines, takes):
        x = voice(line, take[2])
        start = at + line["gap"]
        if "scene" in line:  # the picture moves on while nobody is talking
            scenes.append([line["scene"], round(0 if not scenes else at + min(line["gap"], 1.2) * .5, 2)])
        if "ping" in line:
            extra.append((start + line["ping"], ping()))
        placed.append((start, x, line.get("room")))
        at = start + len(x) / SR
        turns.append({"who": line["who"], "from": round(start, 2), "to": round(at, 2), "text": line["text"].replace("'", "’"), "en": line.get("en", ""), "lang": line["lang"]})
    n = int((at + (1.6 if scenes else .45)) * SR)
    pings = [round(when, 2) for when, _ in extra]
    dry, left, right = np.zeros(n), np.zeros(n), np.zeros(n)
    for start, x, room in placed:
        i = int(start * SR)
        dry[i:i + len(x)] += x
        left[i:i + len(x)] += x + (echo(x, 1) * .16 if room else 0)
        right[i:i + len(x)] += x + (echo(x, 2) * .16 if room else 0)
    if scenes:
        extra.append((.25, ringing(2.2)))
    for start, x in extra:
        i = int(start * SR)
        left[i:i + len(x)] += x
        right[i:i + len(x)] += x
    if not name.startswith("hello"):
        left += air(n, 90, 3200) * .0011
        right += air(n, 90, 3200) * .0011
    step = int(SR * STEP)
    rms = np.sqrt([np.mean(dry[i:i + step] ** 2) for i in range(0, n, step)])
    env = np.clip(rms / np.percentile(rms[rms > .005], 95), 0, 1)
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as f:
            f.setnchannels(2), f.setsampwidth(2), f.setframerate(SR)
            f.writeframes((np.clip(np.stack([left, right], 1), -1, 1) * 32767).astype(np.int16).tobytes())
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp.name, "-af", "loudnorm=I=-17:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "144k", "-movflags", "+faststart", OUT / f"{name}.m4a"], check=True)
    assert all(a["to"] <= b["from"] for a, b in zip(turns, turns[1:])), name
    return {"secs": round(n / SR, 2), "env": [int(round(v * 99)) for v in env], "turns": turns, **({"scenes": scenes, "pings": pings} if scenes else {})}


if __name__ == "__main__":
    TAKES.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = {k: v for k, v in CALLS.items() if not sys.argv[1:] or k in sys.argv[1:]}
    with ThreadPoolExecutor(10) as pool:
        jobs = {k: [pool.submit(best, line) for line in lines] for k, lines in wanted.items()}
        takes = {k: [j.result() for j in js] for k, js in jobs.items()}
        done = {k: pool.submit(build, k, wanted[k], takes[k]) for k in wanted}
        old = json.loads(INDEX.read_text()) if INDEX.exists() else {}
        result = {k: done[k].result() if k in done else old[k] for k in CALLS if k in done or k in old}
    INDEX.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
    for k, rows in takes.items():
        print(k, result[k]["secs"])
        for line, (right, tune, _, heard) in zip(wanted[k], rows):
            if right < .9 or tune < 2:
                print(f"   check: {right} {tune} {line.get('say', line['text'])}  ->  {heard}")
