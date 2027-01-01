# Changelog

All notable changes to this repository are documented in this file.
Format: [Keep a Changelog](https://keepachangelog.com); versioning: SemVer
(`SPEC_VERSION`).

## [Unreleased]

_Nothing yet — v0.20.1 scope is complete._

## [0.20.1] — 2027-01-01

Second patch release (the first was v0.19.1), the same day as v0.20.0,
after its closing audit: **privacy placeholders.** Two scenario contracts
carried values that are not placeholders — a citizen-ID shaped number in
both, and a person's name, address and phone number in the dental
commitment one — although PRD 17.2 allows `SYNTHETIC_*` placeholders only.
The values were invented for the scenario, not copied from any record;
nothing in the file said so, which is what placeholders are for. The same
audit flags nineteen columns the domain model's definition covers and
teaches the synthetic guard to read the scenario contracts.

### Fixed

- **`takip-ara-window-limit` and `taahhut-dis-annex7-restriction` carry
  `SYNTHETIC_*` placeholders only** in their personal columns (`hastaTCK`,
  `hastaTCKimlikNo`, the commitment holder's address, phone number and
  name). The province code `adressIlPlaka` stays a number: an
  administrative code, like a branch code.

### Changed

- **Nineteen columns are flagged `sensitive: true`** and recommend
  synthetic-only values (69 → 88): the citizen-ID columns
  `KemikIligiTCIleOkuGirisDVO.tcNo` and
  `YesilKartliSevkliHastaGirisDVO.hastaTCKNo`; the commitment holder's
  address, phone number, e-mail and name on `TaahhutDVO`; and the
  physicians' names `drAdi` / `drSoyadi` on four DVOs. The domain model
  now states the definition — identity numbers, names, phone numbers,
  e-mail and postal addresses.
- **The synthetic-example guard reads the scenario contracts.** It had
  scanned the JSON examples alone, as raw text, and knew two identity
  column names. It now parses every YAML scenario contract and fails an
  11-digit value wherever one sits, and a non-placeholder value under an
  identity, name, contact or address column; the offending value is named
  by its column, never echoed into the report.

No contract changes: 9 services, 80 methods, 235 DVOs, 82 enums.

## [0.20.0] — 2027-01-01

Twentieth release: **the ÜTS kesinleştirme methods.** The three methods the
guide details outside its §3 process list on the invoice service —
`utsKullanimKesinlestirme`, `utsKullanimKesinlestirmeSorgu` and
`utsKullanimKesinlestirmeIptal` — together with the rule they exist for: a
unit-tracked material is reported to ÜTS, registered at hizmet kayit with
its usage notification number, confirmed, and only then may its takip be
invoiced (s.48).

### Added

- **Three methods on `fatura-kayit`** (Tablo 4.2.4–4.2.6, s.246–249) and
  their eight DVOs: `UtsKesinlestirmeKayitGirisDVO` with the input row
  `UTSKesinlestirmeKayitMalzemeDVO` (takipNo + hizmetSunucuRefNo per
  material), `UtsKesinlestirmeKayitCevapDVO`,
  `UtsKesinlestirmeSorguGirisDVO`, `UtsKesinlestirmeSorguCevapDVO` with the
  row `UTSKesinlestirmeKayitDVO`, `UtsKesinlestirmeIptalGirisDVO` and
  `UtsKesinlestirmeIptalCevapDVO`. The guide's changelog (s.33) moved the
  methods from HizmetKayitIslemleriService to FaturaKayitIslemleri.
- **The enum `uts-kesinlestirme-durum`** — E (kesinleştirilmiş ürün) and H
  (kesinleştirilmemiş ürün), printed as String(1) on Tablo 4.2.5.c; the
  query row's `durum` is bound to it.
- **Four result codes on `sonuc-kodu`**, the guide's only per-method error
  catalog (s.43–44), each with its verbatim message: **0963** (invoicing a
  takip with an unconfirmed unit-tracked material), **0964** (confirming a
  material whose data differ from its ÜTS notification — cancel first),
  **0965** (registering a unit-tracked material bought after 02.07.2018
  without its Kullanım Bildirim ID) and **0966** (cancelling a
  notification that was also sent with another service line). The page map
  had listed three of the four.
- **Four rules** (`uts-kesinlestirme-before-invoice`,
  `uts-kesinlestirme-bildirim-mismatch`,
  `uts-kullanim-bildirim-id-required`,
  `uts-kesinlestirme-iptal-conflict`) and **four replayable scenarios** of
  the same ids, each returning its code and the guide's message with
  synthetic values in place of `{0}` / `{1}`.
- **The workflow `uts-confirmation-flow`**: service record → confirmation
  → invoice, with the invoice requiring the confirmation.
- **Three columns on `MalzemeBilgisiDVO`: `seriNo`, `lotNo` and
  `kullanimBildirimID`**, inserted after `bayiNo`. The guide's own
  changed-sections history (s.48) lists these four fields as added to the
  DVO and requires the last three to be sent at hizmet kayit exactly as
  reported to ÜTS; 0965 makes `kullanimBildirimID` mandatory for
  unit-tracked materials bought after 02.07.2018. Tablo 4.2.1.h
  (s.224–226) prints only `bayiNo` of the four, so the column audits could
  not see them. They are registered with page-48 provenance and confidence
  `inferred` (types and lengths from the ÜTS tables).

### Changed

- The attribute audit reads a row whose name and type cells are both cut
  inside a word over two lines (`utsKesinlestirmeKayitMalze` / `meDVO
  DVO[]`, Tablo 4.2.4.a): the bare `DVO[]` tail completes the row line's
  cut type head. It now reads 1,406 of the 1,416 registered fields; all
  eight ÜTS tables compare clean.

Note for consumers of the generated PHP DTOs: the three material columns
are inserted after `bayiNo`, so positional constructor arguments of
`MalzemeBilgisiDVO` shift — use named arguments or `fromArray()`. The ÜTS
query row's `TCKimlikNo` is guide-verbatim with a capital T, as the input
prints `tckNo`.

Registry: 9 services, **80 methods**, **235 DVOs**, 82 enums; the
generated PHP package carries 235 DTO classes and 133 rule classes.

## [0.19.1] — 2026-12-26

First patch release: **every sensitive field now recommends synthetic-only
values.** A metadata correction — no method, DVO, field or wire shape
changes, so SemVer calls it a patch: 33 flags flip from `false` to `true`.

### Fixed

- 33 of the 67 fields flagged `sensitive: true` carried
  `syntheticOnlyRecommended: false`, against the rule in
  `docs/01-domain-model.md` and the synthetic-only requirements of PRD 17.
  They were every sensitive field of the rapor (6), imzali-rapor (11),
  yardimci-islemler (8), ortodonti (3), takip-formu (3) and taahhut (2)
  groups — citizen-ID, phone and address columns. The published bundle
  told consumers that synthetic-only values were NOT recommended on them.
  All 33 now say `true`: 180 of the 1,389 fields recommend synthetic-only
  values (147 before).
- Cause removed: the eleven G43–G45 generator scripts defaulted the flag
  to `false`; they now default it to the field's own `sensitive` value.
- **The rule is now enforced.** `pnpm validate` rejects a field that is
  `sensitive: true` without `syntheticOnlyRecommended: true` — the third
  tooling-enforced field contract, next to `enumRef`. The rule runs one
  way: a non-sensitive key such as `takipNo` may recommend synthetic-only
  values too.

### Changed

- Two guide slips are annotated where they occur (descriptions only):
  - Tablo 4.5.8.b (s.295), `TakipBilgisiCevapDVO`, ends with `evrakRefNo`
    and `saglikTesisKodu` — two rows that repeat the first two rows of
    Tablo 4.5.8.a verbatim, required flag included, although a response
    table has no Gerekli column. Both stay as printed since v0.5.0; their
    descriptions and page map section E record the open WSDL question.
  - Tablo 4.1.20.b (s.184) says "Bkz. Tablo 4.1.19.b" for
    `KemikIligiOkuCevapDVO[]`; that table is the düzeltme response. The
    item table is Tablo 4.1.18.b (s.182).
- `docs/01-domain-model.md` states the rule as a contract and its
  direction.

No consumer action is needed: the flags are advisory metadata that no
generated code reads. The generated PHP package keeps its shape (227 DTO
classes, 129 rule classes); the docblocks of `KemikIligiTCIleOkuCevapDVO`
and `TakipBilgisiCevapDVO` carry the two notes. Registry: 9 services, 77
methods, 227 DVOs, 81 enums.

## [0.19.0] — 2026-12-25

Nineteenth release: **the candidate list of the field audit is closed.**
The audit pointed at five candidate columns in three tables outside the
service-record section; four were real, and the fifth was an artifact of
the PDF text layer. No registered table now lacks a column the audit can
read.

### Added

- `KemikIligiIslemDuzeltmeCevapDVO` (Tablo 4.1.19.b) recovers `islemKodu` —
  the SUT operation code of the procedure being corrected, echoed by the
  response (String, no length). It had carried 6 of its 7 columns.
- `EngellilikRaporDVO` (Tablo 4.9.1.g) recovers three dates between
  `takipNo` and `raporNo`: `muracaatTarihi`, `raporTarihi` and
  `raporBitisTarihi` — String(10), required, dd.MM.yyyy. It had carried 27
  of its 30 columns.

### Changed

- **`KemikIligiIslemDuzeltmeCevapDVO` follows the guide's column order**:
  `hastaTcNo`, `islemTarihi`, `islemKodu`, `yeniIslemKodu`, `bildirimNo`,
  `sonucKodu`, `sonucMesaji`. The result pair had stood third and fourth,
  ahead of the columns the guide prints first, and cited s.183; it is
  printed on s.184.
- `KatilimPayiCevapDVO.KatilimPayiDVO` (Tablo 4.5.7.b) stays as registered:
  the guide prints the row type in the parameter name cell, and its
  plain-language cell reads "Katılım Payı alınan işlemler array olarak
  gönderilir". The field audit's candidate `islemler` was the wrapped tail
  of that cell. The description and the table-level references say so.
- The field audit sets a line aside as prose when a lowercase plain word
  follows a type word — the wrapped plain-language cell above. It reports
  **0 candidates** (5 in 3 tables before); `--all` lists the three lines it
  sets aside. This closes the audit's list, not the guide: a wrapped or
  scrambled cell can still hide a row.

Note for consumers of the generated PHP DTOs: recovered columns are
inserted in guide order, so positional constructor arguments of
`KemikIligiIslemDuzeltmeCevapDVO` and `EngellilikRaporDVO` shift — use
named arguments or `fromArray()`.

No candidate missing column remains (page map, section D). Registry: 9
services, 77 methods, **227 DVOs**, 81 enums; the generated PHP package
carries 227 DTO classes and 129 rule classes.

## [0.18.0] — 2026-12-25

Eighteenth release: **the hizmet-kayit columns completed.** The field audit
pointed at twelve candidate columns in five tables of the service-record
section (§4.2, s.193-234). Checking each against the rendered page found a
thirteenth column the audit itself had skipped, and one table carrying the
columns of another.

### Added

- `DisBilgisiDVO` (Tablo 4.2.1.e) recovers four columns: `ozelDurum`
  (String 1), `disTaahhutNo` (Integer — optional now, mandatory once the
  commitment system goes live for denture procedures), `cokluOzelDurum`
  (String[]) and `raporTakipNo`. It had carried 21 of its 25 columns.
- `MajistralIlacDVO` (Tablo 4.2.1.f.1) recovers `preparatAdet` — String(4),
  required when `preparatTuru` is 3 or 4.
- `TahlilBilgisiDVO` (Tablo 4.2.1.j) recovers two columns: `tahlilSonuclari`,
  the `TahlilSonucDVO[]` list of the test's results — required for an
  inpatient stay, or for an outpatient EK10C or molecular genetics
  procedure, exactly as the Gerekli cell prints it — and the quantity column
  the guide prints as **`Adet`** (see Changed).
- `HastaYatisBilgisiDVO` (Tablo 4.2.1.o) recovers `yatakKodu` (String 15,
  required).

### Changed

- **Five columns change DVO: `tahlilTipi`, `birim`, `sagSol`,
  `ayniFarkliKesi` and `aciklama` move from `TahlilBilgisiDVO` to
  `TahlilSonucDVO`** (Tablo 4.2.1.j.1, s.228-231). The table runs from
  s.228 to s.231 — its caption stands on s.228 and its last four rows on
  s.231 — and the v0.2 extraction had put its rows on the parent lab test.
  Read and send them on each result row; nothing else about them changes.
- **`TahlilSonucDVO` is an input composite.** It is a row of
  `TahlilBilgisiDVO.tahlilSonuclari`; it had been registered as an output
  DVO. The generated PHP package gains its rule class (129 rule classes).
- `DisBilgisiDVO.ayniFarkliKesi` is bound to the `ayni-farkli-kesi` enum:
  the five values Tablo 4.2.1.e prints (s.194) are those of Tablo 4.2.1.c.
  The registry had kept a plain string because the list was cut in the
  extraction.
- **`TahlilBilgisiDVO.Adet` is guide-verbatim.** The guide prints the
  parameter with a capital first letter (s.227); every sibling table prints
  `adet`. The registry keeps the guide's print, as it does for
  `TakipDVO.HastaBilgileri`, and the description says so. Whether the names
  the guide prints in another case should follow one rule is left to a WSDL
  — see the page map, section E, which now also records that
  `IlacBilgisiDVO.seriNo` is the guide's `SN` (s.199).
- The field audit reads a parameter name the guide prints with a capital
  first letter and no inner capital, when the registry carries that word —
  `Adet` had been skipped as a plain-language word. It now also reports ten
  names of the kind section E lists, which it had been skipping, as
  spellings rather than candidates: **5 candidates remain in 3 tables**
  (`islemKodu`, `islemler`, and the three dates of `EngellilikRaporDVO`).

Note for consumers of the generated PHP DTOs: `TahlilSonucDVO` gains five
properties and `TahlilBilgisiDVO` loses them, so positional constructor
arguments of both shift — use named arguments or `fromArray()`.
`DisBilgisiDVO::$ayniFarkliKesi` is typed `AyniFarkliKesi` (was `string`).

5 candidate missing columns remain in 3 tables (page map, section D).
Registry: 9 services, 77 methods, **227 DVOs**, 81 enums; the generated PHP
package carries 227 DTO classes and 129 rule classes.

## [0.17.0] — 2026-12-18

Seventeenth release: **the attribute audit.** The field audit (G63) could
only tell that a column was missing; whether a registered column carried the
right name, type, length and required flag had been checked by hand, and
only for the §4.3 tables. This release reads those four cells of every
guide table and compares them with the registry — 1,365 of the 1,377
registered fields (99%) — and corrects what the comparison found. Each
correction was checked against the guide text and the rendered page.

### Added

- `tools/extract/audit-attributes.mjs` — the registry-wide attribute audit.
  Its row parser (`tools/extract/lib/table-rows.mjs`, 37 unit tests) reads
  what the PDF text does to a table: names wrapped onto the next line or
  cut before their suffix, type cells split across tokens ("DisBilgisiDVO[
  ]", "String [] array") or run into the neighbouring cell ("taString"),
  required columns printed before or after the description, and the guide's
  own slips ("Strign", "İntager", "Date"). A DVO printed in several tables
  is judged on all of them. The 20 hits reviewed in this release stay
  listed in the script with their reasons, so a re-run reports only what is
  new — the current run is clean.
- The field audit (`audit-fields.mjs`) uses the same name resolution. Of the
  30 candidates it reported for v0.16.0, 13 were artifacts: six came from
  captions resolved to the wrong DVO (the signed-report response among
  them), one from a date-led description line that ended a table early, and
  six were wrapped or cut names. 17 candidates remain in 8 tables.

### Fixed

- **Three lengths** — `ProvizyonCevapDVO.sonucKodu` is String(4) (Tablo
  4.1.1.b), `MajistralHamMaddeDVO.hamMaddeBirimi` is String(1) (Tablo
  4.2.1.f.1.1), and `HizmetDVO.odemeSorguDurum` carries no length (the
  guide prints N/A, Tablo 4.2.2.c).
- **Four required flags.** `RaporSorguCevapDVO.raporBilgileri` and
  `ImzaliRaporDVO.maluliyetRaporu` / `engellilikRaporu` are **required**:
  Tablo 4.9.7 marks them Evet, the only print of these tables that does.
  `AnalikRaporDVO.isKontTarihi` is **optional** — the guide marks it
  "hayır" and makes it mandatory only while the hospital stay continues
  (`yatisDevam` H), now carried as its condition (Tablo 4.4.1.f).
- `ImzaliRaporDVO` no longer describes its three report objects as
  "deferred": all three are registered.

### Changed

- **Two parameter names change on the wire** — use the guide's spelling:
  - `MajistralHamMaddeDVO.majistralHamMaddeKodu` is **`majistralHamMadde`**.
    The guide's parameter is `majistralHamMadde`; "kodu" belongs to its
    plain-language column ("Majistral Ham madde kodu", Tablo 4.2.1.f.1.1,
    s.201) and had been appended to the name.
  - `TakipFormuDiabetEgitimiDVO.grupEgitimSayisi` is
    **`grupEgitimiSayisi`** (Tablo 4.6.1.f, s.319); the registry had dropped
    an "i".
- Fourteen fields the guide prints in another case or with a Turkish letter
  (`Euroscore`, `Seviye`, `Tanilar`, `SaglikKuruluRaporTarihi`,
  `klinikTanı`, `periferikSensoryalNöropati`, `İnsulinPompasi`,
  `BKDSDogrulamaDetayDVO`, `EKDSBelgeGerekenTakipDVO`, and the two names
  Tablo 4.1.12.b prints as a type and the `Üyeler` of Tablo 4.9.1.c) keep
  the registry's ASCII camelCase; each description now says what the guide
  prints. Whether the fourteen should follow `TakipDVO.HastaBilgileri` (kept
  verbatim in v0.15.0) is left to a WSDL — see the page map, section E.
- `ekdsYontemGerekce` (ProvizyonGirisDVO, TakipDVO): the description no
  longer calls the field "an array of codes" — the registry carries one
  code while the guide prints `Integer[]`; the cardinality is open.
- A blank Gerekli cell is not treated as "Hayır": twelve required fields
  stand on rows the guide leaves unflagged (among them `takipNo` in Tablo
  4.2.1.a, which no request can do without). The audit lists them; nothing
  was changed on a blank.

## [0.16.0] — 2026-12-11

Sixteenth release: **the invoice contract completed — and four faults
corrected.** The field audit pointed at missing columns in the fatura
tables (§4.3, s.240-246); checking those tables against the guide found
more than missing columns.

### Added

- `FaturaHataDVO` (Tablo 4.3.1.d), `FaturaDetayDVO` (Tablo 4.3.1.e) and
  `FaturaIptalHataliKayitDVO` (Tablo 4.3.2.c) — the three invoice row DVOs,
  registered from their tables.
- `FaturaGirisDVO` (Tablo 4.3.1.a) recovers the five green-card referral
  columns: `yesilKartSevkEdilenBransKodu`, `yesilKartSevkEdilenTesisKodu`,
  `yesilKartSevkEdilenTesisAdi`, `yesilKartSevkEdilenTakipTipi`,
  `yesilKartSevkEdilenAciklama`. The guide's description column repeats the
  previous row for the last one; annotated as a copy-paste error.
- `FaturaCevapDVO` (Tablo 4.3.1.b) recovers `hastaBasvuruNo`,
  `faturaRefNo`, `hataliKayitlar` and `faturaDetaylari`; it had stayed
  `draft` with references to the 2026-06-17 edition and is now verified
  against 3.1.1 (s.241) and `reviewed`.

### Changed

- **`FaturaGirisDVO` attributes corrected per the guide (s.240).**
  `ktsHbysKodu` is **required** (it had been registered optional).
  `muvafakatVar` is **optional** — mandatory only for uncontracted
  institutions, as its description in the guide states (it had been
  registered as always required). `faturaTarihi` is String(10),
  `hastaTelefon` String(10), `hastaAdres` String(100); `muvafakatVar` has no
  printed length. The rule `required-fatura-giris-fields` names the guide's
  eight mandatory columns and is `reviewed`.
- **`FaturaIptalCevapDVO` (Tablo 4.3.2.b) is the guide's three columns:**
  `sonucKodu`, `sonucMesaji`, `hataliKayitlar`. `hataKodu`, `hataMesaji` and
  `faturaTeslimNo` are columns of the row table (Tablo 4.3.2.c); they had
  been flattened onto the response in v0.2. Read them from the
  `FaturaIptalHataliKayitDVO` rows.
- `FaturaGirisDVO.hizmetDetaylari` is described as `HizmetDetayDVO` rows
  (Tablo 4.3.1.c), as the guide prints it.

### Removed

- **`FaturaHizmetDetayDVO`.** A v0.1 placeholder (`draft`, inferred fields,
  no page references) that edition 3.1.1 never publishes: the invoice's
  service lines are `HizmetDetayDVO`, registered since v0.2. The generated
  class `FaturaHizmetDetayDVO` leaves the PHP package; nothing in the
  sandbox or the Laravel client used it.

Note for consumers of the generated PHP DTOs: recovered columns are inserted
in guide order, so positional constructor arguments of `FaturaGirisDVO` and
`FaturaCevapDVO` shift — use named arguments or `fromArray()`. In the rule
classes `muvafakatVar` becomes `nullable` (and loses its `max:1`) and
`ktsHbysKodu` becomes `required`.

30 candidate missing columns remain in 18 tables (page map, section D).
Registry: 9 services, 77 methods, **227 DVOs**, 81 enums; the generated PHP
package carries 227 DTO classes and 128 rule classes.

## [0.15.0] — 2026-12-11

Fifteenth release: **the tracking read completed**. `TakipDVO` (Tablo
4.1.2.b, s.165-168) is the response of `hasta-kabul-oku` and of
`update-tedavi-tipi`; it had been registered with 7 of the guide's 28
columns.

- Recovered, in guide order: the `sonucKodu`/`sonucMesaji` pair, `takipTarihi`,
  `kayitTarihi`, `tesisKodu`, `donorTCKimlikNo`, `tedaviTuru`,
  `proviyonTipi`, `tedaviTipi`, `HastaBilgileri`, `faturaTeslimNo`,
  `sevkDurumu`, the two newborn columns, `istisnaiHal`, `fatutaIptalHakki`,
  `faturaTarihi`, `hastaTelefon`, `hastaAdres`, `kurumSevkTalepNo`,
  `maluliyetSevkTarihi`. The output table has no required column; the result
  pair is required, every other new column optional.
- Three parameter names are the guide's own spellings and are kept verbatim,
  with the regular spelling recorded in the description: `proviyonTipi` (the
  sibling Tablo 4.1.1.a prints provizyonTipi), `fatutaIptalHakki` (the
  column's own description says "Fatura iptal hakkı") and `HastaBilgileri`
  (Tablo 4.1.1.b prints hastaBilgileri).
- The table prints truncated code lists; the bindings follow the complete
  Tablo 4.1.1.a lists and the descriptions say so: `takipTipi` prints ten
  values (no C) against the eleven of the enum, `proviyonTipi` six against
  sixteen. `sevkDurumu` is bound to the shared E/H list, `istisnaiHal` to
  `istisnai-hal`.
- `TakipOkuGirisDVO` (Tablo 4.1.2.a) recovered `yeniTedaviTipi` — optional
  for the read, the value the treatment-type update sends. The guide prints
  its type as "İntager"; the slip is annotated.
- The field audit learned the two things that hid these rows: a type keyword
  printed with a slip, and parameter names printed with a capital first
  letter.

Note for consumers of the generated PHP DTOs: recovered columns are inserted
in guide order, so positional constructor arguments of `TakipDVO` shift —
use named arguments or `fromArray()`.

41 candidate missing columns remain in 21 tables (page map, section D);
`FaturaCevapDVO` and `FaturaGirisDVO` are next. Registry: 9 services, 77
methods, **225 DVOs**, 81 enums; the generated PHP package carries 225 DTO
classes and 128 rule classes.

## [0.14.0] — 2026-12-11

Fourteenth release: **the admission contract completed — and the first
field-level audit**. The caption audit of v0.13.0 proves that a guide table
is registered; it cannot see columns missing from a registered table. The
new `tools/extract/audit-fields.mjs` compares the parameter-name column of
every guide table with the registered DVO and found 76 candidate missing
columns in 31 tables — including the core admission input.

- `ProvizyonGirisDVO` (Tablo 4.1.1.a) carried 16 of the guide's 27 columns.
  Recovered, in guide order: `yeniDoganBilgisi`, `yatisBitisTarihi`,
  `donorTCKimlikNo`, `yakinlikKodu`, `plakaNo`,
  `yesilKartSevkEdenTesisKodu`, `vakaTarihi`, `kurumSevkTalepNo`,
  `maluliyetSevkTarihi`, `vakaIl`, `vakaIlce`. The two columns the guide
  marks "Evet" but qualifies in its description are modelled as
  conditionally required.
- Three composites registered: `HastaBilgileriDVO` (Tablo 4.1.1.c, the
  patient composite of the admission response), `SigortaliAdliGecmisDVO`
  (Tablo 4.1.1.b.1) and `YeniDoganBilgiDVO` (Tablo 4.1.1.d).
- `ProvizyonCevapDVO` had stayed `draft` with references to the 2026-06-17
  edition. It is now verified against 3.1.1 (s.161), completed with
  `hastaBilgileri` and `sigortaliAdliGecmisi`, promoted to `reviewed`, and
  `takipler` is annotated as not being a column of the 3.1.1 table.
- `MalzemeBilgisiDVO` (Tablo 4.2.1.h) recovered `bransKodu`, `drTescilNo`
  and `firmaTanimlayiciNo`; `kdv` is required per the guide (it had been
  registered as optional) and the `ozelDurum`/`kdv` order now follows the
  table.

Note for consumers of the generated PHP DTOs: recovered columns are inserted
in guide order, so positional constructor arguments of `ProvizyonGirisDVO`
and `MalzemeBilgisiDVO` shift — use named arguments or `fromArray()`.

60 candidate missing columns remain in 24 tables (page map, section D).
`TakipDVO` — the hasta-kabul-oku response, registered with 7 of its 27
columns — is next. Registry: 9 services, 77 methods, **225 DVOs**, 81
enums; the generated PHP package carries 225 DTO classes and 128 rule
classes.

## [0.13.0] — 2026-12-11

Thirteenth release: **the EKDS document-required admission row DVO and the
first full guide-table audit**. `EKDSBelgeGerekenTakipDVO` (Tablo 4.1.22.c,
s.188) closes the composite that the `ekdsBelgeGerekenTakipSorgu` response
had carried as "v0.3 scope" since v0.2.0: thirteen columns with per-row
`sonucKodu`/`sonucMesaji`. The "TCKimlikNo" casing against the sibling
Tablo 4.1.21.c and the response table's "4.1.23.b" caption typo (s.186) are
documented as guide anomalies, and the composite's description no longer
calls EKDS "bone-marrow" (EKDS = Elektronik Kimlik Doğrulanma Sistemi,
s.14).

Auditing every table caption of the guide (261 captions, 240 distinct DVO
names — `sources/guide-table-index.json`) showed that the page map's "fully
extracted" status was wrong: **24 guide tables were never registered**, 15
of them belonging to five whole methods the guide details outside the s.149
process list (UTS kesinleştirme ×3, ITS ilaç işlemi, majistral ilaç tutarı
sorgu). The audit is now a gate: every caption must resolve to a registry
DVO or be tracked as a known gap, every composite name a description
mentions must resolve, and the page map mirrors both lists. Registry: 9
services, 77 methods, **222 DVOs**, 81 enums; the generated PHP package
carries 222 DTO classes and 127 rule classes (one per input DVO).

## [0.12.0] — 2026-11-28

Twelfth release: **the final four guide §4.1 methods**. The stale page-map
backlog row ("New HastaKabul methods") was audited against the guide's
own §4.1 catalogue and turned out to be mostly extracted already — the
actual remaining four were `getYesilKartliSevkliHasta` (4.1.12, s.176),
`UpdateTedaviTuru` (4.1.13, s.177), `UpdateTakipTipi` (4.1.14, s.178) and
`getMustehaklikKapsamKodu` (4.1.15, s.179). Nine new DVOs
(YesilKartli×3, Degistir×4, Mustehaklik×2); the response tables'
`hastaBasvuruNo` "String 4" lengths are documented as a guide anomaly.
§4.1 is now COMPLETE at 22 methods. Registry: 9 services, **77 methods,
221 DVOs**, 81 enums; the generated PHP package carries 221 DTO classes
and 127 rule classes (one per input DVO).

## [0.11.0] — 2026-11-28

Eleventh release: **istisnaiHal / devredilenKurum code-list visual pass**
(the last "not yet extracted" code-list item, guide pages 154-158). The
verbatim guide rows resolve the earlier column-mapping ambiguity: the
**letter codes I/M/B/V belong to the istisnaiHal list** (s.158: I İş
kazası, M Meslek Hastalığı, B Madde Bağımlılığı, V Acil Hal for adli-vaka
sourced applications) — the prior column-flow inference had misattributed
them to devredilenKurum. `istisnai-hal` now carries 13 values (1-9 plus
I/M/B/V) and `devredilen-kurum` carries the numeric-only 31-value list
(1…149, s.154-156). The generated PHP enums reflect the same correction.
Registry counts unchanged: 81 enums, 212 DVOs, 9 scenarios.

## [0.10.0] — 2026-11-27

Tenth release: **result-code catalog resolution**. The guide's per-method
error-catalog backlog item is resolved with a documented finding: the
guide has no global or per-method error catalog — every response table
states only "0000 = success, anything else = error, reason in
sonucMesaji". The one documented code beyond 0000 is **9000 =
success-with-warning, not an error** (guide s.103): the operation
succeeds and sonucMesaji must be shown to the user as a warning. The
under-18 provision branch carries the verbatim warning message (s.143).
The `sonuc-kodu` enum now documents both guide-verified codes (0000,
9000), and a new guide-verified scenario `provizyon-under18-warning`
pins the branch: the provision still succeeds and creates takip state.
Scenario count 8 → 9.

## [0.9.0] — 2026-11-27

Ninth release: **new-group scenarios and rules** (the v0.9 roadmap item).
Two guide-verified scenarios for the newer groups join the registry: the
dental-commitment annex-7 restriction (`dis-taahhut-kaydet`, guide s.326,
verbatim: only SUT ek-7 prosthesis codes may be committed — sandbox code
`SANDBOX_4001`) and the tracking-search one-month window limit
(`takip-ara`, guide s.286, verbatim: the start/end date range may not
exceed one month — sandbox code `SANDBOX_4002`). Two new rule files
(`taahhut-rules.yml`, `yardimci-rules.yml`) add three `taahhut-rule` /
`yardimci-rule` assertions including the district–province mismatch rule
(guide s.323), and the rule schema's `type` enum gained the two new rule
types. Scenario count 6 → 8, rule count 5 → 7.

## [0.8.0] — 2026-11-21

Eighth release: **Laravel validation rules codegen**. `pnpm generate` now
emits 123 rule classes (`ClaimBridge\Medula\Rules\<Domain>\`) — one per
input DVO — each exposing `rules(): array` with Laravel-ready rule arrays
built from the guide-verified registry: `required`/`nullable` from the
guide's columns, `integer`/`string`/`numeric`/`date`/`array` types,
`max:N` from the guide lengths, and `in:...` membership lists from the
81 registry enums. Conditional exceptions (linked-takip style) are
annotated as inline comments. All 416 generated PHP files pass `php -l`.

## [0.7.0] — 2026-11-21

Seventh release: **PHP DTO codegen** (the v0.4 roadmap item). `pnpm
generate` now also emits a self-contained composer package into
`dist/php` — one string-backed enum per registry enum (81) and one
readonly DTO class per registry DVO (212) grouped by domain, each with
`fromArray()` / `toArray()`, enum-bound fields typed with the generated
enum classes (coerced via `tryFrom`, never throwing on codes added by
later guide editions), guide provenance docblocks, and a PSR-4
`composer.json`. All 293 generated files pass `php -l`. Deterministic:
regeneration is byte-identical.

## [0.6.0] — 2026-11-20

Sixth release: every main section of the guide's method catalogue is now
extracted. Four work slices (G44a-c, G45a-c) added the **Yardimci Islemler**
service (19 helper methods: facility/physician/tracking/drug searches,
document-deduction and co-payment chains, abroad entitlements, bed and
barcode-SUT catalogues, person history, diagnosis search, e-Nabiz
notifications, death registration, institution referrals, gen queries), the
**Takip Formu** service (diabetes follow-up form: save/read/delete with the
47-field DiabetTakipFormuKayitDVO), the **Taahhut** service (dental
prosthesis commitments restricted to SUT annex-7 codes, with PDF output and
the mouth-schema tooth numbering) and the **Ortodonti** service (form
save/cancel/read), and the **E-İmzalı Rapor** service (12 methods whose
inputs are opaque byte[] signature blobs — registration dispatching the
Maluliyet/Engellilik/TibbiGereklilik composite chains, the three-tier
approval workflow, signed-blob queries, the XML-object approval step and
deletion). Twenty-nine new guide-verified enums, dozens of preserved guide
anomalies (duplicate TYPE-as-PARAMETER names, underscored parameters,
String-typed prices and facility codes, ordering anomalies, changelog
conflicts). Registry now: 9 services, 73 methods (72 reviewed + 1 draft),
212 DVOs, 81 enums.

## [0.5.0] — 2026-11-19

Fifth release: the **Rapor Bilgisi Kayit** service group landed in four
work groups (G43a-d) from guide section 4.4 (pages 252-283) — the
`medula.hastane.rapor` service with guide-verified WSDL endpoints, seven
reviewed methods (report lookup, deletion, drug-report correction, two
citizen/tracking-number lookups, and the two registration variants), the
full report-composite set (26 report-domain DVOs including the
exactly-one-branch RaporGirisDVO dispatch, the incapacity branch, the
maternity model, the shared RaporDVO core and the seven treatment-specific
specialist tables), and twenty-one new guide-verified code-list enums
(rapor-turu, devredilen-kurum-rapor variant, two distinct yatisDevam lists,
ESWT/FTR body regions, and more). Intra-guide divergences preserved with
annotations: Integer 0-based sonucKodu in this group, drTescilNo length
16-vs-20, raporSiraNo Integer-vs-String, the changelog-vs-table conflict on
codes 147/148/149, the "TABLOLAR TARAFIMIZCA SONRA YAYINLANACAKTIR" wound
fields, and the unnumbered code-1 gap in tas-lokalizasyon. Registry now:
4 services, 32 methods (31 reviewed + 1 draft), 106 DVOs, 50 enums.

## [0.4.0] — 2026-11-19

Fourth release: the Field schema gained the optional codeSystem
attribute (HL7 FHIR CodeSystem reference norm) and the full sweep
annotated every externally-coded field across all 70 DVOs (taniKodu →
ICD-10-WHO, sutKodu/islemKodu/yeniIslemKodu/malzemeKodu → SUT, barkod →
GS1). Registry-enum-bound fields normalized to explicit codeSystem:
null. Invariant suite added to keep the two attributes mutually
exclusive. Majistral raw-material catalog registered (620 values,
s.201-223). Mimosa deep scan re-run: zero findings.

## [0.3.0] — 2026-11-18

Third release: the composite and enum layer reached full guide coverage
for the HastaKabul section (KemikIligi oku/duzeltme, SevkBildir, ekds*,
ProvizyonDegistir composites), the transfer-institution code system
(devredilen-kurum, 35 codes) and the lab-type catalog tahlil-tipi
(72 values) registered as reviewed enums, and repository governance
landed (SECURITY.md, CONTRIBUTING.md, CITATION.cff, Dependabot) per
public-repo norms. Mimosa deep scan: zero findings.

### Group 37 — release/v0.3.0 governance (2026-11-18)

TDD-first governance suite (6 checks) pinned the release contract:
SECURITY.md, CONTRIBUTING.md, CITATION.cff (v0.3.0), Dependabot config,
and the SPEC_VERSION/package.json bump — all verified red before the
artifacts landed.

### Group 36 — feat/v03-devredilen-kurum (2026-11-18)

First group merged through a real GitHub PR (#2) after the remote setup.

- TDD red first: devredilen-kurum suite (4 checks) committed and verified
  failing (4/4 red) before the enum existed (`60e786c`).
- New enum `devredilen-kurum` (35 codes, s.154-158, four page citations):
  31 numeric codes (1 SSK, 2 Bagkur, 3 Emekli Sandigi, 4 Yesil Kart,
  5-31 exceptional/other coverage, 32, 97/98 gecici koruma, 99 yurtdisi,
  100 8105 CK, 147-149) + 4 letter codes (I Is kazasi, M Meslek
  hastaligi, B Madde bagimliligi, V Acil hal).
- ProvizyonGirisDVO `devredilenKurum` bound via enumRef (string → enum).
- Registry now: **22 enums**; dist regenerated.

Validation output: `pnpm test` → 203/203 passed (35 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 35 — infra/remote-setup (2026-11-18)

GitHub remote established (first PR via the real PR flow — PRD §28
step 6 no longer applies).

- Public repo: https://github.com/kefyusuf/claimbridge-medula-spec
- 128 local commits + the v0.2.0 tag pushed; main tracking origin/main
- First remote CI run: all steps green (install, format:check, validate,
  test, check) — the PRD §29 checklist verified on GitHub infrastructure
- Mimosa deep scan re-confirmed clean on the published state
- Naming decision documented in README (descriptive compatibility use)

## [0.2.0] — 2026-11-18

Second release: the official guide (3.1.1, 19/10/2026, 354 pages) verified
the core registry page-by-page — 24/25 methods reviewed with page
references, 15 contract resolutions beyond the vertical slice, the
composite and enum layer expanded to 70 DVOs and 21 enums (incl. the 72-
value tahlilTipi catalog and the 30-code ambalajBoyutu catalog), and the
HastaKabul method set registered in full. Mimosa deep scan: zero findings.
Naming decision retained: claimbridge-medula-spec (descriptive
compatibility use; see README Naming).

### Group 33 — feat/v03-tahlil-tipi (2026-11-18)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: tahlilTipi catalog suite (4 checks) committed and
  verified failing (4/4 red) before the enum existed (`b5c0925`).
- New enum `tahlil-tipi` (72 values, s.229-231, both pages cited): code
  0 Diğer + HEM102-121 hemogram (20) + IDR102-128 idrar (26) + KGAZ01-17
  kan gazları (17) + OGTT01-08 tolerans (8).
- Guide numbering irregularities preserved in the notes: IDR114 appears
  out of sequence after IDR128 (as "Lok") and IDR124 is skipped.
- TahlilBilgisiDVO `tahlilTipi` bound via enumRef (string → enum).
- Registry now: **21 enums**; dist regenerated.

Validation output: `pnpm test` → 195/195 passed (33 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 32 — feat/v03-ambalaj-boyutu (2026-11-18)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: ambalaj-boyutu suite (3 checks) committed and verified
  failing (3/3 red) before the enum existed (`dc33c23`).
- New enum `ambalaj-boyutu` (30 codes, s.200): 1-10 ecza şişesi
  (10-1000 cc), 11-19 merhem kutusu (30-1200 cc), 21-31 kilitli torba
  (07x06-31x23) — code 20 is skipped by the guide itself.
- MajistralIlacDVO `ambalajBoyutu` bound via enumRef (string → enum).
- Registry now: **20 enums**; dist regenerated.

Validation output: `pnpm test` → 191/191 passed (32 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 31 — audit/mimosa-scan (2026-11-18)

Local group: no file changes — a verification-only pass closing the audit
debt accumulated from the PreToolUse hook's compat-mode warnings.

- Full Mimosa deep security scan run on the merged `main` state:
  scanId `scan-2026-11-17T21-31-13.877Z-a5d72b72ee19`, seal
  `sha256:d09ee177…`, 8 packages scanned, **0 findings**, 0 matched
  advisories.
- Confirms the registry/spec content and tooling carry no security
  findings; the compat-mode warnings from earlier commits are cleared.

No registry, tooling, or test changes. No TODOs.

### Group 30 — feat/v03-final-contracts (2026-11-18)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: final contract suite (6 checks) committed and verified
  failing (6/6 red) before the composites existed (`2cfe637`).
- Seven new reviewed DVOs: KemikIligiTCIleOkuGiris/CevapDVO (4.1.20,
  s.184 — the Cevap reuses KemikIligiOkuCevapDVO as a list),
  BKDSDogrulamaKisiSorguGiris/CevapDVO + BKDSDogrulamaDetayDVO (4.1.21,
  s.185-186 — 7-field verification record), EKDSBelgeGerekenTakipSorgu
  Giris/CevapDVO (4.1.22, s.186-187) with the nested
  EKDSBelgeGerekenTakipDVO placeholder.
- IslemDuzeltmeCevapDVO enriched with the s.184 tail fields
  (yeniIslemKodu, bildirimNo).
- **All three final contracts resolved** — reviewed methods now **24/25**
  (only the guide-disabled HastaKabulKimlikDogrulama stays draft, per
  the changelog s.13).
- Registry now: **70 DVOs, 19 enums**; dist regenerated.

Validation output: `pnpm test` → 188/188 passed (31 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 29 — feat/v03-kemik-oku (2026-11-18)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: KemikIligiOku/IslemDuzeltme suite (4 checks) committed
  and verified failing (4/4 red) before the composites existed
  (`f5214fe`).
- Four new reviewed DVOs: KemikIligiOkuGiris/CevapDVO (4.1.18.a/b,
  s.182 — 5-field read input incl. bildirimNo, 7-field response with
  the aktifPasif form-state) and KemikIligiIslemDuzeltmeGiris/CevapDVO
  (4.1.19.a/b, s.183 — the Eski/Yeni SUT code correction pair).
- Two more contracts resolved and reviewed: kemik-iligi-oku and
  kemik-iligi-islem-duzeltme — reviewed methods now 22/25. Only
  kemik-iligi-tc-ile-sorgu, ekds×2, and the disabled KimlikDogrulama
  remain draft.
- Registry now: **63 DVOs**; dist regenerated.

Validation output: `pnpm test` → 182/182 passed (30 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 28 — feat/v03-kemik-iligi (2026-11-17)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: KemikIligi contract suite (4 checks) committed and
  verified failing (4/4 red) before the composites existed (`1b74ab0`).
- Four new reviewed DVOs: KemikIligiKabulDVO/CevapDVO (4.1.16.a/b,
  s.180) and KemikIligiIptalGiris/CevapDVO (4.1.17.a/b, s.181) — hastaTcNo
  flagged sensitive, `bildirimNo` Integer response identifier.
- Two more contracts resolved and reviewed: kemik-iligi-kabul and
  kemik-iligi-iptal — reviewed methods now 20/25.
- Registry now: **59 DVOs**; dist regenerated.

Validation output: `pnpm test` → 178/178 passed (29 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 27 — feat/v03-sevk (2026-11-16)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: sevk/update suite (5 checks) committed and verified
  failing (5/5 red) before the composites existed (`0a4397a`).
- Four new reviewed DVOs: SevkBildirGirisDVO (4.1.8.a, s.173 — yesil kart
  referral fields), SevkBildirSonucDVO (4.1.8.b), ProvizyonDegistirGiris/
  CevapDVO (4.1.10.a/b, s.174).
- Three more contracts resolved and reviewed: sevk-bildir,
  update-tedavi-tipi (zero-new-DVO reuse of TakipOkuGirisDVO/TakipDVO
  per 4.1.9), update-provizyon-tipi — reviewed methods now 18/25.
- A YAML colon-in-plain-scalar issue (length per guide: 4) caught by the
  validator before commit and fixed.

Validation output: `pnpm test` → 174/174 passed (28 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 26 — feat/v03-cikis-iptal (2026-11-16)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: cikis-iptal/oku suite (6 checks) committed and verified
  failing (6/6 red) before the composites existed (`3b0317d`).
- Seven new reviewed DVOs: HastaCikisIptalDVO (4.1.5, s.169-170 — reuses
  HastaCikisCevapDVO with the yeniHastaCikisTarihi correction field),
  HastaYatisOkuDVO/CevapDVO (4.1.6, s.170-171) with the saglikTesisiKodu
  spelling noted, BasvuruYatisBilgileriDVO (4.1.6.c — faturalanma
  durumu 0/1), BasvuruTakipOkuDVO/CevapDVO + BasvuruTakipDVO (4.1.7,
  s.171-172 — takipFaturaDurumu 0/1/2).
- Three more contracts resolved and reviewed: hasta-cikis-iptal,
  hasta-yatis-oku, basvuru-altindaki-takipleri-oku — reviewed methods
  now 14/25.
- §12.2 living proof: BasvuruAltindakiTakipleriOku (guide list, s.149)
  vs BasvuruTakipOku (method table, s.172) captured as
  documentationHeading vs operationName with the alias.
- Registry now: **51 DVOs**; dist regenerated.

Validation output: `pnpm test` → 169/169 passed (27 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 25 — feat/v03-cikis (2026-11-16)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: HastaCikis contract suite (4 checks) committed and
  verified failing (4/4 red) before the DVOs existed (`883e71a`).
- `HastaCikisDVO` (4.1.4.a, s.168) and `HastaCikisCevapDVO` (4.1.4.b,
  s.169) registered as reviewed; `hasta-cikis-kayit` contract resolved
  and promoted to `reviewed` (s.169) — the first expanded method beyond
  the original vertical slice.
- The G24 draft-entry expectations updated to reflect the resolution
  (14 draft + 1 reviewed within the expansion set).

Validation output: `pnpm test` → 163/163 passed (26 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 24 — feat/hasta-kabul-methods (2026-11-16)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: HastaKabul expansion suite (5 checks) committed and
  verified failing (5/5 red) before the methods existed (`1d07686`).
- Fifteen guide-listed HastaKabul methods registered as draft entries
  (method list verified on s.149): HastaCikisKayit/Iptal, HastaYatisOku,
  BasvuruAltindakiTakipleriOku, SevkBildir, UpdateTedaviTipi/
  UpdateProvizyonTipi, KemikIligi* (5), ekdsKisiDogrulamaSorgu,
  ekdsBelgeGerekenTakipSorgu, HastaKabulKimlikDogrulama.
- `HastaKabulKimlikDogrulama` sandbox-disabled with the devre-disi
  changelog citation (s.13, 04.03.2025); all new methods stay on null
  draft contracts until their tables are read.
- hasta-kabul service method list extended; reference-validation suite
  updated (25 methods; draft null contracts allowed per the amended
  §12.2).
- Registry now: **25 methods** across 3 services; dist regenerated.

Validation output: `pnpm test` → 159/159 passed (25 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 23 — feat/v03-nested-3 (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: MajistralEklenenIlac suite (3 checks) committed and
  verified failing (3/3 red) before the composite existed (`a8c05da`).
- `MajistralEklenenIlacDVO` registered (Tablo 4.2.1.f.1.2, s.223-224,
  3 fields: islemSiraNo / barkod String(14) / adet Decimal(4)) — the
  table also explains the String(14) barkod seen at the Ilac tail.
- MajistralIlacDVO `eklenenIlaclar` placeholder resolved to the registry
  entity.
- Registry now: **42 DVOs, 19 enums**; dist regenerated.

Validation output: `pnpm test` → 154/154 passed (24 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 22 — feat/v03-nested-2 (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: final nested suite (6 checks) committed and verified
  failing (6/6 red) before the composites existed (`7539d69`).
- Three new reviewed DVOs: `MajistralHamMaddeDVO` (4.2.1.f.1.1, s.201 —
  guide spelling MajistralHamMadde, 4 fields incl. the raw-material
  catalog reference 4.2.1.f.1.1.1), `GenBilgisiDVO` (4.2.1.j.2, s.231 —
  single-field genKodu record), `IslemDetayDVO` (4.3.1.f, s.242-243 —
  islemSiraNo(20)/islemTutari).
- New enum `ham-madde-birimi` (Gram/Miligram, s.201).
- TahlilBilgisiDVO enriched with the s.231 tail fields: tahlilTipi (HEM/
  IDR/KGAZ/OGTT catalog reference), birim, sagSol, ayniFarkliKesi (bound
  to the existing enum — this table uses the 1-5 codes), aciklama.
- MajistralIlacDVO gained the missed `eklenenIlaclar` field
  (MajistralEklenenIlacDVO, 4.2.1.f.1.2). Placeholders resolved:
  MajistralIlac.hamMaddeler, Tahlil.genBilgisi, FaturaCevapDetay.
  islemDetaylari.
- Registry now: **41 DVOs, 19 enums**; dist regenerated.

Remaining v0.3: MajistralEklenenIlacDVO (4.2.1.f.1.2), GenBilgisi visual
check, raw-material/tahlilTipi catalogs (v0.3 enums), devredilenKurum,
new HastaKabul methods, Mimosa audit, GitHub remote.

Validation output: `pnpm test` → 151/151 passed (23 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 21 — feat/v03-nested (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: nested composite suite (6 checks) committed and verified
  failing (6/6 red) before the files existed (`3b0f81c`).
- `MajistralIlacDVO` (4.2.1.f.1, s.199-200, 7 fields): preparatTuru and
  ambalajTuru enum bindings, the bolunmusTozTuru conditional
  (preparatTuru=3), ~30-code ambalajBoyutu noted as a v0.3 enum
  candidate, and the hamMaddeler nested reference
  (MajistralHammaddeDVO, 4.2.1.f.1.1).
- `TahlilSonucDVO` (4.2.1.j.1, s.228): the two-field lab result record
  (islemSiraNo + sonuc taking +/- or numeric values).
- New enums `preparat-turu` (8 codes) and `ambalaj-turu` (3 codes).
- IlacBilgisiDVO `majistralIlac` placeholder resolved to the registry
  entity.
- Registry now: **38 DVOs, 18 enums**; dist regenerated.

Deferred: MajistralHammaddeDVO (4.2.1.f.1.1), GenBilgisiDVO (4.2.1.j.2),
IslemDetayDVO (4.3.1.f), ambalajBoyutu enum, devredilenKurum enum, new
HastaKabul methods, Mimosa audit, GitHub remote.

Validation output: `pnpm test` → 145/145 passed (22 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 20 — feat/v03-ilac (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: IlacBilgisiDVO suite (4 checks) committed and verified
  failing (4/4 red) before the DVO existed (`bcc5880`).
- `IlacBilgisiDVO` registered with the verified core of the 26-page drug
  table (Tablo 4.2.1.f, s.198-199, 18 fields): `ilacTuru` enum binding
  (1 Barkodlu / 2 Majistral / 3 Radyofarmasotik), the barkod exception
  (majistral harici zorunlu), `adet` Decimal with the usage-unit note
  (Yardimci Servisleri ilac-ara), majistral/radyofarma `tutar`,
  `paketHaric`, ITS/batch/serial tracking fields, and the
  `majistralIlac` nested placeholder (MajistralIlacDVO, Tablo 4.2.1.f.1).
- New enum `ilac-turu` (3 codes, s.198).
- Honest extraction boundary: s.200-223 rows recorded as a v0.3
  continuation in the DVO sourceRefs notes; `MajistralIlacDVO` expansion
  deferred.
- Registry now: **36 DVOs, 16 enums**; dist regenerated.

Validation output: `pnpm test` → 139/139 passed (21 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 19 — feat/v03-entries-3 (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: entry composite suite part 3 (5 checks) committed and
  verified failing (5/5 red) before the composites existed (`7250e7a`).
- `DisBilgisiDVO` (4.2.1.e, s.193-194, 21 fields): the complete dental
  chart (8 cene fields incl. sut-diş variants + 4 anomali-diş flags),
  anomali E/H flag, and a table-divergent ayniFarkliKesi (values cut in
  extraction — noted).
- `MalzemeBilgisiDVO` (4.2.1.h, s.224-226, 23 fields): procurement chain
  (kodsuzMalzeme* price/name, malzemeTuru, paketHaric, katkiPayi, kdv,
  bayiNo(13) mandatory since 02.07.2018, ihale/ikNo fields mandatory for
  public institutions since 01.10.2014, donorId for allografts,
  birlikteYapilanIslem pair from the changelog).
- New enum `malzeme-turu` (3 codes, s.225).
- `TahlilBilgisiDVO` (4.2.1.j, s.227-228, 12 fields) with the genBilgisi
  nested placeholder (GenBilgisiDVO, Tablo 4.2.1.j.2) — v0.3 scope.
- Registry now: **35 DVOs, 15 enums**; dist regenerated.

Validation output: `pnpm test` → 135/135 passed (20 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 18 — feat/v03-entries-2 (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: entry composite suite part 2 (5 checks) committed and
  verified failing (5/5 red) before the composites existed (`7fea73b`).
- Four new reviewed DVOs from the guide tables:
  `KonsultasyonBilgisiDVO` (4.2.1.g, s.224, 8 fields),
  `MuayeneBilgisiDVO` (4.2.1.i, s.226-227, 8 fields),
  `HastaYatisBilgisiDVO` (4.2.1.o, s.234, 11 fields incl.
  refakatciGunSayisi and the yatis date pair), `KanBilgisiDVO`
  (4.2.1.s, s.234-235, ISBT bilesen/unite fields).
- The shared service-entry pattern (bransKodu/drTescilNo/sutKodu/
  hizmetSunucuRefNo/islemSiraNo null-on-input/ozelDurum/cokluOzelDurum)
  is now consistent across five entry composites.
- Registry now: **32 DVOs, 14 enums**; dist regenerated.

Deferred to Group 19: `IlacBilgisiDVO` (the 26-page drug table, s.198-223),
`DisBilgisiDVO` (dental chart, s.193-195), `TahlilBilgisiDVO` (s.227-228
boundary), `MalzemeBilgisiDVO` (s.224-226 boundary), devredilenKurum
enum, new HastaKabul methods, Mimosa audit, GitHub remote.

Validation output: `pnpm test` → 130/130 passed (19 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 17 — feat/v03-entries-1 (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: entry composite suite part 1 (5 checks) committed and
  verified failing (5/5 red) before the composites existed (`11af938`).
- `AmeliyatveGirisimBilgisiDVO` (4.2.1.c, s.190-192, 14 fields) and
  `DigerIslemBilgisiDVO` (4.2.1.d, s.192-193, 15 fields) registered —
  both `reviewed` with per-field page references; the null-on-input
  `islemSiraNo` pattern, the 530140/530150 drTescil exception, and the
  report-requiring `raporTakipNo` condition documented.
- New enums `ayni-farkli-kesi` (5 codes, s.191) and `euroscore` (4 risk
  codes, s.191).
- Guide divergence documented: `sagSol` uses 1/2/3 in Ameliyat table but
  R/L in DigerIslem table — fields modeled per-table with notes, no
  shared enum (kılavuz kendi içinde tutarsız).
- Registry now: **28 DVOs, 14 enums**; dist regenerated.

Deferred to Group 18: DisBilgisiDVO (4.2.1.e, s.193-195 dental chart
fields), IlacBilgisiDVO, KonsultasyonBilgisiDVO, MalzemeBilgisiDVO,
MuayeneBilgisiDVO, TahlilBilgisiDVO, TetkikveRadyolojiBilgisiDVO,
HastaYatisBilgisiDVO, KanBilgisiDVO.

Validation output: `pnpm test` → 125/125 passed (18 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 16 — feat/v03-composites (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: v0.3 composite suite (5 checks) committed and verified
  failing (5/5 red) before the composites existed (`f81ecac`).
- Three new reviewed DVOs: `KayitliIslemBilgisiDVO` (4.2.1.m, s.235 — the
  two-field pairing record hizmetSunucuRefNo/islemSiraNo),
  `OncekiIslemBilgisiDVO` (4.2.1.p, s.236), `FaturaCevapDetayDVO`
  (4.3.3.c, s.245-246, both pages cited; taburcuKodu bound to the
  taburcu-kodu enum; takipToplamTutar Double).
- Nested placeholder resolutions: HataliIslemBilgisiDVO.oncekiIslemBilgisi
  → OncekiIslemBilgisiDVO entity; HizmetKayitCevapDVO.islemBilgileri →
  KayitliIslemBilgisiDVO; FaturaOkuCevapDVO.faturaDetaylari →
  FaturaCevapDetayDVO.
- Registry now: **26 DVOs, 12 enums**; dist regenerated.

Remaining v0.3 backlog: IslemDetayDVO (4.3.1.f), the entry composites
(4.2.1.c-j, s.190-235), devredilenKurum enum, new HastaKabul methods,
Mimosa audit, GitHub remote decision.

Validation output: `pnpm test` → 120/120 passed (17 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 15 — feat/v02-composites-3 (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: fatura composite suite (5 checks) committed and verified
  failing before the data landed (`5383cf6`).
- `HataliIslemBilgisiDVO` registered (Tablo 4.2.1.n, s.235-236, both
  pages cited): hataKodu/hataMesaji/hizmetSunucuRefNo + oncekiIslemBilgisi
  nested placeholder (4.2.1.p).
- New enum `taburcu-kodu` (13 discharge codes, s.241-242).
- Invoice `HizmetDetayDVO` moved to the fatura domain per guide Tablo
  4.3.1.c (aciklama/protokolNo/taburcuKodu/takipNo); the PRD-era
  service-line variant removed with a PRD §13.3 amendment marker. The
  draft-only `dvos: 20 → 23` journey documented in the manifest.
- Registry now: **23 DVOs, 12 enums**; dist regenerated.

Validation output: `pnpm test` → 115/115 passed (16 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 14 — feat/v02-composites-2 (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: composite-2 suite (4 checks) committed and verified
  failing (4/4 red) before the files existed (`4272d35`).
- New enum `odeme-sorgu-durum` (8 codes 0-6 + X, s.238).
- `HizmetDVO` composite registered from Tablo 4.2.2.c (s.237-238): all
  categorized service arrays (ameliyat/diger/dis/ilac/konsultasyon/
  malzeme/muayene/tahlil/tanilar/tetkik/hastaYatis/kan), takipNo,
  odemeSorguDurum (enumRef), triajBeyani — both pages cited.
- HizmetOkuCevapDVO `hizmetler` placeholder resolved to the registry
  entity.
- Registry now: **22 DVOs, 11 enums**; dist regenerated.

Deferred to v0.3: FaturaCevapDetayDVO (4.3.3.c), Kayitli/HataliIslem
(4.2.1.m/n), invoice HizmetDetayDVO (4.3.1.c), devredilenKurum enum,
new HastaKabul methods, Mimosa audit, GitHub remote.

Validation output: `pnpm test` → 110/110 passed (15 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 13 — feat/v02-composites (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: composite suite (4 checks) committed and verified failing
  (4/4 red) before TaniBilgisiDVO existed (`ae71f3f`).
- `TaniBilgisiDVO` registered from Tablo 4.2.1.k (s.232) — the diagnosis
  entry composite: `islemSiraNo` (null-on-input pattern), `birincilTani`
  E/H, `hizmetSunucuRefNo` String(20) pairing key, `taniKodu` ICD-10
  String(10), `taniTipi`, `ozelDurum`/`cokluOzelDurum` (OzelDurumVO refs).
- New enum `tani-tipi` (1 On tani / 2 Kesin tani / 3 Ayirici tani, s.232).
- HizmetKayitGirisDVO `tanilar` now cites the composite (Tablo 4.2.1.k);
  example diagnosis entries guide-shaped.
- First nested composite resolved; remaining placeholders (HizmetDVO
  4.2.2.c, FaturaCevapDetayDVO 4.3.3.c, Kayitli/HataliIslemBilgisiDVO
  4.2.1.m/n, invoice HizmetDetayDVO 4.3.1.c) stay cited-but-deferred —
  their tables span page boundaries in the text extraction.
- Registry now: **21 DVOs, 10 enums**; dist regenerated.

Validation output: `pnpm test` → 106/106 passed (14 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 12 — feat/v02-catalog (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: catalog suite (5 checks) committed and verified failing
  (5/5 red) before the corrections landed (`79f69d7`).
- **Self-correction**: the codes 33/34/35/99 added to `sonuc-kodu` in
  Group 9 were EKDS verification-reason codes (s.167-168), not result
  codes — sonuc-kodu now carries only the verified `0000`, with a note
  that the guide ships no global result-code catalog.
- New enum `ekds-yontem-gerekce` (13 codes, s.167-168): pin/fotograf/
  fiziksel doğrulama gerekçeleri; `ekdsYontemGerekce` field added to
  ProvizyonGirisDVO and TakipDVO (changelog s.13 + s.167).
- New enum `istisnai-hal` (9 codes, s.157-158) with a column-flow note;
  devredilenKurum stays deferred until a visual pass of p.155-158.
- Registry now: 20 DVOs, **9 enums**, 13 rules; dist regenerated.

Validation output: `pnpm test` → 102/102 passed (13 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 11 — feat/v02-contracts (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: contract resolution suite (6 checks) committed and
  verified failing (6/6 red) before the new DVOs existed (`9c5160f`).
- Eight new DVOs, all `reviewed` with page references (`11a29b2`):
  HizmetOkuGiris/CevapDVO (4.2.2, s.236-238), HizmetIptalGiris/CevapDVO
  (4.2.3, s.239), FaturaOkuGiris/CevapDVO (4.3.3, s.244-245),
  FaturaIptalGiris/CevapDVO (4.3.2, s.243-244).
- **Every method contract now resolves**: hizmet-kaydi-oku/iptal and
  fatura-oku/iptal/fatura-tutar-oku are `reviewed`; fatura-tutar-oku
  reuses FaturaGirisDVO/FaturaCevapDVO per 4.3.4 (s.246). The draft-only
  null-contract allowance is no longer used anywhere.
- Mutually-exclusive read filters documented
  (`islemSiraNumaralari` vs `hizmetSunucuRefNolari`, s.237); fatura-kayit
  gains the `FaturaBilgisiKaydet` alias evidence (s.239).
- `tools/extract` workspace shipped (PRD §25.4): README workflow +
  `guide-page-map.md` documenting every discovered table location
  (s.149, 154-159, 165-168, 189-190, 236-246, 240-245).
- Nested composites (HizmetDVO, FaturaCevapDetayDVO) modeled as
  placeholders with page citations — v0.3 scope.

Deferred to v0.3: nested composite expansion (Tablo 4.2.1.c-l, 4.3.1.c-e,
4.3.3.c); complete sonucKodu catalog; istisnaiHal/devredilenKurum enums
(visual pass needed for column mapping); new HastaKabul methods; UTS
kesinleştirme; Mimosa full security audit re-run.

Validation output: `pnpm test` → 97/97 passed (12 suites); `tsc
--noEmit` → clean; `pnpm validate` → OK; `pnpm check` → OK;
`pnpm format:check` → OK.

Remaining TODOs: none for this group.

### Group 10 — feat/v02-enrichment (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: v0.2 enrichment suite (10 checks) committed and verified
  failing (10/10 red) before any guide-aligned data existed (`04eabb8`).
- Three new guide-derived DVOs: `TakipSilGirisDVO` / `TakipSilCevapDVO`
  (Tablo 4.1.3.a/b, s.168) and `TakipOkuGirisDVO` (Tablo 4.1.2.a,
  s.164-165) — `hasta-kabul-oku` and `hasta-kabul-iptal` contracts now
  resolve and both methods are `reviewed` (`fd85073`).
- Two new value-set enums: `sigortali-turu` (1-4, s.154) and `tedavi-tipi`
  (0-22 without 3, s.158-159) — ProvizyonGirisDVO `sigortaliTuru`/
  `tedaviTipi` bound via `enumRef`.
- HizmetKayit DVOs aligned with Tablo 4.2.1.a/b (`5ee5810`):
  HizmetKayitGirisDVO carries the guide field set (`tanilar` replaces the
  PRD's `taniBilgileri`; hastaBasvuruNo optional per s.189; categorized
  service arrays; triajBeyani S/K/Y; hastaYatisBilgileri for inpatient
  takips); HizmetKayitCevapDVO follows Tablo 4.2.1.b (`islemBilgileri`,
  `hataliKayitlar`). Rules updated (`required-hizmet-kayit-giris-fields`
  reviewed; new `conditional-tani-per-takip`). PRD §13.4 amended with a
  Group 10 marker; example request guide-aligned.
- Registry now: 3 services, 10 methods, **12 DVOs**, **7 enums**, 13
  rules, 4 workflows, 6 scenarios; dist regenerated.

Deferred to Group 11: remaining oku/iptal contract tables (hizmet-kaydi
4.2.2/4.2.3, fatura 4.3.2-4.3.4); sonucKodu catalog completion; istisnai
hal and devredilen kurum enum extraction; new HastaKabul methods
(ekds*, SevkBildir, HastaCikis*, KemikIligi*); tools/extract scratch
workspace (PRD §25.4).

Validation output: `pnpm test` → 91/91 passed; `tsc --noEmit` → clean;
`pnpm validate` → OK; `pnpm check` → OK; `pnpm format:check` → OK.

Remaining TODOs: none for this group. Next: Group 11 — remaining oku/iptal
contracts and the sonucKodu catalog.

### Group 9 — feat/guide-verification (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- The official guide is publicly downloadable without login: fetched
  directly from `medula.sgk.gov.tr` (edition stamp 19/10/2026, version
  line 3.1.1, 354 pages, sha256 `87489834…` recorded in
  `guide-versions.yml`; PDF kept in gitignored `local-guide/`, never
  vendored — PRD §16.3).
- TDD red first: verification contract suite (9 checks) committed and
  verified failing (8/9 red) before any registry correction (`079ef7a`).
- Guide corrections applied (see `sources/extraction-notes.md` for the
  full list): provizyonTipi → 16 codes; takipTipi → 11 codes (the Y/B
  yeni/bagli model was wrong — linked takips go through `takipNo`);
  takipDurumu → 0/1 (A/I/K was wrong); tedaviTuru → A/Y/G (1/2 was
  wrong, detailed profile is the separate `tedaviTipi` 0-22 field);
  bransKodu → String(4); ktsHbysKodu required; muvafakatVar → E/H
  string; trafikKazasiOdemeYuzdesi + ilaveUcret required;
  faturaRefNo → String(20); six new guide fields added to
  ProvizyonGirisDVO; doktorTescilNo marked absent from the guide
  (`deprecatedIn: 0.2.0`).
- Promoted to `reviewed` with page references: the five enums,
  ProvizyonGirisDVO, TakipDVO, FaturaGirisDVO, and the three core kayit
  methods (method list verified on guide page 149). oku/iptal methods
  stay `draft` until their TakipSil* contracts resolve.
- Scenarios and examples updated to the verified codes; dist outputs
  regenerated.

Deferred to Group 10 (v0.2): TakipSil* DVOs and full oku/iptal contract
resolution; sonucKodu error-code catalog completion; enum extraction for
sigortaliTuru/devredilenKurum/tedaviTipi/istisnaiHal; PRD §13.4 revision
(taniBilgileri→tanilar naming, doktorTescilNo removal); new HastaKabul
methods (ekdsKisiDogrulamaSorgu, ekdsBelgeGerekenTakipSorgu, SevkBildir,
HastaCikis*, KemikIligi*).

Validation output: `pnpm test` → 81/81 passed; `tsc --noEmit` → clean;
`pnpm validate` → OK; `pnpm check` → OK; `pnpm format:check` → OK.

Remaining TODOs: none for this group. Next: Group 10 — v0.2 enrichment
(PRD §25 items 1-4).

## [0.1.0] — 2026-11-15

First public-ready draft (PRD Milestone 6): canonical registry (3
services, 10 methods, 9 DVOs, 5 enums, 12 rules in 5 files, 4 workflows,
6 scenarios), ten JSON Schemas, real validate/generate/check tooling,
committed generated outputs guarded by checksums, full CI, synthetic-data
guards, and the hand-written documentation set. A future
`claimbridge-sandbox` can consume `dist/claimbridge-medula-spec.json` as
its contract (PRD §30). Delivered as nine TDD work groups (see entries
below).

### Group 8 — docs/readme (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local
`--no-ff` merge to `main` (PRD §28 step 6 fallback).

- TDD red first: documentation contract suite (3 checks — PRD §22.2-22.7
  document set, §22.1 README coverage, 0.1.0 release record) committed
  and verified failing before any content existed (`2d170ff`).
- Hand-written documentation set: `00-overview` (domain context, why
  spec-first, provenance), `01-domain-model` (the nine entities),
  `02-versioning` (SemVer, guide versions, review status, diff
  workflow), `03-workflows` (state effects, generated identifiers),
  `04-sandbox-contract` (consumption contract, sandbox-code isolation,
  known v0.1 gaps), `05-code-generation` (future targets).
- README rewritten to cover all ten PRD §22.1 requirements: architecture
  diagram, layout, quick start, validate/generate/check how-to,
  downstream consumption, documentation map, disclaimer summary, source
  policy, license.
- CHANGELOG gains the `0.1.0` release section; SPEC_VERSION stays
  `0.1.0`.

Validation output: `pnpm test` → 72/72 passed; `tsc --noEmit` → clean;
full PRD §29 checklist green.

Remaining TODOs: none — v0.1 scope complete.

### Group 7 — ci/pipeline (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local `--no-ff`
merge to `main` (PRD §28 step 6 fallback).

- TDD red first: CI contract suite (2 checks — PRD §21 step order and
  format:check pass) committed and verified failing before the pipeline
  existed (`56e0b4c`).
- Prettier scope decision (`4c298ec`): `.prettierignore` excludes generated
  outputs (they are byte-compared by `check` — prettier must never touch
  them), hand-authored prose (`*.md`), diagram sources (`*.mmd`), and the
  lockfile. Formatting applied across tooling, tests, schemas, registry
  manifests, and fixtures; `pnpm check` verified registry semantics stayed
  byte-identical through the reformat.
- Full CI (`fcb20a3`): install → format:check → validate → test → check on
  push/PR per PRD §21. pnpm version comes from `packageManager`
  (11.1.1) instead of the PRD's pinned `version: 9` input.

Validation output (full PRD §29 checklist green): `pnpm install
--frozen-lockfile` ✓, `pnpm format:check` ✓, `pnpm validate` ✓, `pnpm test`
→ 69/69 ✓, `pnpm generate` ✓, `pnpm check` ✓, `tsc --noEmit` clean.

Remaining TODOs: none for this group. Next: Group 8 — `docs/readme`
(final public-ready polish: README refresh, CHANGELOG 0.1.0 entry).

### Group 6 — feat/generators (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local `--no-ff`
merge to `main` (PRD §28 step 6 fallback).

- TDD red first: generation suite (8 checks) committed and verified failing
  (generator modules absent) before any generator code existed (`60a15cf`).
- Generators (`9cd9d9b`): `generateDist` (PRD §18.1 bundle + minified +
  manifest with counts and sha256 checksums), `generateDocs` (five §18.2
  documents with the do-not-edit header), `generateMermaid` (three §18.3
  diagrams: ER model, core claim flow, service map).
- Real `check` command: validates, regenerates in memory with the committed
  `generatedAt`, compares bundle/minified/manifest/docs/diagrams
  byte-for-byte, exits non-zero with a STALE list (§19.3).
- Generated outputs committed per PRD §18.4 (`eed32df`); stale `.gitkeep`
  markers removed.

Decisions:
- Bundle is byte-deterministic for a pinned `generatedAt` (collections
  sorted by id, rules falling back to file name); `check` pins the
  committed manifest timestamp — this is what makes byte comparison sound.
- Mermaid entity ids are sanitized to `[A-Za-z0-9_]`; enum ids appear as
  `provizyon_tipi` style in diagrams.
- `tools/README.md` command table updated to reflect live commands.

Validation output: `pnpm test` → 67/67 passed (incl. generate→check happy
path and stale-detection negative test); `tsc --noEmit` → clean;
`pnpm generate` → OK (3/10/9/5/5/4/6); `pnpm check` → OK; `pnpm validate`
→ OK.

Remaining TODOs: none for this group. Next: Group 7 — `ci/pipeline` (full
CI: format:check, validate, test, check).

### Group 5 — feat/tools (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local `--no-ff`
merge to `main` (PRD §28 step 6 fallback).

- TDD red first: tooling suite (10 checks) committed and verified failing
  (module imports absent) before any tool code existed (`4283549`).
- Four modules + CLI (`10f2a9c`): `loadRegistry`, `validateSchemas` (PRD
  §20.1), `validateReferences` (PRD §20.2), `checkSyntheticExamples`
  (PRD §20.5), and the `validate` command replacing the Group 0 stub.
- `pnpm validate` now runs the real PRD §19.1 pipeline: 42 registry files
  → schemas → references → synthetic examples, exit 1 on any issue.
- Negative tests inject breakage into a loaded registry (missing service,
  null contract on a reviewed method, unresolved enumRef) and temp
  fixtures (real-looking identity value, non-placeholder credential);
  nothing invalid is committed.
- `tools/README.md` documents module responsibilities and the
  sandbox-design self-registration rule.

Decisions:
- Sandbox-design sources are self-registered through the reserved
  `sandbox-design-` id prefix (`sourceType: sandbox-design`); all other
  source ids must resolve against `official-sources.yml` /
  `guide-versions.yml` — avoids inventing a new manifest file.
- The validate CLI reports per-stage issues with `process.exitCode` and a
  final `validate: OK` line consumed by the CLI exit test.

Validation output: `pnpm test` → 59/59 passed; `tsc --noEmit` → clean;
`pnpm validate` → OK (42 files, schemas/references/synthetic-examples all
green).

Remaining TODOs: none for this group. Next: Group 6 — `feat/generators`
(dist bundle, manifest with checksums, docs, mermaid, check command).

### Group 4 — feat/flows (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local `--no-ff`
merge to `main` (PRD §28 step 6 fallback).

- TDD red first: flows suite (11 checks) committed and verified failing
  (5/11 red) before workflows, scenarios, or examples existed (`1b9b4e0`).
- Four workflows (`ef4d204`): `core-claim-flow` copies PRD §14 verbatim
  (three chained steps, exact requires/creates/updates/next); three
  single-step sub-flows isolate each stage for sandbox reuse.
- Six scenarios per PRD §15 (`5e4b6fa`): happy-path, invalid-takip-no
  (`SANDBOX_1001`), missing-required-field (`SANDBOX_VALIDATION_ERROR` +
  `missingFieldPath` in stateChanges), invoice-without-service
  (`SANDBOX_2001`), duplicate-invoice (`SANDBOX_3001`), service-timeout
  (`SANDBOX_TIMEOUT`, `deterministic: false`, `latencyMs: 5000`).
- Six synthetic examples (`b99de9f`): request/response pairs for the three
  domains using `SYNTHETIC_*` placeholders per PRD §17.2.
- Suite enforces: step graph integrity (next resolution + exactly one entry
  step), scenario→method resolution, `defaultScenario` resolution, sandbox
  code isolation (any `SANDBOX_*` result must be absent from the official
  sonuc-kodu enum; non-sandbox codes must be present), and an example
  identity guard (no 11-digit identity values).

Decisions:
- Scenario model stays per-method (PRD §12.8); full-flow orchestration is
  documented via the core-claim-flow workflow and a `note` in happy-path
  stateChanges rather than inventing a multi-method scenario shape.
- Duplicate-invoice sandbox code set to `SANDBOX_3001` (PRD §15.5 leaves
  the exact code open) — noted as pending the sandbox-code naming
  normalization tracked in research gap #5.

Validation output: `pnpm test` → 49/49 passed (4 smoke + 13 schema +
11 reference + 10 registry-data + 11 flows); `tsc --noEmit` → clean.

Remaining TODOs: none for this group. Next: Group 5 — `feat/tools`
(registry loader, schema/reference/synthetic validators, validate CLI).

### Group 3 — feat/registry-data (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local `--no-ff`
merge to `main` (PRD §28 step 6 fallback).

- TDD red first: registry-data suite (10 checks) committed and verified
  failing (5/10 red) before any DVO/enum/rule file existed (`90760cd`).
- Nine DVO files per PRD §13.3 (`ba5e438`): six contract DVOs carry the
  §13.4 minimum field sets; three shared DVOs model a minimal vertical-slice
  field set with verification notes.
- Five enum files per PRD §11 (`b322e42`): sonuc-kodu documents only the
  extracted success code `0000`; pattern-based values marked
  `confidence: inferred` pending guide verification.
- Five rule files with twelve draft rules (`6d12ce9`): required-field (3),
  conditional-required-field (2), state-transition (3), invoice-rule (2),
  cancellation-rule (2).
- Suite enforces the amended PRD §12.4 enumRef contract both ways
  (enum-typed fields must resolve; non-enum fields must stay null) and
  resolves rule `appliesTo` into registered services, methods, DVOs, and
  fields.

Decisions:
- Sensitive fields (`hastaTCKimlikNo`, `hastaTelefon`, `hastaAdres`) are
  flagged `sensitive: true` + `syntheticOnlyRecommended: true`.
- The foreign-patient identity case is recorded as a conditional note on
  `hastaTCKimlikNo` and stays deferred to v0.2 (research gap #7).
- Sandbox-design rules carry `sourceType: sandbox-design`,
  `confidence: unknown` — they encode sandbox contracts, not official
  behavior.
- One test-expectation fix during green (rule file paths include the
  directory prefix); no registry data changes were needed.

Validation output: `pnpm test` → 38/38 passed (4 smoke + 13 schema +
11 reference + 10 registry-data); `tsc --noEmit` → clean.

Remaining TODOs: none for this group. Next: Group 4 — `feat/flows`
(4 workflows + 6 scenarios + synthetic examples).

### Group 2 — feat/registry-core (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local `--no-ff`
merge to `main` (PRD §28 step 6 fallback).

- TDD red first: reference-validation suite (11 checks) committed and
  verified failing before any registry data existed (`a89f647`).
- Source manifests (PRD §16): `official-sources` (guide entry),
  `guide-versions`, `wsdl-manifest` (6 production/test ids), extraction
  notes with the provenance policy (`fec37d2`).
- Three service registry files per PRD §13.1/§23.1 (`954c0cd`).
- Ten method registry files per PRD §13.2 (`6010bae`):
  - core `kayit` methods carry resolved contracts into the nine planned
    DVO ids (DVO files arrive in Group 3),
  - read/cancel/amount operations keep null contracts with `draft` status
    (amended PRD §12.2) and `confidence: inferred` names pending guide/WSDL
    verification,
  - all methods share the `sonucKodu`/`0000`/`sonucMesaji` success pattern.
- Reference suite covers: file counts, per-file schema validation,
  method↔service id resolution both ways, `medula.hastane.<slug>` id
  convention, WSDL manifest resolution with environment checks.

Decisions:
- `sourceRefs` entries are full SourceReference objects (PRD §12.9), not
  the bare-id shorthand shown in PRD §23.1 — the schema is authoritative.
- Six stale `.gitkeep` markers removed from populated directories.

Validation output: `pnpm test` → 28/28 passed (4 smoke + 13 schema +
11 reference); `tsc --noEmit` → clean.

Remaining TODOs: none for this group. Next: Group 3 — `feat/registry-data`
(9 DVOs, 5 enums, 5 rule files).

### Group 1 — feat/schemas (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local `--no-ff`
merge to `main` (PRD §28 step 6 fallback).

- TDD red first: schema-validation suite + 12 fixtures (5 valid, 7 invalid)
  committed and verified failing before any schema existed (`301d0db`).
- 10 JSON Schemas (Draft 2020-12) per PRD §11: common shared defs, service,
  method, dvo, field, enum, rule, workflow, scenario, standalone
  source-reference (`3f9e1ba`).
- Schema design decisions:
  - Cross-file refs resolve through `$id` base
    (`https://claimbridge.dev/schemas/...`); AJV loads every schema file.
  - Method `contract` is required but its members are nullable — a `null`
    contract is draft-only (amended PRD §12.2); full resolution checks are
    Group 5 reference validation.
  - Field `enumRef` (amended PRD §12.4): string|null; enum-typed fields point
    at registry enum ids.
  - Rule files aggregate multiple rules under a top-level `rules` array;
    PRD §12.6 defines the single-rule object (kept as `$defs.rule`).
  - `ConditionalRule` minimal shape introduced: `{ condition, note? }` — PRD
    never defined it; flagged as decision for later groups.
  - Dates use an ISO pattern; no `format` keywords (ajv-formats wiring
    deferred to Group 5).
- Suite details: AJV 2020 with `allErrors` + `allowUnionTypes` (the
  intentional `length: integer|string|null` union); 4 reference-invalid
  fixtures are asserted schema-valid — reference failures belong to Group 5.

Validation output: `pnpm test` → 17/17 passed (4 smoke + 13 schema);
`tsc --noEmit` → clean; `pnpm validate` → OK (stub).

Remaining TODOs: none for this group. Next: Group 2 — `feat/registry-core`.

### Group 0 — chore/bootstrap (2026-11-15)

Local group: no remote yet, so the PR step is replaced by a local `--no-ff`
merge to `main` (PRD §28 step 6 fallback).

- `git init` on `main`; amended PRD committed as the root commit (`076769b`).
- PRD §11 directory skeleton with 19 `.gitkeep` markers (sources, schemas,
  registry/*, examples/*, docs/generated, diagrams/generated, dist).
- Toolchain: pnpm 11.1.1 (pinned in `packageManager`), Node >=22 engines,
  TypeScript 5.9 (NodeNext, strict), vitest 3.2, tsx, ajv/ajv-formats + yaml
  (ready for Group 5), prettier.
- CLI stub: `pnpm validate` exits 0 (real checks arrive in Group 5);
  `pnpm generate` / `pnpm check` fail fast as not-implemented (Group 6).
- Smoke tests (4): SPEC_VERSION is semver and in sync with package.json,
  required scripts exist, generated outputs are not gitignored (PRD §18.4).
- CI skeleton: install → validate → test (format:check and check arrive in
  Group 7).
- LICENSE: MIT. README and DISCLAIMER initial versions.
- Decisions:
  - pnpm 11 reads build approvals from `pnpm-workspace.yaml`
    (`allowBuilds: esbuild: true`) — the `package.json` `pnpm` field is
    legacy and ignored by pnpm 11.
  - `.gitattributes` forces LF on all text files so Windows checkouts and
    CI see identical bytes (needed for `format:check` later).

Validation output: `pnpm test` → 4/4 passed; `pnpm validate` → OK (spec
0.1.0); `tsc --noEmit` → clean; `pnpm install` → clean with frozen lockfile.

Remaining TODOs: none for this group. Next: Group 1 — `feat/schemas`.
