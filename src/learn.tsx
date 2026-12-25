import { draw, reaction } from "./quiz";
import { playClap, playWrong, stopQuizSound } from "./sound";
import { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  CheckCircle2,
  PlayCircle,
  RotateCcw,
  ChevronRight,
  ArrowLeft,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api, type Home } from "./data";
const sources = [
  [
    [
      "Jurnal",
      "Penerapan KTR di Banda Aceh",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC10729120/",
    ],
    [
      "WHO",
      "Kawasan bebas asap",
      "https://www.who.int/data/gho/data/indicators/indicator-details/GHO/protect-people--p1-smoke-free-places",
    ],
    ["Kemenkes", "Portal Kawasan Tanpa Rokok", "https://ktr.kemkes.go.id/"],
    [
      "JDIH Bandung",
      "Perda Kota Bandung No. 4 Tahun 2021, Pasal 5",
      "https://jdih.bandung.go.id/home/produk-hukum/peraturan-perundang-undangan-daerah/22850",
    ],
  ],
  [
    [
      "Jurnal",
      "Dampak rokok elektronik",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC10952413/",
    ],
    [
      "WHO",
      "Tanya jawab tentang vape",
      "https://www.who.int/news-room/questions-and-answers/item/tobacco-e-cigarettes/",
    ],
    [
      "Kemenkes",
      "Mengenal bahaya rokok elektrik",
      "https://ayosehat.kemkes.go.id/mengenal-bahaya-rokok-elektrik-vape",
    ],
  ],
  [
    [
      "Jurnal",
      "Latihan menolak rokok bersama teman sebaya",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC6592138/",
    ],
    [
      "WHO",
      "Menolak tawaran nikotin (PDF, hlm. 10)",
      "https://www.who.int/docs/default-source/campaigns-and-initiatives/world-no-tobacco-day-2020/wntd-workshop-toolkit.pdf#page=10",
    ],
    [
      "Kemenkes",
      "Menolak bujukan rokok",
      "https://ayosehat.kemkes.go.id/seminar-online-peran-generasi-milenial-dalam-menolak-bujukan-rokok",
    ],
  ],
  [
    [
      "Jurnal",
      "Gerakan rumah bebas asap di Indonesia",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC7205137/",
    ],
    [
      "WHO",
      "Rumah bebas asap (PDF)",
      "https://www.who.int/docs/librariesprovider2/default-document-library/smokefree-homes-fs-general-public.pdf#page=1",
    ],
    [
      "Kemenkes",
      "Wujudkan rumah tanpa rokok",
      "https://keslan.kemkes.go.id/view_artikel/2077/wujudkan-rumah-tanpa-rokok",
    ],
  ],
];
const modules = [
  [
    "Aturan dan area KTR",
    "Kawasan Tanpa Rokok adalah ruang atau area dengan larangan merokok dan pembatasan kegiatan terkait produk tembakau serta rokok elektronik. Tujuannya melindungi orang di sekitar dari paparan asap.",
    "Pasal 5 Perda Kota Bandung No. 4 Tahun 2021 mencakup fasilitas kesehatan, tempat belajar, tempat anak bermain, tempat ibadah, angkutan umum, fasilitas olahraga, tempat kerja, serta tempat umum dan tempat lain yang ditetapkan.",
    "Formulir KTR CARE memisahkan tempat umum dan tempat lain yang ditetapkan. Fasilitas olahraga tidak punya pilihan tersendiri. Cantumkan nama fasilitas dan kejadian yang diamati tanpa menyebut nama pribadi. Pilih RT lokasi kejadian dan pantau riwayat status laporan. Saat menunggu di puskesmas atau berada di sekolah, perhatikan tanda larangan. Jika tanda belum tersedia, sampaikan kepada pengelola atau buat laporan di KTR Care.",
  ],
  [
    "Bahaya Rokok dan Vape",
    "Asap pembakaran tembakau mengandung zat berbahaya. Kebiasaan merokok meningkatkan risiko penyakit paru, penyakit jantung dan kanker.",
    "Nikotin dapat menyebabkan ketergantungan. Orang di sekitar pengguna vape juga bisa menghirup aerosol yang dilepaskan. Aerosol vape dapat mengandung nikotin dan bahan kimia berbahaya meskipun aromanya manis.",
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
  "Bahaya Rokok dan Vape",
  "Kenali KTR RW 05 dan Bahaya Asap di Rumah",
  "Bersama Mewujudkan RW 05 Bebas Asap Rokok",
  "Menolak Rokok, Saling Menghormati, dan Lapor via KTR Care",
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
    [busy, B] = useState(false),
    [soundOn, setSoundOn] = useState(true);
  const [round, setRound] = useState(() => draw(h.lastQuiz));
  const q = round.questions[n];
  useEffect(() => () => stopQuizSound(), []);
  function choose(i: number) {
    if (answer >= 0 || !q) return;
    A(i);
    if (!soundOn) return;
    if (i === q[2]) playClap();
    else playWrong();
  }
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
            stopQuizSound();
            T(i);
            L(-1);
          }}
        >
          {t}
        </button>
      ))}
    </div>
  );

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
            <section className="references">
              <h3>Rujukan modul</h3>
              {sources[lesson].map(([label, title, url]) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>{label}</strong> · {title} ↗
                </a>
              ))}
            </section>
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
                <LessonVideo title={t} id={i + 1} />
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
              <div className="quiz-head">
                <small>SOAL {n + 1} DARI 10</small>
                <button
                  type="button"
                  className="sound-toggle"
                  aria-pressed={soundOn}
                  aria-label={
                    soundOn ? "Matikan suara kuis" : "Aktifkan suara kuis"
                  }
                  onClick={() => {
                    if (soundOn) stopQuizSound();
                    setSoundOn(!soundOn);
                  }}
                >
                  {soundOn ? <Volume2 /> : <VolumeX />}
                  {soundOn ? "Suara aktif" : "Suara bisu"}
                </button>
              </div>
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
                  onClick={() => choose(i)}
                >
                  {s}
                </button>
              ))}
              {answer >= 0 && (
                <>
                  <motion.div
                    key={n + "-" + answer}
                    role="status"
                    className={
                      "quiz-react " +
                      (answer === q[2] ? "is-correct" : "is-wrong")
                    }
                    initial={{ opacity: 0, scale: 0.94, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 0.22 }}
                  >
                    {answer === q[2] ? (
                      <div className="react-badge" aria-hidden="true">
                        <span className="react-emoji clap">👏</span>
                        <span className="react-sparks">✨</span>
                      </div>
                    ) : (
                      <div className="react-badge" aria-hidden="true">
                        <span className="react-emoji buzz">🔔</span>
                      </div>
                    )}
                    <div className="react-body">
                      <div className="react-title">
                        <b>{answer === q[2] ? "Tepat!" : "Belum tepat."}</b>
                        {answer !== q[2] && (
                          <span className="react-tag">Tet-toot!</span>
                        )}
                      </div>
                      <p>{q[3]}</p>
                    </div>
                  </motion.div>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={async () => {
                      stopQuizSound();
                      const next = score + (answer === q[2] ? 10 : 0);
                      if (
                        n === 9 &&
                        !(await save("quiz", {
                          score: next,
                          questions: round.ids,
                          id: round.id,
                        }))
                      )
                        return;
                      S(next);
                      N(n + 1);
                      A(-1);
                      if (n === 9 && soundOn && next >= 70) playClap();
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
              <h1>Nilai Anda {score}/100</h1>
              <p role="status" className="reaction">
                {reaction(score)}
              </p>
              <button
                className="primary"
                onClick={() => {
                  stopQuizSound();
                  setRound(draw(round.ids));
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

function LessonVideo({ title, id }: { title: string; id: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  const query = "(orientation: portrait) and (max-width: 767px)";
  const [portrait, setPortrait] = useState(() =>
    Boolean(
      import.meta.env.VITE_PORTRAIT_READY && window.matchMedia(query).matches,
    ),
  );
  useEffect(() => {
    if (!import.meta.env.VITE_PORTRAIT_READY) return;
    const screen = window.matchMedia(query);
    const el = ref.current!;
    let restore: (() => void) | undefined;
    function orient() {
      const time = el.currentTime;
      const playing = !el.paused;
      if (restore) el.removeEventListener("loadedmetadata", restore);
      restore = () => {
        if (time > 0) el.currentTime = time;
        if (playing) void el.play().catch(() => {});
      };
      el.addEventListener("loadedmetadata", restore, { once: true });
      setPortrait(screen.matches);
    }
    screen.addEventListener("change", orient);
    return () => {
      screen.removeEventListener("change", orient);
      if (restore) el.removeEventListener("loadedmetadata", restore);
    };
  }, []);
  const file = (portrait ? "portrait/" : "") + id;
  return (
    <video
      ref={ref}
      className={portrait ? "portrait" : ""}
      controls
      playsInline
      preload="metadata"
      aria-label={title}
      poster={"/video/" + file + ".png"}
      src={(import.meta.env.VITE_VIDEO_URL || "/video") + "/" + file + ".mp4"}
    >
      <track
        default
        kind="subtitles"
        src={"/video/" + id + ".vtt"}
        srcLang="id"
        label="Indonesia"
      />
    </video>
  );
}
