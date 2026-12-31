import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { Ajv2020 } from "ajv/dist/2020.js";
import type { ValidateFunction } from "ajv";
import { parse } from "yaml";

const SCHEMA_BASE = "https://claimbridge.dev/schemas/";
const root = resolve(import.meta.dirname, "..");
const schemasDir = resolve(root, "schemas");
const registryDir = resolve(root, "registry");

type RegistryEntry = { file: string; data: Record<string, unknown> };
type FieldLike = { name: string; type?: string; enumRef?: string | null };

let ajv: Ajv2020;
let dvos: RegistryEntry[];
let enums: RegistryEntry[];
let rules: RegistryEntry[];
let methods: RegistryEntry[];
let services: RegistryEntry[];

const EXPECTED_DVO_FILES = [
  "fatura-kayit/fatura-cevap-detay-dvo.yml",
  "fatura-kayit/fatura-cevap-dvo.yml",
  "fatura-kayit/fatura-giris-dvo.yml",
  "fatura-kayit/fatura-hata-dvo.yml",
  "fatura-kayit/fatura-detay-dvo.yml",
  "fatura-kayit/fatura-iptal-hatali-kayit-dvo.yml",
  "hasta-kabul/hasta-cikis-cevap-dvo.yml",
  "hasta-kabul/basvuru-takip-dvo.yml",
  "hasta-kabul/basvuru-takip-oku-cevap-dvo.yml",
  "hasta-kabul/basvuru-takip-oku-dvo.yml",
  "hasta-kabul/basvuru-yatis-bilgileri-dvo.yml",
  "hasta-kabul/hasta-cikis-dvo.yml",
  "hasta-kabul/hasta-cikis-iptal-dvo.yml",
  "hasta-kabul/hasta-yatis-oku-cevap-dvo.yml",
  "hasta-kabul/hasta-yatis-oku-dvo.yml",
  "hasta-kabul/hasta-bilgileri-dvo.yml",
  "hasta-kabul/sigortali-adli-gecmis-dvo.yml",
  "hasta-kabul/yeni-dogan-bilgi-dvo.yml",
  "hasta-kabul/kemik-iligi-islem-duzeltme-cevap-dvo.yml",
  "hasta-kabul/kemik-iligi-islem-duzeltme-giris-dvo.yml",
  "hasta-kabul/kemik-iligi-iptal-cevap-dvo.yml",
  "hasta-kabul/kemik-iligi-iptal-giris-dvo.yml",
  "hasta-kabul/kemik-iligi-kabul-cevap-dvo.yml",
  "hasta-kabul/kemik-iligi-kabul-dvo.yml",
  "hasta-kabul/bkds-dogrulama-detay-dvo.yml",
  "hasta-kabul/bkds-dogrulama-kisi-sorgu-cevap-dvo.yml",
  "hasta-kabul/bkds-dogrulama-kisi-sorgu-giris-dvo.yml",
  "hasta-kabul/ekds-belge-gereken-takip-cevap-dvo.yml",
  "hasta-kabul/ekds-belge-gereken-takip-dvo.yml",
  "hasta-kabul/ekds-belge-gereken-takip-sorgu-giris-dvo.yml",
  "hasta-kabul/kemik-iligi-tc-ile-oku-cevap-dvo.yml",
  "hasta-kabul/kemik-iligi-tc-ile-oku-giris-dvo.yml",
  "hasta-kabul/kemik-iligi-oku-cevap-dvo.yml",
  "hasta-kabul/kemik-iligi-oku-giris-dvo.yml",
  "hasta-kabul/provizyon-degistir-cevap-dvo.yml",
  "hasta-kabul/provizyon-degistir-giris-dvo.yml",
  "hasta-kabul/sevk-bildir-giris-dvo.yml",
  "hasta-kabul/sevk-bildir-sonuc-dvo.yml",
  "hasta-kabul/provizyon-cevap-dvo.yml",
  "hasta-kabul/provizyon-giris-dvo.yml",
  "hasta-kabul/takip-dvo.yml",
  "hasta-kabul/takip-oku-giris-dvo.yml",
  "hasta-kabul/takip-sil-cevap-dvo.yml",
  "hasta-kabul/takip-sil-giris-dvo.yml",
  "hasta-kabul/takip-tipi-degistir-cevap-dvo.yml",
  "hasta-kabul/takip-tipi-degistir-giris-dvo.yml",
  "hasta-kabul/tedavi-turu-degistir-cevap-dvo.yml",
  "hasta-kabul/tedavi-turu-degistir-giris-dvo.yml",
  "hasta-kabul/yesil-kartli-hasta-sevk-bilgileri-dvo.yml",
  "hasta-kabul/yesil-kartli-sevkli-hasta-cevap-dvo.yml",
  "hasta-kabul/yesil-kartli-sevkli-hasta-giris-dvo.yml",
  "hasta-kabul/mustehaklik-cevap-dvo.yml",
  "hasta-kabul/mustehaklik-giris-dvo.yml",
  "hizmet-kayit/hizmet-iptal-cevap-dvo.yml",
  "hizmet-kayit/hizmet-iptal-giris-dvo.yml",
  "hizmet-kayit/hizmet-oku-cevap-dvo.yml",
  "hizmet-kayit/hizmet-dvo.yml",
  "hizmet-kayit/hizmet-oku-giris-dvo.yml",
  "hizmet-kayit/hizmet-kayit-cevap-dvo.yml",
  "hizmet-kayit/ameliyatve-girisim-bilgisi-dvo.yml",
  "hizmet-kayit/diger-islem-bilgisi-dvo.yml",
  "hizmet-kayit/ilac-bilgisi-dvo.yml",
  "hizmet-kayit/hizmet-kayit-giris-dvo.yml",
  "hizmet-kayit/dis-bilgisi-dvo.yml",
  "hizmet-kayit/kan-bilgisi-dvo.yml",
  "hizmet-kayit/malzeme-bilgisi-dvo.yml",
  "hizmet-kayit/konsultasyon-bilgisi-dvo.yml",
  "hizmet-kayit/kayitli-islem-bilgisi-dvo.yml",
  "hizmet-kayit/majistral-ilac-dvo.yml",
  "hizmet-kayit/gen-bilgisi-dvo.yml",
  "hizmet-kayit/majistral-eklenen-ilac-dvo.yml",
  "hizmet-kayit/majistral-ham-madde-dvo.yml",
  "hizmet-kayit/muayene-bilgisi-dvo.yml",
  "hizmet-kayit/tahlil-sonuc-dvo.yml",
  "hizmet-kayit/onceki-islem-bilgisi-dvo.yml",
  "hizmet-kayit/hatali-islem-bilgisi-dvo.yml",
  "hizmet-kayit/tahlil-bilgisi-dvo.yml",
  "hizmet-kayit/tani-bilgisi-dvo.yml",
  "hizmet-kayit/hasta-yatis-bilgisi-dvo.yml",
  "fatura-kayit/fatura-iptal-cevap-dvo.yml",
  "fatura-kayit/fatura-iptal-giris-dvo.yml",
  "fatura-kayit/fatura-oku-cevap-dvo.yml",
  "fatura-kayit/fatura-oku-giris-dvo.yml",
  "fatura-kayit/hizmet-detay-dvo.yml",
  "fatura-kayit/islem-detay-dvo.yml",
  "fatura-kayit/uts-kesinlestirme-kayit-giris-dvo.yml",
  "fatura-kayit/uts-kesinlestirme-kayit-malzeme-dvo.yml",
  "fatura-kayit/uts-kesinlestirme-kayit-cevap-dvo.yml",
  "fatura-kayit/uts-kesinlestirme-sorgu-giris-dvo.yml",
  "fatura-kayit/uts-kesinlestirme-sorgu-cevap-dvo.yml",
  "fatura-kayit/uts-kesinlestirme-kayit-dvo.yml",
  "fatura-kayit/uts-kesinlestirme-iptal-giris-dvo.yml",
  "fatura-kayit/uts-kesinlestirme-iptal-cevap-dvo.yml",
  "rapor/rapor-cevap-dvo.yml",
  "rapor/rapor-cevap-tc-kimlik-nodan-dvo.yml",
  "rapor/rapor-oku-dvo.yml",
  "rapor/rapor-oku-rapor-takip-nodan-dvo.yml",
  "rapor/rapor-oku-tc-kimlik-nodan-dvo.yml",
  "rapor/rapor-sorgu-dvo.yml",
  "rapor/ilac-rapor-duzelt-dvo.yml",
  "rapor/rapor-giris-dvo.yml",
  "rapor/isgoremezlik-rapor-dvo.yml",
  "rapor/is-kazasi-rapor-dvo.yml",
  "rapor/rapor-bilgisi-dvo.yml",
  "rapor/hak-sahibi-bilgisi-dvo.yml",
  "rapor/doktor-bilgisi-dvo.yml",
  "rapor/rapor-etkin-madde-dvo.yml",
  "rapor/ilac-teshis-bilgi-dvo.yml",
  "rapor/meslek-hastaligi-rapor-dvo.yml",
  "rapor/analik-rapor-dvo.yml",
  "rapor/emzirme-rapor-dvo.yml",
  "rapor/ilac-rapor-dvo.yml",
  "rapor/tedavi-rapor-dvo.yml",
  "rapor/hastalik-rapor-dvo.yml",
  "rapor/rapor-dvo.yml",
  "rapor/hasta-yatis-rapor-dvo.yml",
  "rapor/cocuk-bilgisi-dvo.yml",
  "rapor/malzeme-rapor-dvo.yml",
  "rapor/tedavi-islem-bilgisi-dvo.yml",
  "rapor/brans-gorus-bilgisi-dvo.yml",
  "rapor/isgoremezlik-rapor-ek-dvo.yml",
  "rapor/teshis-bilgisi-dvo.yml",
  "rapor/diyaliz-rapor-bilgisi-dvo.yml",
  "rapor/eswl-rapor-bilgisi-dvo.yml",
  "rapor/eswt-rapor-bilgisi-dvo.yml",
  "rapor/ftr-rapor-bilgisi-dvo.yml",
  "rapor/hot-rapor-bilgisi-dvo.yml",
  "rapor/tup-bebek-rapor-bilgisi-dvo.yml",
  "rapor/eswl-tas-bilgisi-dvo.yml",
  "yardimci-islemler/saglik-tesisi-ara-giris-dvo.yml",
  "yardimci-islemler/saglik-tesisi-ara-cevap-dvo.yml",
  "yardimci-islemler/saglik-tesisi-list-dvo.yml",
  "yardimci-islemler/doktor-ara-giris-dvo.yml",
  "yardimci-islemler/doktor-ara-cevap-dvo.yml",
  "yardimci-islemler/doktor-list-dvo.yml",
  "yardimci-islemler/takip-ara-giris-dvo.yml",
  "yardimci-islemler/takip-ara-cevap-dvo.yml",
  "yardimci-islemler/ilac-ara-giris-dvo.yml",
  "yardimci-islemler/ilac-ara-cevap-dvo.yml",
  "yardimci-islemler/ilac-list-dvo.yml",
  "yardimci-islemler/fiyat-list-dvo.yml",
  "yardimci-islemler/ilac-indirim-dvo.yml",
  "yardimci-islemler/orneklenmis-giris-dvo.yml",
  "yardimci-islemler/orneklenmis-cevap-dvo.yml",
  "yardimci-islemler/evrak-kesinti-giris-dvo.yml",
  "yardimci-islemler/evrak-kesinti-cevap-dvo.yml",
  "yardimci-islemler/evrak-takip-dvo.yml",
  "yardimci-islemler/takip-islem-kesinti-dvo.yml",
  "yardimci-islemler/katilim-payi-giris-dvo.yml",
  "yardimci-islemler/katilim-payi-cevap-dvo.yml",
  "yardimci-islemler/katilim-payi-dvo.yml",
  "yardimci-islemler/takip-bilgisi-giris-dvo.yml",
  "yardimci-islemler/takip-bilgisi-cevap-dvo.yml",
  "yardimci-islemler/takip-bilgisi-list-dvo.yml",
  "yardimci-islemler/yurt-disi-yardim-hakki-giris-dvo.yml",
  "yardimci-islemler/yurt-disi-yardim-hakki-cevap-dvo.yml",
  "yardimci-islemler/yurt-disi-yardim-hakki-detay-dvo.yml",
  "yardimci-islemler/guncel-sut-sorgu-giris-dvo.yml",
  "yardimci-islemler/guncel-sut-sorgu-cevap-dvo.yml",
  "yardimci-islemler/sut-fiyat-dvo.yml",
  "yardimci-islemler/evrak-takip-grup-kodu-sorgu-giris-dvo.yml",
  "yardimci-islemler/evrak-takip-grup-kodu-sorgu-cevap-dvo.yml",
  "yardimci-islemler/evrak-takip-grup-kodu-dvo.yml",
  "yardimci-islemler/tesis-yatak-sorgu-giris-dvo.yml",
  "yardimci-islemler/tesis-yatak-sorgu-cevap-dvo.yml",
  "yardimci-islemler/tesis-yatak-bilgi-dvo.yml",
  "yardimci-islemler/barkod-sut-eslesme-sorgu-giris-dvo.yml",
  "yardimci-islemler/barkod-sut-eslesme-sorgu-cevap-dvo.yml",
  "yardimci-islemler/barkod-sut-dvo.yml",
  "yardimci-islemler/kisi-gecmis-islemler-giris-dvo.yml",
  "yardimci-islemler/kisi-gecmis-islemler-cevap-dvo.yml",
  "yardimci-islemler/kisi-islem-dvo.yml",
  "yardimci-islemler/tani-ara-giris-wsdvo.yml",
  "yardimci-islemler/tani-ara-cevap-dvo.yml",
  "yardimci-islemler/tani-list-dvo.yml",
  "yardimci-islemler/e-nabiz-bildirim-sorgu-giris-dvo.yml",
  "yardimci-islemler/e-nabiz-bildirim-sorgu-cevap-dvo.yml",
  "yardimci-islemler/e-nabiz-hizmet-bilgi-dvo.yml",
  "yardimci-islemler/kisi-olum-kayit-giris-dvo.yml",
  "yardimci-islemler/kisi-olum-kayit-cevap-dvo.yml",
  "yardimci-islemler/kisi-olum-kayit-detay-dvo.yml",
  "yardimci-islemler/kurum-sevk-talep-no-sorgu-giris-dvo.yml",
  "yardimci-islemler/kurum-sevk-talep-no-sorgu-cevap-dvo.yml",
  "yardimci-islemler/kurum-sevk-talep-no-sorgu-detay-dvo.yml",
  "yardimci-islemler/kisi-gen-sorgu-giris-dvo.yml",
  "yardimci-islemler/kisi-gen-sorgu-cevap-dvo.yml",
  "takip-formu/takip-formu-kaydet-giris-dvo.yml",
  "takip-formu/takip-formu-kaydet-cevap-dvo.yml",
  "takip-formu/diabet-takip-formu-kayit-dvo.yml",
  "takip-formu/diabet-takip-formu-dvo.yml",
  "takip-formu/takip-formu-doktor-bilgisi-dvo.yml",
  "takip-formu/takip-formu-diabet-egitimi-dvo.yml",
  "takip-formu/takip-formu-hastalik-dvo.yml",
  "takip-formu/takip-formu-aliskanlik-dvo.yml",
  "takip-formu/takip-formu-kullanilan-ilaclar-dvo.yml",
  "takip-formu/takip-formu-oku-giris-dvo.yml",
  "takip-formu/takip-formu-oku-cevap-dvo.yml",
  "takip-formu/takip-formu-sil-giris-dvo.yml",
  "takip-formu/takip-formu-sil-cevap-dvo.yml",
  "taahhut/taahhut-kayit-dvo.yml",
  "taahhut/taahhut-dvo.yml",
  "taahhut/taahhut-dis-dvo.yml",
  "taahhut/taahhut-cevap-dvo.yml",
  "taahhut/taahhut-oku-dvo.yml",
  "taahhut/taahhut-kisi-oku-dvo.yml",
  "taahhut/taahhut-kisi-cevap-dvo.yml",
  "ortodonti/ortodonti-formu-kaydet-giris-dvo.yml",
  "ortodonti/ortodonti-formu-kaydet-cevap-dvo.yml",
  "ortodonti/ortodonti-formu-iptal-giris-dvo.yml",
  "ortodonti/ortodonti-formu-iptal-cevap-dvo.yml",
  "ortodonti/ortodonti-formu-oku-giris-dvo.yml",
  "ortodonti/ortodonti-formu-oku-cevap-dvo.yml",
  "imzali-rapor/rapor-onay-dvo.yml",
  "imzali-rapor/imzali-rapor-onay-giris-dvo.yml",
  "imzali-rapor/imzali-rapor-sorgu-giris-dvo.yml",
  "imzali-rapor/imzali-rapor-onay-bekleyen-sorgu-giris-dvo.yml",
  "imzali-rapor/rapor-onay-bekleyen-sorgu-dvo.yml",
  "imzali-rapor/imzali-rapor-sil-giris-dvo.yml",
  "imzali-rapor/onay-dvo.yml",
  "imzali-rapor/rapor-onay-cevap-dvo.yml",
  "imzali-rapor/rapor-sorgu-cevap-dvo.yml",
  "imzali-rapor/imzali-rapor-dvo.yml",
  "imzali-rapor/onay-cevap-dvo.yml",
  "imzali-rapor/onay-bekleyen-cevap-dvo.yml",
  "imzali-rapor/sonuc-dvo.yml",
  "imzali-rapor/imzali-rapor-giris-dvo.yml",
  "imzali-rapor/imzali-rapor-cevap-dvo.yml",
  "imzali-rapor/maluliyet-rapor-dvo.yml",
  "imzali-rapor/maluliyet-brans-gorus-bilgisi-dvo.yml",
  "imzali-rapor/maluliyet-brans-gorus-tani-bilgisi-dvo.yml",
  "imzali-rapor/imzali-doktor-bilgisi-dvo.yml",
  "imzali-rapor/engellilik-rapor-dvo.yml",
  "imzali-rapor/imzali-tani-bilgisi-dvo.yml",
  "imzali-rapor/engellilik-brans-gorus-bilgisi-dvo.yml",
  "imzali-rapor/tibbi-gereklilik-rapor-dvo.yml",
];

