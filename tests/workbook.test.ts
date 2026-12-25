import { expect, test } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { workbook } from "../src/workbook";

test("Workbook Excel memuat 6 sheet, kolom Tatanan KTR, rekap dan grafik tatanan", () => {
  const bytes = workbook([
    {
      code: "KTR-001",
      created: "2026-12-20T03:00:00Z",
      rt: 1,
      kind: 0,
      setting: 1,
      place: "Puskesmas RW 05",
      status: 0,
      history: [{ status: 0, created: "2026-12-20T03:00:00Z", note: "Laporan masuk" }],
    },
    {
      code: "KTR-002",
      created: "2026-12-21T03:00:00Z",
      rt: 3,
      kind: 2,
      setting: 3,
      place: "Taman bermain",
      status: 2,
      history: [
        { status: 1, created: "2026-12-21T04:00:00Z", note: "Diverifikasi" },
        { status: 2, created: "2026-12-21T05:00:00Z", note: "Selesai ditindak" },
      ],
    },
    {
      code: "KTR-003",
      created: "2026-12-22T03:00:00Z",
      rt: 3,
      kind: 1,
      setting: 3,
      place: "Ayunan",
      status: 1,
      history: [{ status: 1, created: "2026-12-22T04:00:00Z", note: "Dalam proses" }],
    },
  ]);

  const files = unzipSync(bytes);
  const read = (path: string) => {
    expect(files[path]).toBeDefined();
    return strFromU8(files[path]);
  };

  const wb = read("xl/workbook.xml");
  for (const name of [
    "Ringkasan",
    "Data laporan",
    "Rekap per RT",
    "Rekap per Tatanan",
    "Tindak lanjut",
    "Grafik",
  ]) {
    expect(wb).toContain(`name="${name}"`);
  }

  const ringkasan = read("xl/worksheets/sheet1.xml");
  expect(ringkasan).toContain("Tatanan terbanyak");
  expect(ringkasan).toContain("Tempat bermain anak (2 laporan)");

  const dataSheet = read("xl/worksheets/sheet2.xml");
  expect(dataSheet).toContain("Tatanan KTR");
  expect(dataSheet).toContain("Fasilitas pelayanan kesehatan");
  expect(dataSheet).toContain("Tempat bermain anak");

  const rekapTatanan = read("xl/worksheets/sheet4.xml");
  expect(rekapTatanan).toContain("Fasilitas pelayanan kesehatan");
  expect(rekapTatanan).toContain("Tempat lain yang ditetapkan");
  // Row 4 is Tempat bermain anak (id=3): Menunggu=0, Diproses=1, Selesai=1, Total=2
  expect(rekapTatanan).toContain('<c r="C4" s="0" t="n"><v>1</v></c>');
  expect(rekapTatanan).toContain('<c r="D4" s="0" t="n"><v>1</v></c>');
  expect(rekapTatanan).toContain('<c r="E4" s="0" t="n"><v>2</v></c>');

  const tindakLanjut = read("xl/worksheets/sheet5.xml");
  expect(tindakLanjut).toContain("Tatanan KTR");
  expect(tindakLanjut).toContain("Tempat bermain anak");
  expect(tindakLanjut).toContain("Selesai ditindak");

  const sheet6Rels = read("xl/worksheets/_rels/sheet6.xml.rels");
  expect(sheet6Rels).toContain("../drawings/drawing1.xml");

  const drawing = read("xl/drawings/drawing1.xml");
  expect(drawing).toContain('r:id="rId1"');
  expect(drawing).toContain('r:id="rId2"');

  const drawingRels = read("xl/drawings/_rels/drawing1.xml.rels");
  expect(drawingRels).toContain("../charts/chart1.xml");
  expect(drawingRels).toContain("../charts/chart2.xml");

  const chart2 = read("xl/charts/chart2.xml");
  expect(chart2).toContain("Laporan Berdasarkan Tatanan KTR");
  expect(chart2).toContain("&apos;Rekap per Tatanan&apos;!$A$2:$A$9");
  expect(chart2).toContain("&apos;Rekap per Tatanan&apos;!$E$2:$E$9");
  expect(chart2).toContain('<c:showVal val="1"/>');
  for (const hex of [
    "10B981",
    "06C2C2",
    "FF9838",
    "9B7CE8",
    "44AEFC",
    "14C8A6",
    "FF7BA9",
    "FFD659",
  ]) {
    expect(chart2).toContain(`val="${hex}"`);
  }

  const contentTypes = read("[Content_Types].xml");
  expect(contentTypes).toContain('PartName="/xl/charts/chart2.xml"');
});
