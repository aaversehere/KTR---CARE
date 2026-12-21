from pathlib import Path
import wave, re, os
from piper import PiperVoice
from piper.config import SynthesisConfig
from onnxruntime import SessionOptions, InferenceSession
import numpy as np

voice = PiperVoice.load(".local/voice/id.onnx")
opts = SessionOptions()
opts.intra_op_num_threads = 3
voice.session = InferenceSession(
    ".local/voice/id.onnx", sess_options=opts, providers=["CPUExecutionProvider"]
)
for i, section in enumerate(Path("media/naskah.md").read_text("utf8").split("## ")[1:]):
    for j, line in enumerate(section.strip().splitlines()[1:]):
        if not line.strip():
            continue
        file = f".local/voice/{i}-{j}.wav"
        if Path(file).exists() and not (os.getenv("RECORD_GUIDE") and i == 4 and j in (2, 4)):
            continue
        line = (
            line.replace("KTR Care", "ka te er ker")
            .replace("KTR", "ka te er")
            .replace("RT", "er te")
            .replace("RW", "er we")
            .replace("ID", "i de")
            .replace("vape", "veip")
            .replace("Vape", "Veip")
        )
        y = np.concatenate(
            [
                c.audio_int16_array
                for c in voice.synthesize(
                    line,
                    syn_config=SynthesisConfig(
                        length_scale=1.04, noise_scale=0.45, noise_w_scale=0.32
                    ),
                )
            ]
        )
        print(i, j, len(y) / 22050, flush=True)
        with wave.open(file, "wb") as w:
            w.setparams((1, 2, voice.config.sample_rate, 0, "NONE", ""))
            w.writeframes(y.tobytes())
