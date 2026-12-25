#!/usr/bin/env python3
"""Alafasy's word times (see times.py) were made for one release of his recitation. Quran Foundation offers another, with other takes
and pauses in places. This fits each verse of the first to the second by its sound, and carries the word times across.

  python3 tools/reciters/alafasy.py <folder>     needs numpy, numba and ffmpeg, and about 3 GB for the two releases

Reads voltaro/alafasy/*.json in <folder> and writes alafasy.json: {surah: [{verse: [[[word, start, end], ...], misfit]}, length]},
in milliseconds. A misfit above about 2.3 means the verse wasn't found; times.py leaves such surahs out."""
import json, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from numba import njit

DATA, HOST, SR, HOP, BAD = Path(sys.argv[1]), 'https://download.quranicaudio.com', 16000, 320, 2.1   # 20 ms steps


def mel():
    f=np.linspace(0,SR/2,257); m=lambda x:2595*np.log10(1+x/700); p=np.linspace(m(80),m(7600),34); b=700*(10**(p/2595)-1); W=np.zeros((257,32),np.float32)
    for i in range(32): W[:,i]=np.clip(np.minimum((f-b[i])/(b[i+1]-b[i]),(b[i+2]-f)/(b[i+2]-b[i+1])),0,None)
    return W/np.maximum(W.sum(0),1e-6)
W=mel(); C=np.cos(np.pi/32*(np.arange(32)+.5)[:,None]*np.arange(1,14)[None]).astype(np.float32); win=np.hanning(400).astype(np.float32)
def feat(f):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout,dtype='<i2'); n=(len(x)-400)//HOP; out=np.empty((n,14),np.float32)
    for i in range(0,n,4000):
        k=np.arange(i,min(n,i+4000)); fr=x[(k[:,None]*HOP+np.arange(400))].astype(np.float32)*win; P=np.log(np.abs(np.fft.rfft(fr,512))**2@W+1e4); out[k,1:]=P@C/8; out[k,0]=P.mean(1)
    out[:,0]=(out[:,0]-np.percentile(out[:,0],80))*1.5; m=out[:,0]>-6; out[:,1:]=(out[:,1:]-out[m,1:].mean(0))/out[m,1:].std(0); out[:,1:]*=np.clip((out[:,:1]+9)/6,0.05,1); return out
@njit(cache=True,fastmath=True)
def sub(a,b,slack):
    # a: verse, b: window. Free start within slack frames, free end. Steps (1,1),(1,0),(0,1) with a cost for stretching.
    n,m=len(a),len(b); D=np.full(m+1,1e18); T=np.zeros((n,m),np.uint8)
    for j in range(min(slack,m)): D[j]=0.0
    pen=0.6
    for i in range(n):
        N=np.full(m+1,1e18)
        for j in range(m):
            c=0.0
            for k in range(a.shape[1]):
                q=a[i,k]-b[j,k]; c+=q*q
            c=c**.5; x=D[j]; t=0
            if D[j+1]+pen<x: x=D[j+1]+pen; t=1
            if N[j]+pen<x: x=N[j]+pen; t=2
            N[j+1]=x+c; T[i,j]=t
        D=N; D[0]=1e18
    e=int(np.argmin(D[1:])); cost=D[e+1]/n; P=np.zeros(n,np.int32); i=n-1; j=e
    while i>=0 and j>=0:
        P[i]=j; t=T[i,j]
        if t==0: i-=1; j-=1
        elif t==1: i-=1
        else: j-=1
    return P,cost

def fit(A, Z, words, lo, hi, slack):
    """One verse, looked for in Z between steps lo and hi."""
    x0, x1 = max(0, words[0][1] // 20 - 5), min(len(A), words[-1][2] // 20 + 8); t, z = A[x0:x1], Z[lo:hi]
    if len(t) < 5 or len(z) < len(t) * .4: return None, 99
    P, cost = sub(t, z, slack); g = lambda ms: int((P[min(len(P) - 1, max(0, ms // 20 - x0))] + lo) * 20)
    return [[k, g(p), g(q)] for k, p, q, _ in words], round(float(cost), 2)


def settle(mp3, verses):
    """The timings drift from the first release by up to a second in the longest surahs. A verse mostly starts as quiet gives way to
    voice, so the usual gap to that moment, over the 15 verses around, is taken off."""
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(mp3), '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout, dtype='<i2')
    n = len(x) // 80; e = np.concatenate([np.log(np.sqrt((x[i * 80:min(n, i + 60000) * 80].reshape(-1, 80).astype(np.float32) ** 2).mean(1)) + 30) for i in range(0, n, 60000)])
    e = np.convolve(e, np.ones(5) / 5, 'same'); top, low = np.percentile(e, 75), np.percentile(e, 2); line = low + (top - low) * .35
    on = np.flatnonzero((e[:-1] < line) & (e[1:] >= line)) * 10; V = [v for v in verses if verses[v][0]]
    if len(V) < 8 or not len(on): return verses
    gap = [int(on[np.argmin(abs(on - verses[v][0][0][1]))] - verses[v][0][0][1]) for v in V]
    for i, v in enumerate(V):
        by = [g for g in gap[max(0, i - 7):i + 8] if abs(g) < 1500]; d = int(np.median(by)) if len(by) > 4 else 0
        if abs(d) > 150: verses[v] = ([[w, a + d, b + d] for w, a, b in verses[v][0]], verses[v][1])
    return verses


def one(s):
    files = []
    for name, url in ((f'a{s}', f'{HOST}/quran/mishaari_raashid_al_3afaasee/{s:03d}.mp3'), (f'b{s}', f'{HOST}/qdc/mishari_al_afasy/murattal/{s}.mp3')):
        f = DATA / 'mp3' / f'{name}.mp3'; files.append(f)
        if not f.exists(): subprocess.run(['curl', '-s', '--retry', '3', '-o', f'{f}.part', url], check=True); Path(f'{f}.part').rename(f)
    A, Z = map(feat, map(str, files)); T = json.loads((DATA / 'voltaro' / 'alafasy' / f'{s:03d}.json').read_text()); V, out, at = list(T), {}, None
    for v in V:
        lo, slack = (0, 600) if at is None else (max(0, at - 40), 400); size = (T[v][-1][2] - T[v][0][1]) // 20 + 13
        out[v] = fit(A, Z, T[v], lo, lo + slack + int(size * 1.35) + 100, slack)
        if out[v][0]: at = out[v][0][-1][2] // 20
    # Verses that were lost are looked for again, anywhere between the good ones around them.
    i = 0
    while i < len(V):
        if out[V[i]][1] <= BAD: i += 1; continue
        j = i
        while j + 1 < len(V) and out[V[j + 1]][1] > BAD: j += 1
        lo = max(0, (out[V[i - 1]][0][-1][2] // 20 if i else 0) - 40); hi = min(len(Z), (out[V[j + 1]][0][0][1] // 20 if j + 1 < len(V) else len(Z)) + 40)
        for v in V[i:j + 1]:
            r = fit(A, Z, T[v], lo, hi, hi - lo)
            if r[0]: out[v] = r
            if r[1] <= BAD: lo = r[0][-1][2] // 20 - 10
        i = j + 1
    return s, [settle(files[1], out), len(Z) * 20]


if __name__ == '__main__':
    (DATA / 'mp3').mkdir(exist_ok=True)
    with ProcessPoolExecutor() as pool: done = dict(pool.map(one, range(1, 115)))
    (DATA / 'alafasy.json').write_text(json.dumps(done))