const EXPECTED_ENUM_IDS = [
  "provizyon-tipi",
  "devredilen-kurum",
  "sigortali-turu",
  "sonuc-kodu",
  "takip-durumu",
  "takip-tipi",
  "tedavi-tipi",
  "tedavi-turu",
  "odeme-sorgu-durum",
  "tani-tipi",
  "ekds-yontem-gerekce",
  "istisnai-hal",
  "majistral-ham-madde",
  "taburcu-kodu",
  "tahlil-tipi",
  "malzeme-turu",
  "ambalaj-boyutu",
  "ilac-turu",
  "ham-madde-birimi",
  "preparat-turu",
  "ambalaj-turu",
  "ayni-farkli-kesi",
  "euroscore",
  "rapor-turu",
  "isgoremezlik-rapor-turu",
  "rapor-duzenleme-turu",
  "olum-durumu",
  "devam-durumu",
  "yatis-devam-durumu",
  "yatis-devam-is-kazasi",
  "adli-vaka-durumu",
  "doktor-tipi",
  "doz-birimi",
  "periyot-birimi",
  "devredilen-kurum-rapor",
  "nor-sez-for",
  "aktarma-rapor",
  "analik-rapor-tipi",
  "gebelik-tipi",
  "cinsiyet",
  "tedavi-rapor-turu",
  "calisma-durumu",
  "nuks-durumu",
  "ek-durumu",
  "evet-hayir",
  "bobrek-tarafi",
  "eswt-vucut-bolgesi",
  "ftr-vucut-bolgesi",
  "tup-bebek-turu",
  "tas-lokalizasyon",
  "odenme-durumu",
  "aktif-pasif",
  "grup-turu",
  "sut-hizmet-turu",
  "yatak-turu",
  "tescil-turu",
  "yatak-seviyesi",
  "ara-karar",
  "ikamet-turu",
  "tbt-durumu",
  "egzersiz-durumu",
  "basvuru-nedeni",
  "var-yok-bilinmiyor",
  "anti-gad",
  "ekg-durumu",
  "goz-muayenesi",
  "akut-komplikasyon",
  "diabet-hastalik",
  "aliskanlik",
  "imzali-rapor-turu",
  "onay-veren-turu",
  "onay-islem-turu",
  "maluliyet-rapor-turu",
  "sevk-nedeni",
  "basvuru-sekli",
  "doktor-personel-tipi",
  "muracaat-turu",
  "muracaat-nedeni",
  "bagimlilik-durumu",
  "istek-nedeni",
  "tani-neden",
  "uts-kesinlestirme-durum",
];

