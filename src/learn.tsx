import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  PlayCircle,
  RotateCcw,
  ChevronRight,
  ArrowLeft,
  Trophy,
} from "lucide-react";
import { api, type Home } from "./data";
const modules = [
  [
    "Aturan dan area KTR",
    "Kawasan Tanpa Rokok adalah ruang atau area dengan larangan merokok dan pembatasan kegiatan terkait produk tembakau serta rokok elektronik. Tujuannya melindungi orang di sekitar dari paparan asap.",
    "Kenali tujuh tatanan KTR di sekitar kita. Fasilitas pelayanan kesehatan, tempat belajar mengajar, tempat anak bermain, tempat ibadah, angkutan umum, tempat kerja, serta tempat umum dan tempat lain yang ditetapkan.",
    "Saat menunggu di puskesmas atau berada di sekolah, perhatikan tanda larangan. Jika tanda belum tersedia, sampaikan kepada pengelola atau buat laporan di KTR Care.",
  ],
  [
    "Bahaya rokok dan vape bagi remaja",
    "Asap pembakaran tembakau mengandung zat berbahaya. Kebiasaan merokok meningkatkan risiko penyakit paru, penyakit jantung dan kanker.",
    "Nikotin bisa menimbulkan ketergantungan dan mengganggu perkembangan otak remaja, termasuk perhatian serta kemampuan belajar. Aerosol vape dapat mengandung nikotin dan bahan kimia berbahaya meskipun aromanya manis.",
    "Orang yang menghirup asap dari perokok lain ikut terpapar. Anak lebih rentan mengalami gangguan pernapasan. Bila ingin berhenti, mintalah dukungan keluarga dan tenaga kesehatan.",
  ],
  [
    "Menolak dan menegur dengan santun",
    "Teman menawarkan rokok? Tatap teman dengan tenang dan jawab singkat. “Terima kasih, aku tidak merokok. Yuk, ikut main bola saja.” Ulangi jawaban tanpa berdebat bila perlu.",
    "Saat situasi aman, sapa dengan ramah. “Permisi, Bu. Di sini ada tanda kawasan tanpa rokok. Boleh minta tolong rokoknya dimatikan?” Hindari mempermalukan orang lain.",
    "Jika ada tanda konflik, menjauhlah. Remaja bisa mengajak orang dewasa tepercaya atau petugas untuk membantu. Laporkan kejadian dengan bahasa netral.",
  ],
  [
    "Peran keluarga dan kader",
    "Sepakati rumah dan kendaraan bebas asap rokok. Orang tua dapat memberi contoh dan memberi tahu tamu sebelum berkunjung. Membuka jendela saja belum cukup untuk melindungi keluarga.",
    "Kader bisa mengadakan percakapan singkat tentang bahaya paparan asap saat pertemuan warga. Dampingi keluarga yang ingin mendapatkan bantuan di puskesmas.",
    "Coba hari ini, ajak satu anggota keluarga membuat kesepakatan bersama. Lalu uji pemahamanmu melalui kuis di halaman Edukasi.",
  ],
];
const videos = [
  "Mengenal Kawasan Tanpa Rokok",
  "Bahaya Rokok dan Vape bagi Remaja",
  "Bahaya Perokok Pasif",
  "Bersama Mewujudkan RW 05 Bebas Asap Rokok",
  "Cara Menggunakan KTR Care dan Melaporkan Pelanggaran",
];
const quiz: [string, string[], number, string][] = [
  [
    "Apa tujuan utama KTR?",
    [
      "Membatasi kegiatan belajar",
      "Melindungi warga dari asap rokok",
      "Menutup fasilitas umum",
    ],
    1,
    "KTR melindungi orang di sekitar dari paparan asap.",
  ],
  [
    "Manakah contoh tatanan KTR?",
    ["Sekolah", "Hanya rumah pribadi", "Hanya taman kota"],
    0,
    "Sekolah merupakan tempat belajar mengajar.",
  ],
  [
    "Berapa kelompok tatanan KTR menurut PP 28 Tahun 2024?",
    ["Tiga", "Lima", "Tujuh"],
    2,
    "Ada tujuh kelompok, termasuk angkutan umum dan tempat ibadah.",
  ],
  [
    "Zat apa yang bisa membuat pengguna rokok ketergantungan?",
    ["Oksigen", "Nikotin", "Air"],
    1,
    "Nikotin dapat menimbulkan ketergantungan.",
  ],
  [
    "Apa yang bisa terkandung dalam aerosol vape?",
    ["Hanya udara", "Hanya uap air", "Nikotin dan bahan kimia berbahaya"],
    2,
    "Aroma manis tidak menjamin keamanan.",
  ],
  [
    "Siapa yang disebut perokok pasif?",
    [
      "Orang yang menghirup asap rokok orang lain",
      "Penjual rokok",
      "Orang yang menolak ajakan merokok",
    ],
    0,
    "Paparan dapat terjadi meski seseorang tidak merokok.",
  ],
  [
    "Bagaimana menolak tawaran rokok?",
    ["Mengejek teman", "Menolak dengan tegas dan sopan", "Mencoba satu isapan"],
    1,
    "Jawaban singkat dan tegas membantu menjaga batas diri.",
  ],
  [
    "Apa yang dilakukan bila teguran memicu konflik?",
    [
      "Berdebat keras",
      "Merekam dan menyebarkan identitas",
      "Menjauh dan meminta bantuan",
    ],
    2,
    "Dahulukan keselamatan dan minta bantuan petugas.",
  ],
  [
    "Bagaimana melindungi anak di rumah?",
    [
      "Menyalakan kipas",
      "Menyepakati rumah bebas asap rokok",
      "Membuka satu jendela",
    ],
    1,
    "Ventilasi saja tidak menghilangkan paparan sepenuhnya.",
  ],
  [
    "Bagaimana kader bisa membantu?",
    [
      "Edukasi dan pendampingan keluarga",
      "Menyebarkan identitas pelapor",
      "Mengabaikan keluhan",
    ],
    0,
    "Kader dapat membantu keluarga menjangkau layanan kesehatan.",
  ],
];
export function Learn({
  first,
  h,
  refresh,
  say,
}: {
  first: boolean;
  h: Home;
  refresh: () => Promise<void>;
  say: (s: string) => void;
}) {
  const [tab, T] = useState(0),
    [lesson, L] = useState(first ? 0 : -1),
    [n, N] = useState(0),
    [answer, A] = useState(-1),
    [score, S] = useState(0),
    [busy, B] = useState(false);
  const q = quiz[n];
  async function save(action: string, data: object) {
    B(true);
    try {
      await api(action, data);
      await refresh();
      return true;
    } catch {
      say("Gagal menyimpan. Silakan coba lagi.");
      return false;
    } finally {
      B(false);
    }
  }
  const menu = (
    <div className="tabs">
      {["Modul", "Video", "Kuis"].map((t, i) => (
        <button
          key={i}
          className={tab === i ? "chosen" : ""}
          onClick={() => {
            T(i);
            L(-1);
          }}
        >
          {t}
        </button>
      ))}
    </div>
  );
  const base = import.meta.env.VITE_VIDEO_URL || "/video";
  return (
    <>
      <div>
        <h1>Ruang edukasi</h1>
        <p>
          {h.done.length} dari 4 modul selesai · Nilai terbaik{" "}
          {Math.max(0, ...h.scores)}/100
        </p>
      </div>
      {menu}
      {tab === 0 &&
        (lesson < 0 ? (
          <div className="learn">
            {modules.map(([title], i) => (
              <button className="card" key={i} onClick={() => L(i)}>
                <img alt="" src={"/video/" + [1, 2, 4, 3][i] + ".png"} />
                <small>
                  {h.done.includes(i) ? <CheckCircle2 /> : <BookOpen />} MODUL 0
                  {i + 1}
                </small>
                <h3>
                  {title} <ChevronRight />
                </h3>
              </button>
            ))}
          </div>
        ) : (
          <section className="card narrow">
            <button onClick={() => L(-1)}>
              <ArrowLeft />
              Semua modul
            </button>
            <h2>{modules[lesson][0]}</h2>
            {modules[lesson].slice(1).map((t) => (
              <p key={t}>{t}</p>
            ))}
            <p>
              Rujukan ·{" "}
              <a href="https://jdih.maritim.go.id/cfind/source/files/pp/2024/pp-nomor-28-tahun-2024.pdf#page=188">
                PP 28/2024 Pasal 443
              </a>{" "}
              ·{" "}
              <a href="https://www.who.int/en/news-room/fact-sheets/detail/tobacco/">
                WHO
              </a>{" "}
              ·{" "}
              <a href="https://keslan.kemkes.go.id/view_artikel/479/sayangi-anak-anda-hati-hati-bahaya-merokok">
                Kemenkes
              </a>
            </p>
            <button
              className="primary"
              disabled={busy}
              onClick={async () => {
                if (await save("lesson", { lesson })) L(-1);
              }}
            >
              Tandai selesai <CheckCircle2 />
            </button>
          </section>
        ))}
      {tab === 1 && (
        <>
          <div className="learn">
            {videos.map((t, i) => (
              <section className="card" key={i}>
                <video
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={t}
                  poster={"/video/" + (i + 1) + ".png"}
                  src={base + "/" + (i + 1) + ".mp4"}
                >
                  <track
                    kind="subtitles"
                    src={"/video/" + (i + 1) + ".vtt"}
                    srcLang="id"
                    label="Indonesia"
                  />
                </video>
                <h3>
                  <PlayCircle />
                  {t}
                </h3>
                <button
                  onClick={(e) => {
                    const v =
                      e.currentTarget.parentElement!.querySelector("video")!;
                    v.currentTime = 0;
                    void v.play();
                  }}
                >
                  <RotateCcw />
                  Putar ulang
                </button>
              </section>
            ))}
          </div>
        </>
      )}
      {tab === 2 && (
        <section className="card narrow">
          {q ? (
            <>
              <small>SOAL {n + 1} DARI 10</small>
              <progress value={n + 1} max={10} />
              <h2>{q[0]}</h2>
              {q[1].map((s, i) => (
                <button
                  key={i}
                  className={
                    "choice " +
                    (answer < 0
                      ? ""
                      : i === q[2]
                        ? "correct"
                        : i === answer
                          ? "wrong"
                          : "")
                  }
                  disabled={answer >= 0}
                  onClick={() => A(i)}
                >
                  {s}
                </button>
              ))}
              {answer >= 0 && (
                <>
                  <p>
                    <b>{answer === q[2] ? "Tepat!" : "Belum tepat."}</b> {q[3]}
                  </p>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={async () => {
                      const next = score + (answer === q[2] ? 10 : 0);
                      if (n === 9 && !(await save("quiz", { score: next })))
                        return;
                      S(next);
                      N(n + 1);
                      A(-1);
                    }}
                  >
                    {n === 9 ? "Lihat hasil" : "Soal berikutnya"}
                    <ChevronRight />
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <Trophy />
              <h1>Nilai Anda {score}/100</h1>
              <p>
                {score >= 80
                  ? "Hebat! Ajak teman menjaga udara bersih."
                  : "Baca ulang modul lalu coba lagi."}
              </p>
              <button
                className="primary"
                onClick={() => {
                  S(0);
                  N(0);
                }}
              >
                Ulangi kuis
              </button>
            </>
          )}
          {h.scores.length > 0 && <p>Riwayat nilai · {h.scores.join(" · ")}</p>}
        </section>
      )}
    </>
  );
}
