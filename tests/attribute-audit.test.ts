import { describe, expect, it } from "vitest";
import {
  columnOrderOf,
  diffAttributes,
  diffField,
  parseAttributeRow,
  SECTION,
  segmentTables,
  tableAttributes,
} from "../tools/extract/lib/table-rows.mjs";

// Every row and header text below is copied from guide edition 3.1.1
// (pages 159-337); descriptions are cut where they wrap.
describe("guide table row parser (Group 66)", () => {
  it("reads a required-first input row", () => {
    expect(
      parseAttributeRow(
        "faturaTarihi Fatura Tarihi String 10 Evet Tarih “dd.mm.yyyy” formatında.",
      ),
    ).toEqual({
      name: "faturaTarihi",
      type: "String",
      family: "string",
      length: 10,
      required: true,
    });
  });

  it("leaves the length undefined when the guide prints none", () => {
    expect(
      parseAttributeRow(
        "ktsHbysKodu KTS HBYS Kodu String Evet Yazılım firması KTS kodu",
      ),
    ).toEqual({
      name: "ktsHbysKodu",
      type: "String",
      family: "string",
      length: undefined,
      required: true,
    });
  });

  it("reads N/A and NA as an explicit no-length", () => {
    expect(
      parseAttributeRow(
        "hastaBasvuruNo Hastanın Başvuru String N/A Evet Sağlık tesisi tarafından hastaya verilmiş olan başvuru",
      ),
    ).toMatchObject({ name: "hastaBasvuruNo", length: null, required: true });
    expect(
      parseAttributeRow(
        "ilkRaporTakipNo İlk Rapor takip no Long NA Hayır Devamı olarak verilen raporun medula sistemin",
      ),
    ).toEqual({
      name: "ilkRaporTakipNo",
      type: "Long",
      family: "integer",
      length: null,
      required: false,
    });
    // Tablo 4.3.1.b: an output table, no required column.
    expect(
      parseAttributeRow(
        "hataliKayitlar Hatalı kayıtlar array FaturaHataDVO[ ] NA Faturanın hatalı olan kayıtlarının döndürüldüğü nesne",
        "none",
      ),
    ).toEqual({
      name: "hataliKayitlar",
      type: "array",
      family: "array",
      itemType: "FaturaHataDVO",
      length: null,
      required: undefined,
    });
  });

  it("reads the guide's other integer and decimal prints", () => {
    expect(
      parseAttributeRow(
        "yesilKartSevkEdenTesisKodu Yeşil kartlı hasta sevk int Hayır Yeşil kartlı hasta sevklerinde , özel ve üniversite",
      ),
    ).toEqual({
      name: "yesilKartSevkEdenTesisKodu",
      type: "int",
      family: "integer",
      length: undefined,
      required: false,
    });
    // The guide's own spelling slip ("İntager", Tablo 4.1.2.a).
    expect(
      parseAttributeRow(
        "yeniTedaviTipi Yeni tedavi tipi İntager Hayır Tedavi tipini değiştirmek için ilgili metot çağırıldığında kullanılır.",
      ),
    ).toMatchObject({
      name: "yeniTedaviTipi",
      family: "integer",
      required: false,
    });
    expect(
      parseAttributeRow(
        "ilaveUcret İlave Ücret Double Evet Hastadan alınan ilave fark ücreti",
      ),
    ).toMatchObject({ name: "ilaveUcret", family: "decimal", required: true });
  });

  it("reads composite columns split across tokens", () => {
    // Tablo 4.1.2.b: an output table, no required column.
    expect(
      parseAttributeRow(
        "HastaBilgileri Hastanın GSS sisteminde HastaBilgileriDVO N/A Bkz. Tablo 4.1.1.c",
        "none",
      ),
    ).toEqual({
      name: "HastaBilgileri",
      type: "HastaBilgileriDVO",
      family: "object",
      length: null,
      required: undefined,
    });
    expect(
      parseAttributeRow(
        "disBilgileri Diş Bilgileri array DisBilgisiDVO[ ] N/A Hayır Bkz. Tablo 4.2.1.e",
      ),
    ).toEqual({
      name: "disBilgileri",
      type: "array",
      family: "array",
      itemType: "DisBilgisiDVO",
      length: null,
      required: false,
    });
    // No "array" keyword: the brackets alone make it an array.
    expect(
      parseAttributeRow(
        "konsultasyonBilgileri Konsültasyon KonsultasyonBilgisiDVO[ ] N/A Hayır Bkz. Tablo 4.2.1.g",
      ),
    ).toEqual({
      name: "konsultasyonBilgileri",
      type: "KonsultasyonBilgisiDVO",
      family: "array",
      length: null,
      required: false,
    });
    expect(
      parseAttributeRow(
        "hizmetDetaylari Hizmet Detayları array HizmetDetayDVO[] N/A Evet Bkz. Tablo 4.3.1.c",
      ),
    ).toMatchObject({
      name: "hizmetDetaylari",
      family: "array",
      itemType: "HizmetDetayDVO",
      length: null,
      required: true,
    });
    expect(
      parseAttributeRow(
        "isKazasiRaporu İş kazası raporu IsKazasiRaporDVO NA Hayır isGoremezlikRaporTuru 1 ise zorunlu.",
      ),
    ).toMatchObject({
      name: "isKazasiRaporu",
      family: "object",
      length: null,
      required: false,
    });
  });

  it("reads scalar arrays, binary columns and the asterisked flag", () => {
    expect(
      parseAttributeRow(
        "cokluOzelDurum Çoklu Özel Durum String[] N/A Hayır Özel durumda gönderilen tekil tüm özel durumlar bu",
      ),
    ).toEqual({
      name: "cokluOzelDurum",
      type: "String",
      family: "string[]",
      length: null,
      required: false,
    });
    // Tablo 4.1.2.b: an output table, no required column.
    expect(
      parseAttributeRow(
        "ekdsYontemGerekce EKDS yöntem Gerekçe Integer[] N/A EKDS yöntemi gerekçeleri bu alanda gönderilecektir.",
        "none",
      ),
    ).toEqual({
      name: "ekdsYontemGerekce",
      type: "Integer",
      family: "integer[]",
      length: null,
      required: undefined,
    });
    expect(
      parseAttributeRow(
        "faturaTeslimNo Fatura teslim numarası String [] array N/A Evet Silinecek fatura(lar)ın teslim numarası",
      ),
    ).toEqual({
      name: "faturaTeslimNo",
      type: "String",
      family: "string[]",
      length: null,
      required: true,
    });
    expect(
      parseAttributeRow(
        "faturaTeslimNo Fatura teslim numarası String Evet * Okunacak faturanın teslim numarası ,",
      ),
    ).toEqual({
      name: "faturaTeslimNo",
      type: "String",
      family: "string",
      length: undefined,
      required: true,
    });
    // An output table (s.322), no required column.
    expect(
      parseAttributeRow(
        "taahhutCikti Taahhüt çıktısı byte[] PDF formatında taahhüt çıktısı. Bu çıktı dışındaki herhangi bir çıktının",
        "none",
      ),
    ).toEqual({
      name: "taahhutCikti",
      type: "byte",
      family: "binary",
      length: undefined,
      required: undefined,
    });
    // "fotograf" is printed in plain lowercase: only a registered name.
    expect(
      parseAttributeRow(
        "fotograf Fotoğraf byte [] Evet Hasta vesikalık fotoğrafı",
        "required-first",
        new Set(["fotograf"]),
      ),
    ).toEqual({
      name: "fotograf",
      type: "byte",
      family: "binary",
      length: undefined,
      required: true,
    });
  });

  it("reads the required flag from the last token when the description comes first", () => {
    const row = "tcKimlikNo TcKimlikNo String 11 Hasta TCK No Evet";
    expect(parseAttributeRow(row, "required-last")).toMatchObject({
      name: "tcKimlikNo",
      length: 11,
      required: true,
    });
    // Under the default order the flag is a description word.
    expect(parseAttributeRow(row)).toMatchObject({ required: undefined });
    // "Tarih" is the description here, not the type.
    expect(
      parseAttributeRow(
        "tarih Tarih String 10 Tarih Evet",
        "required-last",
        new Set(["tarih"]),
      ),
    ).toEqual({
      name: "tarih",
      type: "String",
      family: "string",
      length: 10,
      required: true,
    });
  });

  it("reads tables that print only the required column", () => {
    expect(
      parseAttributeRow(
        "evrakRefNo Evrak Referans No Integer Evet",
        "required-only",
      ),
    ).toEqual({
      name: "evrakRefNo",
      type: "Integer",
      family: "integer",
      length: undefined,
      required: true,
    });
    // A code list follows the length; there is no flag to read.
    expect(
      parseAttributeRow(
        "grupTuru GrupTuru String 1 A-Ayaktan",
        "required-only",
      ),
    ).toMatchObject({
      name: "grupTuru",
      length: 1,
      required: undefined,
    });
    expect(
      parseAttributeRow(
        "kisiNo Yurt dışı kişi no String Evet",
        "required-only",
      ),
    ).toMatchObject({
      required: true,
    });
  });

  it("never reads a required flag from an output table", () => {
    expect(
      parseAttributeRow(
        "sonucKodu Sonuç kodu String 4 Takip okuma işleminin sonucu. 0000(sıfır) ise işlem hatasız",
        "none",
      ),
    ).toEqual({
      name: "sonucKodu",
      type: "String",
      family: "string",
      length: 4,
      required: undefined,
    });
    expect(
      parseAttributeRow("tesisKodu Tesis Kodu Integer 8 Evet", "none"),
    ).toMatchObject({
      name: "tesisKodu",
      family: "integer",
      length: undefined,
      required: undefined,
    });
  });

  it("ignores lines that are not parameter rows", () => {
    for (const text of [
      "N : Normal",
      "Not : Takip No alanı dolu iken bu bilginin",
      "dd.MM.yyyy formatında",
      "du branş kodu",
      "verilmiş kodu",
      '12, "Diş Tedavisi"',
      "olarak gönderilir",
      "Numarası gönderilmesi gerekmektedir. Donör takipleri Alıcı",
    ]) {
      expect(
        parseAttributeRow(
          text,
          "required-last",
          new Set(["tarih", "aciklama"]),
        ),
      ).toBeNull();
    }
  });

  it("detects the column order from the table header", () => {
    expect(
      columnOrderOf("Parametre Adı Açık Adı Tipi Uzunluk Gerekli Açıklama"),
    ).toBe("required-first");
    expect(
      columnOrderOf(
        "Parametre Adı Açık Adı Tipi Uzunl Gerekli Açıklama uk mi?",
      ),
    ).toBe("required-first");
    expect(
      columnOrderOf("Parametre Adı Açık Adı Tipi Uzunluk Gerekli mi? Açıklama"),
    ).toBe("required-first");
    expect(
      columnOrderOf("Parametre Açık Adı Tipi Uzunluk Gerekli mi? Açıklama"),
    ).toBe("required-first");
    expect(
      columnOrderOf("Parametre Adı Açık Adı Tipi Uzunluk Gere Açıklama"),
    ).toBe("required-first");
    expect(
      columnOrderOf("Parametre Adı Açık Adı Tipi Uzunluk Açıklama Gerekli mi?"),
    ).toBe("required-last");
    expect(
      columnOrderOf("Parametre Adı Açık Adı Tipi Uzunluk Gerekli mi?"),
    ).toBe("required-only");
    expect(columnOrderOf("Parametre Adı Açık Adı Tipi Uzunluk Açıklama")).toBe(
      "none",
    );
    expect(columnOrderOf("Parametre Adı Açık Adı Tipi Uz Açıklama")).toBe(
      "none",
    );
    expect(columnOrderOf("Parametre Adı Kodu")).toBe("none");
    expect(columnOrderOf("")).toBe("none");
  });

  it("segments the line stream at captions and keeps header lines apart", () => {
    const lines = [
      { text: "4.1.15 getMustehaklikKodu Metodu", page: 179 },
      { text: "Tablo – 4.1.15.a : MustehaklikGirisDVO", page: 179 },
      {
        text: "Parametre Adı Açık Adı Tipi Uzunluk Açıklama Gerekli mi?",
        page: 179,
      },
      { text: "tcKimlikNo TcKimlikNo String 11 Hasta TCK No Evet", page: 179 },
      { text: "Tablo – 4.1.15.b : MustehaklikCevapDVO", page: 179 },
      { text: "Parametre Adı Açık Adı Tipi Uzunluk Açıklama", page: 179 },
      {
        text: "kapsamTuru Kapsam Türü Integer N/A Müstehaklık Kapsam Türü bilgileri",
        page: 179,
      },
      { text: "4.1.16 sonrakiMetot Metodu", page: 180 },
      {
        text: "Parametre Adı Açık Adı Tipi Uzunluk Gerekli Açıklama",
        page: 180,
      },
    ];
    const tables = segmentTables(lines);
    expect(tables.map((t) => [t.table, t.dvo, t.page])).toEqual([
      ["4.1.15.a", "MustehaklikGirisDVO", 179],
      ["4.1.15.b", "MustehaklikCevapDVO", 179],
    ]);
    expect(tables[0]!.header).toEqual([
      "Parametre Adı Açık Adı Tipi Uzunluk Açıklama Gerekli mi?",
    ]);
    expect(tables[0]!.rows.map((r) => r.text)).toEqual([
      "tcKimlikNo TcKimlikNo String 11 Hasta TCK No Evet",
    ]);
    expect(tables[1]!.rows).toHaveLength(1);
  });

  it("keeps a wrapped header line out of the rows", () => {
    const tables = segmentTables([
      { text: "Tablo – 4.3.1.a: FaturaGirisDVO", page: 240 },
      { text: "Parametre Adı Açık Adı Tipi Uzunl Gerekli Açıklama", page: 240 },
      { text: "uk mi?", page: 240 },
      {
        text: "saglikTesisKodu Tesis kodu Integer Evet Sağlık tesisinin GSS tarafından verilmiş kodu",
        page: 240,
      },
    ]);
    expect(tables[0]!.header).toHaveLength(2);
    expect(tables[0]!.rows.map((r) => r.text.split(" ")[0])).toEqual([
      "saglikTesisKodu",
    ]);
    expect(columnOrderOf(tables[0]!.header.join(" "))).toBe("required-first");
  });

  it("reads the attributes of every registered column a table prints", () => {
    const table = {
      table: "4.3.1.a",
      dvo: "FaturaGirisDVO",
      page: 240,
      header: ["Parametre Adı Açık Adı Tipi Uzunl Gerekli Açıklama", "uk mi?"],
      rows: [
        {
          text: "hizmetDetaylari Hizmet Detayları array HizmetDetayDVO[] N/A Evet Bkz. Tablo 4.3.1.c",
          page: 240,
        },
        { text: "olarak", page: 240 },
        // A parameter name the PDF wrapped onto the next line.
        {
          text: "yesilKartSevkEdilenBransKo Yeşil kart sevk edilen String N/A Hayır Sevk edilen yeşil kartlının sevk edildiği branş",
          page: 240,
        },
        { text: "du branş kodu", page: 240 },
        {
          text: "yesilKartSevkEdilenTesisAdi Yeşil kart sevk edilen String Hayır Yeşil kart sevk edilen tesis adı",
          page: 240,
        },
        { text: "tesis adı", page: 240 },
        {
          text: "trafikKazasiOdemeYuzdesi Trafik kazası ödeme Integer Evet Trafik kazası faturalarının",
          page: 240,
        },
        { text: "N : Normal", page: 240 },
      ],
    };
    const names = new Set([
      "hizmetDetaylari",
      "yesilKartSevkEdilenBransKodu",
      "yesilKartSevkEdilenTesisAdi",
      "faturaTarihi",
    ]);
    expect(tableAttributes(table, names)).toEqual({
      order: "required-first",
      rewrapped: 1,
      rows: [
        {
          name: "hizmetDetaylari",
          type: "array",
          family: "array",
          itemType: "HizmetDetayDVO",
          length: null,
          required: true,
          page: 240,
        },
        {
          name: "yesilKartSevkEdilenBransKodu",
          type: "String",
          family: "string",
          length: null,
          required: false,
          page: 240,
        },
        {
          name: "yesilKartSevkEdilenTesisAdi",
          type: "String",
          family: "string",
          length: undefined,
          required: false,
          page: 240,
        },
      ],
    });
  });

  it("takes a required-last flag from the wrapped description line", () => {
    const table = {
      header: ["Parametre Adı Açık Adı Tipi Uzunluk Açıklama Gerekli mi?"],
      rows: [
        {
          text: "takipNo Takip Numarası String N/A Takip numarası kontrol",
          page: 179,
        },
        { text: "amacı ile geri döndürülmektedir. Evet", page: 179 },
        {
          text: "ilkTakipNo İlk Takip Numarası String N/A Sorgulanan takip bağlı takip ise",
          page: 179,
        },
        { text: "başka bir takip üzerinden üretilmiş ise Hayır", page: 179 },
      ],
    };
    expect(
      tableAttributes(table, new Set(["takipNo", "ilkTakipNo"])),
    ).toMatchObject({
      order: "required-last",
      rewrapped: 0,
      rows: [
        { name: "takipNo", required: true },
        { name: "ilkTakipNo", required: false },
      ],
    });
  });

  it("reads names with underscores and cells the PDF printed without a type", () => {
    expect(
      parseAttributeRow(
        "ilac_id İlaç tekil numarası Integer İlaç tekil numarası",
      ),
    ).toMatchObject({
      name: "ilac_id",
      type: "Integer",
      family: "integer",
    });
    expect(
      parseAttributeRow(
        "tesis_kodu_1 Tesis Kodu 1 String N/A İlk işlemin yapıldığı tesisin kodu",
      ),
    ).toMatchObject({ name: "tesis_kodu_1", length: null });
    // The guide's own type words: "Date" and the slip "Strign".
    expect(
      parseAttributeRow(
        "islemTarihi islemTarihi Date Hizmetin yapıldığı işlem tarihi",
      ),
    ).toMatchObject({
      name: "islemTarihi",
      type: "Date",
      family: "string",
    });
    expect(
      parseAttributeRow("glukoMetre Gluko Metre Strign 1 Evet Değerler:"),
    ).toMatchObject({
      name: "glukoMetre",
      family: "string",
      length: 1,
      required: true,
    });
    // A plain-language cell that ran into its type cell ("...ta" + "String").
    expect(
      parseAttributeRow(
        "malzemeSatinAlisTarihi Malzeme Satın Alış taString 10 Evet Malzemenin satın alınma tarihi.",
      ),
    ).toMatchObject({
      name: "malzemeSatinAlisTarihi",
      type: "String",
      length: 10,
      required: true,
    });
  });

  it("reads a composite type the PDF cut before its DVO suffix", () => {
    expect(
      parseAttributeRow(
        "analikRapor Analık İşgöremezlik AnalikIsgoremezlikRapor NA Kaydedilen rapor analık işgöremezlik raporu ise bu obje dolu gelir.",
      ),
    ).toMatchObject({ name: "analikRapor", family: "object", length: null });
    expect(
      parseAttributeRow(
        "doktorBilgileri Doktor Bilgileri TakipFormuDoktorBilgisi Evet Bkz. Tablo 4.6.1.e",
      ),
    ).toMatchObject({
      name: "doktorBilgileri",
      family: "object",
      required: true,
    });
    // Two capitals are a plain-language word, not a cut type.
    expect(
      parseAttributeRow(
        "tcKimlikNo TcKimlikNo String 11 Hasta TCK No Evet",
        "required-last",
      ),
    ).toMatchObject({ name: "tcKimlikNo", type: "String", length: 11 });
  });

  it("reads the length and flag of rows whose type cell the guide left empty", () => {
    expect(
      parseAttributeRow("sonucKodu Sonuç Kodu 4 Evet İşlem sonucunun kodu."),
    ).toMatchObject({
      name: "sonucKodu",
      family: undefined,
      length: 4,
      required: true,
    });
    expect(parseAttributeRow("sonucMesaji Sonuç Meajı Evet")).toMatchObject({
      name: "sonucMesaji",
      family: undefined,
      required: true,
    });
    // A flag cell the guide left blank is read as such, not as a flag.
    expect(parseAttributeRow("uyariMesaji Uyarı Mesajı")).toMatchObject({
      name: "uyariMesaji",
      family: undefined,
      required: undefined,
      flagMissing: true,
    });
    expect(parseAttributeRow("aciklama Açıklama Açıklama", "none")).toBeNull();
  });

  it("marks a typed row whose flag cell the guide left blank", () => {
    expect(
      parseAttributeRow(
        "turu Rapor Türü Integer 1-Tedavi Raporu",
        "required-first",
        new Set(["turu"]),
      ),
    ).toMatchObject({
      name: "turu",
      family: "integer",
      required: undefined,
      flagMissing: true,
    });
    // A table without the column has no blank to report.
    expect(
      parseAttributeRow(
        "kapsamTuru Kapsam Türü Integer N/A Müstehaklık Kapsam Türü bilgileri",
        "none",
      ),
    ).not.toHaveProperty("flagMissing");
  });

  it("rejoins wrapped names whatever the case of the tail", () => {
    const table = {
      header: ["Parametre Adı Açık Adı Tipi Uzunluk Açıklama Gerekli mi?"],
      rows: [
        {
          text: "yesilKartSevkEdilenTak String Yeşil Kart Sevk Edilen Takip Tipi Hayır",
          page: 173,
        },
        { text: "ipTipi", page: 173 },
        {
          text: "majistralHamMadde Majistrel Ham madde int Evet Bkz. Tablo – 4.2.1.f.1.1.1",
          page: 201,
        },
        { text: "kodu", page: 201 },
      ],
    };
    expect(
      tableAttributes(
        table,
        new Set(["yesilKartSevkEdilenTakipTipi", "majistralHamMaddeKodu"]),
      ),
    ).toMatchObject({
      rewrapped: 2,
      rows: [
        { name: "yesilKartSevkEdilenTakipTipi", required: false },
        {
          name: "majistralHamMaddeKodu",
          printedAs: "majistralHamMaddekodu",
          required: true,
        },
      ],
    });
  });

  it("keeps two fields that differ only by case apart", () => {
    const table = {
      header: ["Parametre Adı Açık Adı Tipi Uzunluk Gerekli mi? Açıklama"],
      rows: [
        {
          text: "baglibulunanbirim Bağlı Bulunan Birim String Kişinin bağlı bulunduğu birim",
          page: 272,
        },
        {
          text: "bagliBulunanBirim Sigortalının bağlı String 50 Hayır Sigortalının bağlı olduğu birim",
          page: 272,
        },
      ],
    };
    expect(
      tableAttributes(table, ["baglibulunanbirim", "bagliBulunanBirim"]),
    ).toMatchObject({
      rows: [
        { name: "baglibulunanbirim" },
        { name: "bagliBulunanBirim", length: 50, required: false },
      ],
    });
  });

  it("pairs a name the table prints twice with its second-occurrence field", () => {
    const table = {
      header: ["Parametre Adı Açık Adı Tipi Uzunluk Gerekli mi? Açıklama"],
      rows: [
        { text: "adres Adres String Kişinin adresi", page: 271 },
        { text: "telefon Telefon String Kişinin telefonu", page: 271 },
        {
          text: "adres Sigortalının adresi String 100 Hayır Sigortalının adresi",
          page: 272,
        },
        {
          text: "telefon Sigortalının telefonu String 50 Hayır Sigortalının telefonu",
          page: 272,
        },
      ],
    };
    expect(
      tableAttributes(table, [
        "adres",
        "telefon",
        "adresDetay",
        "telefonDetay",
      ]),
    ).toMatchObject({
      rows: [
        { name: "adres", length: undefined },
        { name: "telefon", length: undefined },
        { name: "adresDetay", length: 100, required: false },
        { name: "telefonDetay", length: 50, required: false },
      ],
    });
  });

  it("reads the remaining prints the PDF makes of a name cell", () => {
    const table = {
      header: ["Parametre Adı Açık Adı Tipi Uzunluk Gerekli mi? Açıklama"],
      rows: [
        // A semicolon the print carries after the name.
        {
          text: "devammi; Devam durum Integer 1 Evet Ön Seçim web servisinden gelen cevap",
          page: 262,
        },
        // Two registry names end in the lost head: the shorter one is meant.
        { text: "no Rapor No String 20 Evet Rapor numarası", page: 268 },
        // The description column starts with an echo of the name.
        {
          text: "ICD10Kodu Tanı Listesi TaniBilgisiDVO[] ICD10Kodu Evet Rapora ait tanı kodları",
          page: 278,
        },
      ],
    };
    expect(
      tableAttributes(table, [
        "devammi",
        "raporNo",
        "raporSiraNo",
        "raporTakipNo",
        "ICD10Kodu",
      ]),
    ).toMatchObject({
      rows: [
        { name: "devammi", length: 1, required: true },
        { name: "raporNo", length: 20, required: true },
        {
          name: "ICD10Kodu",
          family: "array",
          required: true,
          flagMissing: undefined,
        },
      ],
    });
    // The registry's one documented exception: "Vaka Tarihi" → vakaTarihi.
    const spaced = {
      header: ["Parametre Adı Açık Adı Tipi Uzunluk Açıklama"],
      rows: [
        { text: "Vaka Tarihi Vaka Tarihi String 10 Vaka Tarihi", page: 161 },
      ],
    };
    expect(tableAttributes(spaced, ["vakaTarihi"])).toMatchObject({
      rows: [{ name: "vakaTarihi", length: 10 }],
    });
  });

  it("completes a name whose head the PDF lost, and one folded to ASCII", () => {
    const table = {
      header: ["Parametre Adı Açık Adı Tipi Uzunl Gerekli Açıklama", "uk mi?"],
      rows: [
        {
          text: "no Rapor Numarası String 20 Evet Raporun numarası",
          page: 280,
        },
        {
          text: "tarih Rapor Tarihi String 10 Evet “dd.mm.yyyy” formatında olmalıdır.",
          page: 280,
        },
        { text: "Turu Raporun Türü String 1 Evet Raporun türü", page: 280 },
      ],
    };
    expect(
      tableAttributes(table, ["raporNo", "raporTarih", "raporTuru"]),
    ).toMatchObject({
      rows: [
        { name: "raporNo", length: 20, required: true },
        { name: "raporTarih", length: 10, required: true },
        { name: "raporTuru", length: 1, required: true },
      ],
    });
    const signed = {
      header: ["Parametre Adı Açık Adı Tipi Uzunluk Gerekli Açıklama", "mi?"],
      rows: [
        {
          text: "Üyeler Üyeler DoktorBilgisiDVO[] Evet DoktorBilgisiDVO (bkz. Tablo 4.9.1.f)",
          page: 331,
        },
      ],
    };
    expect(tableAttributes(signed, ["uyeler"])).toMatchObject({
      rows: [
        {
          name: "uyeler",
          printedAs: "Üyeler",
          family: "array",
          required: true,
        },
      ],
    });
  });

  it("reads a row whose printed name is a near miss of the registry name", () => {
    const table = {
      header: ["Parametre Adı Açık Adı Tipi Uzunluk Gerekli mi? Açıklama"],
      rows: [
        {
          text: "grupEgitimiSayisi Grup Eğitim Sayısı Integer Evet Hastanın grup olarak aldığı DM eğitim sayısı",
          page: 319,
        },
      ],
    };
    expect(
      tableAttributes(table, ["bireyselEgitimSayisi", "grupEgitimSayisi"]),
    ).toMatchObject({
      rows: [
        {
          name: "grupEgitimSayisi",
          printedAs: "grupEgitimiSayisi",
          required: true,
        },
      ],
    });
  });

  it("reports a required field whose flag cell the guide left blank", () => {
    const blank = {
      name: "uyariMesaji",
      type: undefined,
      family: undefined,
      required: undefined,
      flagMissing: true,
    };
    expect(diffAttributes({ type: "string", required: true }, blank)).toEqual([
      { attribute: "required", guide: "(blank)", registry: true },
    ]);
    expect(diffAttributes({ type: "string", required: false }, blank)).toEqual(
      [],
    );
  });

  it("weighs every table a DVO is printed in", () => {
    const row = (table, extra) => ({
      table,
      type: "String",
      family: "string",
      ...extra,
    });
    // Tablo 4.9.5.b prints the flag for uyariMesaji, 4.9.7.b leaves it blank.
    expect(
      diffField({ type: "string", required: true }, [
        row("4.9.5.b", { required: true, length: undefined }),
        row("4.9.7.b", { required: undefined, flagMissing: true }),
      ]),
    ).toEqual([]);
    // An explicit Evet outranks a blank cell elsewhere.
    expect(
      diffField({ type: "array", required: false }, [
        row("4.9.5.b", {
          required: undefined,
          flagMissing: true,
          family: "object",
        }),
        row("4.9.7.b", { required: true, family: "array" }),
      ]),
    ).toEqual([
      {
        attribute: "required",
        guide: true,
        registry: false,
        tables: ["4.9.7.b"],
      },
    ]);
    // Sibling tables that print both answers leave the question open.
    expect(
      diffField({ type: "string", required: true }, [
        row("4.1.1.a", { required: true }),
        row("4.1.8.a", { required: false }),
      ]),
    ).toEqual([
      {
        attribute: "required",
        guide: "Evet/Hayır",
        registry: true,
        tables: ["4.1.1.a", "4.1.8.a"],
        explained: true,
      },
    ]);
    // Only blank cells: reported as weak, never as a finding.
    expect(
      diffField({ type: "integer", required: true }, [
        row("4.9.5.b.1", {
          required: undefined,
          flagMissing: true,
          family: "integer",
        }),
        row("4.9.7.c", {
          required: undefined,
          flagMissing: true,
          family: "integer",
        }),
      ]),
    ).toEqual([
      {
        attribute: "required",
        guide: "(blank)",
        registry: true,
        tables: ["4.9.5.b.1", "4.9.7.c"],
        weak: true,
      },
    ]);
    // A length one table prints and another omits is the printed one.
    expect(
      diffField({ type: "string", length: 4, required: true }, [
        row("4.9.5.b", {
          required: undefined,
          flagMissing: true,
          length: undefined,
        }),
        row("4.9.7.b", { required: true, length: 4 }),
      ]),
    ).toEqual([]);
    // A type cell only one of two tables gets wrong is not a finding ...
    expect(
      diffField({ type: "object", required: false }, [
        row("4.1.1.b", {
          type: "HastaBilgileriDVO",
          family: "object",
          length: null,
        }),
        row("4.1.12.b", { type: "String", family: "string", length: null }),
      ]),
    ).toEqual([]);
    // ... in the only table that prints it, it is still a candidate.
    expect(
      diffField(
        { name: "hastaBilgileriDVO", type: "object", required: false },
        [
          row("4.1.12.b", {
            type: "String",
            family: "string",
            length: null,
            printedAs: "HastaBilgileriDVO",
          }),
        ],
      ),
    ).toEqual([
      {
        attribute: "name",
        guide: ["HastaBilgileriDVO"],
        registry: "hastaBilgileriDVO",
        tables: ["4.1.12.b"],
      },
      {
        attribute: "type",
        guide: ["String"],
        registry: "object",
        tables: ["4.1.12.b"],
      },
    ]);
  });

  it("reports a printed name that differs from the registry name", () => {
    expect(
      diffAttributes(
        { type: "integer", required: true },
        {
          name: "grupEgitimSayisi",
          printedAs: "grupEgitimiSayisi",
          type: "Integer",
          family: "integer",
          required: true,
        },
      ),
    ).toEqual([
      {
        attribute: "name",
        guide: "grupEgitimiSayisi",
        registry: "grupEgitimSayisi",
      },
    ]);
  });

  it("does not end a table at a description line that starts with a date", () => {
    const tables = segmentTables([
      { text: "Tablo – 4.2.1.h: MalzemeBilgisiDVO", page: 224 },
      {
        text: "Parametre Adı Açık Adı Tipi Uzunluk Gerekli mi? Açıklama",
        page: 224,
      },
      {
        text: "hizmetSunucuRefNo Hizmet Sunucu Ref No String 20 Evet Hizmet sunucu ref no",
        page: 226,
      },
      { text: "01.10.2014 ve sonrası kodsuz malzeme", page: 226 },
      { text: "ikNoAlimNo IK No Alım No String Evet IK no alim no", page: 226 },
      { text: "4.2.2 hizmetOku Metodu", page: 226 },
      { text: "Parametre Adı Açık Adı Tipi Uzunluk Açıklama", page: 226 },
    ]);
    expect(tables[0]!.rows.map((r) => r.text.split(" ")[0])).toEqual([
      "hizmetSunucuRefNo",
      "01.10.2014",
      "ikNoAlimNo",
    ]);
    expect(SECTION.test("4.2.2 hizmetOku Metodu")).toBe(true);
    expect(SECTION.test("01.10.2014 ve sonrası kodsuz malzeme")).toBe(false);
  });
  it("reads the guide's two-word array type", () => {
    expect(
      parseAttributeRow(
        "islemSiraNumaralari İşlem Sıra Numaraları String Array N/A Hayır İslemSiraNo’ ları üzerinden sadece belirlenen",
      ),
    ).toEqual({
      name: "islemSiraNumaralari",
      type: "String",
      family: "string[]",
      length: null,
      required: false,
    });
  });

  it("does not take another column for a lost name head", () => {
    // The response table prints an "islemKodu" column the registry lacks;
    // it is not the head of "yeniIslemKodu".
    const table = {
      header: ["Parametre Adı Açık Adı Tipi Uzunluk Açıklama"],
      rows: [
        {
          text: "islemKodu Sut İşlem Kodu String N/A Planlanan işleme ait Sut işlem kodu",
          page: 184,
        },
        {
          text: "yeniIslemKodu Yeni (Değiştirilen) Sut String 10 Planlanan işleme ait Yeni (Değiştirilen) Sut işlem kodu",
          page: 184,
        },
      ],
    };
    expect(tableAttributes(table, ["yeniIslemKodu"])).toMatchObject({
      rows: [{ name: "yeniIslemKodu", length: 10 }],
    });
  });
});

