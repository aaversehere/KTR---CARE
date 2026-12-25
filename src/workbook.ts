import { strToU8, zipSync } from "fflate";
import { settings, settingName, kinds, states, rt, rts, date } from "./data";
type Entry = {
  code: string;
  created: string;
  rt: number;
  kind: number;
  setting: number;
  place: string;
  status: number;
  history: null | Array<{ status: number; created: string; note: string }>;
};
const esc = (x: string) =>
  x
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
const ns = "http://schemas.openxmlformats.org/",
  main = ns + "spreadsheetml/2006/main",
  rel = ns + "officeDocument/2006/relationships",
  draw = ns + "drawingml/2006/";
const settingColors = [
  "10B981",
  "06C2C2",
  "FF9838",
  "9B7CE8",
  "44AEFC",
  "14C8A6",
  "FF7BA9",
  "FFD659",
];
const chartTitle = (text: string) =>
  "<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr/></a:pPr><a:r><a:rPr lang=\"id-ID\" sz=\"1300\" b=\"1\"/><a:t>" +
  esc(text) +
  "</a:t></a:r></a:p></c:rich></c:tx><c:overlay val=\"0\"/></c:title>";
export function workbook(rows: Entry[]) {
  const files: Record<string, Uint8Array> = {};
  const xml = (file: string, body: string) => {
    files[file] = strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + body,
    );
  };
  const types: string[] = [];
  function part(path: string, type: string, body: string) {
    xml(path, body);
    types.push(
      '<Override PartName="/' +
        path +
        '" ContentType="application/vnd.openxmlformats-officedocument.' +
        type +
        '+xml"/>',
    );
  }
  function links(path: string, items: string[][]) {
    xml(
      path,
      '<Relationships xmlns="' +
        ns +
        'package/2006/relationships">' +
        items
          .map(
            ([type, target], i) =>
              '<Relationship Id="rId' +
              (i + 1) +
              '" Type="' +
              rel +
              "/" +
              type +
              '" Target="' +
              target +
              '"/>',
          )
          .join("") +
        "</Relationships>",
    );
  }
  const count = (items: Entry[]) =>
    states.map((_, i) => items.filter((r) => r.status === i).length);
  const byRT = rts.map((n) => {
    const items = rows.filter((r) => r.rt === n);
    return [rt(n), ...count(items), items.length];
  });
  const bySetting = settings.map((label, i) => {
    const items = rows.filter((r) => r.setting === i + 1);
    return [label, ...count(items), items.length];
  });
  const uncategorized = rows.filter((r) => !(r.setting >= 1 && r.setting <= 8));
  const settingRows = uncategorized.length
    ? [...bySetting, ["Belum dikategorikan", ...count(uncategorized), uncategorized.length]]
    : bySetting;
  const peakSettingCount = Math.max(0, ...settingRows.map((r) => r[4] as number));
  const peakSetting = peakSettingCount
    ? settingRows
        .filter((r) => r[4] === peakSettingCount)
        .map((r) => r[0])
        .join(", ") +
      " (" +
      peakSettingCount +
      " laporan)"
    : "Belum ada laporan";
  const names = [
    "Ringkasan",
    "Data laporan",
    "Rekap per RT",
    "Rekap per Tatanan",
    "Tindak lanjut",
    "Grafik",
  ];
  const grafikSheetIdx = names.indexOf("Grafik");
  const data = [
    [
      ["RW 05 · Status", "Jumlah"],
      ...states.map((s, i) => [s, count(rows)[i]]),
      ["Total laporan", rows.length],
      ["", ""],
      ["Tatanan terbanyak", peakSetting],
    ],
    [
      [
        "Nomor laporan",
        "Tanggal (WIB)",
        "RT",
        "Lokasi",
        "Tatanan KTR",
        "Jenis pelanggaran",
        "Status",
        "Selesai (WIB)",
      ],
      ...rows
        .map((r) => [
          r.code,
          date(r.created),
          rt(r.rt),
          r.place,
          settingName(r.setting),
          kinds[r.kind],
          states[r.status],
          r.history?.find((h) => h.status === 2)?.created,
        ])
        .map((row) =>
          row.map((x, i) => (i === 7 ? (x ? date(x) : "") : x || "")),
        ),
    ],
    [["Wilayah", ...states, "Total"], ...byRT],
    [["Tatanan KTR", ...states, "Total"], ...settingRows],
    [
      [
        "Nomor laporan",
        "RT",
        "Tatanan KTR",
        "Tanggal (WIB)",
        "Status",
        "Catatan petugas",
      ],
      ...rows.flatMap((r) =>
        (r.history || []).map((h) => [
          r.code,
          rt(r.rt),
          settingName(r.setting),
          date(h.created),
          states[h.status],
          h.note,
        ]),
      ),
    ],
    [["Grafik Laporan KTR · RW 05"]],
  ];
  const widths = [
    [32, 34],
    [26, 28, 12, 38, 36, 56, 18, 28],
    [18, 18, 18, 18, 15],
    [38, 16, 16, 16, 15],
    [26, 12, 34, 28, 18, 80],
    [95],
  ];
  links("_rels/.rels", [["officeDocument", "xl/workbook.xml"]]);
  links("xl/_rels/workbook.xml.rels", [
    ...names.map((_, i) => [
      "worksheet",
      "worksheets/sheet" + (i + 1) + ".xml",
    ]),
    ["styles", "styles.xml"],
  ]);
  part(
    "xl/workbook.xml",
    "spreadsheetml.sheet.main",
    '<workbook xmlns="' +
      main +
      '" xmlns:r="' +
      rel +
      '"><sheets>' +
      names
        .map(
          (n, i) =>
            '<sheet name="' +
            n +
            '" sheetId="' +
            (i + 1) +
            '" r:id="rId' +
            (i + 1) +
            '"/>',
        )
        .join("") +
      "</sheets></workbook>",
  );
  part(
    "xl/styles.xml",
    "spreadsheetml.styles",
    '<styleSheet xmlns="' +
      main +
      '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF062D65"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
  );
  const col = (i: number) => String.fromCharCode(65 + i);
  data.forEach((table, i) => {
    const cols = widths[i]
      .map(
        (w, j) =>
          '<col min="' +
          (j + 1) +
          '" max="' +
          (j + 1) +
          '" width="' +
          w +
          '" customWidth="1"/>',
      )
      .join("");
    const cells = table
      .map(
        (row, n) =>
          '<row r="' +
          (n + 1) +
          '" ' +
          (!n ? 'ht="25" customHeight="1"' : "") +
          ">" +
          row
            .map(
              (v, j) =>
                '<c r="' +
                col(j) +
                (n + 1) +
                '" s="' +
                (n ? 0 : 1) +
                '" ' +
                (typeof v === "number"
                  ? 't="n"><v>' + v + "</v>"
                  : 't="inlineStr"><is><t xml:space="preserve">' +
                    esc(v) +
                    "</t></is>") +
                "</c>",
            )
            .join("") +
          "</row>",
      )
      .join("");
    const hasAutoFilter =
      names[i] === "Data laporan" || names[i] === "Tindak lanjut";
    part(
      "xl/worksheets/sheet" + (i + 1) + ".xml",
      "spreadsheetml.worksheet",
      '<worksheet xmlns="' +
        main +
        '" xmlns:r="' +
        rel +
        '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>' +
        cols +
        "</cols><sheetData>" +
        cells +
        "</sheetData>" +
        (i === grafikSheetIdx
          ? '<drawing r:id="rId1"/>'
          : hasAutoFilter
            ? '<autoFilter ref="A1:' +
              col(table[0].length - 1) +
              table.length +
              '"/>'
            : "") +
        "</worksheet>",
    );
  });
  links("xl/worksheets/_rels/sheet" + (grafikSheetIdx + 1) + ".xml.rels", [
    ["drawing", "../drawings/drawing1.xml"],
  ]);
  links("xl/drawings/_rels/drawing1.xml.rels", [
    ["chart", "../charts/chart1.xml"],
    ["chart", "../charts/chart2.xml"],
  ]);
  part(
    "xl/drawings/drawing1.xml",
    "drawing",
    '<xdr:wsDr xmlns:xdr="' +
      draw +
      'spreadsheetDrawing" xmlns:a="' +
      draw +
      'main">' +
      '<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>2</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="7800000" cy="4000000"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Laporan per RT"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="' +
      draw +
      'chart"><c:chart xmlns:c="' +
      draw +
      'chart" xmlns:r="' +
      rel +
      '" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>' +
      '<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>24</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="7800000" cy="4400000"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="3" name="Laporan Berdasarkan Tatanan KTR"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="' +
      draw +
      'chart"><c:chart xmlns:c="' +
      draw +
      'chart" xmlns:r="' +
      rel +
      '" r:id="rId2"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>' +
      "</xdr:wsDr>",
  );
  function ref(sheetName: string, tableRows: Array<Array<string | number>>, j: number) {
    const type = j ? "num" : "str",
      c = col(j),
      lastRow = tableRows.length + 1;
    return (
      "<c:" +
      type +
      "Ref><c:f>&apos;" +
      esc(sheetName) +
      "&apos;!$" +
      c +
      "$2:$" +
      c +
      "$" +
      lastRow +
      "</c:f><c:" +
      type +
      'Cache><c:ptCount val="' +
      tableRows.length +
      '"/>' +
      tableRows
        .map(
          (r, k) =>
            '<c:pt idx="' +
            k +
            '"><c:v>' +
            (typeof r[j] === "number" ? r[j] : esc(String(r[j]))) +
            "</c:v></c:pt>",
        )
        .join("") +
      "</c:" +
      type +
      "Cache></c:" +
      type +
      "Ref>"
    );
  }
  const rtSeries = states
    .map(
      (s, i) =>
        '<c:ser><c:idx val="' +
        i +
        '"/><c:order val="' +
        i +
        '"/><c:tx><c:v>' +
        esc(s) +
        '</c:v></c:tx><c:spPr><a:solidFill><a:srgbClr val="' +
        ["F59E0B", "078DDA", "4FAE48"][i] +
        '"/></a:solidFill></c:spPr><c:cat>' +
        ref("Rekap per RT", byRT, 0) +
        "</c:cat><c:val>" +
        ref("Rekap per RT", byRT, i + 1) +
        "</c:val></c:ser>",
    )
    .join("");
  part(
    "xl/charts/chart1.xml",
    "drawingml.chart",
    '<c:chartSpace xmlns:c="' +
      draw +
      'chart" xmlns:a="' +
      draw +
      'main"><c:chart>' +
      chartTitle("Jumlah Laporan per RT dan Status") +
      '<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/>' +
      rtSeries +
      '<c:axId val="1"/><c:axId val="2"/></c:barChart>' +
      '<c:catAx><c:axId val="1"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:tickLblPos val="nextTo"/><c:crossAx val="2"/></c:catAx>' +
      '<c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines/><c:tickLblPos val="nextTo"/><c:crossAx val="1"/></c:valAx>' +
      '</c:plotArea><c:legend><c:legendPos val="b"/></c:legend></c:chart></c:chartSpace>',
  );
  const dPts = bySetting
    .map(
      (_, i) =>
        '<c:dPt><c:idx val="' +
        i +
        '"/><c:bubble3D val="0"/><c:spPr><a:solidFill><a:srgbClr val="' +
        settingColors[i] +
        '"/></a:solidFill></c:spPr></c:dPt>',
    )
    .join("");
  part(
    "xl/charts/chart2.xml",
    "drawingml.chart",
    '<c:chartSpace xmlns:c="' +
      draw +
      'chart" xmlns:a="' +
      draw +
      'main"><c:chart>' +
      chartTitle("Laporan Berdasarkan Tatanan KTR") +
      '<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="1"/>' +
      '<c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:v>Jumlah Laporan</c:v></c:tx>' +
      dPts +
      '<c:dLbls><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>' +
      '<c:cat>' +
      ref("Rekap per Tatanan", bySetting, 0) +
      '</c:cat><c:val>' +
      ref("Rekap per Tatanan", bySetting, 4) +
      '</c:val></c:ser>' +
      '<c:axId val="1"/><c:axId val="2"/></c:barChart>' +
      '<c:catAx><c:axId val="1"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:tickLblPos val="nextTo"/><c:crossAx val="2"/></c:catAx>' +
      '<c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines/>' +
      chartTitle("Jumlah Laporan") +
      '<c:tickLblPos val="nextTo"/><c:crossAx val="1"/></c:valAx>' +
      '</c:plotArea></c:chart></c:chartSpace>',
  );
  xml(
    "[Content_Types].xml",
    '<Types xmlns="' +
      ns +
      'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      types.join("") +
      "</Types>",
  );
  return zipSync(files);
}
export function save(rows: Entry[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(workbook(rows))], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  a.download = "KTR-RW05-" + new Date().toISOString().slice(0, 10) + ".xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