const EXPECTED_RULE_FILES = [
  "rules/cancellation-rules.yml",
  "rules/conditional-required-fields.yml",
  "rules/invoice-rules.yml",
  "rules/required-fields.yml",
  "rules/state-transition-rules.yml",
  "rules/taahhut-rules.yml",
  "rules/uts-rules.yml",
  "rules/yardimci-rules.yml",
];

const MIN_FIELDS: Record<string, string[]> = {
  ProvizyonGirisDVO: [
    "saglikTesisKodu",
    "hastaTCKimlikNo",
    "takipNo",
    "provizyonTipi",
    "tedaviTuru",
    "takipTipi",
    "bransKodu",
    "doktorTescilNo",
    "ktsHbysKodu",
  ],
  ProvizyonCevapDVO: [
    "sonucKodu",
    "sonucMesaji",
    "hastaBasvuruNo",
    "takipNo",
    "takipler",
  ],
  HizmetKayitGirisDVO: [
    "saglikTesisKodu",
    "takipNo",
    "tanilar",
    "ktsHbysKodu",
    "ameliyatveGirisimBilgileri",
    "muayeneBilgisi",
    "triajBeyani",
    "hastaYatisBilgileri",
    "kanBilgileri",
  ],
  HizmetKayitCevapDVO: [
    "sonucKodu",
    "sonucMesaji",
    "takipNo",
    "hastaBasvuruNo",
    "saglikTesisKodu",
    "islemBilgileri",
    "hataliKayitlar",
  ],
  FaturaGirisDVO: [
    "saglikTesisKodu",
    "faturaTarihi",
    "hastaBasvuruNo",
    "faturaRefNo",
    "hizmetDetaylari",
    "yesilKartSevkEdilenBransKodu",
    "yesilKartSevkEdilenTesisKodu",
    "yesilKartSevkEdilenTesisAdi",
    "yesilKartSevkEdilenTakipTipi",
    "yesilKartSevkEdilenAciklama",
    "trafikKazasiOdemeYuzdesi",
    "ilaveUcret",
    "ktsHbysKodu",
    "hastaTelefon",
    "hastaAdres",
    "muvafakatVar",
  ],
  FaturaCevapDVO: [
    "sonucKodu",
    "sonucMesaji",
    "faturaTeslimNo",
    "faturaTutari",
    "hastaBasvuruNo",
    "faturaRefNo",
    "hataliKayitlar",
    "faturaDetaylari",
  ],
};

