"""Oyun ses efektlerini sifirdan (sentezle) uretir. Telif sorunu yoktur.
Calistirma: python3 scripts/ses-uret.py  (numpy gerekir)
"""
import wave
from pathlib import Path
import numpy as np

SR = 22050
CIKTI = Path(__file__).resolve().parent.parent / "assets" / "sounds"


def zaman(sn):
    return np.arange(int(SR * sn)) / SR


def zarf(n, atak=0.01, birak=0.2):
    e = np.ones(n)
    a = max(1, int(SR * atak))
    b = max(1, int(SR * birak))
    e[:a] = np.linspace(0, 1, a)
    e[-b:] *= np.linspace(1, 0, b)
    return e


def nota(frek, sn, ses=0.5, tel=3, birak=0.25):
    t = zaman(sn)
    x = np.zeros_like(t)
    for h in range(1, tel + 1):
        x += np.sin(2 * np.pi * frek * h * t) / (h ** 1.4)
    x /= np.max(np.abs(x))
    return x * zarf(len(t), 0.008, birak) * ses


def yerlestir(parcalar, sn):
    cikti = np.zeros(int(SR * sn))
    for basla, x in parcalar:
        i = int(SR * basla)
        j = min(len(cikti), i + len(x))
        cikti[i:j] += x[: j - i]
    return cikti


def kaydet(ad, x):
    x = x / max(1e-9, np.max(np.abs(x))) * 0.85
    veri = (x * 32767).astype(np.int16)
    with wave.open(str(CIKTI / f"{ad}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(veri.tobytes())


C4, D4, E4, F4, G4, A4, B4 = 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88
C5, D5, E5, G5, C6 = 523.25, 587.33, 659.25, 783.99, 1046.5

# Oyun basi: yukselen fanfar
kaydet("baslangic", yerlestir([
    (0.00, nota(C4, 0.25)), (0.18, nota(E4, 0.25)), (0.36, nota(G4, 0.25)),
    (0.54, nota(C5, 0.9, birak=0.6)), (0.54, nota(E5, 0.9, 0.35, birak=0.6)),
    (0.54, nota(G5, 0.9, 0.3, birak=0.6)),
], 1.6))

# Dogru: parlak iki notali zil
kaydet("dogru", yerlestir([
    (0.00, nota(G5, 0.35, birak=0.3)), (0.14, nota(C6, 0.7, birak=0.5)),
    (0.14, nota(E5, 0.7, 0.4, birak=0.5)),
], 1.0))

# Yanlis: alcalan alcak vizilti
t = zaman(1.0)
f = 220 * np.exp(-1.6 * t)
yanlis = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + np.sin(2 * np.pi * np.cumsum(f * 0.5) / SR) * 0.5
kaydet("yanlis", yanlis * zarf(len(t), 0.01, 0.4))

# Gerilim bekleme (cevap secildikten sonra): kalp atisi gibi artan vurus
t = zaman(3.2)
vur = np.zeros_like(t)
aralik = 0.8
k = 0
while k * aralik < 3.0:
    b = k * aralik
    for ofs, g in ((0.0, 1.0), (0.22, 0.7)):
        i = int(SR * (b + ofs))
        n = int(SR * 0.16)
        if i + n < len(vur):
            tt = np.arange(n) / SR
            vur[i:i + n] += np.sin(2 * np.pi * 60 * tt) * np.exp(-tt * 22) * g
    k += 1
kaydet("bekleme", vur)

# Gerilim muzigi: dongulu alcak drone + hafif vurus (8 sn, kusursuz dongu)
SN = 8.0
t = zaman(SN)
drone = (np.sin(2 * np.pi * 55 * t) * 0.6 + np.sin(2 * np.pi * 82.5 * t) * 0.35
         + np.sin(2 * np.pi * 110 * t) * 0.2)
drone *= 0.75 + 0.25 * np.sin(2 * np.pi * (1 / SN) * 2 * t)
nabiz = np.zeros_like(t)
for k in range(int(SN / 1.0)):
    i = int(SR * k * 1.0)
    n = int(SR * 0.2)
    tt = np.arange(n) / SR
    nabiz[i:i + n] += np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 18) * 0.7
ust = np.zeros_like(t)
for k, fr in enumerate([A4, C5, B4, E4]):
    i = int(SR * k * 2.0)
    n = int(SR * 1.6)
    ust[i:i + n] += np.sin(2 * np.pi * fr * np.arange(n) / SR) * zarf(n, 0.4, 0.8) * 0.08
kaydet("gerilim", drone + nabiz + ust)

# Joker: kisa yukselen "bip bip"
kaydet("joker", yerlestir([
    (0.00, nota(E5, 0.12, birak=0.08)), (0.10, nota(G5, 0.12, birak=0.08)),
    (0.20, nota(C6, 0.3, birak=0.2)),
], 0.7))

# Telefon: iki tonlu calma
def zil(sn):
    t = zaman(sn)
    return (np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)) * 0.5
z = zil(0.8)
z *= zarf(len(z), 0.01, 0.05)
kaydet("telefon", yerlestir([(0.0, z), (1.2, z)], 2.2))

# Tik: son saniyeler
t = zaman(0.08)
kaydet("tik", np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 60))

# Zafer: buyuk fanfar
kaydet("zafer", yerlestir([
    (0.00, nota(C5, 0.3)), (0.25, nota(C5, 0.3)), (0.50, nota(C5, 0.3)),
    (0.75, nota(G4, 0.3)), (0.75, nota(E5, 0.3, 0.4)),
    (1.05, nota(C5, 0.25)), (1.30, nota(E5, 0.25)),
    (1.55, nota(G5, 1.4, birak=0.9)), (1.55, nota(C6, 1.4, 0.5, birak=0.9)),
    (1.55, nota(E5, 1.4, 0.4, birak=0.9)),
], 3.2))

# Kayip: dusen uc nota
kaydet("kaybet", yerlestir([
    (0.00, nota(G4, 0.45, birak=0.3)), (0.45, nota(E4, 0.45, birak=0.3)),
    (0.90, nota(C4, 1.2, birak=0.9)),
], 2.4))
print("tamam")
