"""New synthesized instrumental. Melody transcribed from Northwestern University song book, 1917, p. 107.
https://archive.org/details/northwesternuniv00robe/page/n110/mode/1up
Traditional Scottish tune, upper voice only. Original simple arpeggiation, no recorded samples.
"""
import numpy as np
import wave
from pathlib import Path
SR=44100
BEAT=60/76
MEASURES=[
 [(67,.75),(67,.25),(67,.5),(71,.5)],
 [(69,.75),(67,.25),(69,.5),(71,.5)],
 [(67,.75),(67,.25),(71,.5),(74,.5)],
 [(76,1.5),(76,.5)],
 [(74,.75),(71,.25),(71,.5),(67,.5)],
 [(69,.75),(67,.25),(69,.5),(71,.5)],
 [(67,.75),(64,.25),(64,.5),(62,.5)],
 [(67,1.5),(76,.5)],
 [(74,.75),(71,.25),(71,.75),(67,.25)],
 [(69,.75),(67,.25),(69,.5),(71,.5)],
 [(74,.75),(71,.25),(71,.75),(74,.25)],
 [(76,1.5),(76,.5)],
 [(74,.75),(71,.25),(71,.5),(67,.5)],
 [(69,.75),(67,.25),(69,.5),(71,.5)],
 [(67,.75),(64,.25),(64,.5),(62,.5)],
 [(67,1.5)],
]
assert all(abs(sum(d for _,d in m)-2)<1e-8 for m in MEASURES[:-1])
CHORDS=[[43,55,59,62],[38,54,57,62],[43,55,59,62],[48,55,60,64],
        [43,55,59,62],[38,54,57,62],[40,55,59,64],[43,55,59,62]]*2
total_beats=.5+sum(d for m in MEASURES for _,d in m)
duration=total_beats*BEAT+2.25
out=np.zeros(round(duration*SR))
def add_note(note,start,beats,amp,kind):
    freq=440*2**((note-69)/12)
    dt=beats*BEAT
    decay=.55 if kind=='lead' else .68
    tail=min(1.7,dt+.9)
    t=np.arange(round(SR*tail))/SR
    # Inharmonic overtones emulate a gentle metal tine; no samples.
    if kind=='lead':
        partials=[(1,1),(2.003,.24),(3.985,.075),(6.1,.022)]
    else:
        partials=[(1,1),(2,.115),(3,.035)]
    sig=sum(a*np.sin(2*np.pi*freq*r*t)*np.exp(-t*(.55*(r-1))) for r,a in partials)
    env=(1-np.exp(-t/.008))*np.exp(-t/decay)
    rel=np.maximum(0,t-dt*.72)
    env*=np.exp(-rel/.24)
    env*=np.clip((tail-t)/.065,0,1)
    n=round(start*SR);length=min(len(t),len(out)-n)
    if length>0: out[n:n+length]+=amp*(sig*env)[:length]
cursor=.15
add_note(62,cursor,.5,.22,'lead')
cursor+=BEAT*.5
for i,measure in enumerate(MEASURES):
    chord=CHORDS[i]
    if i==len(MEASURES)-1:
        for j,k in enumerate(chord): add_note(k,cursor+j*.045,1.4,.035,'bass')
    else:
        for j,k in enumerate(chord):
            add_note(k,cursor+j*BEAT*.5,.75,.040 if j else .050,'bass')
    for j,(note,dur) in enumerate(measure):
        add_note(note,cursor,dur,(.22 if j==0 else .19)*(1.04 if i>=8 else 1),'lead')
        cursor+=dur*BEAT
# Short quiet room reflections, then smooth ending.
for delay,amp in [(.10,.09),(.22,.045),(.33,.025)]:
    shift=round(delay*SR)
    out[shift:]+=out[:-shift].copy()*amp
out*=np.minimum(1,np.maximum(0,(duration-np.arange(len(out))/SR)/.5))
out*=.58/np.max(np.abs(out))
path=Path(__file__).with_name('auld-lang-syne.wav')
with wave.open(str(path),'wb') as w:
    w.setparams((1,2,SR,0,'NONE','not compressed'));w.writeframes((out*32767).astype('<i2').tobytes())
print('Duration',duration,'peak',float(np.max(np.abs(out))), 'beats',total_beats)
