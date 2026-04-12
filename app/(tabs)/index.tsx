import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type Soru = {
  soru: string;
  cevaplar: string[];
  dogruCevap: string;
  zorluk: number;
};

const PARA_MERDIVENI = [
  "2.000 TL",
  "5.000 TL",
  "7.500 TL",
  "10.000 TL",
  "20.000 TL",
  "30.000 TL",
  "50.000 TL",
  "100.000 TL",
  "200.000 TL",
  "300.000 TL",
  "500.000 TL",
  "1.000.000 TL",
  "5.000.000 TL",
];

const GUVENLI_BASAMAKLAR = [1, 6];

import sorular from "../../sorular.json";

type TelefonKisi = "babam" | "cem" | "terim";
type TelefonAsamasi =
  | "kisiSecimi"
  | "aranıyor"
  | "bağlandı"
  | "konuşuyor"
  | "sohbet";

const KISI_BILGI: Record<TelefonKisi, { isim: string; emoji: string }> = {
  babam: { isim: "Babam", emoji: "" },
  cem: { isim: "Cem Yılmaz", emoji: "" },
  terim: { isim: "Fatih Terim", emoji: "" },
};

export default function OyunEkrani() {
  const [oyunBasladi, setOyunBasladi] = useState(false);
  const [soruIndex, setSoruIndex] = useState(0);
  const [secilenCevap, setSecilenCevap] = useState<string | null>(null);
  const [cevapAciklandi, setCevapAciklandi] = useState(false);
  const [oyunBitti, setOyunBitti] = useState(false);
  const [kazanilan, setKazanilan] = useState("0 TL");
  const [sure, setSure] = useState<number | null>(null);
  const sureAnim = useRef(new Animated.Value(1)).current;

  // Joker state'leri
  const [elenenSiklar, setElenenSiklar] = useState<string[]>([]);
  const [jokerYuzdeKullanildi, setJokerYuzdeKullanildi] = useState(false);
  const [jokerTelefonKullanildi, setJokerTelefonKullanildi] = useState(false);
  const [jokerSeyirciKullanildi, setJokerSeyirciKullanildi] = useState(false);
  const [jokerCiftKullanildi, setJokerCiftKullanildi] = useState(false);
  const [ciftCevapModu, setCiftCevapModu] = useState(false);
  const [ciftSecilen, setCiftSecilen] = useState<string[]>([]);

  // Telefon Modal state'leri
  const [telefonModal, setTelefonModal] = useState(false);
  const [telefonAsamasi, setTelefonAsamasi] =
    useState<TelefonAsamasi>("kisiSecimi");
  const [secilenKisi, setSecilenKisi] = useState<TelefonKisi | null>(null);
  const [telefonMesaj, setTelefonMesaj] = useState("");
  const [telefonSohbet, setTelefonSohbet] = useState<{
    soru: string;
    cevap: string;
  }>({ soru: "", cevap: "" });
  const [seyirciModal, setSeyirciModal] = useState(false);
  const [seyirciSonuc, setSeyirciSonuc] = useState<{ [key: string]: number }>(
    {},
  );

  const sorulariKarıstır = (): Soru[] => {
    const rastgele = (arr: Soru[], n: number) =>
      [...arr].sort(() => Math.random() - 0.5).slice(0, n);
    const havuz = sorular as Soru[];
    const s1 = rastgele(
      havuz.filter((s) => s.zorluk === 1),
      2,
    );
    const s2 = rastgele(
      havuz.filter((s) => s.zorluk === 2),
      3,
    );
    const s3 = rastgele(
      havuz.filter((s) => s.zorluk === 3),
      3,
    );
    const s4 = rastgele(
      havuz.filter((s) => s.zorluk === 4),
      3,
    );
    const s5 = rastgele(
      havuz.filter((s) => s.zorluk === 5),
      2,
    );
    return [...s1, ...s2, ...s3, ...s4, ...s5];
  };

  const [oyunSorulari, setOyunSorulari] = useState<Soru[]>(() =>
    sorulariKarıstır(),
  );
  const mevcutSoru = oyunSorulari[soruIndex];
  const toplamSureRef = useRef(30);
  const sureDondurulduRef = useRef(false);

  useEffect(() => {
    if (sure === null) return;
    sureAnim.setValue(sure / toplamSureRef.current);
    Animated.timing(sureAnim, {
      toValue: (sure - 1) / toplamSureRef.current,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, [sure]);

  useEffect(() => {
    if (!oyunBasladi || oyunBitti || secilenCevap) return;
    if (soruIndex >= 10) return;
    if (sureDondurulduRef.current) return;
    if (telefonModal || seyirciModal) return;
    if (telefonModal) return;
    // Süre zaten çalışıyorsa (çift cevap 2. seçim) yeniden başlatma
    if (sure !== null && ciftSecilen.length === 1) return;
    const toplamSure =
      soruIndex < 2 ? 20 : soruIndex < 5 ? 30 : soruIndex < 8 ? 45 : 60;
    toplamSureRef.current = toplamSure;
    sureAnim.setValue(1);
    setSure(toplamSure);
    const interval = setInterval(() => {
      if (sureDondurulduRef.current) return;
      setSure((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          const guvenli = GUVENLI_BASAMAKLAR.filter((b) => b < soruIndex).pop();
          setKazanilan(
            guvenli !== undefined ? PARA_MERDIVENI[guvenli] : "0 TL",
          );
          setSecilenCevap("__sure_doldu__");
          setTimeout(() => setOyunBitti(true), 1000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [soruIndex, oyunBasladi, oyunBitti, secilenCevap]);

  // %50 Jokeri
  function jokerYuzdeKullan() {
    if (jokerYuzdeKullanildi || secilenCevap) return;
    const yanlisSiklar = mevcutSoru.cevaplar.filter(
      (c) => c !== mevcutSoru.dogruCevap && !elenenSiklar.includes(c),
    );
    const karisik = yanlisSiklar.sort(() => Math.random() - 0.5);
    setElenenSiklar((prev) => [...prev, ...karisik.slice(0, 2)]);
    setJokerYuzdeKullanildi(true);
  }

  // Telefon Jokeri
  function jokerTelefonKullan() {
    if (jokerTelefonKullanildi || secilenCevap) return;
    setTelefonAsamasi("kisiSecimi");
    setSecilenKisi(null);
    setTelefonMesaj("");
    setTelefonSohbet({ soru: "", cevap: "" });
    sureDondurulduRef.current = true;
    setTelefonModal(true);
    setJokerTelefonKullanildi(true);
  }

  // Kişi seçildi → aranıyor aşamasına geç
  function kisiSec(kisi: TelefonKisi) {
    setSecilenKisi(kisi);
    setTelefonAsamasi("aranıyor");

    setTimeout(() => {
      if (kisi === "babam") {
        setTelefonAsamasi("bağlandı");
      } else {
        // Cem ve Terim direkt cevap versin
        const dogruOlasilik =
          soruIndex < 7
            ? 1
            : soruIndex === 7
              ? 0.9
              : soruIndex === 8
                ? 0.8
                : soruIndex === 9
                  ? 0.7
                  : soruIndex === 10
                    ? 0.6
                    : soruIndex === 11
                      ? 0.5
                      : 0.4;

        const dogruMu = Math.random() < dogruOlasilik;
        const cevap = dogruMu
          ? mevcutSoru.dogruCevap
          : mevcutSoru.cevaplar.filter((c) => c !== mevcutSoru.dogruCevap)[
              Math.floor(Math.random() * 3)
            ];
        const yuzde = Math.round(dogruOlasilik * 100);

        if (kisi === "cem") {
          setTelefonMesaj(
            `Ya bak şimdi... bence ${cevap}. Yani %${yuzde} eminim ama yanlış çıkarsa ben dememiştim, sen duymadın!`,
          );
        } else {
          setTelefonMesaj(
            `O ciyanno fatto beyne pero domanikise, ben ${cevap} diyorum, %${yuzde} eminim.`,
          );
        }
        setTelefonAsamasi("konuşuyor");
      }
    }, 2000);
  }

  // "Soruyu Sor" seçildi → ipucu ver
  function soruyuSor() {
    if (!secilenKisi) return;

    const dogruOlasilik =
      soruIndex < 7
        ? 1
        : soruIndex === 7
          ? 0.9
          : soruIndex === 8
            ? 0.8
            : soruIndex === 9
              ? 0.7
              : soruIndex === 10
                ? 0.6
                : soruIndex === 11
                  ? 0.5
                  : 0.4;

    const dogruMu = Math.random() < dogruOlasilik;
    let cevap: string;
    if (dogruMu) {
      cevap = mevcutSoru.dogruCevap;
    } else {
      const yanlisSiklar = mevcutSoru.cevaplar.filter(
        (c) => c !== mevcutSoru.dogruCevap,
      );
      cevap = yanlisSiklar[Math.floor(Math.random() * yanlisSiklar.length)];
    }
    const yuzde = Math.round(dogruOlasilik * 100);

    if (secilenKisi === "babam") {
      setTelefonMesaj(
        `Hmm... ${cevap} olması lazım oğlum. %${yuzde} eminim. Hadi kolay gelsin!`,
      );
    } else if (secilenKisi === "cem") {
      setTelefonMesaj(
        `Ya bak şimdi... bence ${cevap}. Yani %${yuzde} eminim ama yanlış çıkarsa ben dememiştim, sen duymadın!`,
      );
    } else {
      setTelefonMesaj(
        `Evladım cesaretini sevdim. ${cevap} diyorum, %${yuzde} eminim. Sahada da böyle kararlı ol!`,
      );
    }

    setTelefonAsamasi("konuşuyor");
  }

  // "Sadece Konuş" seçildi → şaka, joker boşa gider
  function sadeceKonus() {
    if (!secilenKisi) return;

    if (secilenKisi === "babam") {
      setTelefonSohbet({
        soru: "Baba! 5 milyon kazandığımı haber vermek için aradım.",
        cevap: "...",
      });
    } else if (secilenKisi === "cem") {
      setTelefonSohbet({
        soru: "Abi yardım etmeyecek misin?!",
        cevap:
          "Kardeşim ben şu an sahnedeyim, 3000 kişi bekliyor. Sen bi Google'a yaz, ben sana güveniyorum!",
      });
    } else {
      setTelefonSohbet({
        soru: "Hocam bir şey soracaktım...",
        cevap:
          "Evladım sahada kazanırsın, ekranda değil. Mücadeleci ol, hadi kolay gelsin!",
      });
    }

    setTelefonAsamasi("sohbet");
  }

  // Seyirci Jokeri
  // YENİ (düzeltilmiş):
  function jokerSeyirciKullan() {
    if (jokerSeyirciKullanildi || secilenCevap) return;

    const dogruMin =
      soruIndex < 5 ? 70 : soruIndex < 9 ? 55 : soruIndex < 11 ? 35 : 30;
    const dogruMax =
      soruIndex < 5 ? 80 : soruIndex < 9 ? 65 : soruIndex < 11 ? 45 : 35;

    const dogruYuzde =
      Math.floor(Math.random() * (dogruMax - dogruMin + 1)) + dogruMin;
    const kalan = 100 - dogruYuzde;

    // Aktif yanlış şıkları bul (elenmemiş olanlar)
    const aktifYanlis = mevcutSoru.cevaplar.filter(
      (c) => c !== mevcutSoru.dogruCevap && !elenenSiklar.includes(c),
    );

    // Kalanı aktif yanlış şıklara dağıt
    const kalanlar: number[] = [];
    let geriKalan = kalan;
    for (let i = 0; i < aktifYanlis.length; i++) {
      if (i === aktifYanlis.length - 1) {
        kalanlar.push(geriKalan);
      } else {
        const r = Math.floor(Math.random() * geriKalan);
        kalanlar.push(r);
        geriKalan -= r;
      }
    }
    kalanlar.sort(() => Math.random() - 0.5);

    const sonuc: { [key: string]: number } = {};
    let kalanIndex = 0;
    mevcutSoru.cevaplar.forEach((c) => {
      if (elenenSiklar.includes(c)) {
        sonuc[c] = 0;
      } else if (c === mevcutSoru.dogruCevap) {
        sonuc[c] = dogruYuzde;
      } else {
        sonuc[c] = kalanlar[kalanIndex++];
      }
    });

    setSeyirciSonuc(sonuc);
    setSeyirciModal(true);
    setJokerSeyirciKullanildi(true);
  }

  // Çift Cevap Jokeri
  function jokerCiftKullan() {
    if (jokerCiftKullanildi || secilenCevap || soruIndex < 7) return;
    setCiftCevapModu(true);
    setJokerCiftKullanildi(true);
  }

  function cevapSec(cevap: string) {
    if (elenenSiklar.includes(cevap)) return;

    const bekleme =
      soruIndex < 3
        ? 1000
        : soruIndex < 5
          ? 1500
          : soruIndex < 8
            ? 2000
            : soruIndex < 10
              ? 2500
              : 3000;

    // Çift cevap modu
    if (ciftCevapModu) {
      if (ciftSecilen.includes(cevap)) return;

      // 1. seçim
      if (ciftSecilen.length === 0) {
        setCiftSecilen([cevap]);
        setSecilenCevap(cevap);
        setCevapAciklandi(false);

        setTimeout(() => {
          if (cevap === mevcutSoru.dogruCevap) {
            // Doğruysa yeşil göster geç
            setCevapAciklandi(true);
            setCiftCevapModu(false);
            setTimeout(() => {
              if (soruIndex === 12) {
                setKazanilan(PARA_MERDIVENI[12]);
                setOyunBitti(true);
              } else {
                setSoruIndex(soruIndex + 1);
                setSecilenCevap(null);
                setCevapAciklandi(false);
                setSure(null);
                setCiftSecilen([]);
                setElenenSiklar([]);
              }
            }, 1200);
          } else {
            // Yanlışsa sarı göster, süreyi dondur, sonra siyah yap
            sureDondurulduRef.current = true;
            setCevapAciklandi(false);
            setTimeout(() => {
              setElenenSiklar((prev) => [...prev, cevap]);
              setSecilenCevap(null);
              setCiftSecilen([cevap]);
              sureDondurulduRef.current = false;
            }, bekleme);
          }
        }, bekleme);
        return;
      }

      // 2. seçim
      if (ciftSecilen.length === 1) {
        setCiftCevapModu(false);
        setSecilenCevap(cevap);
        setCevapAciklandi(false);

        setTimeout(() => {
          setCevapAciklandi(true);
          setTimeout(() => {
            if (cevap === mevcutSoru.dogruCevap) {
              if (soruIndex === 12) {
                setKazanilan(PARA_MERDIVENI[12]);
                setOyunBitti(true);
              } else {
                setSoruIndex(soruIndex + 1);
                setSecilenCevap(null);
                setCevapAciklandi(false);
                setSure(null);
                setCiftSecilen([]);
                setElenenSiklar([]);
              }
            } else {
              const guvenli = GUVENLI_BASAMAKLAR.filter(
                (b) => b < soruIndex,
              ).pop();
              setKazanilan(
                guvenli !== undefined ? PARA_MERDIVENI[guvenli] : "0 TL",
              );
              setOyunBitti(true);
            }
          }, 1200);
        }, bekleme);
        return;
      }
    }

    // Normal mod
    if (secilenCevap) return;
    setSecilenCevap(cevap);
    setCevapAciklandi(false);

    setTimeout(() => {
      setCevapAciklandi(true);
      setTimeout(() => {
        if (cevap === mevcutSoru.dogruCevap) {
          if (soruIndex === 12) {
            setKazanilan(PARA_MERDIVENI[12]);
            setOyunBitti(true);
          } else {
            setSoruIndex(soruIndex + 1);
            setSecilenCevap(null);
            setCevapAciklandi(false);
            setSure(null);
            setCiftSecilen([]);
            setElenenSiklar([]);
          }
        } else {
          const guvenli = GUVENLI_BASAMAKLAR.filter((b) => b < soruIndex).pop();
          setKazanilan(
            guvenli !== undefined ? PARA_MERDIVENI[guvenli] : "0 TL",
          );
          setOyunBitti(true);
        }
      }, 1200);
    }, bekleme);
  }

  function yenidenBasla() {
    setOyunBasladi(false);
    setSoruIndex(0);
    setSecilenCevap(null);
    setCevapAciklandi(false);
    setOyunBitti(false);
    setKazanilan("0 TL");
    setSure(null);
    setOyunSorulari(sorulariKarıstır());
    setElenenSiklar([]);
    setJokerYuzdeKullanildi(false);
    setJokerTelefonKullanildi(false);
    setJokerSeyirciKullanildi(false);
    setJokerCiftKullanildi(false);
    setCiftCevapModu(false);
    setCiftSecilen([]);
  }

  function butonRengi(cevap: string) {
    if (elenenSiklar.includes(cevap)) return styles.elenenButon;

    // Çift cevap modu - 1. seçim yapılmadı
    if (ciftCevapModu && ciftSecilen.length === 0) {
      if (secilenCevap === cevap && !cevapAciklandi)
        return styles.bekleyenButon;
      if (cevapAciklandi && cevap === mevcutSoru.dogruCevap)
        return styles.dogruButon;
      return styles.cevapButonu;
    }

    // Çift cevap modu - 1. seçim yapıldı, bekliyor
    if (ciftCevapModu && ciftSecilen.length === 1) {
      if (cevap === ciftSecilen[0] && !cevapAciklandi)
        return styles.bekleyenButon;
      return styles.cevapButonu;
    }

    if (!secilenCevap) return styles.cevapButonu;
    if (!cevapAciklandi && cevap === secilenCevap) return styles.bekleyenButon;
    if (cevapAciklandi && cevap === mevcutSoru.dogruCevap)
      return styles.dogruButon;
    if (cevapAciklandi && cevap === secilenCevap) return styles.yanlisButon;
    return styles.cevapButonu;
  }

  function barajMi(index: number) {
    return GUVENLI_BASAMAKLAR.includes(index);
  }

  function telefonKapat() {
    setTelefonModal(false);
    sureDondurulduRef.current = false;
  }

  if (!oyunBasladi) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.basEkran}>
          <Text style={styles.baslik}>Kim Milyoner{"\n"}Olmak İster?</Text>
          <Text style={styles.altBaslik}>
            13 soruyu doğru cevapla{"\n"}5.000.000 TL kazan!
          </Text>
          <TouchableOpacity
            style={styles.baslaButonu}
            onPress={() => setOyunBasladi(true)}
          >
            <Text style={styles.baslaYazi}>OYUNA BAŞLA</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (oyunBitti) {
    const dogru = secilenCevap === mevcutSoru.dogruCevap;
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.basEkran}>
          <Text style={styles.baslik}>
            {dogru ? "🏆 TEBRİKLER!" : "😔 YANLIŞ!"}
          </Text>
          <Text style={styles.kazanilanYazi}>Kazandığın: {kazanilan}</Text>
          {!dogru && (
            <Text style={styles.dogruCevapYazi}>
              Doğru cevap: {mevcutSoru.dogruCevap}
            </Text>
          )}
          <TouchableOpacity style={styles.baslaButonu} onPress={yenidenBasla}>
            <Text style={styles.baslaYazi}>TEKRAR OYNA</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  function renderTelefonModal() {
    if (telefonAsamasi === "kisiSecimi") {
      return (
        <>
          <Text style={styles.modalBaslik}>📞 Kimi aramak istersin?</Text>
          <View style={styles.kisilerContainer}>
            {(["babam", "cem", "terim"] as TelefonKisi[]).map((kisi) => (
              <TouchableOpacity
                key={kisi}
                style={styles.kisiKart}
                onPress={() => kisiSec(kisi)}
              >
                <View style={styles.kisiAvatarDaire}>
                  <Text style={styles.kisiAvatarEmoji}>
                    {KISI_BILGI[kisi].emoji}
                  </Text>
                </View>
                <Text style={styles.kisiIsimAlt}>{KISI_BILGI[kisi].isim}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      );
    }

    if (telefonAsamasi === "aranıyor" && secilenKisi) {
      return (
        <>
          <Text style={styles.modalBaslik}>
            📞 {KISI_BILGI[secilenKisi].emoji} {KISI_BILGI[secilenKisi].isim}{" "}
            aranıyor...
          </Text>
          <Text style={styles.telefonAraniyor}>📳 📳 📳</Text>
        </>
      );
    }

    if (telefonAsamasi === "bağlandı" && secilenKisi) {
      return (
        <>
          <Text style={styles.modalBaslik}>
            📞 {KISI_BILGI[secilenKisi].emoji} {KISI_BILGI[secilenKisi].isim}
          </Text>
          <Text style={styles.baglandiYazi}></Text>
          <TouchableOpacity style={styles.secenekButon} onPress={soruyuSor}>
            <Text style={styles.secenekYazi}>🎯 Soruyu Sor</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secenekButon, styles.sohbetButon]}
            onPress={sadeceKonus}
          >
            <Text style={styles.secenekYazi}>
              💸 Babana 5 milyon kazandığını haber ver
            </Text>
          </TouchableOpacity>
        </>
      );
    }

    if (telefonAsamasi === "konuşuyor" && secilenKisi) {
      return (
        <>
          <Text style={styles.modalBaslik}>
            📞 {KISI_BILGI[secilenKisi].emoji} {KISI_BILGI[secilenKisi].isim}
          </Text>
          <Text style={styles.modalMesaj}>{telefonMesaj}</Text>
          <TouchableOpacity style={styles.modalKapat} onPress={telefonKapat}>
            <Text style={styles.modalKapatYazi}>KAPAT</Text>
          </TouchableOpacity>
        </>
      );
    }

    if (telefonAsamasi === "sohbet" && secilenKisi) {
      return (
        <>
          <Text style={styles.modalBaslik}>
            📞 {KISI_BILGI[secilenKisi].emoji} {KISI_BILGI[secilenKisi].isim}
          </Text>
          <View style={styles.sohbetBalon}>
            <Text style={styles.sohbetSen}>🗣️ Sen:</Text>
            <Text style={styles.sohbetMesaj}>"{telefonSohbet.soru}"</Text>
          </View>
          {secilenKisi !== "babam" && (
            <View style={[styles.sohbetBalon, styles.sohbetKarsi]}>
              <Text style={styles.sohbetSen}>
                {KISI_BILGI[secilenKisi].emoji} {KISI_BILGI[secilenKisi].isim}:
              </Text>
              <Text style={styles.sohbetMesaj}>"{telefonSohbet.cevap}"</Text>
            </View>
          )}
          <TouchableOpacity style={styles.modalKapat} onPress={telefonKapat}>
            <Text style={styles.modalKapatYazi}>KAPAT</Text>
          </TouchableOpacity>
        </>
      );
    }

    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.oyunContainer}>
        {/* Üst bilgi */}
        <View style={styles.merdivenContainer}>
          <View>
            <Text style={styles.merdivenYazi}>{PARA_MERDIVENI[soruIndex]}</Text>
            {barajMi(soruIndex) && (
              <Text style={styles.barajYazi}>🛡️ BARAJ</Text>
            )}
          </View>
          <Text style={styles.soruSayisi}>{soruIndex + 1}. Soru / 13</Text>
        </View>

        {/* Para merdiveni şeridi */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.merdivenSerit}
        >
          {PARA_MERDIVENI.map((para, i) => (
            <View
              key={i}
              style={[
                styles.merdivenAdim,
                i === soruIndex && styles.merdivenAktif,
                i < soruIndex && styles.merdivenGecildi,
                barajMi(i) && styles.merdivenBaraj,
              ]}
            >
              <Text style={styles.merdivenAdimYazi}>{i + 1}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Jokerler */}
        <View style={styles.jokerContainer}>
          <TouchableOpacity
            style={[
              styles.jokerButon,
              jokerYuzdeKullanildi && styles.jokerKullanildi,
            ]}
            onPress={jokerYuzdeKullan}
          >
            <Text style={styles.jokerYazi}>%50</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.jokerButon,
              jokerTelefonKullanildi && styles.jokerKullanildi,
            ]}
            onPress={jokerTelefonKullan}
          >
            <Text style={styles.jokerYazi}>📞</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.jokerButon,
              jokerSeyirciKullanildi && styles.jokerKullanildi,
            ]}
            onPress={jokerSeyirciKullan}
          >
            <Text style={styles.jokerYazi}>👥</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.jokerButon,
              (jokerCiftKullanildi || soruIndex < 7) && styles.jokerKullanildi,
            ]}
            onPress={jokerCiftKullan}
          >
            <Text style={styles.jokerYazi}>2✓</Text>
          </TouchableOpacity>
        </View>

        {ciftCevapModu && (
          <Text style={styles.ciftCevapBilgi}>
            2 şık seç! ({ciftSecilen.length}/2)
          </Text>
        )}

        {/* Süre göstergesi */}
        {sure !== null && (
          <View style={styles.sureContainer}>
            <Text style={[styles.sureYazi, sure <= 10 && styles.sureKritik]}>
              ⏱ {sure}s
            </Text>
            <View style={styles.sureBarArka}>
              <Animated.View
                style={[
                  styles.sureBarOn,
                  {
                    width: sureAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0%", "100%"],
                    }),
                    backgroundColor: sure <= 10 ? "#ff4444" : "#FFD700",
                  },
                ]}
              />
            </View>
          </View>
        )}
        {soruIndex >= 10 && (
          <View style={styles.sureContainer}>
            <Text style={styles.sureYazi}>∞ Süresiz</Text>
          </View>
        )}

        {/* Soru */}
        <View style={styles.soruKutu}>
          <Text style={styles.soruYazi}>{mevcutSoru.soru}</Text>
        </View>

        {/* Cevaplar */}
        <View style={styles.cevaplarContainer}>
          {mevcutSoru.cevaplar.map((cevap, i) => (
            <TouchableOpacity
              key={i}
              style={butonRengi(cevap)}
              onPress={() => cevapSec(cevap)}
              disabled={elenenSiklar.includes(cevap)}
            >
              <Text style={styles.cevapHarf}>{["A", "B", "C", "D"][i]}</Text>
              <Text
                style={[
                  styles.cevapYazi,
                  elenenSiklar.includes(cevap) && { opacity: 0 },
                ]}
              >
                {cevap}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Telefon Modal */}
      <Modal visible={telefonModal} transparent animationType="fade">
        <View style={styles.modalArka}>
          <View style={styles.modalKutu}>{renderTelefonModal()}</View>
        </View>
      </Modal>

      {/* Seyirci Modal */}
      <Modal visible={seyirciModal} transparent animationType="fade">
        <View style={styles.modalArka}>
          <View style={styles.modalKutu}>
            <Text style={styles.modalBaslik}>👥 Seyirci Jokeri</Text>
            {mevcutSoru.cevaplar.map((cevap, i) => (
              <View key={i} style={styles.seyirciSatir}>
                <Text style={styles.seyirciHarf}>
                  {["A", "B", "C", "D"][i]}
                </Text>
                <View style={styles.seyirciBarArka}>
                  <View
                    style={[
                      styles.seyirciBarOn,
                      { width: `${seyirciSonuc[cevap] || 0}%` },
                    ]}
                  />
                </View>
                <Text style={styles.seyirciYuzde}>
                  %{seyirciSonuc[cevap] || 0}
                </Text>
              </View>
            ))}
            <TouchableOpacity
              style={styles.modalKapat}
              onPress={() => setSeyirciModal(false)}
            >
              <Text style={styles.modalKapatYazi}>KAPAT</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a2e" },
  basEkran: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  baslik: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#FFD700",
    textAlign: "center",
    marginBottom: 20,
  },
  altBaslik: {
    fontSize: 16,
    color: "#ffffff",
    textAlign: "center",
    marginBottom: 40,
  },
  baslaButonu: {
    backgroundColor: "#FFD700",
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
  },
  baslaYazi: { fontSize: 18, fontWeight: "bold", color: "#0a0a2e" },
  oyunContainer: { padding: 16 },
  merdivenContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  merdivenYazi: { fontSize: 22, fontWeight: "bold", color: "#FFD700" },
  barajYazi: { fontSize: 12, color: "#00ff99", marginTop: 2 },
  soruSayisi: { fontSize: 16, color: "#ffffff", marginTop: 4 },
  merdivenSerit: { marginBottom: 16 },
  merdivenAdim: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#1a1a4e",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 6,
    borderWidth: 1,
    borderColor: "#4444aa",
  },
  merdivenAktif: { backgroundColor: "#FFD700", borderColor: "#FFD700" },
  merdivenGecildi: { backgroundColor: "#2a4a2a", borderColor: "#00aa00" },
  merdivenBaraj: { borderColor: "#00ff99", borderWidth: 2 },
  merdivenAdimYazi: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  jokerContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 12,
  },
  jokerButon: {
    backgroundColor: "#1a1a4e",
    borderWidth: 2,
    borderColor: "#FFD700",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  jokerKullanildi: {
    backgroundColor: "#333",
    borderColor: "#555",
    opacity: 0.5,
  },
  jokerYazi: { color: "#FFD700", fontWeight: "bold", fontSize: 16 },
  ciftCevapBilgi: {
    color: "#00ff99",
    textAlign: "center",
    marginBottom: 8,
    fontSize: 14,
  },
  sureContainer: { alignItems: "center", marginBottom: 10 },
  sureYazi: { fontSize: 20, fontWeight: "bold", color: "#FFD700" },
  sureKritik: { color: "#ff4444" },
  sureBarArka: {
    width: "100%",
    height: 8,
    backgroundColor: "#1a1a4e",
    borderRadius: 4,
    marginTop: 6,
    overflow: "hidden",
  },
  sureBarOn: { height: 8, borderRadius: 4 },
  soruKutu: {
    backgroundColor: "#1a1a4e",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  soruYazi: {
    fontSize: 18,
    color: "#ffffff",
    textAlign: "center",
    lineHeight: 26,
  },
  cevaplarContainer: { gap: 10 },
  cevapButonu: {
    backgroundColor: "#1a1a4e",
    borderRadius: 10,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#4444aa",
  },
  bekleyenButon: {
    backgroundColor: "#5a4a00",
    borderRadius: 10,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  dogruButon: {
    backgroundColor: "#1a6e1a",
    borderRadius: 10,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#00ff00",
  },
  yanlisButon: {
    backgroundColor: "#6e1a1a",
    borderRadius: 10,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ff0000",
  },
  elenenButon: {
    backgroundColor: "#111",
    borderRadius: 10,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#222",
  },
  cevapHarf: {
    color: "#FFD700",
    fontWeight: "bold",
    fontSize: 16,
    marginRight: 10,
    width: 20,
  },
  cevapYazi: { color: "#ffffff", fontSize: 16, flex: 1 },
  kazanilanYazi: {
    fontSize: 28,
    color: "#FFD700",
    fontWeight: "bold",
    marginBottom: 15,
  },
  dogruCevapYazi: {
    fontSize: 16,
    color: "#aaffaa",
    marginBottom: 30,
    textAlign: "center",
  },
  modalArka: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalKutu: {
    backgroundColor: "#1a1a4e",
    borderRadius: 16,
    padding: 24,
    width: "85%",
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  modalBaslik: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#FFD700",
    textAlign: "center",
    marginBottom: 16,
  },
  modalMesaj: {
    fontSize: 18,
    color: "#ffffff",
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 26,
  },
  modalKapat: {
    backgroundColor: "#FFD700",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
  },
  modalKapatYazi: { color: "#0a0a2e", fontWeight: "bold", fontSize: 16 },
  seyirciSatir: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  seyirciHarf: {
    color: "#FFD700",
    fontWeight: "bold",
    width: 20,
    fontSize: 14,
  },
  seyirciBarArka: {
    flex: 1,
    height: 20,
    backgroundColor: "#0a0a2e",
    borderRadius: 4,
    marginHorizontal: 8,
    overflow: "hidden",
  },
  seyirciBarOn: { height: 20, backgroundColor: "#FFD700", borderRadius: 4 },
  seyirciYuzde: {
    color: "#ffffff",
    width: 40,
    fontSize: 13,
    textAlign: "right",
  },
  telefonAraniyor: { fontSize: 32, textAlign: "center", marginVertical: 20 },
  kisiButon: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0a0a2e",
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#4444aa",
  },
  kisiEmoji: { fontSize: 28, marginRight: 14 },
  kisiIsim: { fontSize: 18, color: "#ffffff", fontWeight: "bold" },
  kisilerContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 8,
  },
  kisiKart: {
    alignItems: "center",
    backgroundColor: "#0a0a2e",
    borderRadius: 16,
    padding: 16,
    width: "30%",
    borderWidth: 1,
    borderColor: "#4444aa",
  },
  kisiAvatarDaire: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#1a1a6e",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  kisiAvatarEmoji: { fontSize: 36 },
  kisiIsimAlt: {
    fontSize: 13,
    color: "#ffffff",
    fontWeight: "bold",
    textAlign: "center",
  },
  baglandiYazi: {
    fontSize: 16,
    color: "#00ff99",
    textAlign: "center",
    marginBottom: 20,
  },
  secenekButon: {
    backgroundColor: "#FFD700",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  sohbetButon: {
    backgroundColor: "#4444aa",
  },
  secenekYazi: { fontSize: 16, fontWeight: "bold", color: "#0a0a2e" },
  sohbetBalon: {
    backgroundColor: "#0a0a2e",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  sohbetKarsi: {
    backgroundColor: "#2a2a5e",
  },
  sohbetSen: {
    fontSize: 13,
    color: "#FFD700",
    fontWeight: "bold",
    marginBottom: 4,
  },
  sohbetMesaj: {
    fontSize: 16,
    color: "#ffffff",
    lineHeight: 22,
    fontStyle: "italic",
  },
  jokerYandiYazi: {
    color: "#ff6666",
    textAlign: "center",
    fontSize: 14,
    marginTop: 8,
    marginBottom: 4,
  },
});
