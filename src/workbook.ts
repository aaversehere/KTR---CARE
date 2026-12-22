import { strToU8, zipSync } from "fflate";
import { settingName, kinds, states, rt, rts, date } from "./data";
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
    .replaceAll(">", "&gt;");
const ns = "http://schemas.openxmlformats.org/",
  main = ns + "spreadsheetml/2006/main",
  rel = ns + "officeDocument/2006/relationships",
  draw = ns + "drawingml/2006/";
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
  const names = [
    "Ringkasan",
    "Data laporan",
    "Rekap per RT",
    "Tindak lanjut",
    "Grafik",
  ];
  const data = [
    [
      ["RW 05 · Status", "Jumlah"],
      ...states.map((s, i) => [s, count(rows)[i]]),
      ["Total laporan", rows.length],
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
    [
      ["Nomor laporan", "RT", "Tanggal (WIB)", "Status", "Catatan petugas"],
      ...rows.flatMap((r) =>
        (r.history || []).map((h) => [
          r.code,
          rt(r.rt),
          date(h.created),
          states[h.status],
          h.note,
        ]),
      ),
    ],
    [["Jumlah laporan per RT dan status · RW 05"]],
  ];
  const widths = [
    [32, 18],
    [26, 28, 12, 38, 36, 56, 18, 28],
    [18, 18, 18, 18, 15],
    [26, 12, 28, 18, 80],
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
        (i === 4
          ? '<drawing r:id="rId1"/>'
          : i === 1 || i === 3
            ? '<autoFilter ref="A1:' +
              col(table[0].length - 1) +
              table.length +
              '"/>'
            : "") +
        "</worksheet>",
    );
  });
  links("xl/worksheets/_rels/sheet5.xml.rels", [
    ["drawing", "../drawings/drawing1.xml"],
  ]);
  links("xl/drawings/_rels/drawing1.xml.rels", [
    ["chart", "../charts/chart1.xml"],
  ]);
  part(
    "xl/drawings/drawing1.xml",
    "drawing",
    '<xdr:wsDr xmlns:xdr="' +
      draw +
      'spreadsheetDrawing" xmlns:a="' +
      draw +
      'main"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>2</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="7200000" cy="4000000"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Laporan RW 05"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="' +
      draw +
      'chart"><c:chart xmlns:c="' +
      draw +
      'chart" xmlns:r="' +
      rel +
      '" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>',
  );
  function ref(j: number) {
    const type = j ? "num" : "str",
      c = col(j);
    return (
      "<c:" +
      type +
      "Ref><c:f>&apos;Rekap per RT&apos;!$" +
      c +
      "$2:$" +
      c +
      "$8</c:f><c:" +
      type +
      'Cache><c:ptCount val="7"/>' +
      byRT
        .map((r, k) => '<c:pt idx="' + k + '"><c:v>' + r[j] + "</c:v></c:pt>")
        .join("") +
      "</c:" +
      type +
      "Cache></c:" +
      type +
      "Ref>"
    );
  }
  const series = states
    .map(
      (s, i) =>
        '<c:ser><c:idx val="' +
        i +
        '"/><c:order val="' +
        i +
        '"/><c:tx><c:v>' +
        s +
        '</c:v></c:tx><c:spPr><a:solidFill><a:srgbClr val="' +
        ["F59E0B", "078DDA", "4FAE48"][i] +
        '"/></a:solidFill></c:spPr><c:cat>' +
        ref(0) +
        "</c:cat><c:val>" +
        ref(i + 1) +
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
      'main"><c:chart><c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/>' +
      series +
      '<c:axId val="1"/><c:axId val="2"/></c:barChart><c:catAx><c:axId val="1"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:axPos val="b"/><c:crossAx val="2"/></c:catAx><c:valAx><c:axId val="2"/><c:scaling><c:min val="0"/></c:scaling><c:axPos val="l"/><c:majorGridlines/><c:crossAx val="1"/></c:valAx></c:plotArea><c:legend><c:legendPos val="b"/></c:legend></c:chart></c:chartSpace>',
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
