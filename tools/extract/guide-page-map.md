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
  slip (s.165) and parameter names printed with a capital first letter; G67
  taught it a capitalized name with no inner capital ("Adet", Tablo 4.2.1.j,
  s.227), read as a name only when the registry carries that word. G68
  taught it that a lowercase plain word right after a type word is prose,
  not a row ("… islemler array olarak", Tablo 4.5.7.b, s.294); `--all`
  lists the lines it sets aside.
- `node tools/extract/audit-attributes.mjs` (G66) — reads the name, type,
  length and required cells of every guide table row (39 unit tests on the
  row parser, `tools/extract/lib/table-rows.mjs`) and compares them with
  the registry, field by field across every table a DVO is printed in. A
  re-run reports only what is new: the 20 hits reviewed in G66 are listed
  with their reasons in the script's `REVIEWED` table. It also reads 99% of
  the registered fields (1,406 of 1,416); the rest are listed under "not
  read" with `--all`. G70 taught it the row whose name and type cells are
  both cut inside a word over two lines ("utsKesinlestirmeKayitMalze" /
  "meDVO DVO[]", Tablo 4.2.4.a, s.246): the bare "DVO[]" tail completes the
  one cut type head of the row line.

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
| Tablo 4.2.4.a-c UTS kesinleştirme kayıt | 246-247 | registered in G70 — `utsKullanimKesinlestirme` on `fatura-kayit` (the heading says 4.3.2): UtsKesinlestirmeKayitGirisDVO, UTSKesinlestirmeKayitMalzemeDVO (input row), UtsKesinlestirmeKayitCevapDVO |
| Tablo 4.2.5.a-c UTS kesinleştirme sorgu | 247-248 | registered in G70 — `utsKullanimKesinlestirmeSorgu` (heading 4.3.3): UtsKesinlestirmeSorguGirisDVO, UtsKesinlestirmeSorguCevapDVO, UTSKesinlestirmeKayitDVO (row; `durum` bound to the enum `uts-kesinlestirme-durum`) |
| Tablo 4.2.6.a/b UTS kesinleştirme iptal | 248-249 | registered in G70 — `utsKullanimKesinlestirmeIptal` (heading 4.3.4): UtsKesinlestirmeIptalGirisDVO, UtsKesinlestirmeIptalCevapDVO |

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
| G50 result-code catalog resolution | 103, 143, 165-168 | RESOLVED: the guide has no per-method error catalog — every response table states only "0000 = success, anything else = error, reason in sonucMesaji" (s.165/168); the one documented extra code is 9000 = success-with-warning, NOT an error (s.103), with the under-18 provision branch carrying a verbatim warning message (s.143) → sonuc-kodu enum values 0000 + 9000, scenario provizyon-under18-warning. Exception found at G63: the ÜTS flow publishes MEDULA error codes on s.43-44 — cataloged in G70 |
| G54 code-list visual pass | 154-158 | RESOLVED: the s.154-156 devredilenKurum list is numeric-only (31 codes, 1…149); the s.158 letter rows I/M/B/V close the istisnaiHal list — the earlier column-flow inference had misattributed the letter codes to devredilenKurum. istisnai-hal now 13 values (1-9 + I/M/B/V), devredilen-kurum 31 values |
| G57 final 4.1 methods | 176-180 | RESOLVED: getYesilKartliSevkliHasta (4.1.12) + UpdateTedaviTuru (4.1.13) + UpdateTakipTipi (4.1.14) + getMustehaklikKapsamKodu (4.1.15); 9 new DVOs; hastaBasvuruNo "String 4" guide anomaly annotated (s.178/179) — the §4.1 METHOD list is complete at 22 |
| G62 EKDS belge satır DVO + caption audit | 186-188 | RESOLVED: Tablo 4.1.22.c EKDSBelgeGerekenTakipDVO registered (13 columns, per-row sonucKodu/sonucMesaji); the "TCKimlikNo" casing against Tablo 4.1.21.c and the "4.1.23.b" caption typo (s.186) annotated. The first full caption audit (261 guide tables) replaced the stale backlog below: 24 tables were never registered, 15 of them belonging to 5 whole methods |
| G63 hasta kabul contract completion + field audit | 154-164, 224-226 | RESOLVED for these tables: the caption audit cannot see columns missing from a REGISTERED table — the first field-level audit found 76 candidate missing columns in 31 tables. Tablo 4.1.1.a carried 16 of its 27 columns (donorTCKimlikNo, vakaTarihi, vakaIl/vakaIlce, kurumSevkTalepNo, maluliyetSevkTarihi, yatisBitisTarihi, yeniDoganBilgisi, ... recovered); HastaBilgileriDVO, SigortaliAdliGecmisDVO and YeniDoganBilgiDVO registered; ProvizyonCevapDVO verified against 3.1.1 (had stayed draft with 2026-06-17 refs) and completed with hastaBilgileri + sigortaliAdliGecmisi; Tablo 4.2.1.h MalzemeBilgisiDVO recovered bransKodu, drTescilNo, firmaTanimlayiciNo and the kdv required flag |
| G64 TakipDVO completion | 164-168 | RESOLVED for Tablo 4.1.2.a/b: the hasta-kabul-oku response carried 7 of its 28 columns — the 21 missing ones recovered (sonucKodu/sonucMesaji pair, takipTarihi, kayitTarihi, tesisKodu, donorTCKimlikNo, tedaviTuru, proviyonTipi, tedaviTipi, HastaBilgileri, faturaTeslimNo, sevkDurumu, the two newborn columns, istisnaiHal, fatutaIptalHakki, faturaTarihi, hastaTelefon, hastaAdres, kurumSevkTalepNo, maluliyetSevkTarihi); three parameter names kept guide-verbatim (proviyonTipi, fatutaIptalHakki, HastaBilgileri) and the truncated takipTipi/provizyonTipi lists annotated. Tablo 4.1.2.a recovered yeniTedaviTipi. The field audit learned the two slips that hid these rows: the "İntager" type keyword and parameter names printed with a capital first letter |
| G65 fatura contract completion | 240-246 | RESOLVED for Tablo 4.3.1.a-f and 4.3.2.a-c: research found four faults, not just missing columns. FaturaGirisDVO carried 11 of 16 columns (+yesilKartSevkEdilen×5) and three wrong attributes (ktsHbysKodu is Evet, muvafakatVar is Hayir — mandatory only for uncontracted institutions — and three lengths); FaturaCevapDVO had stayed draft with 4 of 8 columns (completed, reviewed); FaturaIptalCevapDVO carried three columns of its ROW table flattened onto the response — FaturaIptalHataliKayitDVO registered, the response is the guide's 3 columns; FaturaHizmetDetayDVO was a v0.1 placeholder with no table in 3.1.1 (the invoice's service lines are HizmetDetayDVO) and was removed. FaturaHataDVO and FaturaDetayDVO registered. SevkBildirGirisDVO's candidate was a wrapped-name artifact (the tool now rejoins such names) |
| G66 registry-wide attribute audit | 154-349 | RESOLVED for every registered table: the name, type, length and required cells of all 243 registered tables were read and compared with the registry (99% of the fields). Nine findings, each checked against the page: three lengths (ProvizyonCevapDVO.sonucKodu 4, MajistralHamMaddeDVO.hamMaddeBirimi 1, HizmetDVO.odemeSorguDurum none), four required flags (RaporSorguCevapDVO.raporBilgileri and ImzaliRaporDVO.maluliyetRaporu/engellilikRaporu are Evet in Tablo 4.9.7; AnalikRaporDVO.isKontTarihi is "hayır", mandatory only while the stay continues) and two parameter names (the guide prints `majistralHamMadde` — "kodu" belongs to its plain-language column — and `grupEgitimiSayisi`). Fourteen names the guide prints in another case or with a Turkish letter keep the registry's ASCII camelCase and now say so in their descriptions; three fields the registry models as conditional and four type cells the guide gets wrong are explained in the script. The field audit moved onto the same name resolution: 6 of its 30 candidates were artifacts of captions resolved to the wrong DVO or of a date-led line ending a table, and 7 were wrapped or cut names — 17 candidates remain in 8 tables (section D) |
| G67 hizmet-kayit column completion | 193-195, 199, 227-231, 234 | RESOLVED for Tablo 4.2.1.e, 4.2.1.f.1, 4.2.1.j, 4.2.1.j.1 and 4.2.1.o: twelve of the seventeen candidates the field audit reported, and a thirteenth column the audit had skipped. DisBilgisiDVO carried 21 of its 25 columns (ozelDurum, disTaahhutNo, cokluOzelDurum and raporTakipNo recovered; ayniFarkliKesi is bound to the enum its five printed values match — the list had been cut in extraction); MajistralIlacDVO +preparatAdet; HastaYatisBilgisiDVO +yatakKodu. TahlilBilgisiDVO carried the five result columns of Tablo 4.2.1.j.1 on the wrong DVO and lacked tahlilSonuclari and the quantity column the guide prints as "Adet": the five moved to TahlilSonucDVO, which is a row of tahlilSonuclari and is now an input composite, and the two were recovered. The field audit learned the capitalized plain-word name that hid "Adet". 5 candidates remain in 3 tables |
| G68 the last candidate columns | 183-184, 294, 333-334 | RESOLVED — the field audit's candidate list is closed. Tablo 4.1.19.b KemikIligiIslemDuzeltmeCevapDVO carried 6 of its 7 columns (islemKodu, the old SUT code, recovered; the response now follows the guide's column order and its result pair cites s.184). Tablo 4.9.1.g EngellilikRaporDVO carried 27 of 30 (muracaatTarihi, raporTarihi and raporBitisTarihi recovered, between takipNo and raporNo). The fifth candidate was an artifact: Tablo 4.5.7.b prints the row type KatilimPayiDVO in the parameter name cell, and "islemler" is the wrapped tail of its plain-language cell — no column was added. The field audit learned not to read such a line as a row. 0 candidates remain |
| G69 sensitive fields recommend synthetic-only values | registry-wide | RESOLVED: a registry rule, not a guide finding. 33 of the 67 fields flagged `sensitive: true` carried `syntheticOnlyRecommended: false` against the domain model and PRD 17 — every sensitive field of the rapor, imzali-rapor, yardimci-islemler, ortodonti, takip-formu and taahhut groups, because the eleven G43–G45 generator scripts defaulted the flag to false. All 33 now say true and the validator rejects the reverse. Two guide slips met at the G68 closing are annotated where they occur: Tablo 4.5.8.b repeats the first two rows of Tablo 4.5.8.a (section E), and Tablo 4.1.20.b says "Bkz. Tablo 4.1.19.b" for `KemikIligiOkuCevapDVO[]`, whose table is Tablo 4.1.18.b |
| G70 ÜTS kesinleştirme methods | 43-44, 48, 246-249 | RESOLVED: the three ÜTS methods are registered on `fatura-kayit` — `utsKullanimKesinlestirme`, `utsKullanimKesinlestirmeSorgu`, `utsKullanimKesinlestirmeIptal` — with their eight DVOs (Tablo 4.2.4-4.2.6), the enum `uts-kesinlestirme-durum` (E / H) and the workflow `uts-confirmation-flow`. The guide's only per-method error catalog (s.43-44) has FOUR codes, not the three this map listed: 0963, 0964, 0965 and 0966 (the last is specific to the cancel). Each is cataloged on `sonuc-kodu`, stated as a rule and published as a replayable scenario (`uts-kesinlestirme-before-invoice`, `uts-kesinlestirme-bildirim-mismatch`, `uts-kullanim-bildirim-id-required`, `uts-kesinlestirme-iptal-conflict`). Research found a guide defect the column audits cannot see: the material table (Tablo 4.2.1.h, s.224-226) prints `bayiNo` but not the three other columns the guide's own changed-sections history (s.48) says were added to MalzemeBilgisiDVO and must be resent "aynen" — `seriNo`, `lotNo`, `kullanimBildirimID` — and 0965 makes the last mandatory for unit-tracked materials bought after 02.07.2018. They are registered after `bayiNo` with page-48 provenance and confidence inferred. Guide slips annotated on their columns: Tablo 4.2.4.a's plain-language cell says "Takip Numarası" for the material list; Tablo 4.2.5.c repeats the stock sonucMesaji text on `TCKimlikNo`, swaps the cells of `seriNo` and `lotNo`, and prints none for `hizmetSunucuReferansNo`; the headings 4.3.2-4.3.4 reuse the numbers of the fatura methods; the method tables capitalize the U of names the headings and the prose print lowerCamel. The attribute audit reads all eight tables with no finding |
| G71 privacy placeholders | registry-wide | RESOLVED: a registry rule, not a guide find — two scenario contracts carried values that are not placeholders (a citizen-ID shaped number in `takip-ara-window-limit` and `taahhut-dis-annex7-restriction`; a person's name, address and phone number in the latter) although PRD 17.2 allows `SYNTHETIC_*` placeholders only. The synthetic guard read the JSON examples alone; it now parses the scenario contracts too (an 11-digit value anywhere; identity, name, contact and address columns must be placeholders). Nineteen columns the domain model's definition covers were unflagged and are now `sensitive: true` with the recommendation (69 → 88): `KemikIligiTCIleOkuGirisDVO.tcNo`, `YesilKartliSevkliHastaGirisDVO.hastaTCKNo`, the commitment holder's address, phone, e-mail and name on `TaahhutDVO`, and the physicians' names (`drAdi`, `drSoyadi` on four DVOs). Open decisions (mine, not confirmed): `TaahhutDVO.adressIlPlaka` stays non-sensitive (a province code is an administrative code, like a branch code), and the six birth-date columns (`dogumTarihi`, `yeniDoganDogumTarihi`, `bebekDogumTarihi`) stay outside the definition — a date on its own neither identifies nor locates anyone. |

**Guide method-catalogue status as of v0.13.0: every method of the §3
process list (s.149) is registered.** As of v0.20.0 the three ÜTS
kesinleştirme methods are registered too — 80 methods across §4.1-4.9 and
the three the guide details outside that list on the fatura service. The
guide details two further methods outside the list which are NOT registered
yet: `itsIlacIslem` (4.3.5) and `majistralIlacTutariHesapla` (4.3.6).

**Column status as of v0.14.0: the caption audit cannot see columns that are
missing from a REGISTERED table.** The field-level audit (G63) found 76
candidate missing columns in 31 tables; the admission and material tables
were completed in G63. The column status as of v0.15.0: the hasta-kabul-oku
tables are complete too and 41 candidate lines remained in 21 tables. The
column status as of v0.16.0: the fatura tables are complete as well and 30
candidate lines remained in 18 tables. The column status as of v0.17.0: 17
candidate lines remain in 8 tables — the field audit now resolves names the
PDF wraps, cuts or prints in another spelling (section D; its report lists
ten tables, two of which only carry such a name). The column status
as of v0.18.0: the hizmet-kayit tables are complete as well and 5 candidate
lines remain in 3 tables (section D; the report lists fourteen tables,
eleven of which only carry such a name or a code list). The column status
as of v0.19.0: the field audit reads a candidate missing column in no
registered table — its list is closed (section D).

**Attribute status as of v0.17.0: every registered table's name, type,
length and required cells have been compared with the registry** (G66). The
audit re-runs clean: no finding outside the 20 reviewed hits, three fields
the registry models as conditional, and twelve rows whose Gerekli cell the
guide leaves blank while the registry says required (informational — the
guide leaves that cell blank even for `takipNo`, Tablo 4.2.1.a). The
eight ÜTS tables registered in G70 pass the same comparison. Decisions
the audit cannot make are in section E.

## Not yet extracted (triaged at G62, updated at G70)

The rows this list carried before G62 were stale: the nested entry
composites, the remaining uzman rapor tabloları (G43d), the E-İmzalı Rapor
group (12 methods) and the Yardımcı Web Servis group (19 methods) had all
been registered. The list below is kept honest by the two machine checks
above.

### A. Guide tables without a registry DVO (`TRACKED_MISSING_TABLES`, 10)

**Whole methods (7 tables, 2 methods):**

- itsIlacIslem — ITSIslemGirisDVO (4.3.5.a), ITSIslemCevapDVO (4.3.5.b),
  TakipIlacBilgisiDVO (4.3.5.c), ITSIlacBilgisiDVO (4.3.5.d), s.249-250.
- majistralIlacTutariHesapla — MajistralIlacTutariSorguGirisDVO (4.3.6.a),
  MajistralIlacTutariCevapDVO (4.3.6.b), MajistralIlacTutariBilgiDVO
  (4.3.6.b.1), s.251.

Service assignment for both (G63 research): `fatura-kayit` — guide s.33
(changelog, version 3.1.0) states that `itsIlacIslem` "was added to the
FaturaKayitIslemleri service", as the ÜTS methods were before it.

The eight ÜTS tables that stood here were registered in G70; its process
notes, its four result codes and the three material columns the guide
states in prose are recorded in the G70 row above.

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

### D. Candidate missing columns in registered tables (G63 field audit, list closed in G68)

`node tools/extract/audit-fields.mjs` compares the parameter-name column of
every guide table with the fields of the registered DVO. An entry is a
CANDIDATE, checked against its page by the group that completes that table.
G63 completed Tablo 4.1.1.a, 4.1.1.b and 4.2.1.h and registered the three
admission composites; G64 completed Tablo 4.1.2.a/b; G65 completed the
fatura tables 4.3.1.a/b and 4.3.2.b; G67 completed the hizmet-kayit tables
4.2.1.e, 4.2.1.f.1, 4.2.1.j, 4.2.1.j.1 and 4.2.1.o; G68 completed Tablo
4.1.19.b and 4.9.1.g and settled 4.5.7.b as printed. A `{code-list
columns}` entry marks result rows that are code values. Since G66 the
audit resolves a name the way the attribute audit does — wrapped onto the
next line, its head lost in the text ("no" → raporNo), cut before its DVO
suffix — and reports a name the guide prints under another spelling as
such instead of as a missing column; that removed thirteen of the thirty
entries G65 left (six were captions resolved to the wrong DVO, among them
the signed-report response, or a table a date-led description line had cut
short). Since G67 it also reads a parameter name the guide prints with a
capital first letter and no inner capital, but only when the registry
carries that word: "Adet" (Tablo 4.2.1.j, s.227) had been skipped as a
plain-language word, which hid the column. The same rule now reports ten
names of the kind section E lists, which the audit had been skipping —
twelve report lines, none of them a candidate. Since G68 it sets a line
aside as prose when a lowercase plain word follows the type word:
"islemler array olarak" (Tablo 4.5.7.b, s.294) is the wrapped tail of the
KatilimPayiDVO row's plain-language cell and was the last candidate;
`--all` lists the three lines set aside, all of that kind.

**No candidate remains.** The audit reads what the PDF text layer prints;
a wrapped or scrambled cell can still hide a row (see the limits below), so
this closes the audit's list, not the guide.

Registry fields the attribute audit found no guide column for (printed
under "not read" with `--all`; each needs its provenance checked):
ProvizyonGirisDVO.doktorTescilNo and ProvizyonCevapDVO.takipler (both
documented), IlacBilgisiDVO.seriNo (the guide prints the parameter as `SN`,
Tablo 4.2.1.f, s.199 — section E), HizmetDVO.kanBilgileri,
MeslekHastaligiRaporDVO.isKazasiTarihi, IlacListDVO.ilacIndirimDVO, and six
of the seven TaniBilgisiDVO columns in the rapor table (Tablo 4.4.1.u
prints only taniKodu — the registry reuses the hizmet-kayit composite).
TahlilSonucDVO's five result columns left this list in G67: the registry had
them on TahlilBilgisiDVO, the DVO of the parent table. Three entered it in
G70 with their provenance stated: MalzemeBilgisiDVO.seriNo, .lotNo and
.kullanimBildirimID — the guide lists them for this DVO in its
changed-sections history (s.48) and 0965 makes the last mandatory (s.44),
but Tablo 4.2.1.h prints only `bayiNo` of the four columns that note added;
they are registered with page-48 provenance and confidence inferred.

Limits of the audits: neither runs in CI (both need the guide text, which is
never committed), and both read the PDF text layer — a wrapped or
scrambled cell can hide a row, so the attribute audit lists what it could
not read. It judges only what the guide prints; a blank Gerekli cell is
reported, never treated as "Hayır", and the guide disagrees with itself
between sibling tables (uyariMesaji is Evet in Tablo 4.9.5.b and blank in
4.9.7.b). The reverse direction — registry fields without a guide column —
is only listed, not resolved. Both audits compare the registry with what the
guide prints in its TABLES: a column the guide documents only in prose is
invisible to them. The three MalzemeBilgisiDVO columns of G70 were found by
reading the changed-sections history beside the method that keys on them,
not by an audit — the closed candidate list of the field audit is a closed
list of printed columns.

### E. Decisions the audits leave to a WSDL or to the maintainer

- **Wire names the guide prints with another case or a Turkish letter.**
  The registry keeps ASCII camelCase for fourteen fields (Euroscore,
  Seviye, Tanilar, SaglikKuruluRaporTarihi, klinikTanı,
  periferikSensoryalNöropati, İnsulinPompasi, BKDSDogrulamaDetayDVO,
  EKDSBelgeGerekenTakipDVO, and the three Tablo 4.1.12.b / 4.9.1.c names
  the guide prints as a type or a Turkish word: HastaBilgileriDVO,
  YesilKartliHastaSevkBilgileriDVO, Üyeler) and says so in each
  description. `TakipDVO.HastaBilgileri` (G64) and `TahlilBilgisiDVO.Adet`
  (G67 — every sibling table prints `adet`) went the other way and are
  carried verbatim with their capital first letter. One rule should cover
  all sixteen: confirm against a production WSDL, then either rename the
  fourteen or map the two verbatim names to camelCase. `IlacBilgisiDVO.seriNo`
  is the guide's `SN` (Tablo 4.2.1.f, s.199): the same decision.
  `KatilimPayiCevapDVO.KatilimPayiDVO` — kept verbatim since v0.5.0, because
  Tablo 4.5.7.b prints the row type in the parameter name cell (s.294) —
  is of the three names printed as a type: the same decision.
- **`ekdsYontemGerekce` cardinality.** Tablo 4.1.1.a and 4.1.2.b print
  `Integer[]`; the registry carries one `ekds-yontem-gerekce` code because
  an array cannot bind an enum (PRD 12.4 amendment). Changing the column
  to `array` loses the code list on the wire contract — decide with the
  WSDL.
- **Blank Gerekli cells.** Twelve required fields stand on rows the guide
  leaves unflagged (among them `ImzaliRaporDVO.turu` in all five prints of
  its table, and three composite columns of the diabetes follow-up form).
  The registry's convention is "required = the guide says Evet, or the
  field is a key no request can do without"; these twelve are kept and
  listed by the audit.
- **The result pair in output DVOs.** The registry marks sonucKodu /
  sonucMesaji required in 56 of the 61 output DVOs that carry them; four
  leave them optional (YesilKartliSevkliHastaCevapDVO,
  MustehaklikCevapDVO, TakipTipiDegistirCevapDVO,
  TedaviTuruDegistirCevapDVO) and EKDSBelgeGerekenTakipDVO is a row DVO.
  Output tables have no Gerekli column, so the guide cannot settle it —
  a registry convention to align.
- **Two rows Tablo 4.5.8.b repeats from the input table.** The response
  table of `takipBilgileriListesi` (s.295) ends with `evrakRefNo` and
  `saglikTesisKodu`, each with an input-style "Evet" although a response
  table has no Gerekli column: they repeat the first two rows of Tablo 4.5.8.a
  verbatim. The registry carries both as required fields of
  `TakipBilgisiCevapDVO`, as printed since v0.5.0, and says so in their
  descriptions. Confirm with a production WSDL whether the response
  echoes them before changing them.
