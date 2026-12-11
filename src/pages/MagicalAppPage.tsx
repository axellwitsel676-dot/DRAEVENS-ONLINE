import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  BookOpen,
  Flame,
  Gamepad2,
  Heart,
  IdCard,
  Layers,
  Loader2,
  LogIn,
  Map,
  Shield,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { IdentityQuizTab } from '../components/magical/IdentityQuizTab';
import { DraevenWorldMapTab } from '../components/magical/DraevenWorldMapTab';
import { MembershipCardTab } from '../components/magical/MembershipCardTab';
import { RvnVocalStudioTab } from '../components/magical/RvnVocalStudioTab';
import { ChronicleRegistryTab } from '../components/magical/ChronicleRegistryTab';
import { DragonCareGame } from '../components/magical/games/DragonCareGame';
import { SpiritCompanionQuiz } from '../components/magical/games/SpiritCompanionQuiz';
import { SpiritInteractionGame } from '../components/magical/games/SpiritInteractionGame';
import { PowerDiscoveryGame } from '../components/magical/games/PowerDiscoveryGame';
import { RelicMemoryGame } from '../components/magical/games/RelicMemoryGame';
import { MYTH_SPIRITS } from '../data/magicalGamesData';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';

export type MagicalTab =
  | 'hub'
  | 'quiz'
  | 'map'
  | 'card'
  | 'vocal-studio'
  | 'chronicle'
  | 'dragon-care'
  | 'spirit-quiz'
  | 'spirit-bond'
  | 'power-trial'
  | 'relic-match';

interface MagicalMenuCard {
  id: Exclude<MagicalTab, 'hub'>;
  group: 'utility' | 'game';
  code: string;
  label: string;
  title: string;
  description: string;
  icon: typeof Sparkles;
}

const MAGICAL_MENUS: MagicalMenuCard[] = [
  // Group A: Utilities
  {
    id: 'quiz',
    group: 'utility',
    code: '01 · IDENTITAS',
    label: 'Temukan Identitas',
    title: 'Kuis Identitas Fantasi Unik',
    description:
      'Dapatkan nama panggilan fantasi 1-of-1 (dijamin tidak sama antar orang), makna wangsa, frekuensi Resonance, serta wilayah tinggal di DRAEVEN.',
    icon: Sparkles,
  },
  {
    id: 'map',
    group: 'utility',
    code: '02 · PETA DIMENSI',
    label: 'Peta & Koordinat',
    title: 'Peta Dunia DRAEVEN',
    description:
      'Lacak titik koordinat akurat tempat tinggalmu di peta interaktif kelima dominion beserta jarak landmark.',
    icon: Map,
  },
  {
    id: 'card',
    group: 'utility',
    code: '03 · KARTU RESMI',
    label: 'Kartu Anggota',
    title: 'Generator Kartu Anggota',
    description:
      'Cetak kartu identitas kolektor DRAEVEN dengan 4 pilihan gaya desain (Deco, VIP Pass, Editorial, Portal Ticket), kustom ukuran, warna, foto, dan barcode.',
    icon: IdCard,
  },
  {
    id: 'vocal-studio',
    group: 'utility',
    code: '04 · STUDIO VOKAL RVN',
    label: 'Uji Vokal RVN',
    title: 'Studio Resonansi Vokal RVN',
    description:
      'Rekam atau unggah klip suara RVN K-Pop, analisis pitch & stabilitas secara real-time, temukan posisi vokal/rap K-Pop idealmu, dan unduh siap audisi.',
    icon: AudioLines,
  },
  {
    id: 'chronicle',
    group: 'utility',
    code: '05 · THE CHRONICLE',
    label: 'Buku Chronicle',
    title: 'Buku Induk Nama Abadi',
    description:
      'Arsip global warga DRAEVEN yang menyegel nama fantasi unik 1-of-1, lengkap dengan pencari & pemeriksa ketersediaan nama.',
    icon: BookOpen,
  },
  // Group B: Games & Spirit Trials
  {
    id: 'dragon-care',
    group: 'game',
    code: 'GAME 01 · PENJAGA NAGA',
    label: 'Memelihara Naga',
    title: 'Rawat & Latih Naga Penjaga',
    description:
      'Beri makan kristal emerald, usap sisiknya, tidurkan di sarang, dan latih semburan api untuk menaikkan level nagamu.',
    icon: Flame,
  },
  {
    id: 'spirit-quiz',
    group: 'game',
    code: 'GAME 02 · HEWAN MITOLOGI',
    label: 'Kuis Roh Pendamping',
    title: 'Temukan Roh Mitologimu',
    description:
      'Jawab 6 pertanyaan ritual guna mengetahui hewan mitologi pendamping jiwamu: Fenrir, Phoenix, Qilin, Kitsune, Griffin, atau Leviathan.',
    icon: Shield,
  },
  {
    id: 'spirit-bond',
    group: 'game',
    code: 'GAME 03 · IKATAN ROH',
    label: 'Interaksi Roh Pendamping',
    title: 'Ruang Interaksi Roh Mitologi',
    description:
      'Ajak bicara roh mitologimu, minta ramalan harian & tips vokal RVN, beri sesajen cahaya, dan naikkan level ikatan.',
    icon: Heart,
  },
  {
    id: 'power-trial',
    group: 'game',
    code: 'GAME 04 · ELEMEN JIWA',
    label: 'Uji Jenis Kekuatan',
    title: 'Game Uji Jenis Kekuatan',
    description:
      'Hadapi permainan 3 babak (tangkap rune elemen, presisi frekuensi, dan sumpah akhir) untuk membangkitkan tipe kekuatanmu.',
    icon: Zap,
  },
  {
    id: 'relic-match',
    group: 'game',
    code: 'GAME 05 · ARSIP RELIK',
    label: 'Game Memori Relik',
    title: 'Uji Memori Segel Relik Kuno',
    description:
      'Cocokkan 8 pasang segel relik kuno DRAEVEN dengan langkah sesedikit mungkin dan cetak rekor kombo tertinggi.',
    icon: Layers,
  },
];

