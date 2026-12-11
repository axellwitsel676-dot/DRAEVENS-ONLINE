import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Compass,
  DoorOpen,
  Film,
  LogIn,
  Megaphone,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { KeepersSection } from './KeepersSection';
import { DRAEVEN_LOGO_URL } from '../data/draevenData';
import { draevenConfig } from '../data/draevenConfig';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';

const NAV_ITEMS = [
  { to: '/', label: 'HOME', icon: Compass },
  { to: '/lore', label: 'LORE', icon: BookOpen },
  { to: '/magical-app', label: 'MAGICAL APP', icon: Sparkles },
  { to: '/editing-app', label: 'EDITING APP', icon: Film },
  { to: '/pendaftaran', label: 'PENDAFTARAN', icon: DoorOpen },
];

export function Layout({
  children,
  hideFooterKeepers = false,
}: {
  children: ReactNode;
  hideFooterKeepers?: boolean;
}) {
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { soundEnabled, toggleSound, playNav, playClick } = useSound();
  const { user, isAdmin, identity } = useFirebaseSession();

  const accountShortLabel = user
    ? isAdmin
      ? 'ADMIN'
      : (identity?.givenName || user.displayName?.split(' ')[0] || 'AKUN')
          .toUpperCase()
          .slice(0, 12)
    : 'MASUK';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      const targetId = location.hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.pathname, location.hash, location.search]);

  const isNavActive = (path: string, isActive: boolean) => {
    if (path === '/lore') {
      return (
        isActive ||
        location.pathname.startsWith('/dominions') ||
        location.pathname === '/system' ||
        location.pathname === '/archive'
      );
    }
    if (path === '/editing-app') {
      return (
        isActive ||
        location.pathname === '/editing-cover' ||
        location.pathname === '/tiktok-cover' ||
        location.pathname === '/edit-ccl'
      );
    }
    if (path === '/pendaftaran') {
      return isActive || location.pathname === '/gate';
    }
    return isActive;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080B09] text-[#E7ECE8]">
      {/* Top Navigation Bar */}
      <header
        className={`sticky top-0 z-40 h-14 lg:h-16 border-b transition-colors duration-200 backdrop-blur-md ${
          scrolled
            ? 'border-[#BFC8C1]/20 bg-[#080B09]/95'
            : 'border-[#BFC8C1]/12 bg-[#080B09]/85'
        }`}
      >
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Side Drawer Trigger (Mobile) + Brand Lockup */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                setDrawerOpen(true);
              }}
              aria-label="Buka menu navigasi samping"
              aria-expanded={drawerOpen}
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#BFC8C1]/25 bg-[#0D1310] text-[#E7ECE8] hover:border-[#2A7A53]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <Link
              to="/"
              onClick={() => playNav()}
              className="inline-flex items-center gap-2 font-serif text-base sm:text-lg font-semibold tracking-[0.16em] text-[#E7ECE8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2A7A53]"
            >
              <span className="relative h-7 w-7 sm:h-8 sm:w-8 overflow-hidden rounded-full border border-[#BFC8C1]/35 bg-[#080B09] shrink-0">
                <img
                  src={DRAEVEN_LOGO_URL}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover scale-110"
                />
              </span>
              <span>DRAEVEN’S</span>
            </Link>
          </div>

          {/* Zone 2: Top Segmented Navigation (Desktop) */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-0.5 rounded-xl border border-[#BFC8C1]/15 bg-[#0D1310]/90 p-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => playNav()}
                  className={({ isActive }) => {
                    const active = isNavActive(item.to, isActive);
                    return `inline-flex items-center gap-1.5 rounded-lg px-2.5 xl:px-3 py-1.5 text-[10.5px] xl:text-[11px] font-medium tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#10251B] text-[#E7ECE8] border border-[#2A7A53]/70'
                        : 'text-[#BFC8C1]/80 hover:text-[#E7ECE8] border border-transparent'
                    }`;
                  }}
                >
                  <Icon className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Zone 3: Sound FX Toggle + Replay Gate Ritual + Login / Passport */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Nonaktifkan Sound FX' : 'Aktifkan Sound FX'}
              title={
                soundEnabled ? 'Sound FX Aktif (klik untuk matikan)' : 'Sound FX Mati (klik untuk nyalakan)'
              }
              className="inline-flex min-h-[36px] lg:min-h-[38px] items-center gap-1.5 rounded-lg border border-[#BFC8C1]/25 bg-[#0D1310] px-2.5 sm:px-3 py-1.5 text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] transition-colors hover:border-[#2A7A53] hover:text-[#E7ECE8] whitespace-nowrap shrink-0"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
                  <span className="hidden sm:inline">SFX ON</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-[#7E8982]" aria-hidden="true" />
                  <span className="hidden sm:inline">SFX OFF</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                window.dispatchEvent(new Event('draeven:replay-ritual'));
              }}
              className="hidden sm:inline-flex min-h-[36px] lg:min-h-[38px] items-center gap-1.5 rounded-lg border border-[#BFC8C1]/25 bg-[#0D1310] px-2.5 sm:px-3 py-1.5 text-[11px] font-mono tracking-[0.12em] text-[#BFC8C1] transition-colors hover:border-[#2A7A53] hover:text-[#E7ECE8] whitespace-nowrap shrink-0"
              title="Putar ulang ritual pembukaan gerbang"
            >
              <RotateCcw className="h-3 w-3 text-[#2A7A53]" aria-hidden="true" />
              <span>RITUAL</span>
            </button>

            <NavLink
              to="/akun"
              onClick={() => playNav()}
              aria-label={user ? 'Buka Paspor Akun DRAEVEN' : 'Masuk ke Akun DRAEVEN'}
              className={({ isActive }) =>
                `inline-flex min-h-[36px] lg:min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-[11px] font-mono tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#6EE7B7] bg-[#1D563A] text-[#E7ECE8]'
                    : user
                    ? 'border-[#2A7A53]/70 bg-[#10251B] text-[#6EE7B7] hover:border-[#6EE7B7] hover:text-[#E7ECE8]'
                    : 'border-[#6EE7B7]/60 bg-[#1D563A] text-[#E7ECE8] hover:bg-[#2A7A53]'
                }`
              }
            >
              {user ? (
                isAdmin ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7] shrink-0" aria-hidden="true" />
                ) : user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    aria-hidden="true"
                    className="h-4 w-4 rounded-full object-cover border border-[#6EE7B7]/60 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-[#6EE7B7] shrink-0" aria-hidden="true" />
                )
              ) : (
                <LogIn className="h-3.5 w-3.5 text-[#6EE7B7] shrink-0" aria-hidden="true" />
              )}
              <span>{accountShortLabel}</span>
            </NavLink>
          </div>
        </div>
      </header>

      {/* Left Side Drawer Menu (Mobile & Tablet) */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.1 : 0.2 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-[#080B09]/80 backdrop-blur-sm lg:hidden"
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: shouldReduceMotion ? 0.12 : 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              aria-label="Menu Samping DRAEVEN'S"
              className="flex h-full w-72 max-w-[82vw] flex-col justify-between border-r border-[#BFC8C1]/20 bg-[#080B09] p-5"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-[#BFC8C1]/12 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-8 w-8 overflow-hidden rounded-full border border-[#BFC8C1]/35 bg-[#080B09]">
                      <img
                        src={DRAEVEN_LOGO_URL}
                        alt=""
                        aria-hidden="true"
                        className="h-full w-full object-cover scale-110"
                      />
                    </span>
                    <span className="font-serif text-base font-semibold tracking-[0.16em] text-[#E7ECE8]">
                      DRAEVEN’S
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Tutup menu samping"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#BFC8C1]/20 text-[#BFC8C1] hover:text-[#E7ECE8]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav aria-label="Menu Utama Samping" className="space-y-1.5">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/'}
                        onClick={() => {
                          playNav();
                          setDrawerOpen(false);
                        }}
                        className={({ isActive }) => {
                          const active = isNavActive(item.to, isActive);
                          return `flex items-center gap-3 rounded-xl border px-4 py-3 text-xs font-medium tracking-[0.14em] transition-colors ${
                            active
                              ? 'border-[#2A7A53]/80 bg-[#10251B] text-[#E7ECE8]'
                              : 'border-transparent text-[#BFC8C1]/85 hover:bg-[#0D1310] hover:text-[#E7ECE8]'
                          }`;
                        }}
                      >
                        <Icon className="h-4 w-4 text-[#2A7A53] shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                  <NavLink
                    to="/pengumuman"
                    onClick={() => {
                      playNav();
                      setDrawerOpen(false);
                    }}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl border px-4 py-3 text-xs font-medium tracking-[0.14em] transition-colors ${
                        isActive
                          ? 'border-[#2A7A53]/80 bg-[#10251B] text-[#E7ECE8]'
                          : 'border-transparent text-[#BFC8C1]/85 hover:bg-[#0D1310] hover:text-[#E7ECE8]'
                      }`
                    }
                  >
                    <Megaphone className="h-4 w-4 text-[#2A7A53] shrink-0" aria-hidden="true" />
                    <span>PENGUMUMAN</span>
                  </NavLink>
                </nav>
              </div>

              <div className="border-t border-[#BFC8C1]/12 pt-4 space-y-2">
                {isAdmin && (
                  <Link
                    to="/pendaftaran?tab=admin"
                    onClick={() => {
                      playNav();
                      setDrawerOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl border border-[#6EE7B7]/60 bg-[#1D563A] px-4 py-2.5 text-xs font-mono tracking-[0.12em] text-[#E7ECE8] hover:bg-[#2A7A53]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                    <span>MODE ADMIN · SELEKSI</span>
                  </Link>
                )}
                <Link
                  to="/akun"
                  onClick={() => {
                    playNav();
                    setDrawerOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-[#2A7A53]/70 bg-[#10251B] px-4 py-2.5 text-xs font-mono tracking-[0.12em] text-[#E7ECE8] hover:bg-[#1D563A]"
                >
                  {user ? (
                    <UserCheck className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                  ) : (
                    <LogIn className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                  )}
                  <span>{user ? `PASPOR · ${accountShortLabel}` : 'MASUK DENGAN GOOGLE'}</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setDrawerOpen(false);
                    window.dispatchEvent(new Event('draeven:replay-ritual'));
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-[#BFC8C1]/20 bg-[#0D1310] px-4 py-2.5 text-xs font-mono tracking-[0.12em] text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#E7ECE8]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
                  <span>ULANGI RITUAL GERBANG</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1">{children}</main>

      {!hideFooterKeepers && <KeepersSection id="contact" />}

      {/* Clean Footer */}
      <footer className="border-t border-[#BFC8C1]/12 bg-[#060907] pt-10 pb-10 px-5 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-[#BFC8C1]/10">
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-10 overflow-hidden rounded-full border border-[#BFC8C1]/30 bg-[#080B09] shrink-0">
                <img
                  src={DRAEVEN_LOGO_URL}
                  alt="Logo DRAEVEN'S ENTERTAINMENT"
                  className="h-full w-full object-cover scale-110"
                />
              </div>
              <div>
                <p className="font-serif text-base tracking-[0.16em] text-[#E7ECE8]">
                  DRAEVEN’S ENTERTAINMENT
                </p>
                <p className="font-serif italic text-xs text-[#BFC8C1]/75">
                  Beyond Reality, Beneath Existence.
                </p>
              </div>
            </div>

            <nav aria-label="Menu Footer" className="flex flex-wrap items-center gap-6">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="text-xs tracking-[0.14em] text-[#BFC8C1]/80 hover:text-[#E7ECE8] whitespace-nowrap"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/pengumuman"
                className="text-xs tracking-[0.14em] text-[#6EE7B7] hover:text-white whitespace-nowrap"
              >
                PENGUMUMAN
              </Link>
            </nav>
          </div>

          <div className="pt-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#7E8982]">
            <p className="max-w-xl leading-relaxed">
              An independent fan-made RVN entertainment project. DRAEVEN’S merupakan proyek
              komunitas kreatif dan tidak berafiliasi dengan agensi K-pop atau perusahaan hiburan
              nyata.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] shrink-0">
              <span>CP: Xevian · 0881036802811</span>
              <span aria-hidden="true">·</span>
              {draevenConfig.socials.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#BFC8C1]/85 hover:text-[#6EE7B7] transition-colors"
                >
                  {soc.platform}: {soc.id === 'whatsapp-channel' ? 'Channel WA' : soc.handle}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
