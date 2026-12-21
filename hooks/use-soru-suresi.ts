import { useEffect, useRef, useState } from "react";

// 2. barajdan (7. soru) sonra, yani 8. sorudan itibaren süre yoktur.
// Değer, 0'dan başlayan soru index'idir.
export const SURESIZ_BASLANGIC = 7;

export function toplamSureHesapla(soruIndex: number) {
  return soruIndex < 2 ? 20 : soruIndex < 5 ? 30 : 45;
}

type Parametreler = {
  soruIndex: number;
  oyunBasladi: boolean;
  oyunBitti: boolean;
  // true iken süre durur, false olunca kaldığı yerden devam eder
  duraklat: boolean;
  onSureBitti: () => void;
};

/**
 * Soru başına geri sayım. Süre yalnızca soru değişince (veya oyun başlayınca)
 * sıfırlanır; duraklatma sonrası kaldığı yerden devam eder.
 * Süresiz sorularda `sure` null olur.
 */
export function useSoruSuresi({
  soruIndex,
  oyunBasladi,
  oyunBitti,
  duraklat,
  onSureBitti,
}: Parametreler) {
  const [sure, setSure] = useState<number | null>(null);

  // Her render'da son callback'i tut: eski soru index'i yakalanmasın.
  const sureBittiRef = useRef(onSureBitti);
  sureBittiRef.current = onSureBitti;
  const bildirildiRef = useRef(false);

  // Yeni soru ya da yeni oyun: süreyi baştan kur.
  useEffect(() => {
    if (!oyunBasladi || soruIndex >= SURESIZ_BASLANGIC) {
      setSure(null);
      return;
    }
    setSure(toplamSureHesapla(soruIndex));
  }, [soruIndex, oyunBasladi]);

  const calisiyor =
    oyunBasladi && !oyunBitti && !duraklat && sure !== null && sure > 0;

  // Duraklatma bu efekti temizler ve geri açılınca yeniden kurar;
  // `sure` state'i korunduğu için kaldığı yerden devam eder.
  useEffect(() => {
    if (!calisiyor) return;
    const id = setInterval(() => {
      setSure((onceki) => (onceki === null || onceki <= 0 ? onceki : onceki - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [calisiyor]);

  // Süre 0'a düşünce tam bir kez haber ver.
  useEffect(() => {
    if (sure === 0 && !bildirildiRef.current) {
      bildirildiRef.current = true;
      sureBittiRef.current();
    } else if (sure !== 0) {
      bildirildiRef.current = false;
    }
  }, [sure]);

  return { sure, toplamSure: toplamSureHesapla(soruIndex) };
}
