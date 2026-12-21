import { useCallback, useEffect, useRef, useState } from "react";
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from "expo-audio";

const KAYNAKLAR = {
  baslangic: require("../assets/sounds/baslangic.wav"),
  gerilim: require("../assets/sounds/gerilim.wav"),
  bekleme: require("../assets/sounds/bekleme.wav"),
  dogru: require("../assets/sounds/dogru.wav"),
  yanlis: require("../assets/sounds/yanlis.wav"),
  joker: require("../assets/sounds/joker.wav"),
  telefon: require("../assets/sounds/telefon.wav"),
  tik: require("../assets/sounds/tik.wav"),
  zafer: require("../assets/sounds/zafer.wav"),
  kaybet: require("../assets/sounds/kaybet.wav"),
};

export type SesAdi = keyof typeof KAYNAKLAR;

// Sürekli çalan müzik dışındaki kısa efektler
const EFEKTLER: SesAdi[] = [
  "baslangic",
  "bekleme",
  "dogru",
  "yanlis",
  "joker",
  "telefon",
  "tik",
  "zafer",
  "kaybet",
];

/**
 * Yarışma ses efektleri ve arka plan müziği.
 * Ses dosyaları scripts/ses-uret.py ile üretilir.
 */
export function useSesler() {
  const [sesAcik, setSesAcik] = useState(true);
  const sesAcikRef = useRef(true);
  const oyuncular = useRef<Partial<Record<SesAdi, AudioPlayer>>>({});
  const muzikCaliyor = useRef(false);

  useEffect(() => {
    try {
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      const o = oyuncular.current;
      for (const ad of [...EFEKTLER, "gerilim" as SesAdi]) {
        o[ad] = createAudioPlayer(KAYNAKLAR[ad]);
      }
      if (o.gerilim) {
        o.gerilim.loop = true;
        o.gerilim.volume = 0.25;
      }
      if (o.tik) o.tik.volume = 0.5;
    } catch {
      // Ses yüklenemezse oyun sessiz devam eder
    }
    const kayitli = oyuncular.current;
    return () => {
      for (const ad of Object.keys(kayitli) as SesAdi[]) {
        try {
          kayitli[ad]?.remove();
        } catch {}
      }
    };
  }, []);

  const durdurEfektler = useCallback((haric?: SesAdi) => {
    for (const ad of EFEKTLER) {
      if (ad === haric) continue;
      try {
        oyuncular.current[ad]?.pause();
      } catch {}
    }
  }, []);

  const cal = useCallback(
    (ad: SesAdi, opsiyon?: { digerleriniDurdur?: boolean }) => {
      if (!sesAcikRef.current) return;
      try {
        if (opsiyon?.digerleriniDurdur) durdurEfektler(ad);
        const p = oyuncular.current[ad];
        if (!p) return;
        p.seekTo(0);
        p.play();
      } catch {}
    },
    [durdurEfektler],
  );

  const muzikBaslat = useCallback(() => {
    muzikCaliyor.current = true;
    if (!sesAcikRef.current) return;
    try {
      oyuncular.current.gerilim?.play();
    } catch {}
  }, []);

  const muzikDurdur = useCallback(() => {
    muzikCaliyor.current = false;
    try {
      oyuncular.current.gerilim?.pause();
    } catch {}
  }, []);

  const sesiDegistir = useCallback(() => {
    const yeni = !sesAcikRef.current;
    sesAcikRef.current = yeni;
    setSesAcik(yeni);
    try {
      if (!yeni) {
        oyuncular.current.gerilim?.pause();
        durdurEfektler();
      } else if (muzikCaliyor.current) {
        oyuncular.current.gerilim?.play();
      }
    } catch {}
  }, [durdurEfektler]);

  return { sesAcik, cal, muzikBaslat, muzikDurdur, sesiDegistir };
}
