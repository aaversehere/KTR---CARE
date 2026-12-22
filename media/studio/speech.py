"""Synthesize Indonesian speech and retrieve the model's phoneme durations."""
from pathlib import Path
import numpy as np
import onnx, onnxruntime as ort
from piper_tts import PiperVoice
import json, wave, re

out=Path('.local/studio')
out.mkdir(exist_ok=True)
path='.local/voice/id.onnx'
voice=PiperVoice.load(path)
model=onnx.load(path)
duration=next(n.output[0] for n in model.graph.node if n.op_type=='Ceil')
model.graph.output.append(onnx.helper.make_tensor_value_info(duration,onnx.TensorProto.FLOAT,[1,1,None]))
options=ort.SessionOptions()
options.intra_op_num_threads=3
session=ort.InferenceSession(model.SerializeToString(),options,providers=['CPUExecutionProvider'])
rate=18000
def speak(text):
    for a,b in [('KTR Care','ka te er ker'),('KTR','ka te er'),('RT','er te'),('RW','er we'),('vape','veip')]:
        text=text.replace(a,b)
    for phones in voice.phonemize(text):
        ids=voice.phonemes_to_ids(phones)
        symbols=['','']
        for p in phones:
            if p in voice.config.phoneme_id_map:
                symbols.extend([p,''])
        symbols.append('')
        assert len(symbols)==len(ids)
        y,d=session.run(None,{'input':np.array([ids],np.int64),'input_lengths':np.array([len(ids)],np.int64),'scales':np.array([.46,.775,.3],np.float32)})
        y=y.flatten()
        yield y, list(zip(symbols,d.flatten()*len(y)/d.sum()/rate))
def stamp(t):
    n=round(1000*t)
    return f'00:{n//60000:02d}:{n//1000%60:02d}.{n%1000:03d}'
for i,part in enumerate(Path('media/studio/scenes.txt').read_text('utf8').split('# ')[1:],1):
    title,*lines=part.strip().splitlines()
    events=[]; buf=[]; now=0; cues=[]; scenes=[]
    def add(samples):
        global now
        buf.append(samples)
        now+=len(samples)/rate
    def pause(t): add(np.zeros(round(rate*t)))
    for j,line in enumerate(lines):
        art,name,text=line.split('|')
        scenes.append(dict(start=now,art=int(art),name=name))
        pause(.52 if not j else .24)
        sentences=re.split(r'(?<=[?!.]) ',text)
        for sentence in sentences:
            start=now
            for sound,durations in speak(sentence):
                t=now
                for symbol,d in durations:
                    if symbol: events.append([round(float(t),4),symbol])
                    t+=d
                add(sound/np.maximum(.1,np.abs(sound).max())*.81)
                events.append([now,''])
                pause(.13)
            chunks=['']
            for w in sentence.split():
                if len(chunks[-1])+len(w)>50: chunks.append('')
                chunks[-1]=(chunks[-1]+' '+w).strip()
            cursor=start
            for chunk in chunks:
                end=cursor+(now-start)*(len(chunk)+1)/(len(sentence)+1)
                cues.append([cursor,end,chunk]);cursor=end
        pause(.22)
    pause(.65)
    length=int(np.ceil(now))
    y=np.zeros(length*rate)
    y[:sum(map(len,buf))]=np.concatenate(buf)
    for k in range(length*2):
        t=np.arange(rate//2)/rate
        freq=220*2**([0,7,12,16,14,12,7,4,5,12,16,19,14,11,7,2][(k+2*i)%16]/12)
        y[k*rate//2:(k+1)*rate//2]+=.024*np.sin(2*np.pi*freq*t)*np.exp(-5*t)*np.minimum(1,80*t)
    with wave.open(str(out/f'{i}.wav'),'wb') as f:
        f.setparams((1,2,rate,0,'NONE',''))
        f.writeframes((y*32767).astype('<i2').tobytes())
    (out/f'{i}.json').write_text(json.dumps(dict(title=title,events=events,scenes=scenes,length=length,cues=cues)),'utf8')
    (out/f'{i}.vtt').write_text('WEBVTT\n\n'+''.join(f'{stamp(a)} --> {stamp(b)}\n{s}\n\n' for a,b,s in cues),'utf8')
    print(i,title,length,flush=True)