beforeAll(() => {
  ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true });
  for (const file of readdirSync(schemasDir).filter((f) =>
    f.endsWith(".schema.json"),
  )) {
    ajv.addSchema(JSON.parse(readFileSync(resolve(schemasDir, file), "utf8")));
  }

  const loadFlat = (dir: string): RegistryEntry[] =>
    readdirSync(resolve(registryDir, dir))
      .filter((f) => f.endsWith(".yml"))
      .map((file) => ({
        file: `${dir}/${file}`,
        data: parse(
          readFileSync(resolve(registryDir, dir, file), "utf8"),
        ) as Record<string, unknown>,
      }));

  const loadNested = (dir: string): RegistryEntry[] => {
    const basePath = resolve(registryDir, dir);
    return readdirSync(basePath, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .flatMap((d) =>
        readdirSync(resolve(basePath, d.name))
          .filter((f) => f.endsWith(".yml"))
          .map((file) => ({
            file: `${d.name}/${file}`,
            data: parse(
              readFileSync(resolve(basePath, d.name, file), "utf8"),
            ) as Record<string, unknown>,
          })),
      );
  };

  dvos = loadNested("dvos");
  enums = loadFlat("enums");
  rules = loadFlat("rules");
  methods = loadNested("methods");
  services = loadFlat("services");
});

