<!-- This file is generated. Do not edit manually. -->

# Scenarios

## The same claim flow is invoiced twice (`duplicate-invoice`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.fatura-kayit.fatura-kayit` |
| Expected sonucKodu | `SANDBOX_3001` |
| Expected sonucMesaji | Bu basvuru icin fatura zaten olusturulmus. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | sandbox-design-v0.1 |

## Happy path across the full core claim flow (`happy-path`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.hasta-kabul.hasta-kabul` |
| Expected sonucKodu | `0000` |
| Expected sonucMesaji | Islem basari ile tamamlandi. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | sandbox-design-v0.1 |

## Service registration against a non-existing tracking number (`invalid-takip-no`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.hizmet-kayit.hizmet-kayit` |
| Expected sonucKodu | `SANDBOX_1001` |
| Expected sonucMesaji | Takip bulunamadi. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | sandbox-design-v0.1 |

## Invoice registration before any service record exists (`invoice-without-service`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.fatura-kayit.fatura-kayit` |
| Expected sonucKodu | `SANDBOX_2001` |
| Expected sonucMesaji | Kayitli hizmet bulunamadi. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | sandbox-design-v0.1 |

## Admission request missing a required field (`missing-required-field`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.hasta-kabul.hasta-kabul` |
| Expected sonucKodu | `SANDBOX_VALIDATION_ERROR` |
| Expected sonucMesaji | Zorunlu alan eksik - hastaTCKimlikNo. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | sandbox-design-v0.1 |

## An under-18 provision succeeds with a mandatory warning (9000) (`provizyon-under18-warning`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.hasta-kabul.hasta-kabul` |
| Expected sonucKodu | `9000` |
| Expected sonucMesaji | Provizyon sorgulamasını yaptığınız çocuğun ana yada babasına ait TC kimlik numarası adı, soyadı, ve ikametgah adresi bilgileri ile GSS tescili için mahalinizdeki SGK İl/Merkez Müdürlüğüne başvurması için yönlendiriniz! |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | medula-hastane-guide-3-1-1-2026-10-19, sandbox-design-v0.1 |

## Simulated service latency and timeout (`service-timeout`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.hasta-kabul.hasta-kabul` |
| Expected sonucKodu | `SANDBOX_TIMEOUT` |
| Expected sonucMesaji | Servis zaman asimi simule edildi. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | sandbox-design-v0.1 |

## A dental commitment with a SUT code outside annex 7 is rejected (`taahhut-dis-annex7-restriction`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.taahhut.dis-taahhut-kaydet` |
| Expected sonucKodu | `SANDBOX_4001` |
| Expected sonucMesaji | Taahhut girişi yalnızca SUT ek-7 protez kodları ile yapılabilir. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | medula-hastane-guide-3-1-1-2026-10-19, sandbox-design-v0.1 |

## A tracking search window longer than one month is rejected (`takip-ara-window-limit`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.yardimci-islemler.takip-ara` |
| Expected sonucKodu | `SANDBOX_4002` |
| Expected sonucMesaji | Arama araligi bir aydan fazla olamaz. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | medula-hastane-guide-3-1-1-2026-10-19, sandbox-design-v0.1 |

## A takip holding an unconfirmed unit-tracked material is invoiced (`uts-kesinlestirme-before-invoice`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.fatura-kayit.fatura-kayit` |
| Expected sonucKodu | `0963` |
| Expected sonucMesaji | SYNTHETIC_TAKIPNO_000001 nolu takip içinde SYNTHETIC_MALZEME_REF_000001 hizmet sunucu referans nolu malzeme için kesinleştirme yapılmamıştır. Faturalamadan önce utsKullanimKesinlestirme servisi ile bildirim yapmanız gerekmektedir. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | medula-hastane-guide-3-1-1-2026-10-19, sandbox-design-v0.1 |

## A material is confirmed with data that differ from its ÜTS notification (`uts-kesinlestirme-bildirim-mismatch`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.fatura-kayit.uts-kullanim-kesinlestirme` |
| Expected sonucKodu | `0964` |
| Expected sonucMesaji | Göndermiş olduğunuz SYNTHETIC_KULLANIM_BILDIRIM_000001 kullanım bildirim ID'li malzeme daha önce ÜTS'ye farklı veriler ile bildirimi yapıldığından önce utsKullanimKesinlestirmeIptal servisi ile bildirim iptal edilmelidir. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | medula-hastane-guide-3-1-1-2026-10-19, sandbox-design-v0.1 |

## A usage notification that was also sent with another service line is cancelled (`uts-kesinlestirme-iptal-conflict`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.fatura-kayit.uts-kullanim-kesinlestirme-iptal` |
| Expected sonucKodu | `0966` |
| Expected sonucMesaji | Göndermiş olduğunuz kullanım bildirimi, hizmet sunucu referans numarası SYNTHETIC_MALZEME_REF_000002 olan işlem ile beraber gönderilmiştir. Önce bu işlemi silmelisiniz. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | medula-hastane-guide-3-1-1-2026-10-19, sandbox-design-v0.1 |

## A unit-tracked material is registered without its usage notification number (`uts-kullanim-bildirim-id-required`)

| Field | Value |
| --- | --- |
| Method | `medula.hastane.hizmet-kayit.hizmet-kayit` |
| Expected sonucKodu | `0965` |
| Expected sonucMesaji | 2 Temmuz 2018'den sonra satın alınan tekil takipli malzemeler için Kullanım Bildirim ID bilgisi gönderilmesi zorunludur. |
| Deterministic |  |
| HTTP status |  |
| Latency (ms) |  |
| Status | draft |
| Source refs | medula-hastane-guide-3-1-1-2026-10-19, sandbox-design-v0.1 |

