import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, DoorOpen, Layers, Map, Megaphone, Pin, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Layout } from '../components/Layout';
import { DimensionalImage } from '../components/DimensionalImage';
import { AtmosphereLayer } from '../components/AtmosphereLayer';
import {
  DRAEVEN_LOGO_URL,
  FEATURED_DISCOVERIES,
  HERO_GATE_IMAGE,
  type DiscoveryItem,
} from '../data/draevenData';
import { draevenConfig } from '../data/draevenConfig';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import { fetchPublicAnnouncements, type AnnouncementRecord } from '../firebase/chronicleService';

export function HomePage() {
  usePageMeta(
    "DRAEVEN'S ENTERTAINMENT — THE WORLD BENEATH",
    'Beyond Reality, Beneath Existence. Portal resmi agensi fan-made K-pop RVN DRAEVEN’S ENTERTAINMENT.'
  );

  const [selectedDiscovery, setSelectedDiscovery] = useState<DiscoveryItem | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
  const { playClick, playNav } = useSound();
  const { isAdmin } = useFirebaseSession();

  useEffect(() => {
    void fetchPublicAnnouncements(3)
      .then(setAnnouncements)
      .catch(() => setAnnouncements([]))
      .finally(() => setLoadingAnnouncements(false));
  }, []);

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
        {/* APP HERO PORTAL CARD */}
        <section className="relative overflow-hidden rounded-2xl border border-[#BFC8C1]/20 bg-[#0B110E] p-6 sm:p-10 lg:p-14">
          <div className="absolute inset-0">
            <DimensionalImage
              src={HERO_GATE_IMAGE}
              alt="Gerbang dimensi DRAEVEN dengan cahaya emerald"
              title="THE WORLD BENEATH"
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#080B09]/95 via-[#080B09]/82 to-[#080B09]/65" />
          </div>

          <AtmosphereLayer subtle />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-5">
              <div className="flex items-center gap-3 text-xs font-mono tracking-[0.2em] text-[#BFC8C1]/85">
                <span className="text-[#2A7A53]">STATUS: {draevenConfig.recruitment.status}</span>
                <span aria-hidden="true">·</span>
                <span>THE WORLD BENEATH</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium tracking-wide text-[#E7ECE8]">
                DRAEVEN’S ENTERTAINMENT
              </h1>

              <p className="font-serif italic text-xl sm:text-2xl text-[#BFC8C1]">
                Beyond Reality, Beneath Existence.
              </p>

              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#E7ECE8]/88">
                Di balik dunia yang kita kenal, terdapat sebuah dimensi dengan lima wilayah,
                rahasia yang belum terpecahkan, dan kekuatan suara yang disebut{' '}
                <strong className="font-medium text-[#E7ECE8]">RESONANCE</strong>. Proyek agensi
                fan-made K-pop cover berbasis RVN (Real Voice Note).
              </p>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/pendaftaran"
                  onClick={() => playNav()}
                  className="inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-6 py-3 text-xs font-medium tracking-[0.15em] text-[#E7ECE8] transition-colors hover:bg-[#2A7A53] whitespace-nowrap"
                >
                  <DoorOpen className="h-4 w-4" aria-hidden="true" />
                  <span>BUKA PENDAFTARAN</span>
                </Link>

                <Link
                  to="/magical-app"
                  onClick={() => playNav()}
                  className="inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[#BFC8C1]/30 bg-[#080B09]/75 px-6 py-3 text-xs font-medium tracking-[0.15em] text-[#E7ECE8] backdrop-blur-sm transition-colors hover:border-[#2A7A53] whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
                  <span>MAGICAL APP</span>
                </Link>

                <Link
                  to="/lore"
                  onClick={() => playNav()}
                  className="inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[#BFC8C1]/30 bg-[#080B09]/75 px-6 py-3 text-xs font-medium tracking-[0.15em] text-[#E7ECE8] backdrop-blur-sm transition-colors hover:border-[#BFC8C1]/65 whitespace-nowrap"
                >
                  <BookOpen className="h-4 w-4 text-[#2A7A53]" aria-hidden="true" />
                  <span>JELAJAHI LORE</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 flex justify-center lg:justify-end">
              <div className="relative h-44 w-44 sm:h-52 sm:w-52 overflow-hidden rounded-full border border-[#BFC8C1]/35 bg-[#080B09] shadow-[0_0_40px_rgba(29,86,58,0.4)]">
                <img
                  src={DRAEVEN_LOGO_URL}
                  alt="Lambang resmi DRAEVEN'S ENTERTAINMENT"
                  className="h-full w-full object-cover scale-105"
                />
                <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,transparent_58%,rgba(8,11,9,0.8)_100%)]" />
              </div>
            </div>
          </div>
        </section>

        {/* Papan Pengumuman Resmi */}
        <section
          aria-label="Papan Pengumuman Resmi"
          className="rounded-2xl border border-[#2A7A53]/40 bg-[#0B120E] p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#BFC8C1]/12 pb-4">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>PAPAN PENGUMUMAN RESMI</span>
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#E7ECE8]">
                Informasi &amp; Pengumuman Terbaru
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isAdmin && (
                <Link
                  to="/pengumuman"
                  onClick={() => playNav()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#6EE7B7]/60 bg-[#1D563A] px-4 py-2 text-xs font-medium text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap"
                >
                  <span>+ Kelola Pengumuman</span>
                </Link>
              )}
              <Link
                to="/pengumuman"
                onClick={() => playNav()}
                className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#6EE7B7] hover:text-white whitespace-nowrap"
              >
                <span>Lihat Semua Pengumuman</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {loadingAnnouncements ? (
            <p className="text-xs font-mono text-[#7E8982] py-2">
              Memuat pengumuman terbaru...
            </p>
          ) : announcements.length === 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#BFC8C1]/12 bg-[#080B09] p-5">
              <p className="text-sm text-[#BFC8C1]/85">
                Belum ada pengumuman terbaru yang diterbitkan. Pengumuman seleksi audisi dan
                jadwal unit DRAEVEN’S akan muncul di papan ini.
              </p>
              {isAdmin && (
                <Link
                  to="/pengumuman"
                  onClick={() => playNav()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2 text-xs font-medium text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap shrink-0"
                >
                  <span>Terbitkan Pengumuman Pertama</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {announcements.slice(0, 3).map((item) => (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between rounded-xl border bg-[#080B09] p-5 space-y-3 ${
                    item.isPinned ? 'border-[#6EE7B7]/45' : 'border-[#BFC8C1]/14'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="text-[#6EE7B7]">
                        {item.category === 'urgent'
                          ? 'PENTING'
                          : item.category === 'schedule'
                          ? 'JADWAL & DEBUT'
                          : item.category === 'lore'
                          ? 'LORE & SISTEM'
                          : 'AUDISI'}
                        {item.isPinned ? ' · DISEMATKAN' : ''}
                      </span>
                      {item.isPinned && (
                        <Pin className="h-3 w-3 text-[#6EE7B7] shrink-0" aria-hidden="true" />
                      )}
                    </div>

                    <h3 className="font-serif text-xl font-medium text-[#E7ECE8] line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#BFC8C1]/85 line-clamp-3">
                      {item.body}
                    </p>
                  </div>

                  <div className="border-t border-[#BFC8C1]/10 pt-3 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-[#7E8982] tabular-nums">
                      {new Intl.DateTimeFormat('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      }).format(new Date(item.updatedAtMs))}
                    </span>
                    <Link
                      to="/pengumuman"
                      onClick={() => playNav()}
                      className="text-[#6EE7B7] hover:text-white font-medium"
                    >
                      Baca Detail →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* APP QUICK ACCESS MODULES */}
        <section aria-label="Menu Cepat Aplikasi" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/lore"
            className="group flex flex-col justify-between rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-6 transition-colors hover:border-[#2A7A53]/70"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono tracking-[0.18em] text-[#2A7A53]">01 · LORE</span>
                <BookOpen className="h-4 w-4 text-[#BFC8C1]/70 group-hover:text-[#E7ECE8]" aria-hidden="true" />
              </div>
              <h2 className="mt-3 font-serif text-2xl font-medium text-[#E7ECE8]">
                Cerita &amp; Five Dominions
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#BFC8C1]/80">
                Baca sejarah retaknya dimensi, lima wilayah DRAEVEN, daftar istilah resmi, serta
                arsip organisasi.
              </p>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs font-medium tracking-wider text-[#E7ECE8]">
              <span>Buka Lore</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </Link>

          <Link
            to="/editing-app"
            className="group flex flex-col justify-between rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-6 transition-colors hover:border-[#2A7A53]/70"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono tracking-[0.18em] text-[#2A7A53]">
                  02 · EDITING APP
                </span>
                <Layers className="h-4 w-4 text-[#BFC8C1]/70 group-hover:text-[#E7ECE8]" aria-hidden="true" />
              </div>
              <h2 className="mt-3 font-serif text-2xl font-medium text-[#E7ECE8]">
                Cover, CCL &amp; Thumbnail MVL
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#BFC8C1]/80">
                Studio terpisah untuk membuat overlay RVN, Color Coded Lyrics 1–24 member, dan
                thumbnail poster MVL.
              </p>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs font-medium tracking-wider text-[#E7ECE8]">
              <span>Buka Editing App</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </Link>

          <Link
            to="/magical-app"
            className="group flex flex-col justify-between rounded-2xl border border-[#2A7A53]/45 bg-[#0D1812] p-6 transition-colors hover:border-[#6EE7B7]/70"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
                  03 · MAGICAL APP
                </span>
                <Sparkles className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
              </div>
              <h2 className="mt-3 font-serif text-2xl font-medium text-[#E7ECE8]">
                Game, Roh, Identitas &amp; Kartu
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#BFC8C1]/85">
                Pelihara naga, temukan &amp; ajak bicara roh mitologimu, uji jenis kekuatan, cek
                peta dunia, dan unduh kartu anggota.
              </p>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs font-medium tracking-wider text-[#E7ECE8]">
              <span>Buka Magical App</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </Link>

          <Link
            to="/pendaftaran"
            className="group flex flex-col justify-between rounded-2xl border border-[#2A7A53]/50 bg-[#10251B]/55 p-6 transition-colors hover:border-[#2A7A53]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono tracking-[0.18em] text-[#2A7A53]">
                  04 · PENDAFTARAN
                </span>
                <DoorOpen className="h-4 w-4 text-[#E7ECE8]" aria-hidden="true" />
              </div>
              <h2 className="mt-3 font-serif text-2xl font-medium text-[#E7ECE8]">
                Audisi Trainee &amp; Staff
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#E7ECE8]/85">
                Daftar langsung di website, pantau status kelulusanmu secara real-time, atau cek
                daftar anggota DRAEVEN’S.
              </p>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs font-medium tracking-wider text-[#E7ECE8]">
              <span>Menuju Pendaftaran</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </Link>
        </section>

        {/* FEATURED DISCOVERIES */}
        <section className="rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#BFC8C1]/12">
            <div>
              <p className="text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
                SOROTAN DIMENSI
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#E7ECE8]">
                Featured Discoveries
              </h2>
            </div>
            <Link
              to="/lore?tab=dominions"
              className="inline-flex items-center gap-2 text-xs font-medium tracking-wider text-[#BFC8C1] hover:text-[#E7ECE8] whitespace-nowrap"
            >
              <Map className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
              <span>Lihat 5 Wilayah DRAEVEN</span>
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {FEATURED_DISCOVERIES.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-[#BFC8C1]/12 bg-[#080B09] p-5 transition-colors hover:border-[#BFC8C1]/35"
              >
                <div>
                  <p className="text-[11px] font-mono tracking-[0.2em] text-[#2A7A53]">
                    {item.romanIndex} · ARSIP INTI
                  </p>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-[#E7ECE8]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#7E8982]">{item.subtitle}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[#BFC8C1]/85">{item.summary}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#BFC8C1]/10 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setSelectedDiscovery(item);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-medium tracking-wider text-[#E7ECE8] hover:text-[#2A7A53]"
                  >
                    <span>Baca Detail</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <Link
                    to={item.loreAnchor}
                    onClick={() => playNav()}
                    className="text-xs font-mono text-[#7E8982] hover:text-[#BFC8C1]"
                  >
                    Buka Bab
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Discovery Detail Modal */}
      <AnimatePresence>
        {selectedDiscovery && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B09]/85 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setSelectedDiscovery(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="discovery-modal-title"
              className="w-full max-w-2xl rounded-2xl border border-[#BFC8C1]/25 bg-[#0B120E] p-7 sm:p-9"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#BFC8C1]/15 pb-5">
                <div>
                  <p className="text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
                    ARCHIVAL EXCERPT · {selectedDiscovery.romanIndex}
                  </p>
                  <h3
                    id="discovery-modal-title"
                    className="mt-2 font-serif text-3xl font-medium text-[#E7ECE8]"
                  >
                    {selectedDiscovery.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#BFC8C1]/75">{selectedDiscovery.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDiscovery(null)}
                  aria-label="Tutup detail"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#BFC8C1]/20 text-[#BFC8C1] hover:border-[#BFC8C1]/50 hover:text-[#E7ECE8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 space-y-4 text-sm sm:text-base leading-relaxed text-[#E7ECE8]/90">
                {selectedDiscovery.detailParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#BFC8C1]/15 pt-5">
                <Link
                  to={selectedDiscovery.loreAnchor}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-5 py-2.5 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap"
                >
                  <span>BUKA CATATAN DI LORE</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedDiscovery(null)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium tracking-[0.14em] text-[#BFC8C1] hover:text-[#E7ECE8]"
                >
                  TUTUP
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
