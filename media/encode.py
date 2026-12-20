from film import *
from PIL import ImageFont


def stamp(t):
    n = round(t * 1000)
    return f"00:{n//60000:02d}:{n//1000%60:02d}.{n%1000:03d}"


def overlay_image(title, caption, cover=False):
    canvas = Image.new("RGBA", (1280, 720))
    d = ImageDraw.Draw(canvas)

    def text(y, s, n, fill="white"):
        font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", n)
        d.text((640, y), s, font=font, fill=fill, anchor="mm")

    if cover:
        d.rectangle((0, 0, W, H), fill="#072d65ee")
        canvas.alpha_composite(logo.resize((332, 332)), (474, 81))
        text(474, title, 31)
        text(548, "Bersama Wujudkan Lingkungan Bebas Asap Rokok", 26, "#94dbff")
    else:
        d.rounded_rectangle((25, 18, 1255, 86), 25, fill="#062d65f8")
        canvas.alpha_composite(logo.resize((62, 62)), (36, 21))
        text(52, title, 27)
        if caption:
            a = textwrap.wrap(caption, 74)
            d.rounded_rectangle(
                (40, 695 - 34 * len(a) - 21, 1240, 695), 20, fill="#062d65ef"
            )
            for idx, s in enumerate(a):
                text(667 - 34 * (len(a) - idx - 1), s, 26)
    texture.write(canvas.tobytes())


def chunks(line):
    parts = []
    part = ""
    for word in line.split():
        part = (part + " " + word).strip()
        if (len(part) > 44 and word[-1] in ".?!,") or len(part) > 94:
            parts.append(part)
            part = ""
    if part:
        parts.append(part)
    if len(parts) > 1 and len(parts[-1]) < 16:
        trailing = parts.pop()
        parts[-1] += " " + trailing
    return parts


sections = Path("media/naskah.md").read_text("utf8").split("## ")[1:]
for i in range(5):
    if len(sys.argv) > 1 and "poster" not in sys.argv and str(i + 1) not in sys.argv:
        continue
    title, *lines = sections[i].strip().splitlines()
    lines = list(filter(bool, lines))
    D = [90, 120, 105, 120, 90][i]
    delta = D / 6
    N = 22050
    wav = np.zeros(D * N, dtype="f")
    events = {}
    vtt = "WEBVTT\n\n"
    for j, line in enumerate(lines):
        with wave.open(f".local/voice/{i}-{j*2}.wav") as w:
            sound = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype("f")
        t = j * delta + (delta - len(sound) / N) / 2
        k = round(t * N)
        wav[k : k + len(sound)] = sound * 24500 / max(1, abs(sound).max())
        for part in chunks(line):
            end = t + len(sound) / N * (len(part) + 1) / (len(line) + 1)
            vtt += stamp(t) + " --> " + stamp(end) + "\n" + part + "\n\n"
            events[round(t * 30)] = part
            t = end
        events[round(t * 30)] = ""
    for k in range(D * 2):
        t = np.arange(N // 2) / N
        freq = 261.63 * 2 ** (
            ([0, 4, 7, 11, 9, 7, 4, 2, 5, 9, 12, 9, 7, 4, 2, 4][(k + 4 * i) % 16]) / 12
        )
        wav[k * N // 2 : (k + 1) * N // 2] += (
            1100 * np.sin(2 * pi * freq * t) * np.exp(-6 * t) * np.minimum(1, t * 70)
        )
    base = "public/video/" + str(i + 1)
    Path(base + ".vtt").write_text(vtt, "utf8")
    with wave.open(f".local/score{i}.wav", "wb") as w:
        w.setparams((1, 2, N, 0, "NONE", ""))
        w.writeframes(wav.astype("<i2").tobytes())
    overlay_image(title, chunks(lines[0])[0])
    frame = scene(i, 0, 4)
    Image.frombytes("RGB", (W, H), frame).transpose(
        Image.Transpose.FLIP_TOP_BOTTOM
    ).resize((960, 540)).save(base + ".png")
    if "poster" in sys.argv:
        continue
    if len(sys.argv) > 1 and str(i + 1) not in sys.argv:
        continue
    cmd = [
        ff,
        "-y",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        "1920x1080",
        "-r",
        "30",
        "-i",
        "pipe:0",
        "-i",
        f".local/score{i}.wav",
        "-vf",
        "vflip",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-threads",
        "4",
        "-crf",
        "23",
        "-preset",
        "veryfast",
        "-c:a",
        "aac",
        "-ar",
        "44100",
        "-movflags",
        "+faststart",
        f".local/output{i}.mp4",
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    events[0] = events[D * 30 - 35] = None
    events[35] = ""
    for f in range(D * 30):
        if f in events:
            overlay_image(title, events[f], events[f] is None)
        if f % 450 == 0:
            print(i + 1, f // 30, flush=True)
        proc.stdin.write(scene(i, int(f // (delta * 30)), (f / 30) % delta))
    proc.stdin.close()
    assert proc.wait() == 0
    os.replace(f".local/output{i}.mp4", base + ".mp4")