describe("attribute comparison (Group 66)", () => {
  const printed = (overrides: Record<string, unknown>) => ({
    type: "String",
    family: "string",
    length: 10,
    required: true,
    ...overrides,
  });

  it("reports a wrong required flag", () => {
    expect(
      diffAttributes(
        { type: "string", length: 10, required: false },
        printed({}),
      ),
    ).toEqual([{ attribute: "required", guide: true, registry: false }]);
    expect(
      diffAttributes(
        { type: "string", length: 10, required: true },
        printed({ required: false }),
      ),
    ).toEqual([{ attribute: "required", guide: false, registry: true }]);
  });

  it("accepts a conditional requirement as explained", () => {
    const field = {
      type: "string",
      required: false,
      conditionalRequired: [
        { condition: "uncontracted institutions", note: "guide" },
      ],
    };
    expect(diffAttributes(field, printed({ length: undefined }))).toEqual([
      { attribute: "required", guide: true, registry: false, explained: true },
    ]);
  });

  it("reports a wrong, missing or spurious length", () => {
    expect(
      diffAttributes(
        { type: "string", length: 20, required: true },
        printed({}),
      ),
    ).toEqual([{ attribute: "length", guide: 10, registry: 20 }]);
    expect(
      diffAttributes({ type: "string", required: true }, printed({})),
    ).toEqual([{ attribute: "length", guide: 10, registry: null }]);
    expect(
      diffAttributes(
        { type: "string", length: 10, required: true },
        printed({ length: null }),
      ),
    ).toEqual([{ attribute: "length", guide: "N/A", registry: 10 }]);
  });

  it("accepts the registry's date and enum types for a printed String", () => {
    expect(
      diffAttributes({ type: "date", length: 10, required: true }, printed({})),
    ).toEqual([]);
    expect(
      diffAttributes(
        { type: "enum", length: 1, required: true },
        printed({ length: 1 }),
      ),
    ).toEqual([]);
    expect(
      diffAttributes(
        { type: "integer", required: true },
        printed({ type: "Integer", family: "integer", length: undefined }),
      ),
    ).toEqual([]);
  });

  it("reports a clear type mismatch", () => {
    expect(
      diffAttributes(
        { type: "string", required: true },
        printed({ type: "Integer", family: "integer", length: undefined }),
      ),
    ).toEqual([{ attribute: "type", guide: "Integer", registry: "string" }]);
    expect(
      diffAttributes(
        { type: "object", required: true },
        printed({
          type: "array",
          family: "array",
          itemType: "HizmetDetayDVO",
          length: null,
        }),
      ),
    ).toEqual([{ attribute: "type", guide: "array", registry: "object" }]);
    // A bare DVO print ("takipler TakipDVO") leaves the cardinality open.
    expect(
      diffAttributes(
        { type: "array", required: false },
        printed({
          type: "TakipDVO",
          family: "object",
          length: null,
          required: undefined,
        }),
      ),
    ).toEqual([]);
    expect(
      diffAttributes(
        { type: "string", required: false },
        printed({
          type: "Integer",
          family: "integer[]",
          length: null,
          required: false,
        }),
      ),
    ).toEqual([{ attribute: "type", guide: "Integer", registry: "string" }]);
  });

  it("does not judge what the guide left model-dependent", () => {
    // A binary column, a length the guide did not print, a table without a
    // required column, a numeric length the registry does not carry.
    expect(
      diffAttributes(
        { type: "array", required: false },
        printed({
          type: "byte",
          family: "binary",
          length: undefined,
          required: undefined,
        }),
      ),
    ).toEqual([]);
    expect(
      diffAttributes(
        { type: "string", length: 11, required: true },
        printed({ length: undefined }),
      ),
    ).toEqual([]);
    expect(
      diffAttributes(
        { type: "string", length: 10, required: true },
        printed({ required: undefined }),
      ),
    ).toEqual([]);
    expect(
      diffAttributes(
        { type: "string", length: 10, required: true },
        printed({ type: "Integer", family: "integer", length: 11 }),
      ),
    ).toEqual([{ attribute: "type", guide: "Integer", registry: "string" }]);
  });
});