function schemaValidate(
  schemaName: string,
  data: unknown,
): boolean | ValidateFunction["errors"] {
  const validate = ajv.getSchema(`${SCHEMA_BASE}${schemaName}.schema.json`);
  expect(validate, `schema not registered: ${schemaName}`).toBeTruthy();
  const ok = (validate as ValidateFunction)(data);
  return ok ? true : ((validate as ValidateFunction).errors ?? false);
}

describe("registry-data (Group 3)", () => {
  it("has exactly the 9 DVO files from PRD section 13.3", () => {
    expect(dvos.map((d) => d.file).sort()).toEqual(
      [...EXPECTED_DVO_FILES].sort(),
    );
  });

  it("has exactly the 5 enum files from PRD section 11", () => {
    expect(enums.map((e) => e.data.id).sort()).toEqual(
      [...EXPECTED_ENUM_IDS].sort(),
    );
  });

  it("has exactly the 8 rule files from PRD section 11", () => {
    expect(rules.map((r) => r.file).sort()).toEqual(EXPECTED_RULE_FILES);
  });

  it("validates every DVO, enum, and rule file against its schema", () => {
    for (const d of dvos) {
      expect(schemaValidate("dvo", d.data), `dvo file: ${d.file}`).toBe(true);
    }
    for (const e of enums) {
      expect(schemaValidate("enum", e.data), `enum file: ${e.file}`).toBe(true);
    }
    for (const r of rules) {
      expect(schemaValidate("rule", r.data), `rule file: ${r.file}`).toBe(true);
    }
  });

  it("keeps enum codes unique within each enum", () => {
    for (const e of enums) {
      const codes = (e.data.values as Array<{ code: string }>).map(
        (v) => v.code,
      );
      expect(new Set(codes).size, `duplicate codes in enum ${e.data.id}`).toBe(
        codes.length,
      );
    }
  });

  it("enforces the field enumRef contract (PRD 12.4 amendment)", () => {
    const enumIds = new Set(enums.map((e) => e.data.id as string));
    for (const d of dvos) {
      for (const f of (d.data.fields as FieldLike[]) ?? []) {
        if (f.type === "enum") {
          expect(
            f.enumRef,
            `enum-typed field ${d.data.id}.${f.name} must declare enumRef`,
          ).toBeTruthy();
          expect(
            enumIds.has(f.enumRef as string),
            `unresolved enumRef "${f.enumRef}" in ${d.data.id}.${f.name}`,
          ).toBe(true);
        } else {
          expect(
            f.enumRef,
            `non-enum field ${d.data.id}.${f.name} must keep enumRef null`,
          ).toBeNull();
        }
      }
    }
  });

  it("resolves every non-null method contract DVO to a registered DVO id", () => {
    const dvoIds = new Set(dvos.map((d) => d.data.id as string));
    for (const m of methods) {
      const contract = m.data.contract as {
        inputDvo: string | null;
        outputDvo: string | null;
      };
      for (const key of ["inputDvo", "outputDvo"] as const) {
        const id = contract[key];
        if (id !== null) {
          expect(dvoIds.has(id), `unresolved ${key} "${id}" in ${m.file}`).toBe(
            true,
          );
        }
      }
    }
  });

  it("covers the PRD 13.4 minimum fields in the six contract DVOs", () => {
    const fieldsById = new Map(
      dvos.map((d) => [
        d.data.id as string,
        (d.data.fields as FieldLike[]).map((f) => f.name),
      ]),
    );
    for (const [dvoId, required] of Object.entries(MIN_FIELDS)) {
      const present = fieldsById.get(dvoId) ?? [];
      for (const name of required) {
        expect(
          present,
          `${dvoId} is missing minimum field "${name}" (PRD 13.4)`,
        ).toContain(name);
      }
    }
  });

  it("keeps rule ids unique across all rule files", () => {
    const ids: string[] = [];
    for (const r of rules) {
      for (const rule of (r.data.rules as Array<{ id: string }>) ?? []) {
        ids.push(rule.id);
      }
    }
    expect(new Set(ids).size, "duplicate rule ids across rule files").toBe(
      ids.length,
    );
  });

  it("resolves rule appliesTo references into services, methods, DVOs, and fields", () => {
    const serviceIds = new Set(services.map((s) => s.data.id as string));
    const methodIds = new Set(methods.map((m) => m.data.id as string));
    const fieldNamesByDvo = new Map(
      dvos.map((d) => [
        d.data.id as string,
        (d.data.fields as FieldLike[]).map((f) => f.name),
      ]),
    );
    for (const r of rules) {
      for (const rule of (r.data.rules as Array<Record<string, unknown>>) ??
        []) {
        const at = rule.appliesTo as Record<string, string | null>;
        if (at.service) {
          expect(
            serviceIds.has(at.service),
            `unresolved appliesTo.service "${at.service}" in ${r.file}`,
          ).toBe(true);
        }
        if (at.method) {
          expect(
            methodIds.has(at.method),
            `unresolved appliesTo.method "${at.method}" in ${r.file}`,
          ).toBe(true);
        }
        if (at.dvo) {
          expect(
            fieldNamesByDvo.has(at.dvo),
            `unresolved appliesTo.dvo "${at.dvo}" in ${r.file}`,
          ).toBe(true);
        }
        if (at.dvo && at.field) {
          expect(
            fieldNamesByDvo.get(at.dvo),
            `unresolved appliesTo.field "${at.field}" in ${at.dvo} (${r.file})`,
          ).toContain(at.field);
        }
      }
    }
  });
});