const VALID_TABS = new Set<string>(MAGICAL_MENUS.map((m) => m.id));

export function MagicalAppPage() {
  usePageMeta(
    "MAGICAL APP — DRAEVEN'S ENTERTAINMENT",
    'Menu terpisah utilitas identitas, peta koordinat, kartu anggota, serta 5 permainan fantasi: pelihara naga, kuis & interaksi roh mitologi, uji kekuatan, dan memori relik.'
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const { playNav, playClick } = useSound();

  const resolveTab = (): MagicalTab => {
    const param = searchParams.get('tab');
    if (param && VALID_TABS.has(param)) return param as MagicalTab;
    return 'hub';
  };

  const [activeTab, setActiveTab] = useState<MagicalTab>(resolveTab);
  const [guestBannerDismissed, setGuestBannerDismissed] = useState(false);

  const {
    user,
    authReady,
    authBusy,
    signInWithGoogle,
    identity,
    spiritBond,
    powerProfile,
    dragonState,
    vocalSummary,
    syncStatus,
    updateIdentity,
    resetLocalIdentity,
    updateSpiritBond,
  } = useFirebaseSession();

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param && VALID_TABS.has(param)) {
      setActiveTab(param as MagicalTab);
    } else {
      setActiveTab('hub');
    }
  }, [searchParams]);

  const switchTab = (tab: MagicalTab) => {
    playNav();
    setActiveTab(tab);
    if (tab === 'hub') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  };

  const utilityMenus = MAGICAL_MENUS.filter((m) => m.group === 'utility');
  const gameMenus = MAGICAL_MENUS.filter((m) => m.group === 'game');
  const activeMenu = MAGICAL_MENUS.find((m) => m.id === activeTab);

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        {/* TOP HEADER */}
        <section className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0B110E] p-6 sm:p-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <p className="text-xs font-mono tracking-[0.22em] text-[#2A7A53]">
                MAGICAL APP · {activeMenu ? activeMenu.code : 'PUSAT MENU TERPISAH'}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#E7ECE8]">
                {activeMenu ? activeMenu.title : 'MAGICAL APP & GAME FANTASI'}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#BFC8C1]/85">
                {activeMenu
                  ? activeMenu.description
                  : 'Seluruh fitur dipisahkan menjadi menu Utilitas Warga (Identitas, Peta, Kartu, Vokal RVN, Chronicle) dan 5 Game Fantasi yang terhubung ke satu Paspor Akun DRAEVEN.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {user ? (
                <Link
                  to="/akun"
                  onClick={() => playClick()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#2A7A53]/70 bg-[#10251B]/70 px-4 py-2 text-xs font-mono text-[#6EE7B7] hover:border-[#6EE7B7] hover:text-[#E7ECE8]"
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    PASPOR SAYA · {syncStatus === 'syncing' ? 'SINKRON...' : 'TERHUBUNG'}
                  </span>
                </Link>
              ) : authReady ? (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#6EE7B7]/65 bg-[#1D563A] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50"
                >
                  {authBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>MASUK GOOGLE</span>
                </button>
              ) : null}

              {activeTab !== 'hub' && (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    switchTab('hub');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#BFC8C1]/30 bg-[#080B09] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#E7ECE8] hover:border-[#2A7A53]"
                >
                  <ArrowLeft className="h-4 w-4 text-[#2A7A53]" aria-hidden="true" />
                  <span>SEMUA MENU</span>
                </button>
              )}
            </div>
          </div>

          {/* Unified 5-Pillar Citizen Dossier Strip */}
          {activeTab === 'hub' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 border-t border-[#BFC8C1]/12 pt-4">
              <button
                type="button"
                onClick={() => switchTab('quiz')}
                className="rounded-xl border border-[#BFC8C1]/14 bg-[#080B09] p-3 text-left transition-colors hover:border-[#2A7A53]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#7E8982]">
                  01 · IDENTITAS
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#E7ECE8]">
                  {identity ? identity.callName : 'Belum diungkap'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab(spiritBond ? 'spirit-bond' : 'spirit-quiz')}
                className="rounded-xl border border-[#BFC8C1]/14 bg-[#080B09] p-3 text-left transition-colors hover:border-[#2A7A53]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#7E8982]">
                  02 · ROH {spiritBond ? `LV ${spiritBond.bondLevel}` : ''}
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#E7ECE8]">
                  {spiritBond ? MYTH_SPIRITS[spiritBond.spiritId].name : 'Belum dipanggil'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab('power-trial')}
                className="rounded-xl border border-[#BFC8C1]/14 bg-[#080B09] p-3 text-left transition-colors hover:border-[#2A7A53]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#7E8982]">
                  03 · KEKUATAN
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#E7ECE8]">
                  {powerProfile ? powerProfile.name : 'Belum bangkit'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab('dragon-care')}
                className="rounded-xl border border-[#BFC8C1]/14 bg-[#080B09] p-3 text-left transition-colors hover:border-[#2A7A53]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#7E8982]">
                  04 · NAGA LV {dragonState.level}
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#E7ECE8]">
                  {dragonState.name}
                </span>
              </button>

              <button
                type="button"
                onClick={() => switchTab('vocal-studio')}
                className="col-span-2 sm:col-span-1 rounded-xl border border-[#BFC8C1]/14 bg-[#080B09] p-3 text-left transition-colors hover:border-[#2A7A53]"
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] text-[#7E8982]">
                  05 · VOKAL RVN
                </span>
                <span className="mt-1 block truncate font-serif text-base text-[#6EE7B7]">
                  {vocalSummary ? vocalSummary.recommendedRole : 'Belum diuji'}
                </span>
              </button>
            </div>
          )}

          {/* Optional Cloud Login Prompt Banner when browsing as Guest */}
          {activeTab === 'hub' && authReady && !user && !guestBannerDismissed && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#2A7A53]/45 bg-[#10251B]/55 px-4 py-3 text-xs">
              <p className="text-[#E7ECE8]/90 leading-relaxed">
                <span className="font-mono text-[#6EE7B7]">MODE TAMU AKTIF:</span> Masuk dengan
                Google agar nama fantasi 1-of-1, Spirit, Power, Naga, dan log vokal RVN tersimpan
                permanen di akunmu.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#6EE7B7]/60 bg-[#1D563A] px-3 py-1.5 font-mono text-[11px] text-[#E7ECE8] hover:bg-[#2A7A53]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>MASUK SEKARANG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGuestBannerDismissed(true)}
                  className="px-2.5 py-1.5 font-mono text-[11px] text-[#7E8982] hover:text-[#E7ECE8]"
                >
                  Nanti
                </button>
              </div>
            </div>
          )}

          {/* Quick Sub-Menu Switcher When Inside Any Feature */}
          {activeTab !== 'hub' && (
            <div className="space-y-2 border-t border-[#BFC8C1]/12 pt-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-2 text-[10px] font-mono tracking-[0.16em] text-[#7E8982]">
                  UTILITAS:
                </span>
                {utilityMenus.map((m) => {
                  const Icon = m.icon;
                  const active = activeTab === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => switchTab(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#2A7A53] bg-[#10251B] text-[#E7ECE8]'
                          : 'border-[#BFC8C1]/15 bg-[#080B09] text-[#BFC8C1]/80 hover:text-[#E7ECE8]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-2 text-[10px] font-mono tracking-[0.16em] text-[#7E8982]">
                  GAME:
                </span>
                {gameMenus.map((m) => {
                  const Icon = m.icon;
                  const active = activeTab === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => switchTab(m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#2A7A53] bg-[#10251B] text-[#E7ECE8]'
                          : 'border-[#BFC8C1]/15 bg-[#080B09] text-[#BFC8C1]/80 hover:text-[#E7ECE8]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* HUB VIEW: CLEARLY SEPARATED UTILITIES VS GAMES */}
        {activeTab === 'hub' && (
          <div className="space-y-8">
            {/* Group 1: Magical Games */}
            <section aria-label="Menu Game & Ritual Fantasi" className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#BFC8C1]/12 pb-3">
                <div className="flex items-center gap-2.5">
                  <Gamepad2 className="h-5 w-5 text-[#6EE7B7]" aria-hidden="true" />
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#E7ECE8]">
                    Menu Game &amp; Roh Pendamping
                  </h2>
                </div>
                <span className="text-xs font-mono text-[#7E8982]">5 GAME INTERAKTIF</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {gameMenus.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#2A7A53]/40 bg-[#0D1410] p-6 transition-colors hover:border-[#6EE7B7]/75"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono tracking-[0.16em] text-[#6EE7B7]">
                            {item.code}
                          </span>
                          <Icon className="h-5 w-5 text-[#2A7A53]" aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 font-serif text-2xl text-[#E7ECE8]">{item.label}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#BFC8C1]/85">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-6 pt-3 border-t border-[#BFC8C1]/10">
                        <button
                          type="button"
                          onClick={() => switchTab(item.id)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2.5 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53]"
                        >
                          <span>BUKA {item.label.toUpperCase()}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Group 2: Citizen Utilities */}
            <section aria-label="Menu Utilitas Warga DRAEVEN" className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#BFC8C1]/12 pb-3">
                <div className="flex items-center gap-2.5">
                  <IdCard className="h-5 w-5 text-[#2A7A53]" aria-hidden="true" />
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#E7ECE8]">
                    Menu Utilitas Warga, Vokal RVN &amp; Chronicle
                  </h2>
                </div>
                <span className="text-xs font-mono text-[#7E8982]">
                  {utilityMenus.length} UTILITAS RESMI
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {utilityMenus.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-6 transition-colors hover:border-[#2A7A53]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono tracking-[0.16em] text-[#2A7A53]">
                            {item.code}
                          </span>
                          <Icon className="h-5 w-5 text-[#BFC8C1]/80" aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 font-serif text-2xl text-[#E7ECE8]">{item.label}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#BFC8C1]/85">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-6 pt-3 border-t border-[#BFC8C1]/10">
                        <button
                          type="button"
                          onClick={() => switchTab(item.id)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2.5 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:border-[#2A7A53] hover:bg-[#10251B]"
                        >
                          <span>BUKA {item.label.toUpperCase()}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ISOLATED FEATURE VIEWS */}
        {activeTab !== 'hub' && (
          <section aria-live="polite">
            {activeTab === 'quiz' && (
              <IdentityQuizTab
                identity={identity}
                onIdentityGenerated={(next) => {
                  void updateIdentity(next, false);
                }}
                onResetIdentity={() => {
                  resetLocalIdentity();
                }}
                onGoToMap={() => switchTab('map')}
                onGoToCard={() => switchTab('card')}
                onGoToChronicle={() => switchTab('chronicle')}
              />
            )}

            {activeTab === 'map' && (
              <DraevenWorldMapTab
                identity={identity}
                onGoToQuiz={() => switchTab('quiz')}
              />
            )}

            {activeTab === 'card' && (
              <MembershipCardTab
                identity={identity}
                onGoToQuiz={() => switchTab('quiz')}
              />
            )}

            {activeTab === 'vocal-studio' && <RvnVocalStudioTab />}

            {activeTab === 'chronicle' && (
              <ChronicleRegistryTab
                identity={identity}
                onIdentityUpdated={(next) => {
                  void updateIdentity(next, false);
                }}
                onGoToQuiz={() => switchTab('quiz')}
              />
            )}

            {activeTab === 'dragon-care' && <DragonCareGame />}

            {activeTab === 'spirit-quiz' && (
              <SpiritCompanionQuiz
                currentBond={spiritBond}
                onSpiritBonded={(bond) => updateSpiritBond(bond)}
                onGoToInteraction={() => switchTab('spirit-bond')}
              />
            )}

            {activeTab === 'spirit-bond' && (
              <SpiritInteractionGame
                bond={spiritBond}
                onBondChange={(next) => updateSpiritBond(next)}
                onGoToQuiz={() => switchTab('spirit-quiz')}
              />
            )}

            {activeTab === 'power-trial' && <PowerDiscoveryGame />}

            {activeTab === 'relic-match' && <RelicMemoryGame />}
          </section>
        )}
      </div>
    </Layout>
  );
}
