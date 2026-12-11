# Guide Page Map — edition 3.1.1 (stamp 19/10/2026, 354 pages)

Discovered locations of the tables used by the registry. Page numbers refer
to the PDF text extraction of `local-guide/official-guide.pdf`
(sha256 `87489834…`, recorded in `sources/guide-versions.yml`).

Since G62 the page map is backed by two machine checks (v0.13 suite):

- `sources/guide-table-index.json` — every `Tablo – x.y.z: <Name>DVO` caption
  of the guide (261 captions, 240 distinct DVO names), built with
  `node tools/extract/build-table-index.mjs`. Each caption must resolve to a
  registry DVO or be tracked in `TRACKED_MISSING_TABLES`.
- a description scan — every composite name a registry description mentions
  must resolve to a registry DVO or be tracked in
  `TRACKED_UNRESOLVED_COMPOSITES`.
- `node tools/extract/audit-fields.mjs` (G63) — compares the parameter-name
  column of every guide table with the fields of the registered DVO and
  reports candidate missing columns. A local triage aid (it needs the guide
  text), not a gate: every hit is checked against the cited page by the
  group that completes that table. G64 taught it the guide's "İntager" type
  slip (s.165) and parameter names printed with a capital first letter.

## Hasta Kabul (section 4.1)

| Table / section | Pages | Registry usage |
|---|---|---|
| Metot listesi (§3 Süreçler) | 149 | method names for hasta-kabul/hizmet-kayit/fatura-kayit groups |
| Tablo 4.1.1.a ProvizyonGirisDVO | 154-160 | input DVO fields + provizyonTipi/takipTipi/tedaviTuru/tedaviTipi/sigortaliTuru/devredilenKurum/istisnaiHal code lists; the 11 columns missing from the registry were recovered in G63 (27 guide columns) |
| Tablo 4.1.1.b ProvizyonCevapDVO | 161 | response DVO — verified against 3.1.1 and promoted to reviewed in G63 (hastaBilgileri + sigortaliAdliGecmisi recovered; takipler is not a guide column) |
| Tablo 4.1.1.b.1 SigortaliAdliGecmisDVO | 161 | registered in G63 (7 columns) |
| Tablo 4.1.1.c HastaBilgileriDVO | 162-164 | registered in G63 (10 columns) |
| Tablo 4.1.1.d YeniDoganBilgiDVO | 164 | registered in G63 (2 columns — the admission input's newborn composite) |
| Tablo 4.1.2.a TakipOkuGirisDVO | 164-165 | hasta-kabul-oku / update-tedavi-tipi input — completed in G64 (4 columns; yeniTedaviTipi recovered, the guide's "İntager" type slip annotated) |
| Tablo 4.1.2.b TakipDVO | 165-168 | hasta-kabul-oku / update-tedavi-tipi response — completed in G64 (28 guide columns; takipDurumu 0/1) |
| Hasta kabul hata kodları | 167-168 | sonuc-kodu catalog sample |
| Tablo 4.1.3.a/b TakipSilGiris/CevapDVO | 168 | hasta-kabul-iptal contract |
| Tablo 4.1.22.c EKDSBelgeGerekenTakipDVO | 188 | registered in G62 (13 columns) |

## Hizmet Kayıt (section 4.2)

| Table / section | Pages | Registry usage |
|---|---|---|
| Tablo 4.2.1.a HizmetKayitGirisDVO | 189-190 | input DVO (tanilar + categorized arrays) |
| Tablo 4.2.1.b HizmetKayitCevapDVO | 190 | response DVO |
| Tablo 4.2.1.c-k nested entry DVOs | 190-235 | registered per-service-line composites; Tablo 4.2.1.h completed in G63 (26 guide columns) |
| Tablo 4.2.1.l TetkikveRadyolojiBilgisiDVO | 232 | NOT registered (tracked gap) |
| Tablo 4.2.2.a HizmetOkuGirisDVO | 236-237 | hizmet-kaydi-oku input |
| Tablo 4.2.2.b/c HizmetOkuCevapDVO + HizmetDVO | 237-238 | hizmet-kaydi-oku response (composite) |
| Tablo 4.2.3.a/b HizmetIptalGiris/CevapDVO | 239 | hizmet-kaydi-iptal contract |
| Tablo 4.2.4.a-c UTS kesinleştirme kayıt | 246-247 | NOT registered — whole method `UtsKullanimKesinlestirme` (tracked gap) |
| Tablo 4.2.5.a-c UTS kesinleştirme sorgu | 247-248 | NOT registered — whole method `UtsKullanimKesinlestirmeSorgu` (tracked gap) |
| Tablo 4.2.6.a/b UTS kesinleştirme iptal | 248-249 | NOT registered — whole method `UtsKullanimKesinlestirmeIptal` (tracked gap) |

## Fatura Kayıt (section 4.3)

| Table / section | Pages | Registry usage |
|---|---|---|
| Tablo 4.3.1.a FaturaGirisDVO | 240-241 | input DVO — completed in G65 (16 guide columns; five green-card referral columns recovered; ktsHbysKodu required, muvafakatVar optional and mandatory only for uncontracted institutions, lengths of faturaTarihi/hastaTelefon/hastaAdres) |
| Tablo 4.3.1.b FaturaCevapDVO | 241 | response DVO — verified against 3.1.1 and promoted to reviewed in G65 (8 columns; hastaBasvuruNo, faturaRefNo, hataliKayitlar, faturaDetaylari recovered) |
| Tablo 4.3.1.c HizmetDetayDVO | 241-242 | invoice service-line composite (takipNo, protokolNo, taburcuKodu, aciklama); the v0.1 placeholder FaturaHizmetDetayDVO was removed in G65 |
| Tablo 4.3.1.d FaturaHataDVO | 242 | registered in G65 (4 columns — a row of hataliKayitlar) |
| Tablo 4.3.1.e FaturaDetayDVO | 242 | registered in G65 (3 columns — a row of faturaDetaylari) |
| Tablo 4.3.1.f IslemDetayDVO | 242-243 | invoice row composite |
| Tablo 4.3.2.a/b FaturaIptalGiris/CevapDVO | 243-244 | fatura-iptal contract — the response completed in G65 (3 columns; hataKodu/hataMesaji/faturaTeslimNo had been flattened onto it and moved to the row table) |
| Tablo 4.3.2.c FaturaIptalHataliKayitDVO | 243-244 | registered in G65 (3 columns — a row of hataliKayitlar) |
| Tablo 4.3.3.a/b/c FaturaOku* | 244-245 | fatura-oku contract |
| 4.3.4 FaturaTutarOku | 246 | contract reuses FaturaGirisDVO/FaturaCevapDVO |
| Tablo 4.3.5.a-d ITS ilaç işlemi | 249-250 | NOT registered — whole method `itsIlacIslem` (tracked gap) |
| Tablo 4.3.6.a/b Majistral ilaç tutarı | 251 | NOT registered — whole method `majistralIlacTutariHesapla` (tracked gap) |

## Rapor Bilgisi Kayıt (section 4.4)

| Table / section | Pages | Registry usage |
|---|---|---|
| 4.4.1 RaporBilgisiKaydet + Tablo 4.4.1.a RaporGirisDVO | 252-279 | registration composite (G43b) |
| Tablo 4.4.1.b RaporCevapDVO | 253-254 | response DVO |
| 4.4.2 TakipNoileRaporBilgisiKaydet | 279 | registration variant reusing RaporGirisDVO (G43b) |
| Tablo 4.4.3.a/c RaporSorguDVO / RaporOkuDVO | 279-280 | rapor-bilgisi-bul / sil input (G43a) |
| Tablo 4.4.6.a IlacRaporDuzeltDVO | 281 | ilac-rapor-duzelt input (G43a; drTescilNo description column is a guide copy-paste error) |
| Tablo 4.4.7.a RaporOkuRaporTakipNodanDVO | 281-282 | lookup by report tracking no (G43a) |
| Tablo 4.4.8.a/b RaporOku/CevapTCKimlikNodanDVO | 282-283 | lookup by citizen ID (G43a; tckimlikNo description column is a guide copy-paste error) |
| Tablo 4.4.1.a RaporGirisDVO + kullaniciTesisKodu | 252-253 | registration dispatch composite (G43b) |
| Tablo 4.4.1.c IsgoremezlikRaporDVO | 254-256 | incapacity branch (G43b, 25 fields) |
| Tablo 4.4.1.d IsKazasiRaporDVO | 256-257 | work-accident branch (G43b; yaraninTuru/yeri "sonra yayınlanacak" quirks) |
| Tablo 4.4.1.r RaporBilgisiDVO | 268 | report key (G43b; raporSiraNo Integer divergence) |
| Tablo 4.4.1.s HakSahibiBilgisiDVO | 268-272 | beneficiary (G43b; devredilenKurum variant list 269-270, duplicate address rows) |
| Tablo 4.4.1.t DoktorBilgisiDVO | 272 | physicians (G43b; drTescilNo length 16 vs 20 divergence) |
| Tablo 4.4.1.ff RaporEtkinMaddeDVO / 4.4.1.gg IlacTeshisBilgiDVO | 277-278 | drug-report item tables (G43b; ICD10Kodu typed TaniBilgisiDVO[] quirk) |
| Tablo 4.4.1.hh EvHemodiyaliziRaporBilgisiDVO / 4.4.1.ii PulmonerRaporBilgisiDVO | 278 | NOT registered (tracked gap) |
| rapor-turu values (11) | 280, 282, 254 | registry enum rapor-turu |
| rapor group code lists (10) | 254-258, 268-278 | isgoremezlik-rapor-turu, rapor-duzenleme-turu, olum-durumu, devam-durumu, yatis-devam-durumu, yatis-devam-is-kazasi, adli-vaka-durumu, doktor-tipi, doz-birimi, periyot-birimi |
| G43c branch tables | 257-267, 276-277 | 4.4.1.e MeslekHastaligi, 4.4.1.f Analik, 4.4.1.g Emzirme, 4.4.1.h Ilac, 4.4.1.i Tedavi, 4.4.1.j Hastalik, 4.4.1.k RaporDVO, 4.4.1.l-p small composites, 4.4.1.ee IsgoremezlikRaporEk |
| G43c code lists (10) | 259-262, 266, 276 | nor-sez-for, aktarma-rapor, analik-rapor-tipi, gebelik-tipi, cinsiyet, tedavi-rapor-turu, calisma-durumu, nuks-durumu, ek-durumu, evet-hayir |
| G43d specialist tables | 273-276 | 4.4.1.v TeshisBilgisiDVO, 4.4.1.w Diyaliz, 4.4.1.x ESWL, 4.4.1.y ESWT, 4.4.1.z FTR (code-11-ordering anomaly), 4.4.1.aa HOT, 4.4.1.bb TupBebek, 4.4.1.cc ESWLTas (no code 1) |
| G43d code lists (5) | 273-276 | bobrek-tarafi, eswt-vucut-bolgesi, ftr-vucut-bolgesi, tup-bebek-turu, tas-lokalizasyon |
| WSDL raporIslemleriWS | 91, 353 | production + test endpoints |

**Section 4.4 status: every METHOD registered as of v0.5.0** — the only open
rapor items are the two treatment-report composites on s.278 (tracked gap)
and the §4.9 E-İmzalı Rapor branch types listed below.

## Yardimci Islemler (section 4.5)

| Table / section | Pages | Registry usage |
|---|---|---|
| 4.5.1-4.5.4 SaglikTesisiAra / DoktorAra / TakipAra / IlacAra | 283-290 | G44a search methods |
| 4.5.5-4.5.10 getOrneklenmisTakipler … guncelSutKodlari | 290-298 | G44b query methods |
| 4.5.11-4.5.20 remaining helpers | 298-310 | G44c final helpers |

**Section 4.5 status: FULLY EXTRACTED as of G44c** — 19/19 numbered methods.

## Takip Formu / Taahhüt / Ortodonti / E-İmzali Rapor (renumbered 4.3-4.6)

| Table / section | Pages | Registry usage |
|---|---|---|
| 4.6.1.a-i TakipFormu* + DiabetTakipFormuKayitDVO | 310-321 | G45a takip-formu service |
| 4.7.1.a-d Taahhut* | 322-324 | G45b taahhut service |
| 4.7.4 Ağız Şeması + SUT ek-7 restriction | 325-326 | TaahhutDisDVO.disNo semantics |
| 4.8.1-4.8.3 OrtodontiFormu* | 326-329 | G45b ortodonti service |
| 4.9.1.a-b ImzaliRaporGiris/CevapDVO | 330 | G45c-b rapor-kaydet |
| 4.9.1.c-j Maluliyet/Engellilik/TibbiGereklilik chains | 330-336 | G45c-b composites |
| 4.9.2-4.9.12 workflow methods | 336-349 | G45c-a imzali-rapor service |
| G49 scenario/rules | 286, 323, 326 | takip-ara-window-limit + taahhut annex-7 restriction / ilçe–il uyuşmazlığı rule files (SANDBOX_4001/4002) |
| G50 result-code catalog resolution | 103, 143, 165-168 | RESOLVED: the guide has no per-method error catalog — every response table states only "0000 = success, anything else = error, reason in sonucMesaji" (s.165/168); the one documented extra code is 9000 = success-with-warning, NOT an error (s.103), with the under-18 provision branch carrying a verbatim warning message (s.143) → sonuc-kodu enum values 0000 + 9000, scenario provizyon-under18-warning. Exception found at G63: the ÜTS flow publishes MEDULA error codes on s.43-44 (see section A) |
| G54 code-list visual pass | 154-158 | RESOLVED: the s.154-156 devredilenKurum list is numeric-only (31 codes, 1…149); the s.158 letter rows I/M/B/V close the istisnaiHal list — the earlier column-flow inference had misattributed the letter codes to devredilenKurum. istisnai-hal now 13 values (1-9 + I/M/B/V), devredilen-kurum 31 values |
| G57 final 4.1 methods | 176-180 | RESOLVED: getYesilKartliSevkliHasta (4.1.12) + UpdateTedaviTuru (4.1.13) + UpdateTakipTipi (4.1.14) + getMustehaklikKapsamKodu (4.1.15); 9 new DVOs; hastaBasvuruNo "String 4" guide anomaly annotated (s.178/179) — the §4.1 METHOD list is complete at 22 |
| G62 EKDS belge satır DVO + caption audit | 186-188 | RESOLVED: Tablo 4.1.22.c EKDSBelgeGerekenTakipDVO registered (13 columns, per-row sonucKodu/sonucMesaji); the "TCKimlikNo" casing against Tablo 4.1.21.c and the "4.1.23.b" caption typo (s.186) annotated. The first full caption audit (261 guide tables) replaced the stale backlog below: 24 tables were never registered, 15 of them belonging to 5 whole methods |
| G63 hasta kabul contract completion + field audit | 154-164, 224-226 | RESOLVED for these tables: the caption audit cannot see columns missing from a REGISTERED table — the first field-level audit found 76 candidate missing columns in 31 tables. Tablo 4.1.1.a carried 16 of its 27 columns (donorTCKimlikNo, vakaTarihi, vakaIl/vakaIlce, kurumSevkTalepNo, maluliyetSevkTarihi, yatisBitisTarihi, yeniDoganBilgisi, ... recovered); HastaBilgileriDVO, SigortaliAdliGecmisDVO and YeniDoganBilgiDVO registered; ProvizyonCevapDVO verified against 3.1.1 (had stayed draft with 2026-06-17 refs) and completed with hastaBilgileri + sigortaliAdliGecmisi; Tablo 4.2.1.h MalzemeBilgisiDVO recovered bransKodu, drTescilNo, firmaTanimlayiciNo and the kdv required flag |
| G64 TakipDVO completion | 164-168 | RESOLVED for Tablo 4.1.2.a/b: the hasta-kabul-oku response carried 7 of its 28 columns — the 21 missing ones recovered (sonucKodu/sonucMesaji pair, takipTarihi, kayitTarihi, tesisKodu, donorTCKimlikNo, tedaviTuru, proviyonTipi, tedaviTipi, HastaBilgileri, faturaTeslimNo, sevkDurumu, the two newborn columns, istisnaiHal, fatutaIptalHakki, faturaTarihi, hastaTelefon, hastaAdres, kurumSevkTalepNo, maluliyetSevkTarihi); three parameter names kept guide-verbatim (proviyonTipi, fatutaIptalHakki, HastaBilgileri) and the truncated takipTipi/provizyonTipi lists annotated. Tablo 4.1.2.a recovered yeniTedaviTipi. The field audit learned the two slips that hid these rows: the "İntager" type keyword and parameter names printed with a capital first letter |
| G65 fatura contract completion | 240-246 | RESOLVED for Tablo 4.3.1.a-f and 4.3.2.a-c: research found four faults, not just missing columns. FaturaGirisDVO carried 11 of 16 columns (+yesilKartSevkEdilen×5) and three wrong attributes (ktsHbysKodu is Evet, muvafakatVar is Hayir — mandatory only for uncontracted institutions — and three lengths); FaturaCevapDVO had stayed draft with 4 of 8 columns (completed, reviewed); FaturaIptalCevapDVO carried three columns of its ROW table flattened onto the response — FaturaIptalHataliKayitDVO registered, the response is the guide's 3 columns; FaturaHizmetDetayDVO was a v0.1 placeholder with no table in 3.1.1 (the invoice's service lines are HizmetDetayDVO) and was removed. FaturaHataDVO and FaturaDetayDVO registered. SevkBildirGirisDVO's candidate was a wrapped-name artifact (the tool now rejoins such names) |

**Guide method-catalogue status as of v0.13.0: every method of the §3
process list (s.149) is registered — 77 methods across §4.1-4.9.** The
guide details five further methods outside that list which are NOT
registered yet: `UtsKullanimKesinlestirme`, `UtsKullanimKesinlestirmeSorgu`,
`UtsKullanimKesinlestirmeIptal` (TOC 4.3.2-4.3.4, tables numbered 4.2.4-4.2.6),
`itsIlacIslem` (4.3.5) and `majistralIlacTutariHesapla` (4.3.6).

**Column status as of v0.14.0: the caption audit cannot see columns that are
missing from a REGISTERED table.** The field-level audit (G63) found 76
candidate missing columns in 31 tables; the admission and material tables
were completed in G63. The column status as of v0.15.0: the hasta-kabul-oku
tables are complete too and 41 candidate lines remained in 21 tables. The
column status as of v0.16.0: the fatura tables are complete as well and 30
candidate lines remain in 18 tables (section D).

## Not yet extracted (triaged at G62, updated at G65)

The rows this list carried before G62 were stale: the nested entry
composites, the remaining uzman rapor tabloları (G43d), the E-İmzalı Rapor
group (12 methods) and the Yardımcı Web Servis group (19 methods) had all
been registered. The list below is kept honest by the two machine checks
above.

### A. Guide tables without a registry DVO (`TRACKED_MISSING_TABLES`, 18)

**Whole methods (15 tables, 5 methods):**

- UtsKullanimKesinlestirme — UtsKesinlestirmeKayitGirisDVO (4.2.4.a),
  UTSKesinlestirmeKayitMalzemeDVO (4.2.4.b), UtsKesinlestirmeKayitCevapDVO
  (4.2.4.c), s.246-247.
- UtsKullanimKesinlestirmeSorgu — UtsKesinlestirmeSorguGirisDVO (4.2.5.a),
  UtsKesinlestirmeSorguCevapDVO (4.2.5.b), UTSKesinlestirmeKayitDVO (4.2.5.c),
  s.247-248.
- UtsKullanimKesinlestirmeIptal — UtsKesinlestirmeIptalGirisDVO (4.2.6.a),
  UtsKesinlestirmeIptalCevapDVO (4.2.6.b), s.248-249.
- itsIlacIslem — ITSIslemGirisDVO (4.3.5.a), ITSIslemCevapDVO (4.3.5.b),
  TakipIlacBilgisiDVO (4.3.5.c), ITSIlacBilgisiDVO (4.3.5.d), s.249-250.
- majistralIlacTutariHesapla — MajistralIlacTutariSorguGirisDVO (4.3.6.a),
  MajistralIlacTutariCevapDVO (4.3.6.b), MajistralIlacTutariBilgiDVO
  (4.3.6.b.1), s.251.

The guide numbers the UTS methods 4.3.2-4.3.4 in its table of contents but
their tables 4.2.4-4.2.6. **Service assignment resolved (G63 research, not
yet extracted): `fatura-kayit`** — guide s.33 (changelog, version 3.1.0)
states the ÜTS methods "were moved from HizmetKayitIslemleriService to the
FaturaKayitIslemleri service" and that `itsIlacIslem` "was added to the
FaturaKayitIslemleri service"; the tables kept their old 4.2.x numbering.

Process notes for the extraction (guide s.48): the facility reports the
unit-tracked item to ÜTS and receives a Kullanım Bildirim ID (a step outside
MEDULA), echoes it in MalzemeBilgisiDVO at hizmet kayit, then calls
`utsKullanimKesinlestirme` with takipNo + hizmetSunucuRefNo — "without this
step invoicing is not allowed". The guide publishes MEDULA error codes for
this flow on s.43-44 (the one place with a per-method error catalog): 0963
(confirmation not done for a material before invoicing), 0964 (the kullanım
bildirim ID was reported to ÜTS with different data — cancel first), 0965
(Kullanım Bildirim ID is mandatory for unit-tracked materials bought after
2 July 2018). ÜTS-H215 is a ÜTS-side error. The `durum` column of Tablo
4.2.5.c publishes E (kesinleştirilmiş) / H (kesinleştirilmemiş).

**Composites of registered methods (3 tables):**

- Tablo 4.2.1.l TetkikveRadyolojiBilgisiDVO (s.232) — referenced by
  HizmetKayitGirisDVO / HizmetDVO.tetkikveRadyolojiBilgileri.
- Tablo 4.4.1.hh EvHemodiyaliziRaporBilgisiDVO and Tablo 4.4.1.ii
  PulmonerRaporBilgisiDVO (s.278) — TedaviIslemBilgisiDVO branches.

The three fatura composites that were listed here (FaturaHataDVO,
FaturaDetayDVO, FaturaIptalHataliKayitDVO) were registered in G65.

### B. Composite names in registry descriptions without a registry DVO
(`TRACKED_UNRESOLVED_COMPOSITES`, 9)

Three of them are also in list A (TetkikveRadyolojiBilgisiDVO,
EvHemodiyaliziRaporBilgisiDVO, PulmonerRaporBilgisiDVO). The other six are
types a response table names without a caption of that name:

- DogumRaporDVO and ProtezRaporDVO — typed on s.253 (RaporCevapDVO); the
  defining table still has to be located.
- DogumOncesiCalisabilirRaporDVO — the guide truncates the type column on
  s.253 ("DogumOncesiCalisabilirR"); the defining table still has to be
  located.
- AnalikIsgoremezlikRaporDVO (RaporCevapDVO.analikRapor) — the guide says
  "AnalikIsgoremezlikRapor" and the table is registered as AnalikRaporDVO
  (Tablo 4.4.1.f, s.259); the description needs the guide's name.
- DoktorBilgiDVO (OnayBekleyenCevapDVO.onayiBeklenenDoktorlar) — the guide
  says DoktorBilgisiDVO (Tablo 4.9.12.a, s.349); the description needs the
  guide's name.
- SutIslemBilgisiDVO — referenced on s.336 (TibbiGereklilikRaporDVO.islemler);
  the guide never publishes its table, so it cannot be extracted.

### C. Registry ids that differ from the guide caption (`DISAMBIGUATED_IDS`, 5)

The guide reuses one DVO name for different shapes in separate sections;
the registry registers the second shape under a disambiguated id:
ImzaliDoktorBilgisiDVO (4.9.1.f DoktorBilgisiDVO), ImzaliRaporCevapDVO
(4.9.1.b RaporCevapDVO), ImzaliTaniBilgisiDVO (4.9.1.h TaniBilgisiDVO),
HastaYatisBilgisiRaporDVO (4.4.1.l HastaYatisBilgisiDVO) and
MalzemeBilgisiRaporDVO (4.4.1.n MalzemeBilgisiDVO).

This list used to carry a sixth entry, FaturaHizmetDetayDVO, "for" Tablo
4.3.1.c — that was wrong: the table is registered as HizmetDetayDVO and the
placeholder had no table in 3.1.1 at all. It was removed in G65.

### D. Candidate missing columns in registered tables (G63 field audit, 30 left)

`node tools/extract/audit-fields.mjs` compares the parameter-name column of
every guide table with the fields of the registered DVO. The entries below
are CANDIDATES: an entry is checked against its page by the group that
completes that table. G63 completed Tablo 4.1.1.a, 4.1.1.b and 4.2.1.h and
registered the three admission composites; G64 completed Tablo 4.1.2.a/b;
G65 completed the fatura tables 4.3.1.a/b and 4.3.2.b. A "?" suffix marks
a parameter name the PDF wrapped across lines; a `{code-list columns}`
entry marks result rows that are code values. SevkBildirGirisDVO's former
entry was such a wrapped-name artifact — the table carries all six guide
columns.

- 4.2.1.e DisBilgisiDVO — ozelDurum, disTaahhutNo, cokluOzelDurum,
  raporTakipNo (s.194-195); 4.2.1.f.1 MajistralIlacDVO — preparatAdet
  (s.199); 4.2.1.f.1.1 MajistralHamMaddeDVO — majistralHamMadde… (s.201);
  4.2.1.j TahlilBilgisiDVO — tahlilSonuclari (s.227); 4.2.1.j.1
  TahlilSonucDVO — tahlilTipi, birim, sagSol, ayniFarkliKesi, aciklama and
  the code-list result columns (s.229-231); 4.2.1.o HastaYatisBilgisiDVO —
  yatakKodu (s.234).
- 4.1.19.b KemikIligiIslemDuzeltmeCevapDVO — islemKodu (s.184);
  4.5.7.b KatilimPayiCevapDVO — islemler (s.294).
- Rapor: 4.4.1.l HastaYatisBilgisiDVO — yatisTarihi, cikisTarihi (s.266);
  4.4.1.n MalzemeBilgisiDVO — malzemeAdi (s.266); 4.4.1.r RaporBilgisiDVO —
  tarih (s.268); 4.4.3.c RaporOkuDVO — tarih (s.280); 4.9.1.g
  EngellilikRaporDVO — muracaatTarihi, raporTarihi, raporBitisTarihi
  (s.333); 4.9.1.b RaporCevapDVO — maluliyetRaporu, engellilikRaporu,
  tibbiGereklilikRaporu (s.330; the audit matched the base RaporCevapDVO
  instead of ImzaliRaporCevapDVO — check the variant).
- Takip formu: 4.6.1.c/d DiabetTakipFormu(Kayit)DVO — periferikSensoryal…
  (s.313, s.317); 4.6.1.f TakipFormuDiabetEgitimiDVO — grupEgitimiSayisi
  (s.319).

Limits of the audit: it reads only the parameter-name column, so a
registered field whose type, length or required flag differs from the guide
(as the kdv flag did) stays invisible, and it does not run in CI. G65
checked the attributes of the §4.3 tables by hand (three wrong on
FaturaGirisDVO alone) — the same check has not been made for the rest of
the registry. The reverse direction — registry fields without a guide
column — is known for two fields: ProvizyonGirisDVO.doktorTescilNo
(documented, PRD 13.4) and ProvizyonCevapDVO.takipler (annotated in G63).
