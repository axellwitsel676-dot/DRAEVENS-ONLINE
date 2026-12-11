import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  Loader2,
  LogIn,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAllAnnouncementsForAdmin,
  fetchPublicAnnouncements,
  updateAnnouncement,
  type AnnouncementCategory,
  type AnnouncementRecord,
} from '../firebase/chronicleService';

const CATEGORY_META: Record<
  AnnouncementCategory,
  { label: string; colorClass: string; borderClass: string }
> = {
  audition: {
    label: 'Audisi & Seleksi',
    colorClass: 'text-[#6EE7B7]',
    borderClass: 'border-[#2A7A53]/45',
  },
  schedule: {
    label: 'Debut & Jadwal',
    colorClass: 'text-[#E7ECE8]',
    borderClass: 'border-[#BFC8C1]/25',
  },
  lore: {
    label: 'Lore & Sistem',
    colorClass: 'text-[#BFC8C1]',
    borderClass: 'border-[#BFC8C1]/20',
  },
  urgent: {
    label: 'Penting / Mendesak',
    colorClass: 'text-amber-300',
    borderClass: 'border-amber-400/50',
  },
};

function formatDateId(ms: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Baru saja';
  }
}

export function AnnouncementsPage() {
  usePageMeta(
    "PENGUMUMAN RESMI — DRAEVEN'S ENTERTAINMENT",
    'Buletin resmi pengumuman audisi, jadwal debut, pembaruan lore, dan informasi agensi DRAEVEN’S ENTERTAINMENT.'
  );

  const { playClick, playLock } = useSound();
  const { user, isAdmin } = useFirebaseSession();

  const [items, setItems] = useState<AnnouncementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'all' | AnnouncementCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Admin Composer States
  const [showComposer, setShowComposer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('audition');
  const [authorLabel, setAuthorLabel] = useState("Manajemen DRAEVEN'S");
  const [body, setBody] = useState('');
  const [actionLabel, setActionLabel] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const list = isAdmin
        ? await fetchAllAnnouncementsForAdmin(50)
        : await fetchPublicAnnouncements(25);
      setItems(list);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('audition');
    setAuthorLabel("Manajemen DRAEVEN'S");
    setBody('');
    setActionLabel('');
    setActionUrl('');
    setIsPinned(false);
    setIsPublished(true);
  };

  const handleOpenEdit = (item: AnnouncementRecord) => {
    playClick();
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setAuthorLabel(item.authorLabel || "Manajemen DRAEVEN'S");
    setBody(item.body);
    setActionLabel(item.actionLabel);
    setActionUrl(item.actionUrl);
    setIsPinned(item.isPinned);
    setIsPublished(item.isPublished);
    setShowComposer(true);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || submitting) return;

    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    const cleanAuthor = authorLabel.trim() || "Manajemen DRAEVEN'S";
    const cleanUrl = actionUrl.trim();

    if (cleanTitle.length < 3) {
      setFeedback({ type: 'err', text: 'Judul pengumuman minimal 3 karakter.' });
      return;
    }
    if (cleanBody.length < 8) {
      setFeedback({ type: 'err', text: 'Isi pengumuman minimal 8 karakter.' });
      return;
    }
    if (cleanUrl && !/^(\/[a-zA-Z0-9\-_/?=&]+|https:\/\/.+)$/.test(cleanUrl)) {
      setFeedback({
        type: 'err',
        text: 'Tautan tombol harus diawali "/" (rute internal seperti /pendaftaran) atau "https://".',
      });
      return;
    }

    playLock();
    setSubmitting(true);
    setFeedback(null);

    try {
      const payload = {
        title: cleanTitle,
        body: cleanBody,
        category,
        authorLabel: cleanAuthor,
        actionLabel: actionLabel.trim(),
        actionUrl: cleanUrl,
        isPinned,
        isPublished,
      };

      if (editingId) {
        await updateAnnouncement(editingId, payload);
        setFeedback({ type: 'ok', text: `Pengumuman "${cleanTitle}" berhasil diperbarui.` });
      } else {
        await createAnnouncement(user, payload);
        setFeedback({
          type: 'ok',
          text: isPublished
            ? `Pengumuman "${cleanTitle}" resmi diterbitkan ke semua pengunjung.`
            : `Draf pengumuman "${cleanTitle}" disimpan (belum dipublikasikan).`,
        });
      }

      resetForm();
      setShowComposer(false);
      await loadAnnouncements();
    } catch {
      setFeedback({
        type: 'err',
        text: 'Gagal menyimpan pengumuman. Pastikan kamu masuk dengan akun Google admin.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickToggle = async (
    item: AnnouncementRecord,
    patch: Partial<Pick<AnnouncementRecord, 'isPinned' | 'isPublished'>>
  ) => {
    if (!isAdmin || busyId) return;
    playClick();
    setBusyId(item.id);
    setFeedback(null);
    try {
      await updateAnnouncement(item.id, {
        title: item.title,
        body: item.body,
        category: item.category,
        authorLabel: item.authorLabel,
        actionLabel: item.actionLabel,
        actionUrl: item.actionUrl,
        isPinned: patch.isPinned ?? item.isPinned,
        isPublished: patch.isPublished ?? item.isPublished,
      });
      await loadAnnouncements();
    } catch {
      setFeedback({ type: 'err', text: `Gagal memperbarui status "${item.title}".` });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: AnnouncementRecord) => {
    if (!isAdmin || busyId) return;
    playClick();
    setBusyId(item.id);
    setFeedback(null);
    try {
      await deleteAnnouncement(item.id);
      setConfirmDeleteId(null);
      setFeedback({ type: 'ok', text: `Pengumuman "${item.title}" dihapus.` });
      await loadAnnouncements();
    } catch {
      setFeedback({ type: 'err', text: `Gagal menghapus pengumuman "${item.title}".` });
    } finally {
      setBusyId(null);
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.authorLabel.toLowerCase().includes(q)
      );
    });
  }, [items, categoryFilter, searchQuery]);

  return (
    <Layout hideFooterKeepers>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
        {/* Header Section */}
        <section className="rounded-2xl border border-[#BFC8C1]/20 bg-gradient-to-b from-[#10251B]/60 via-[#0D1310] to-[#080B09] p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.2em] text-[#6EE7B7]">
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BULETIN RESMI · DRAEVEN’S ENTERTAINMENT</span>
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#E7ECE8] text-balance">
              Papan Pengumuman Resmi
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#BFC8C1]/90">
              Informasi resmi hasil seleksi audisi, jadwal debut unit, pembaruan fitur dimensi, dan
              pengumuman penting dari pengelola agensi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  if (showComposer) {
                    resetForm();
                    setShowComposer(false);
                  } else {
                    resetForm();
                    setShowComposer(true);
                  }
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#6EE7B7]/70 bg-[#1D563A] px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{showComposer ? 'Tutup Editor Pengumuman' : 'Buat Pengumuman Baru'}</span>
              </button>
            ) : !user ? (
              <Link
                to="/akun"
                onClick={() => playClick()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2 text-xs font-mono text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#E7ECE8] whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                <span>Masuk Admin</span>
              </Link>
            ) : null}

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                playClick();
                void loadAnnouncements();
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2 text-xs font-mono text-[#E7ECE8] hover:border-[#2A7A53] whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#6EE7B7]' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          </div>
        </section>

        {/* Admin Mode Indicator */}
        {isAdmin && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#6EE7B7]/35 bg-[#0B120E] px-5 py-3.5 text-xs">
            <div className="flex items-center gap-2 text-[#6EE7B7]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Mode Admin Aktif: Kamu dapat menerbitkan, menyematkan (pin), menyembunyikan draf,
                dan menghapus pengumuman secara langsung.
              </span>
            </div>
            <Link
              to="/pendaftaran?tab=admin"
              onClick={() => playClick()}
              className="font-mono text-[#E7ECE8] hover:text-[#6EE7B7] whitespace-nowrap shrink-0"
            >
              Buka Konsol Seleksi Audisi →
            </Link>
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              feedback.type === 'ok'
                ? 'border-[#6EE7B7]/45 bg-[#10251B]/60 text-[#6EE7B7]'
                : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Admin Announcement Composer */}
        {isAdmin && showComposer && (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-2xl border border-[#6EE7B7]/50 bg-[#0D1310] p-6 sm:p-8 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BFC8C1]/12 pb-4">
              <div>
                <p className="text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                  EDITOR PENGUMUMAN ADMIN
                </p>
                <h2 className="mt-1 font-serif text-3xl text-[#E7ECE8]">
                  {editingId ? 'Edit Pengumuman Resmi' : 'Terbitkan Pengumuman Baru'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowComposer(false);
                }}
                className="rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2 text-xs text-[#BFC8C1] hover:text-[#E7ECE8]"
              >
                Batal
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="md:col-span-2 block space-y-1.5">
                <span className="block text-xs font-mono text-[#BFC8C1]">
                  JUDUL PENGUMUMAN *
                </span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Pengumuman Lolos Audisi Gelombang 1 & Jadwal Debut"
                  className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#BFC8C1]">KATEGORI *</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                  className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                >
                  <option value="audition">Audisi &amp; Seleksi</option>
                  <option value="schedule">Debut &amp; Jadwal</option>
                  <option value="lore">Lore &amp; Sistem</option>
                  <option value="urgent">Penting / Mendesak</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-xs font-mono text-[#BFC8C1]">ISI PENGUMUMAN *</span>
              <textarea
                required
                rows={5}
                maxLength={1200}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Tulis informasi lengkap, daftar nama trainee yang lolos, jadwal briefing, atau panduan terbaru..."
                className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#BFC8C1]">PENGIRIM / PENANDA</span>
                <input
                  type="text"
                  maxLength={48}
                  value={authorLabel}
                  onChange={(e) => setAuthorLabel(e.target.value)}
                  placeholder="Manajemen DRAEVEN'S"
                  className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#BFC8C1]">
                  TEKS TOMBOL TAUTAN (OPSIONAL)
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={actionLabel}
                  onChange={(e) => setActionLabel(e.target.value)}
                  placeholder="Mis. Cek Status Pendaftaran"
                  className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#BFC8C1]">
                  TUJUAN TAUTAN (OPSIONAL)
                </span>
                <input
                  type="text"
                  maxLength={200}
                  value={actionUrl}
                  onChange={(e) => setActionUrl(e.target.value)}
                  placeholder="/pendaftaran atau https://..."
                  className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#BFC8C1]/12 pt-4">
              <div className="flex flex-wrap items-center gap-6 text-xs text-[#E7ECE8]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="h-4 w-4 accent-[#2A7A53]"
                  />
                  <span>Sematkan di paling atas (Pin)</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 accent-[#2A7A53]"
                  />
                  <span>Publikasikan sekarang</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#6EE7B7]/70 bg-[#1D563A] px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-[#6EE7B7]" />
                )}
                <span>
                  {submitting
                    ? 'MENYIMPAN...'
                    : editingId
                    ? 'SIMPAN PERUBAHAN'
                    : 'TERBITKAN PENGUMUMAN'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Filter & Search Bar */}
        <section className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#BFC8C1]/12 pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'audition', label: 'Audisi & Seleksi' },
                  { id: 'schedule', label: 'Debut & Jadwal' },
                  { id: 'lore', label: 'Lore & Sistem' },
                  { id: 'urgent', label: 'Penting' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    setCategoryFilter(tab.id);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === tab.id
                      ? 'border-[#2A7A53] bg-[#10251B] text-[#E7ECE8]'
                      : 'border-[#BFC8C1]/15 bg-[#080B09] text-[#BFC8C1]/80 hover:text-[#E7ECE8]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pengumuman..."
              aria-label="Cari pengumuman"
              className="w-full lg:w-64 rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3.5 py-2 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2.5 text-xs font-mono text-[#7E8982]">
              <Loader2 className="h-4 w-4 animate-spin text-[#6EE7B7]" />
              <span>MEMUAT PENGUMUMAN RESMI...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Bell className="mx-auto h-7 w-7 text-[#7E8982]" aria-hidden="true" />
              <p className="font-serif text-2xl text-[#E7ECE8]">Belum Ada Pengumuman Terbaru</p>
              <p className="text-xs text-[#7E8982]">
                Pengumuman resmi dari pengelola DRAEVEN’S akan tampil di sini segera setelah
                diterbitkan.
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowComposer(true);
                  }}
                  className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-5 py-2.5 text-xs font-medium text-[#E7ECE8] hover:bg-[#2A7A53]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Buat Pengumuman Pertama</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((item) => {
                const cat = CATEGORY_META[item.category];
                const busyRow = busyId === item.id;
                const isInternalUrl = item.actionUrl.startsWith('/');

                return (
                  <article
                    key={item.id}
                    className={`rounded-xl border bg-[#080B09] p-5 sm:p-6 space-y-3.5 ${
                      item.isPinned ? 'border-[#6EE7B7]/45' : cat.borderClass
                    }`}
                  >
                    {/* Metadata strip (no pill clutter) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BFC8C1]/10 pb-3 text-[11px] font-mono">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={cat.colorClass}>{cat.label}</span>
                        {item.isPinned && (
                          <>
                            <span className="text-[#7E8982]" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#6EE7B7]">
                              <Pin className="h-3 w-3" aria-hidden="true" />
                              DISEMATKAN
                            </span>
                          </>
                        )}
                        {!item.isPublished && (
                          <>
                            <span className="text-[#7E8982]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-amber-300">DRAF TERSEMBUNYI</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[#7E8982] tabular-nums">
                        <span>{item.authorLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateId(item.updatedAtMs)}</span>
                      </div>
                    </div>

                    <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#E7ECE8]">
                      {item.title}
                    </h2>

                    <p className="text-sm sm:text-base leading-relaxed text-[#E7ECE8]/88 whitespace-pre-line">
                      {item.body}
                    </p>

                    {item.actionUrl && item.actionLabel && (
                      <div className="pt-1">
                        {isInternalUrl ? (
                          <Link
                            to={item.actionUrl}
                            onClick={() => playClick()}
                            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#6EE7B7] hover:text-white"
                          >
                            <span>{item.actionLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        ) : (
                          <a
                            href={item.actionUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => playClick()}
                            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#6EE7B7] hover:text-white"
                          >
                            <span>{item.actionLabel}</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}

                    {/* Admin Controls */}
                    {isAdmin && (
                      <div className="border-t border-[#BFC8C1]/10 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busyRow}
                            onClick={() => handleOpenEdit(item)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-3 py-1.5 text-[#E7ECE8] hover:border-[#2A7A53]"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            disabled={busyRow}
                            onClick={() =>
                              void handleQuickToggle(item, { isPinned: !item.isPinned })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-3 py-1.5 text-[#BFC8C1] hover:text-[#6EE7B7]"
                          >
                            <Pin className="h-3 w-3" />
                            <span>{item.isPinned ? 'Lepas Pin' : 'Sematkan'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={busyRow}
                            onClick={() =>
                              void handleQuickToggle(item, { isPublished: !item.isPublished })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#0D1310] px-3 py-1.5 text-[#BFC8C1] hover:text-[#E7ECE8]"
                          >
                            {item.isPublished ? (
                              <>
                                <EyeOff className="h-3 w-3" />
                                <span>Sembunyikan</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3 text-[#6EE7B7]" />
                                <span>Publikasikan</span>
                              </>
                            )}
                          </button>
                        </div>

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyRow}
                              onClick={() => void handleDelete(item)}
                              className="rounded-lg border border-rose-400/50 bg-rose-950/40 px-3 py-1.5 text-rose-200 hover:bg-rose-900/50"
                            >
                              Konfirmasi Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-[#7E8982] hover:text-[#E7ECE8]"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[#7E8982] hover:text-rose-300"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
