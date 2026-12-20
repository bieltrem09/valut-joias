import numpy as np, wave, json
SR=48000; DUR=50.0; N=int(SR*DUR)
C=json.load(open("../tts/cues.json"))
L=np.zeros(N); R=np.zeros(N); rng=np.random.default_rng(11)
def add(sig,t,pan=0.0,g=1.0):
    i=int(t*SR)
    if i>=N: return
    if i<0: sig=sig[-i:]; i=0
    j=min(N,i+len(sig)); s=sig[:j-i]*g
    L[i:j]+=s*(1-max(0,pan)); R[i:j]+=s*(1+min(0,pan))
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(1,t/max(a,1e-4))*np.exp(-t/d)
def bandnoise(n,lo,hi):
    x=rng.standard_normal(n); X=np.fft.rfft(x); f=np.fft.rfftfreq(n,1/SR); X[(f<lo)|(f>hi)]=0; y=np.fft.irfft(X,n); return y/np.abs(y).max()
def saw(f,t): return 2*((f*t)%1)-1
BPM=120; beat=60/BPM; bar=beat*4
ESC0=C["s5a"][0]-0.3; ESC1=C["s6a"][0]-0.25
# acordes: Am F C G
ACORDES=[[220,261.6,329.6],[174.6,220,261.6],[261.6,329.6,392],[196,246.9,293.7]]
RAIZ=[55,43.65,65.4,49]
nb=int(DUR/bar)+1
for k in range(nb):
    t0=k*bar; ch=ACORDES[k%4]; n=int(bar*SR*1.1); t=np.arange(n)/SR
    e=np.minimum(1,t/0.4)*np.clip((bar*1.1-t)/0.4,0,1)
    escuro = ESC0<=t0<ESC1
    s=sum(0.5*saw(f,t)+0.5*saw(f*1.004,t) for f in ch)/len(ch)
    # filtro simples: média móvel (mais aberto no escuro)
    kk=6 if escuro else 14; s=np.convolve(s,np.ones(kk)/kk,mode="same")
    add(s*e,t0,g=0.07 if t0<4.6 else 0.06)
    if t0>=C["s2a"][0]-0.1:
        # baixo em colcheias
        for q in range(8):
            tb=t0+q*beat/2; nn=int(beat/2*SR); tt=np.arange(nn)/SR; f=RAIZ[k%4]*(2 if q%2 else 1)
            b=np.tanh(3*np.sin(2*np.pi*f*tt))*env(nn,0.003,0.12)
            if not (ESC0-1.0<tb<ESC0 or ESC1-1.0<tb<ESC1): add(b,tb,g=0.16 if escuro else 0.12)
# bateria
def kick():
    n=int(0.4*SR); t=np.arange(n)/SR; f=48+120*np.exp(-t/0.035); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/0.16)
def hat(o=False):
    n=int((0.18 if o else 0.06)*SR); return bandnoise(n,7000,16000)*env(n,0.001,0.06 if o else 0.018)
def clap():
    n=int(0.25*SR); s=bandnoise(n,900,7000)*env(n,0.001,0.08); return s
t=C["s2a"][0]-0.05; i=0
while t<DUR-1.6:
    pausa=(ESC0-1.05<t<ESC0-0.02) or (ESC1-1.05<t<ESC1-0.02)
    if not pausa:
        add(kick(),t,g=0.5)
        add(hat(i%4==3),t+beat/2,pan=0.25,g=0.10)
        add(hat(),t+beat/4,pan=-0.25,g=0.05); add(hat(),t+3*beat/4,pan=-0.25,g=0.05)
        if i%2==1: add(clap(),t,pan=0.05,g=0.16)
    t+=beat; i+=1
# introdução: pluck suave
for q in range(9):
    tt=0.35+q*beat; n=int(0.4*SR); x=np.arange(n)/SR; f=[440,523.3,659.3,523.3][q%4]
    add(np.sin(2*np.pi*f*x)*env(n,0.002,0.15),tt,pan=0.2*np.sin(q),g=0.08)
# booms
def boom(d=1.8):
    n=int(d*SR); t=np.arange(n)/SR; f=42+80*np.exp(-t/0.06)
    s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/0.55); s=np.tanh(2.2*s)
    return s+0.25*bandnoise(n,2500,12000)*env(n,0.001,0.25)
BOOMS=[C["s2a"][0]-0.05,C["s3a"][0]-0.05,C["s4a"][0],C["s4b"][0],C["s4c"][0],ESC0,ESC1,C["s6c"][0]-0.05]
for b in BOOMS: add(boom(),b,g=0.75 if b in (ESC0,ESC1,C["s6c"][0]-0.05) else 0.5)
# subidas (riser) antes das viradas grandes
def riser(d):
    n=int(d*SR); t=np.arange(n)/SR; x=bandnoise(n,400,12000)*(t/d)**2
    tone=np.sin(2*np.pi*np.cumsum(200+1400*(t/d)**2)/SR)*(t/d)**2*0.3
    return x*0.7+tone
for b in (ESC0,ESC1,C["s6c"][0]-0.05): add(riser(1.6 if b!=C["s6c"][0]-0.05 else 1.0),b-(1.6 if b!=C["s6c"][0]-0.05 else 1.0),g=0.28)
# whoosh
def whoosh(d=0.55):
    n=int(d*SR); x=rng.standard_normal(n); out=np.zeros(n); blk=1024
    for i in range(0,n,blk):
        seg=x[i:i+blk]; X=np.fft.rfft(seg,blk); f=np.fft.rfftfreq(blk,1/SR); c=300+5000*(i/n)**1.5
        X*=np.exp(-((f-c)/(c*0.7))**2); out[i:i+blk]=np.fft.irfft(X,blk)[:len(seg)]
    out/=np.abs(out).max(); return out*np.sin(np.pi*np.arange(n)/n)**2
for tw in [C["s1a"][0]+0.15,C["s3a"][0]+0.05,C["s3b"][0]+0.1,C["s3b"][0]+1.9,C["s3c"][0],C["s5b"][0]-0.15,C["s5c"][0]-0.15,C["s5d"][0]-0.15,C["s5e"][0]-0.15,C["s6b"][0]-0.1]:
    add(whoosh(),tw-0.25,pan=0.0,g=0.30)
def pop(f0=900,d=0.12):
    n=int(d*SR); t=np.arange(n)/SR; f=f0*(1+0.6*np.exp(-t/0.01)); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,0.002,0.03)
# carimbo
add(boom(0.6)*0.6,C["s1b"][0]+0.55,g=0.5)
# estrelas 3D
for i in range(5): add(pop(700+i*130),C["s2a"][0]+0.5+i*0.12+0.12,pan=(i-2)*0.25,g=0.32)
# NFC bip
for k in range(3):
    n=int(0.09*SR); x=np.arange(n)/SR; add(np.sin(2*np.pi*1760*x)*env(n,0.002,0.04),C["s3b"][0]+0.9+k*0.85,g=0.18)
# estrelas da avaliação + digitação + sucesso
r0=C["s3c"][0]
for i in range(5): add(pop(900+i*150),r0+0.7+i*0.16,pan=(i-2)*0.2,g=0.3)
for i in range(20): add(bandnoise(int(0.03*SR),2500,8000)*env(int(0.03*SR),0.001,0.008),r0+1.6+i*0.045,g=0.10)
for k,f in enumerate([1046.5,1318.5,1568]):
    n=int(0.5*SR); x=np.arange(n)/SR; add(np.sin(2*np.pi*f*x)*env(n,0.003,0.18),r0+2.85+k*0.07,g=0.14)
# ícones neon + pinos do mapa
for i in range(4): add(pop(500+i*90,0.18),C["s5a"][0]+0.5+i*0.22+0.1,pan=(i-1.5)*0.3,g=0.32)
for i in range(10): add(pop(1000+i*45),C["s5e"][0]+0.05+0.6+i*0.2+0.08,pan=(i-5)*0.08,g=0.2)
# final: fade
fade=np.ones(N); fn=int(2.0*SR); fade[-fn:]=np.linspace(1,0,fn)**1.5; fade[:int(0.03*SR)]=np.linspace(0,1,int(0.03*SR))
L*=fade; R*=fade
m=max(np.abs(L).max(),np.abs(R).max()); L/=m/0.89; R/=m/0.89
st=(np.stack([L,R],1)*32767).astype(np.int16)
w=wave.open('trilha.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close(); print('ok')
