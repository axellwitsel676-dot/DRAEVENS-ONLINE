import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  MessageSquare,
  Mic,
  Palette,
  RefreshCw,
  Save,
  Shield,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { DimensionalImage } from '../components/DimensionalImage';
import { KeepersSection } from '../components/KeepersSection';
import { HERO_GATE_IMAGE } from '../data/draevenData';
import { draevenConfig } from '../data/draevenConfig';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import {
  createAuditionSample,
  fetchAllAuditionApplications,
  fetchAllJudgeEvaluations,
  fetchAllJudgeSessions,
  fetchAllSamplesForAdmin,
  fetchJudgeAccessSettings,
  fetchMyAuditionSamples,
  fetchRecruitmentSettings,
  reviewAuditionApplication,
  reviewAuditionSample,
  revokeJudgeSession,
  saveJudgeAccessSettings,
  saveRecruitmentSettings,
  submitAuditionApplication,
  uploadSampleMediaFile,
  type ApplicantTrack,
  type AuditionApplicationRecord,
  type AuditionPathway,
  type AuditionSampleRecord,
  type AuditionStatus,
  type JudgeEvaluationRecord,
  type JudgeRecommendation,
  type JudgeSessionRecord,
  type MemberRole,
  type RecruitmentSettingsRecord,
  type SampleCategory,
  type SampleMediaKind,
  type SampleVisibility,
} from '../firebase/chronicleService';
import { RegistrationSampleFields } from '../components/RegistrationSampleFields';
import { ApplicantSamplesManager } from '../components/ApplicantSamplesManager';
import { JudgesConsole } from '../components/JudgesConsole';
import { SampleMediaViewer } from '../components/SampleMediaViewer';

const TRAINEE_DIVISIONS = ['Vocal', 'Rap'] as const;

const EDITOR_SPECIALIZATIONS: Array<{
  label: string;
  category: SampleCategory;
  desc: string;
}> = [
  { label: 'Editor Poster', category: 'staff-editor-poster', desc: 'Poster debut, flyer & promosi' },
  { label: 'Editor Video', category: 'staff-editor-video', desc: 'Edit video RVN, TikTok & Reels' },
  { label: 'Editor Event', category: 'staff-editor-event', desc: 'Kebutuhan visual & konten event' },
  { label: 'Editor CCL', category: 'staff-editor-ccl', desc: 'Color Coded Lyrics & line dist' },
  { label: 'Editor MVL', category: 'staff-editor-mvl', desc: 'Music Video Lyric & visual MVL' },
  { label: 'All Rounder', category: 'staff-editor-all', desc: 'Menguasai semua divisi editing' },
];

function getEditorCategoryFromLabel(label: string): SampleCategory {
  const found = EDITOR_SPECIALIZATIONS.find(
    (item) => item.label.toLowerCase() === label.trim().toLowerCase()
  );
  return found ? found.category : 'staff-editor-poster';
}

function getEditorLabelFromCategory(cat: SampleCategory): string {
  const found = EDITOR_SPECIALIZATIONS.find((item) => item.category === cat);
  return found ? found.label : 'Editor Poster';
}

function getTrackDisplayLabel(track: ApplicantTrack): string {
  if (track === 'editor') return 'EDITOR (WAJIB SAMPLE)';
  if (track === 'staff') return 'STAFF · THE COVENANT (WAWANCARA)';
  return 'TRAINEE (VOCAL / RAP)';
}

const ROLE_LABELS: Record<MemberRole, string> = {
  audition: 'Tahap Audisi',
  trainee: 'Trainee · THE DISCOVERED',
  idol: 'Idol · THE AWAKENED',
  staff: 'Staff · THE COVENANT',
  petinggi: 'Petinggi · THE SOVEREIGN',
};

const STATUS_META: Record<
  AuditionStatus,
  { label: string; desc: string; borderClass: string; textClass: string }
> = {
  pending: {
    label: 'MENUNGGU TINJAUAN',
    desc: 'Berkas pendaftaranmu masih dalam antrean peninjauan dewan manajemen DRAEVEN’S. Periksa kembali secara berkala.',
    borderClass: 'border-[#BFC8C1]/35 bg-[#080B09]',
    textClass: 'text-[#E7ECE8]',
  },
  reviewing: {
    label: 'TAHAP EVALUASI / TRIAL',
    desc: 'Kamu lolos ke tahap evaluasi lanjutan / masa percobaan (trial). Pantau catatan admin dan pesan di kontakmu.',
    borderClass: 'border-amber-400/50 bg-amber-950/20',
    textClass: 'text-amber-200',
  },
  accepted: {
    label: 'SELAMAT! LOLOS · DITERIMA RESMI',
    desc: 'Pintu dimensi terbuka untukmu! Kamu dinyatakan lolos dan kini tercatat aktif di Buku Chronicle Anggota DRAEVEN’S.',
    borderClass: 'border-[#6EE7B7]/65 bg-[#10251B]/70',
    textClass: 'text-[#6EE7B7]',
  },
  rejected: {
    label: 'BELUM LOLOS GELOMBANG INI',
    desc: 'Pada gelombang ini kamu belum lolos seleksi. Perbarui catatan pengalaman atau sampel vokalamu lalu daftar ulang.',
    borderClass: 'border-rose-400/45 bg-rose-950/20',
    textClass: 'text-rose-200',
  },
  inactive: {
    label: 'STATUS NONAKTIF',
    desc: 'Status pendaftaran atau keanggotaanmu saat ini dinonaktifkan sementara oleh pengelola.',
    borderClass: 'border-[#7E8982]/40 bg-[#080B09]',
    textClass: 'text-[#7E8982]',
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

function maskContactHandle(raw: string): string {
  const s = raw.trim();
  if (s.length <= 4) return '••••';
  return `${s.slice(0, 3)}${'•'.repeat(Math.min(8, Math.max(3, s.length - 5)))}${s.slice(-2)}`;
}

function maskEmail(raw: string): string {
  const [userPart, domain] = raw.split('@');
  if (!domain) return maskContactHandle(raw);
  const visible = userPart.slice(0, 2);
  return `${visible}••••@${domain}`;
}

const SUSPENSE_MESSAGES = [
  'Membuka segel arsip THE COVENANT...',
  'Menyelaraskan frekuensi suara dan catatan evaluasi...',
  'Menarik keputusan akhir dari ruang inti DRAEVEN...',
];

export function GatePage() {
  usePageMeta(
    "PENDAFTARAN & SELEKSI — THE GATE | DRAEVEN'S ENTERTAINMENT",
    'Daftar langsung Trainee atau Staff DRAEVEN’S ENTERTAINMENT, buka segel status seleksimu, dan akses link grup resmi.'
  );

  const shouldReduceMotion = useReducedMotion();
  const { recruitment } = draevenConfig;
  const { playClick, playLock, playGateOpen } = useSound();
  const {
    user,
    isAdmin,
    isJudge,
    authReady,
    authBusy,
    authError,
    signInWithGoogle,
    identity,
    vocalSummary,
    myApplication,
    setMyApplication,
    refreshMyApplication,
  } = useFirebaseSession();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeView, setActiveView] = useState<'applicant' | 'judges' | 'admin'>(() => {
    const t = searchParams.get('tab');
    if (t === 'admin') return 'admin';
    if (t === 'judges') return 'judges';
    return 'applicant';
  });
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'judges') {
      setActiveView('judges');
    } else if (isAdmin && tab === 'admin') {
      setActiveView('admin');
    } else if (!tab) {
      setActiveView('applicant');
    }
  }, [isAdmin, searchParams]);

  // Suspenseful Reveal State (NEVER reveal pass/fail upfront!)
  const [revealPhase, setRevealPhase] = useState<'sealed' | 'suspense' | 'revealed'>('sealed');
  const [suspenseStep, setSuspenseStep] = useState(0);
  const [suspenseCountdown, setSuspenseCountdown] = useState(3);
  const suspenseTimerRef = useRef<number[]>([]);
  const [showPrivateData, setShowPrivateData] = useState(false);

  // Base Group Link Settings
  const [groupSettings, setGroupSettings] = useState<RecruitmentSettingsRecord | null>(null);
  const [copiedGroupLink, setCopiedGroupLink] = useState(false);

  // Admin Group Link Editor States
  const [editGroupLabel, setEditGroupLabel] = useState("Grup Base Calon Trainee & Staff DRAEVEN'S");
  const [editBaseGroupUrl, setEditBaseGroupUrl] = useState('');
  const [editStaffGroupUrl, setEditStaffGroupUrl] = useState('');
  const [editGroupNote, setEditGroupNote] = useState(
    'Silakan bergabung ke grup resmi di bawah ini untuk menerima jadwal briefing, materi latihan, dan info seleksi lanjutan.'
  );
  const [savingGroupSettings, setSavingGroupSettings] = useState(false);
  const [groupEditorMsg, setGroupEditorMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Applicant Form States
  const [applicantTrack, setApplicantTrack] = useState<ApplicantTrack>(() => {
    const p = searchParams.get('pathway');
    if (p === 'staff') return 'staff';
    if (p === 'editor') return 'editor';
    return 'trainee';
  });
  const pathway: AuditionPathway = applicantTrack === 'trainee' ? 'trainee' : 'staff';

  const [traineeDivision, setTraineeDivision] = useState<'Vocal' | 'Rap'>('Vocal');
  const [staffRoleInput, setStaffRoleInput] = useState('');
  const [editorDivision, setEditorDivision] = useState<string>('Editor Poster');
  const [bandlabRoomUrl, setBandlabRoomUrl] = useState('');

  const [realName, setRealName] = useState('');
  const [birthLine, setBirthLine] = useState('');
  const [contactHandle, setContactHandle] = useState('');
  const [faceClaim, setFaceClaim] = useState('');
  const [experienceNote, setExperienceNote] = useState('');

  // Mandatory Social Media Follow Verification States
  const [visitedSocials, setVisitedSocials] = useState<Record<string, boolean>>({});
  const [followedSocials, setFollowedSocials] = useState<Record<string, boolean>>({});
  const [followerAccounts, setFollowerAccounts] = useState('');
  const [socialStepHint, setSocialStepHint] = useState<string | null>(null);

  // Integrated Mandatory Sample Upload States inside Registration Form (Trainee & Editor only)
  const [sampleCategory, setSampleCategory] = useState<SampleCategory>(() => {
    const p = searchParams.get('pathway');
    if (p === 'editor') return 'staff-editor-poster';
    return 'trainee-vocal';
  });
  const [sampleTitle, setSampleTitle] = useState('');
  const [sampleToolsUsed, setSampleToolsUsed] = useState('');
  const [sampleDescription, setSampleDescription] = useState('');
  const [sampleExternalUrl, setSampleExternalUrl] = useState('');
  const [sampleVisibility, setSampleVisibility] = useState<SampleVisibility>('admin-only');
  const [sampleFile, setSampleFile] = useState<File | Blob | null>(null);
  const [sampleFileName, setSampleFileName] = useState('');
  const [sampleMime, setSampleMime] = useState('');
  const [samplePreviewUrl, setSamplePreviewUrl] = useState<string | null>(null);
  const [samplePreviewKind, setSamplePreviewKind] = useState<'audio' | 'image' | 'video' | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const [formFeedback, setFormFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    const p = searchParams.get('pathway');
    if (p === 'staff' || p === 'editor' || p === 'trainee') {
      setApplicantTrack(p);
      if (p === 'editor') {
        setSampleCategory('staff-editor-poster');
      } else if (p === 'trainee') {
        setSampleCategory('trainee-vocal');
      }
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (samplePreviewUrl) URL.revokeObjectURL(samplePreviewUrl);
    };
  }, [samplePreviewUrl]);

  const clearInlineSampleMedia = () => {
    if (samplePreviewUrl) URL.revokeObjectURL(samplePreviewUrl);
    setSampleFile(null);
    setSampleFileName('');
    setSampleMime('');
    setSamplePreviewUrl(null);
    setSamplePreviewKind(null);
  };

  // Admin Console States
  const [adminApps, setAdminApps] = useState<AuditionApplicationRecord[]>([]);
  const [adminSamples, setAdminSamples] = useState<AuditionSampleRecord[]>([]);
  const [adminJudgeEvals, setAdminJudgeEvals] = useState<JudgeEvaluationRecord[]>([]);
  const [judgeSessions, setJudgeSessions] = useState<JudgeSessionRecord[]>([]);
  const [judgeAccessEnabled, setJudgeAccessEnabled] = useState(true);
  const [judgeCodeDraft, setJudgeCodeDraft] = useState('');
  const [judgeNoteDraft, setJudgeNoteDraft] = useState('');
  const [showAdminJudgeCode, setShowAdminJudgeCode] = useState(false);
  const [savingJudgeSettings, setSavingJudgeSettings] = useState(false);
  const [copiedJudgeInvite, setCopiedJudgeInvite] = useState(false);
  const [judgeEditorMsg, setJudgeEditorMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [mySamples, setMySamples] = useState<AuditionSampleRecord[]>([]);
  const [loadingAdminApps, setLoadingAdminApps] = useState(false);
  const [adminStatusFilter, setAdminStatusFilter] = useState<'all' | AuditionStatus>('all');
  const [adminSearch, setAdminSearch] = useState('');
  const [roleDrafts, setRoleDrafts] = useState<Record<string, MemberRole>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyOwnerId, setBusyOwnerId] = useState<string | null>(null);
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);

  const activeDivisionChoice =
    applicantTrack === 'trainee'
      ? traineeDivision
      : applicantTrack === 'editor'
      ? editorDivision
      : staffRoleInput.trim();

  const allSocialsFollowed = draevenConfig.socials.every((s) => Boolean(followedSocials[s.id]));
  const followedSocialsCount = draevenConfig.socials.filter((s) =>
    Boolean(followedSocials[s.id])
  ).length;
  const hasValidSampleExternalUrl = /^https:\/\/.+$/.test(sampleExternalUrl.trim());
  const sampleRequirementMet =
    applicantTrack === 'staff'
      ? true
      : Boolean(sampleFile || hasValidSampleExternalUrl || mySamples.length > 0);
  const divisionRequirementMet = activeDivisionChoice.length >= 2;
  const bandlabRequirementMet =
    applicantTrack !== 'trainee' || /^https:\/\/.+$/.test(bandlabRoomUrl.trim());
  const socialRequirementMet = allSocialsFollowed && followerAccounts.trim().length >= 2;
  const canSubmitForm =
    socialRequirementMet && divisionRequirementMet && bandlabRequirementMet && sampleRequirementMet;

  const clearSuspenseTimers = useCallback(() => {
    suspenseTimerRef.current.forEach((id) => window.clearTimeout(id));
    suspenseTimerRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearSuspenseTimers();
  }, [clearSuspenseTimers]);

  // Fetch Base Group settings whenever user is registered or admin
  const loadGroupSettings = useCallback(async () => {
    if (!user || (!myApplication && !isAdmin)) {
      setGroupSettings(null);
      return;
    }
    const cfg = await fetchRecruitmentSettings();
    if (cfg) {
      setGroupSettings(cfg);
      setEditGroupLabel(cfg.groupLabel);
      setEditBaseGroupUrl(cfg.baseGroupUrl);
      setEditStaffGroupUrl(cfg.staffGroupUrl);
      setEditGroupNote(cfg.groupNote);
    }
  }, [user, myApplication, isAdmin]);

  useEffect(() => {
    void loadGroupSettings();
  }, [loadGroupSettings]);

  useEffect(() => {
    if (!authReady || !user) {
      setMySamples([]);
      return;
    }
    void fetchMyAuditionSamples(user)
      .then(setMySamples)
      .catch(() => setMySamples([]));
  }, [authReady, user]);

  const startSuspenseReveal = () => {
    clearSuspenseTimers();
    playGateOpen();
    setRevealPhase('suspense');
    setSuspenseStep(0);
    setSuspenseCountdown(3);

    if (shouldReduceMotion) {
      const t = window.setTimeout(() => {
        playLock();
        setRevealPhase('revealed');
      }, 650);
      suspenseTimerRef.current.push(t);
      return;
    }

    const t1 = window.setTimeout(() => {
      playClick();
      setSuspenseStep(1);
      setSuspenseCountdown(2);
    }, 1050);

    const t2 = window.setTimeout(() => {
      playClick();
      setSuspenseStep(2);
      setSuspenseCountdown(1);
    }, 2100);

    const t3 = window.setTimeout(() => {
      playLock();
      setRevealPhase('revealed');
    }, 3150);

    suspenseTimerRef.current.push(t1, t2, t3);
  };

  const reloadMySamples = useCallback(async () => {
    if (!user) {
      setMySamples([]);
      return;
    }
    try {
      const list = await fetchMyAuditionSamples(user);
      setMySamples(list);
    } catch {
      setMySamples([]);
    }
  }, [user]);

  const beginEditing = () => {
    if (myApplication) {
      const track = myApplication.applicantTrack;
      setApplicantTrack(track);
      if (track === 'trainee') {
        const div = myApplication.divisionChoice === 'Rap' ? 'Rap' : 'Vocal';
        setTraineeDivision(div);
        setSampleCategory(div === 'Rap' ? 'trainee-rap' : 'trainee-vocal');
      } else if (track === 'editor') {
        const spec = myApplication.divisionChoice || 'Editor Poster';
        setEditorDivision(spec);
        setSampleCategory(getEditorCategoryFromLabel(spec));
      } else {
        setStaffRoleInput(myApplication.divisionChoice || '');
      }
      setBandlabRoomUrl(myApplication.bandlabRoomUrl || '');
      setRealName(myApplication.realName);
      setBirthLine(myApplication.birthLine);
      setContactHandle(myApplication.contactHandle);
      setFaceClaim(myApplication.faceClaim);
      setExperienceNote(myApplication.experienceNote);
      setFollowerAccounts(myApplication.followerAccounts || '');
      if (myApplication.socialFollowVerified) {
        const allTrue: Record<string, boolean> = {};
        for (const soc of draevenConfig.socials) allTrue[soc.id] = true;
        setVisitedSocials(allTrue);
        setFollowedSocials(allTrue);
      }
    } else if (user?.displayName && !realName) {
      setRealName(user.displayName);
    }
    setFormFeedback(null);
    setSocialStepHint(null);
    setIsEditing(true);
  };

  useEffect(() => {
    if (!myApplication && user?.displayName && !realName) {
      setRealName(user.displayName);
    }
  }, [myApplication, user?.displayName, realName]);

  const loadAdminApplications = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdminApps(true);
    try {
      const [list, samples, judgeEvals, judgeCfg, sessions] = await Promise.all([
        fetchAllAuditionApplications(80),
        fetchAllSamplesForAdmin(80).catch(() => []),
        fetchAllJudgeEvaluations(150).catch(() => []),
        fetchJudgeAccessSettings().catch(() => null),
        fetchAllJudgeSessions().catch(() => []),
      ]);
      setAdminApps(list);
      setAdminSamples(samples);
      setAdminJudgeEvals(judgeEvals);
      setJudgeSessions(sessions);
      if (judgeCfg) {
        setJudgeAccessEnabled(judgeCfg.isEnabled);
        setJudgeCodeDraft(judgeCfg.judgeCode);
        setJudgeNoteDraft(judgeCfg.note);
      }
      const nextRoles: Record<string, MemberRole> = {};
      const nextNotes: Record<string, string> = {};
      for (const app of list) {
        nextRoles[app.ownerId] =
          app.assignedRole !== 'audition'
            ? app.assignedRole
            : app.pathway === 'staff'
            ? 'staff'
            : 'trainee';
        nextNotes[app.ownerId] = app.adminNote || '';
      }
      setRoleDrafts(nextRoles);
      setNoteDrafts(nextNotes);
    } catch {
      setAdminFeedback('Gagal memuat daftar pendaftar. Periksa koneksi atau izin akses admin.');
    } finally {
      setLoadingAdminApps(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && activeView === 'admin') {
      void loadAdminApplications();
      void loadGroupSettings();
    }
  }, [isAdmin, activeView, loadAdminApplications, loadGroupSettings]);

  const handleSaveGroupSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || savingGroupSettings) return;
    playLock();
    setSavingGroupSettings(true);
    setGroupEditorMsg(null);
    try {
      const saved = await saveRecruitmentSettings(user, {
        groupLabel: editGroupLabel,
        baseGroupUrl: editBaseGroupUrl,
        staffGroupUrl: editStaffGroupUrl,
        groupNote: editGroupNote,
      });
      setGroupSettings(saved);
      setGroupEditorMsg({
        type: 'ok',
        text: 'Link Grup Base DRAEVEN’S berhasil disimpan dan langsung aktif untuk seluruh pendaftar.',
      });
    } catch (err) {
      setGroupEditorMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan link grup.',
      });
    } finally {
      setSavingGroupSettings(false);
    }
  };

  const handleSaveJudgeSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || savingJudgeSettings) return;
    playLock();
    setSavingJudgeSettings(true);
    setJudgeEditorMsg(null);
    try {
      const saved = await saveJudgeAccessSettings(user, {
        isEnabled: judgeAccessEnabled,
        judgeCode: judgeCodeDraft,
        note: judgeNoteDraft,
      });
      setJudgeAccessEnabled(saved.isEnabled);
      setJudgeCodeDraft(saved.judgeCode);
      setJudgeNoteDraft(saved.note);
      setJudgeEditorMsg({
        type: 'ok',
        text: saved.isEnabled
          ? `Kode Akses Judges ("${saved.judgeCode}") aktif disimpan! Coach / Juri hanya bisa mengakses data & nilai Trainee.`
          : 'Mode Judges resmi dinonaktifkan sementara. Seluruh sesi juri aktif otomatis dihentikan.',
      });
      const updatedSessions = await fetchAllJudgeSessions().catch(() => []);
      setJudgeSessions(updatedSessions);
    } catch (err) {
      setJudgeEditorMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan Kode Akses Judges.',
      });
    } finally {
      setSavingJudgeSettings(false);
    }
  };

  const handleRevokeJudgeSession = async (targetUid: string, judgeName: string) => {
    if (!isAdmin) return;
    playClick();
    try {
      await revokeJudgeSession(targetUid);
      setJudgeSessions((prev) =>
        prev.map((s) => (s.ownerId === targetUid ? { ...s, isActive: false } : s))
      );
      setJudgeEditorMsg({
        type: 'ok',
        text: `Sesi Mode Judges milik ${judgeName} telah dinonaktifkan.`,
      });
    } catch {
      setJudgeEditorMsg({
        type: 'err',
        text: `Gagal mencabut sesi ${judgeName}.`,
      });
    }
  };

  const handleCopyJudgeInvite = async () => {
    const url =
      typeof window !== 'undefined' ? `${window.location.origin}/judges` : '/judges';
    const text = judgeCodeDraft.trim()
      ? `Portal Mode Judges DRAEVEN'S (Khusus Nilai Trainee):\nLink: ${url}\nKode Akses Judges: ${judgeCodeDraft.trim()}`
      : `Portal Mode Judges DRAEVEN'S: ${url}`;
    playClick();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedJudgeInvite(true);
      window.setTimeout(() => setCopiedJudgeInvite(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;

    const cleanName = realName.trim();
    const cleanBirth = birthLine.trim();
    const cleanContact = contactHandle.trim();
    const cleanExp = experienceNote.trim();
    const cleanFollowers = followerAccounts.trim();
    const cleanSampleUrl = sampleExternalUrl.trim();
    const cleanSampleTitle = sampleTitle.trim();
    const cleanBandlab = bandlabRoomUrl.trim();
    const cleanDivision = activeDivisionChoice.trim();

    if (cleanDivision.length < 2) {
      setFormFeedback({
        type: 'err',
        text:
          applicantTrack === 'staff'
            ? 'Ketik posisi / divisi Staff yang kamu lamar (minimal 2 karakter) terlebih dahulu.'
            : 'Pilih divisi atau spesialisasi terlebih dahulu.',
      });
      return;
    }

    if (applicantTrack === 'trainee' && !/^https:\/\/.+$/.test(cleanBandlab)) {
      setFormFeedback({
        type: 'err',
        text: 'Pendaftar Trainee wajib mengisi Link BandLab Room yang valid (diawali dengan "https://") agar bisa dicek oleh Admin.',
      });
      return;
    }

    if (!allSocialsFollowed) {
      const missingPlatforms = draevenConfig.socials
        .filter((s) => !followedSocials[s.id])
        .map((s) => s.platform)
        .join(', ');
      setFormFeedback({
        type: 'err',
        text: `Belum bisa daftar: Wajib follow dan centang seluruh akun media sosial DRAEVEN’S terlebih dahulu (${missingPlatforms}).`,
      });
      return;
    }

    if (cleanFollowers.length < 2) {
      setFormFeedback({
        type: 'err',
        text: 'Belum bisa daftar: Masukkan username TikTok / nama YouTube / kontak yang kamu pakai untuk follow akun DRAEVEN’S.',
      });
      return;
    }

    if (cleanName.length < 2) {
      setFormFeedback({ type: 'err', text: 'Nama panggilan / panggung minimal 2 karakter.' });
      return;
    }
    if (cleanBirth.length < 2) {
      setFormFeedback({
        type: 'err',
        text: 'Isi line / tahun lahir minimal 2 karakter (mis. 2007 atau 07L).',
      });
      return;
    }
    if (cleanContact.length < 4) {
      setFormFeedback({
        type: 'err',
        text: 'Masukkan kontak aktif (WhatsApp / IG / Discord) minimal 4 karakter.',
      });
      return;
    }
    if (cleanExp.length < 4) {
      setFormFeedback({
        type: 'err',
        text: 'Tuliskan minat, keahlian, atau pengalaman singkatmu minimal 4 karakter.',
      });
      return;
    }

    const requiresSample = applicantTrack !== 'staff';
    const hasNewSampleInput = Boolean(sampleFile || cleanSampleUrl);

    if (requiresSample) {
      if (cleanSampleUrl && !/^https:\/\/.+$/.test(cleanSampleUrl)) {
        setFormFeedback({
          type: 'err',
          text: 'Tautan sample eksternal harus diawali dengan "https://".',
        });
        return;
      }
      if (!hasNewSampleInput && mySamples.length === 0) {
        setFormFeedback({
          type: 'err',
          text:
            applicantTrack === 'editor'
              ? 'Jalur Editor wajib menyertakan minimal 1 sample karya editan di formulir pendaftaran.'
              : 'Jalur Trainee (Vocal / Rap) wajib menyertakan minimal 1 sample rekaman suara di formulir pendaftaran.',
        });
        return;
      }
      if (hasNewSampleInput && cleanSampleTitle.length < 3) {
        setFormFeedback({
          type: 'err',
          text: 'Isi judul sample karya minimal 3 karakter sebelum mengirim pendaftaran.',
        });
        return;
      }
    }

    playLock();
    setSubmitting(true);
    setFormFeedback(null);

    try {
      let summaryNote = '';

      if (requiresSample) {
        if (hasNewSampleInput) {
          let uploadedMediaUrl = '';
          let uploadedMime = '';
          let resolvedKind: SampleMediaKind = 'link';

          if (sampleFile) {
            const up = await uploadSampleMediaFile(user, sampleFile, sampleMime);
            uploadedMediaUrl = up.mediaUrl;
            uploadedMime = up.mimeType;
            resolvedKind = up.mediaKind;
          }

          const created = await createAuditionSample(user, {
            pathway,
            category: sampleCategory,
            uploaderName: cleanName,
            attachedCallName: identity?.callName || '',
            title: cleanSampleTitle,
            specialtyTag: cleanDivision,
            toolsUsed: sampleToolsUsed.trim(),
            description: sampleDescription.trim(),
            mediaKind: resolvedKind,
            mediaUrl: uploadedMediaUrl,
            mimeType: uploadedMime,
            externalUrl: cleanSampleUrl,
            visibility: sampleVisibility,
          });

          await reloadMySamples();
          const refTarget = created.externalUrl || created.mediaUrl || created.mediaKind;
          summaryNote = `${created.title} (${refTarget})`.slice(0, 240);
        } else if (mySamples.length > 0) {
          const latest = mySamples[0];
          const refTarget = latest.externalUrl || latest.mediaUrl || latest.mediaKind;
          summaryNote = `${latest.title} (${refTarget})`.slice(0, 240);
        }
      }

      const saved = await submitAuditionApplication(user, {
        pathway,
        applicantTrack,
        divisionChoice: cleanDivision,
        bandlabRoomUrl: applicantTrack === 'trainee' ? cleanBandlab : '',
        realName: cleanName,
        birthLine: cleanBirth,
        contactHandle: cleanContact,
        faceClaim: faceClaim.trim(),
        experienceNote: cleanExp,
        vocalSampleNote: summaryNote,
        socialFollowVerified: true,
        followerAccounts: cleanFollowers,
        attachedNameKey: identity?.nameKey || '',
        attachedCallName: identity?.callName || '',
        attachedDominion: identity?.dominionName || '',
        vocalRoleSnapshot: vocalSummary
          ? `${vocalSummary.recommendedRole} (${vocalSummary.vocalArchetype})`
          : '',
      });

      clearInlineSampleMedia();
      setSampleTitle('');
      setSampleToolsUsed('');
      setSampleDescription('');
      setSampleExternalUrl('');

      setMyApplication(saved);
      setIsEditing(false);
      setRevealPhase('sealed');
      setFormFeedback({
        type: 'ok',
        text:
          applicantTrack === 'staff'
            ? 'Pendaftaran Staff berhasil dikirim! Tidak perlu sample—langsung gabung ke Grup Base DRAEVEN’S di bawah untuk mengikuti jadwal wawancara.'
            : 'Pendaftaran & sample berhasil dikirim! Segel status seleksimu telah tercatat dan akses Grup Base DRAEVEN’S sudah dibuka di bawah.',
      });
      const cfg = await fetchRecruitmentSettings();
      if (cfg) setGroupSettings(cfg);
    } catch (err) {
      setFormFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengirim pendaftaran ke server. Pastikan koneksi stabil dan coba kembali.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminDecision = async (
    app: AuditionApplicationRecord,
    nextStatus: AuditionStatus
  ) => {
    if (!isAdmin || busyOwnerId) return;
    playLock();
    setBusyOwnerId(app.ownerId);
    setAdminFeedback(null);

    const selectedRole: MemberRole =
      nextStatus === 'rejected' || nextStatus === 'inactive'
        ? 'audition'
        : roleDrafts[app.ownerId] || (app.pathway === 'staff' ? 'staff' : 'trainee');
    const noteText = (noteDrafts[app.ownerId] || '').trim();

    try {
      await reviewAuditionApplication(app, {
        status: nextStatus,
        assignedRole: selectedRole,
        adminNote: noteText,
      });
      await loadAdminApplications();
      if (user && app.ownerId === user.uid) {
        await refreshMyApplication();
      }
      const actionLabel =
        nextStatus === 'accepted'
          ? `diloloskan sebagai ${ROLE_LABELS[selectedRole]}`
          : nextStatus === 'reviewing'
          ? 'dipindahkan ke tahap trial/evaluasi'
          : nextStatus === 'rejected'
          ? 'ditandai belum lolos'
          : 'dinonaktifkan';
      setAdminFeedback(
        `Berkas ${app.realName} berhasil ${actionLabel}${
          app.attachedNameKey ? ` dan Buku Chronicle (${app.attachedCallName}) otomatis diperbarui.` : '.'
        }`
      );
    } catch {
      setAdminFeedback(`Gagal menyimpan keputusan untuk ${app.realName}.`);
    } finally {
      setBusyOwnerId(null);
    }
  };

  const adminCounts = useMemo(() => {
    const counts = {
      all: adminApps.length,
      pending: 0,
      reviewing: 0,
      accepted: 0,
      rejected: 0,
      inactive: 0,
    };
    for (const app of adminApps) {
      counts[app.status] = (counts[app.status] || 0) + 1;
    }
    return counts;
  }, [adminApps]);

  const filteredAdminApps = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return adminApps.filter((app) => {
      if (adminStatusFilter !== 'all' && app.status !== adminStatusFilter) return false;
      if (!q) return true;
      return (
        app.realName.toLowerCase().includes(q) ||
        app.applicantEmail.toLowerCase().includes(q) ||
        app.contactHandle.toLowerCase().includes(q) ||
        app.divisionChoice.toLowerCase().includes(q) ||
        app.attachedCallName.toLowerCase().includes(q) ||
        app.experienceNote.toLowerCase().includes(q)
      );
    });
  }, [adminApps, adminStatusFilter, adminSearch]);

  const adminSamplesByOwner = useMemo(() => {
    const map: Record<string, AuditionSampleRecord[]> = {};
    for (const s of adminSamples) {
      if (!map[s.ownerId]) map[s.ownerId] = [];
      map[s.ownerId].push(s);
    }
    return map;
  }, [adminSamples]);

  const adminEvalsByOwner = useMemo(() => {
    const map: Record<string, JudgeEvaluationRecord[]> = {};
    for (const ev of adminJudgeEvals) {
      if (!map[ev.applicantOwnerId]) map[ev.applicantOwnerId] = [];
      map[ev.applicantOwnerId].push(ev);
    }
    return map;
  }, [adminJudgeEvals]);

  const currentStatusMeta = myApplication ? STATUS_META[myApplication.status] : null;
  const activeInviteUrl = useMemo(() => {
    if (!groupSettings || !myApplication) return '';
    if (myApplication.pathway === 'staff' && groupSettings.staffGroupUrl) {
      return groupSettings.staffGroupUrl;
    }
    return groupSettings.baseGroupUrl;
  }, [groupSettings, myApplication]);

  const handleCopyInviteLink = async () => {
    if (!activeInviteUrl) return;
    playClick();
    try {
      await navigator.clipboard.writeText(activeInviteUrl);
      setCopiedGroupLink(true);
      window.setTimeout(() => setCopiedGroupLink(false), 2500);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  return (
    <Layout hideFooterKeepers>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-2xl border border-[#BFC8C1]/20 bg-[#0D1310] p-6 sm:p-10">
          <div className="absolute inset-0 opacity-35">
            <DimensionalImage
              src={HERO_GATE_IMAGE}
              alt="Gerbang pendaftaran DRAEVEN"
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#080B09] via-[#080B09]/88 to-[#080B09]/70" />
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono tracking-[0.2em] text-[#6EE7B7]">
                THE GATE · STATUS RECRUITMENT: {recruitment.status}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-wide text-[#E7ECE8] text-balance">
                Pendaftaran &amp; Seleksi DRAEVEN’S
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-[#E7ECE8]/88">
                Daftar langsung sebagai{' '}
                <strong className="font-medium text-[#E7ECE8]">Trainee (THE DISCOVERED)</strong>{' '}
                atau <strong className="font-medium text-[#E7ECE8]">Staff (THE COVENANT)</strong>.
                Data kontak pribadimu dijaga rahasia khusus untuk admin seleksi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to="/magical-app?tab=chronicle"
                onClick={() => playClick()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#BFC8C1]/30 bg-[#080B09]/90 px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#E7ECE8] hover:border-[#2A7A53] whitespace-nowrap shrink-0"
              >
                <Users className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                <span>Daftar Anggota Chronicle</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Workspace Mode Switcher (Applicant / Mode Judges / Mode Admin) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#2A7A53]/40 bg-[#0B120E] px-5 py-4">
          <div className="space-y-0.5">
            <p className="text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
              {isAdmin
                ? 'AKSES PENGELOLA TERVERIFIKASI'
                : isJudge
                ? 'MODE JUDGES AKTIF · COACH / JURI TRAINEE'
                : 'PORTAL AUDISI & PENILAIAN COACH / JURI'}
            </p>
            <p className="text-xs text-[#BFC8C1]">
              {isAdmin
                ? 'Kelola kelulusan pelamar, atur Kode Akses Judges, ubah link Grup Base, dan tinjau nilai dari Coach.'
                : 'Pelamar dapat mendaftar Trainee/Staff/Editor, sedangkan Coach/Juri dapat masuk lewat Mode Judges dengan kode dari Admin.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-1 self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveView('applicant');
                setSearchParams({});
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'applicant'
                  ? 'bg-[#1D563A] text-[#E7ECE8]'
                  : 'text-[#BFC8C1] hover:text-[#E7ECE8]'
              }`}
            >
              Pendaftaran &amp; Status
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveView('judges');
                setSearchParams({ tab: 'judges' });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'judges'
                  ? 'bg-[#1D563A] text-[#E7ECE8]'
                  : 'text-[#BFC8C1] hover:text-[#E7ECE8]'
              }`}
            >
              <Award className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
              <span>Mode Judges{isJudge ? ' (Aktif)' : ''}</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setActiveView('admin');
                  setSearchParams({ tab: 'admin' });
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'admin'
                    ? 'bg-[#1D563A] text-[#E7ECE8]'
                    : 'text-[#BFC8C1] hover:text-[#E7ECE8]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                <span>Konsol Admin</span>
              </button>
            )}
          </div>
        </div>

        {/* MAIN WORKSPACE */}
        {!authReady ? (
          <div className="flex items-center justify-center rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] py-16 gap-3 text-xs font-mono text-[#7E8982]">
            <Loader2 className="h-4 w-4 animate-spin text-[#6EE7B7]" />
            <span>MEMUAT GERBANG PENDAFTARAN...</span>
          </div>
        ) : activeView === 'judges' ? (
          <JudgesConsole />
        ) : activeView === 'admin' && isAdmin ? (
          /* ================= ADMIN SELECTION CONSOLE & BASE GROUP LINK EDITOR ================= */
          <section aria-label="Konsol Seleksi Pendaftar" className="space-y-6">
            {/* Dynamic Base Group Invite Settings Card */}
            <form
              onSubmit={(e) => void handleSaveGroupSettings(e)}
              className="rounded-2xl border border-[#6EE7B7]/40 bg-[#0B120E] p-5 sm:p-7 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#BFC8C1]/12 pb-4">
                <div>
                  <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>PENGATURAN LINK GRUP BASE DRAEVEN’S (OTOMATIS SETELAH DAFTAR)</span>
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#E7ECE8]">
                    Tautan Grup Calon Trainee &amp; Staff
                  </h2>
                </div>
                <button
                  type="submit"
                  disabled={savingGroupSettings}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#6EE7B7]/65 bg-[#1D563A] px-5 py-2 text-xs font-medium text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {savingGroupSettings ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                  )}
                  <span>{savingGroupSettings ? 'Menyimpan...' : 'Simpan Link Grup'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="block text-xs font-mono text-[#BFC8C1]">
                    NAMA GRUP BASE *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={editGroupLabel}
                    onChange={(e) => setEditGroupLabel(e.target.value)}
                    placeholder="Grup Base Calon Trainee & Staff DRAEVEN'S"
                    className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-mono text-[#BFC8C1]">
                    LINK GRUP BASE UTAMA (WHATSAPP / TELEGRAM) *
                  </span>
                  <input
                    type="url"
                    maxLength={300}
                    value={editBaseGroupUrl}
                    onChange={(e) => setEditBaseGroupUrl(e.target.value)}
                    placeholder="https://chat.whatsapp.com/..."
                    className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-mono text-[#BFC8C1]">
                    LINK GRUP KHUSUS STAFF (OPSIONAL — KOSONGKAN JIKA SAMA)
                  </span>
                  <input
                    type="url"
                    maxLength={300}
                    value={editStaffGroupUrl}
                    onChange={(e) => setEditStaffGroupUrl(e.target.value)}
                    placeholder="https://chat.whatsapp.com/... (opsional)"
                    className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-mono text-[#BFC8C1]">
                    PESAN SAMBUTAN UNTUK PENDAFTAR BARU
                  </span>
                  <input
                    type="text"
                    maxLength={320}
                    value={editGroupNote}
                    onChange={(e) => setEditGroupNote(e.target.value)}
                    placeholder="Silakan gabung ke grup base setelah mengirim pendaftaran..."
                    className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                  />
                </label>
              </div>

              {groupEditorMsg && (
                <p
                  className={`rounded-xl border px-4 py-2.5 text-xs ${
                    groupEditorMsg.type === 'ok'
                      ? 'border-[#6EE7B7]/45 bg-[#10251B]/60 text-[#6EE7B7]'
                      : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
                  }`}
                >
                  {groupEditorMsg.text}
                </p>
              )}
            </form>

            {/* Admin Judge Access Code Management Card */}
            <form
              onSubmit={(e) => void handleSaveJudgeSettings(e)}
              className="rounded-2xl border border-[#2A7A53]/50 bg-[#0B120E] p-5 sm:p-7 space-y-5"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#BFC8C1]/12 pb-4">
                <div>
                  <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>PENGATURAN MODE JUDGES (COACH / JURI KHUSUS TRAINEE)</span>
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#E7ECE8]">
                    Kode Akses Login Judges
                  </h2>
                  <p className="mt-1 text-xs text-[#BFC8C1]/80">
                    Bagikan tautan <span className="font-mono text-[#6EE7B7]">/judges</span> dan
                    kode di bawah kepada Coach/Juri agar mereka bisa menilai Trainee (Staff &amp;
                    Editor tidak terlihat, tanpa hak Admin).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyJudgeInvite()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2 text-xs font-mono text-[#E7ECE8] hover:border-[#2A7A53] whitespace-nowrap shrink-0"
                  >
                    {copiedJudgeInvite ? (
                      <Check className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    ) : (
                      <ClipboardCopy className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    )}
                    <span>{copiedJudgeInvite ? 'Undangan Disalin!' : 'Salin Link & Kode'}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={savingJudgeSettings}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#6EE7B7]/65 bg-[#1D563A] px-5 py-2 text-xs font-medium text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {savingJudgeSettings ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
                    )}
                    <span>{savingJudgeSettings ? 'Menyimpan...' : 'Simpan Kode Judges'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-3 space-y-1.5">
                  <span className="block text-xs font-mono text-[#BFC8C1]">
                    STATUS MODE JUDGES
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setJudgeAccessEnabled((v) => !v);
                    }}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-mono font-semibold transition-colors ${
                      judgeAccessEnabled
                        ? 'border-[#6EE7B7]/65 bg-[#10251B] text-[#6EE7B7]'
                        : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
                    }`}
                  >
                    {judgeAccessEnabled ? '● AKTIF (DIIZINKAN)' : '○ NONAKTIF (TERKUNCI)'}
                  </button>
                </div>

                <label className="md:col-span-4 block space-y-1.5">
                  <span className="block text-xs font-mono text-[#BFC8C1]">
                    KODE AKSES JUDGES (MIN. 4 KARAKTER) *
                  </span>
                  <div className="relative">
                    <input
                      type={showAdminJudgeCode ? 'text' : 'password'}
                      required
                      minLength={4}
                      maxLength={48}
                      value={judgeCodeDraft}
                      onChange={(e) => setJudgeCodeDraft(e.target.value)}
                      placeholder="Contoh: DRAEVEN-COACH-2026"
                      className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] pl-3.5 pr-10 py-2.5 text-xs font-mono text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminJudgeCode((v) => !v)}
                      aria-label={showAdminJudgeCode ? 'Sembunyikan kode' : 'Lihat kode'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7E8982] hover:text-[#E7ECE8]"
                    >
                      {showAdminJudgeCode ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </label>

                <label className="md:col-span-5 block space-y-1.5">
                  <span className="block text-xs font-mono text-[#BFC8C1]">
                    CATATAN GELOMBANG / BATCH (OPSIONAL)
                  </span>
                  <input
                    type="text"
                    maxLength={200}
                    value={judgeNoteDraft}
                    onChange={(e) => setJudgeNoteDraft(e.target.value)}
                    placeholder="Contoh: Kode khusus Coach Vocal & Rap Gelombang 1"
                    className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                  />
                </label>
              </div>

              {judgeEditorMsg && (
                <p
                  className={`rounded-xl border px-4 py-2.5 text-xs ${
                    judgeEditorMsg.type === 'ok'
                      ? 'border-[#6EE7B7]/45 bg-[#10251B]/60 text-[#6EE7B7]'
                      : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
                  }`}
                >
                  {judgeEditorMsg.text}
                </p>
              )}

              {judgeSessions.length > 0 && (
                <div className="border-t border-[#BFC8C1]/10 pt-4 space-y-2.5">
                  <p className="text-[11px] font-mono tracking-[0.14em] text-[#BFC8C1]">
                    RIWAYAT &amp; SESI COACH / JURI LOGIN ({judgeSessions.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {judgeSessions.map((js) => (
                      <div
                        key={js.ownerId}
                        className={`inline-flex items-center gap-2.5 rounded-xl border px-3 py-1.5 text-xs ${
                          js.isActive
                            ? 'border-[#6EE7B7]/40 bg-[#080B09] text-[#E7ECE8]'
                            : 'border-[#BFC8C1]/15 bg-[#080B09]/60 text-[#7E8982]'
                        }`}
                      >
                        <span className="font-medium">{js.judgeName}</span>
                        <span className="font-mono text-[11px] text-[#7E8982]">
                          ({js.judgeEmail})
                        </span>
                        {js.isActive ? (
                          <button
                            type="button"
                            onClick={() => void handleRevokeJudgeSession(js.ownerId, js.judgeName)}
                            className="rounded border border-rose-400/35 px-2 py-0.5 text-[10px] font-mono text-rose-200 hover:bg-rose-950/40"
                          >
                            Cabut
                          </button>
                        ) : (
                          <span className="text-[10px] font-mono text-[#7E8982]">Nonaktif</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>

            {/* Applicant List & 1-Click Decisions */}
            <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 sm:p-7 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#BFC8C1]/12 pb-4">
                <div>
                  <p className="text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
                    DATA PRIBADI PENDAFTAR (KHUSUS ADMIN) · 1-KLIK SELEKSI
                  </p>
                  <h2 className="mt-1 font-serif text-3xl text-[#E7ECE8]">
                    Daftar Pendaftar Masuk ({adminCounts.all})
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={loadingAdminApps}
                    onClick={() => {
                      playClick();
                      void loadAdminApplications();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2 text-xs font-mono text-[#E7ECE8] hover:border-[#2A7A53] whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${loadingAdminApps ? 'animate-spin text-[#6EE7B7]' : ''}`}
                    />
                    <span>Muat Ulang</span>
                  </button>
                  <Link
                    to="/magical-app?tab=chronicle"
                    onClick={() => playClick()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2 text-xs font-medium text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap shrink-0"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Kelola Anggota di Chronicle</span>
                  </Link>
                </div>
              </div>

              {/* Filter Tabs + Search */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Semua (${adminCounts.all})` },
                      { id: 'pending', label: `Menunggu (${adminCounts.pending})` },
                      { id: 'reviewing', label: `Trial (${adminCounts.reviewing})` },
                      { id: 'accepted', label: `Lolos (${adminCounts.accepted})` },
                      { id: 'rejected', label: `Ditolak (${adminCounts.rejected})` },
                      { id: 'inactive', label: `Nonaktif (${adminCounts.inactive})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        playClick();
                        setAdminStatusFilter(tab.id);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                        adminStatusFilter === tab.id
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
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Cari nama, kontak, atau nama fantasi..."
                  aria-label="Cari pendaftar"
                  className="w-full lg:w-72 rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3.5 py-2 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                />
              </div>

              {adminFeedback && (
                <div className="rounded-xl border border-[#6EE7B7]/45 bg-[#10251B]/60 px-4 py-3 text-xs text-[#6EE7B7]">
                  {adminFeedback}
                </div>
              )}

              {loadingAdminApps ? (
                <div className="flex items-center justify-center py-12 gap-2.5 text-xs font-mono text-[#7E8982]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#6EE7B7]" />
                  <span>MEMUAT BERKAS PENDAFTAR...</span>
                </div>
              ) : filteredAdminApps.length === 0 ? (
                <div className="py-12 text-center space-y-2 border-t border-[#BFC8C1]/10">
                  <p className="font-serif text-2xl text-[#E7ECE8]">
                    Belum Ada Pendaftar di Kategori Ini
                  </p>
                  <p className="text-xs text-[#7E8982]">
                    Semua formulir yang dikirim pelamar lewat halaman Pendaftaran akan muncul di sini
                    secara otomatis.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredAdminApps.map((app) => {
                    const st = STATUS_META[app.status];
                    const busyThis = busyOwnerId === app.ownerId;
                    return (
                      <article
                        key={app.ownerId}
                        className="rounded-xl border border-[#BFC8C1]/18 bg-[#080B09] p-5 space-y-4"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 border-b border-[#BFC8C1]/10 pb-3.5">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                              <span className={st.textClass}>{st.label}</span>
                              <span className="text-[#7E8982]" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[#6EE7B7]">
                                {getTrackDisplayLabel(app.applicantTrack)}
                              </span>
                              {app.divisionChoice && (
                                <>
                                  <span className="text-[#7E8982]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="rounded border border-[#6EE7B7]/35 bg-[#10251B]/60 px-2 py-0.5 text-[#E7ECE8]">
                                    Divisi: {app.divisionChoice}
                                  </span>
                                </>
                              )}
                              <span className="text-[#7E8982]" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[#BFC8C1]">{ROLE_LABELS[app.assignedRole]}</span>
                            </div>

                            <h3 className="font-serif text-2xl text-[#E7ECE8]">
                              {app.realName}{' '}
                              <span className="font-mono text-xs text-[#7E8982] font-normal">
                                (Line {app.birthLine})
                              </span>
                            </h3>

                            <p className="text-xs font-mono text-[#7E8982]">
                              {app.applicantEmail} · Kontak Privat:{' '}
                              <span className="text-[#E7ECE8]">{app.contactHandle}</span>
                              {app.faceClaim ? ` · FC: ${app.faceClaim}` : ''}
                            </p>
                            {app.followerAccounts && (
                              <p className="text-xs font-mono text-[#6EE7B7]">
                                Akun Follow Medsos: {app.followerAccounts}
                              </p>
                            )}
                            {app.bandlabRoomUrl && (
                              <div className="pt-1 flex flex-wrap items-center gap-2">
                                <a
                                  href={app.bandlabRoomUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#6EE7B7]/55 bg-[#10251B] px-3 py-1 text-[11px] font-mono text-[#6EE7B7] hover:bg-[#1D563A] hover:text-white"
                                >
                                  <span>Buka BandLab Room</span>
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                                <span className="text-[11px] font-mono text-[#7E8982] truncate max-w-xs">
                                  {app.bandlabRoomUrl}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="text-[11px] font-mono text-[#7E8982] tabular-nums shrink-0">
                            Diperbarui {formatDateId(app.updatedAtMs)}
                          </div>
                        </div>

                        {/* Attached Lore / Vocal Snapshot + Notes */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="space-y-1.5">
                            <p className="font-mono text-[10px] tracking-[0.14em] text-[#7E8982]">
                              PENGALAMAN &amp; MOTIVASI
                            </p>
                            <p className="leading-relaxed text-[#E7ECE8]/90">{app.experienceNote}</p>
                            {app.applicantTrack === 'staff' ? (
                              <p className="pt-1 font-mono text-[11px] text-[#6EE7B7]">
                                Jalur Staff (Tanpa Sample) — Langsung wawancara setelah masuk grup.
                              </p>
                            ) : (
                              app.vocalSampleNote && (
                                <p className="pt-1 text-[#BFC8C1]">
                                  <span className="font-mono text-[10px] text-[#6EE7B7]">
                                    SAMPEL / LINK:
                                  </span>{' '}
                                  {app.vocalSampleNote}
                                </p>
                              )
                            )}
                          </div>

                          <div className="space-y-1.5 border-t md:border-t-0 md:border-l border-[#BFC8C1]/10 pt-3 md:pt-0 md:pl-4">
                            <p className="font-mono text-[10px] tracking-[0.14em] text-[#7E8982]">
                              IDENTITAS CHRONICLE &amp; VOKAL TERLAMPIR
                            </p>
                            <p className="text-[#E7ECE8]">
                              {app.attachedCallName
                                ? `${app.attachedCallName} (${app.attachedDominion})`
                                : 'Belum menautkan nama fantasi di Chronicle'}
                            </p>
                            <p className="text-[#BFC8C1]/85">
                              {app.vocalRoleSnapshot || 'Belum ada hasil Studio Vokal RVN'}
                            </p>
                          </div>
                        </div>

                        {/* Attached Uploaded Samples (Audio/Image/Video/Links) */}
                        {(adminSamplesByOwner[app.ownerId]?.length ?? 0) > 0 && (
                          <div className="border-t border-[#BFC8C1]/10 pt-3.5 space-y-2.5">
                            <p className="font-mono text-[10px] tracking-[0.14em] text-[#6EE7B7]">
                              SAMPLE KARYA TERUNGGAH ({adminSamplesByOwner[app.ownerId].length})
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {adminSamplesByOwner[app.ownerId].map((smp) => (
                                <div
                                  key={smp.id}
                                  className="rounded-xl border border-[#BFC8C1]/14 bg-[#0D1310] p-3 space-y-2 text-xs"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-medium text-[#E7ECE8] truncate">
                                      {smp.title}
                                    </span>
                                    {smp.externalUrl && (
                                      <a
                                        href={smp.externalUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-mono text-[11px] text-[#6EE7B7] hover:text-white shrink-0"
                                      >
                                        <span>Link</span>
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                  </div>
                                  {smp.toolsUsed && (
                                    <p className="font-mono text-[10px] text-[#7E8982]">
                                      Tools: {smp.toolsUsed}
                                    </p>
                                  )}
                                  {smp.mediaUrl && (smp.mediaKind === 'audio' || smp.mediaKind === 'image' || smp.mediaKind === 'video') && (
                                    <SampleMediaViewer
                                      mediaUrl={smp.mediaUrl}
                                      mediaKind={smp.mediaKind}
                                      title={smp.title}
                                    />
                                  )}
                                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#BFC8C1]/10 pt-2">
                                    <span className="font-mono text-[10px] text-[#BFC8C1]">
                                      Status: {smp.reviewStatus.toUpperCase()}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          playClick();
                                          void reviewAuditionSample(smp.id, {
                                            reviewStatus: 'reviewed',
                                            adminNote: smp.adminNote,
                                            visibility: smp.visibility,
                                          }).then(() => loadAdminApplications());
                                        }}
                                        className="rounded-md border border-[#BFC8C1]/25 px-2 py-0.5 text-[10px] font-mono text-[#BFC8C1] hover:border-[#2A7A53] hover:text-white"
                                      >
                                        Tandai Ditinjau
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          playClick();
                                          void reviewAuditionSample(smp.id, {
                                            reviewStatus: 'featured',
                                            adminNote: smp.adminNote,
                                            visibility: 'public-showcase',
                                          }).then(() => loadAdminApplications());
                                        }}
                                        className="rounded-md border border-[#6EE7B7]/45 px-2 py-0.5 text-[10px] font-mono text-[#6EE7B7] hover:bg-[#1D563A]"
                                      >
                                        Jadikan Unggulan
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Coach / Judge Evaluations Summary (Trainees only) */}
                        {app.pathway === 'trainee' && (
                          <div className="border-t border-[#BFC8C1]/10 pt-3.5 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-[#6EE7B7]">
                                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  PENILAIAN COACH / JURI ({adminEvalsByOwner[app.ownerId]?.length || 0})
                                </span>
                              </p>
                              {(adminEvalsByOwner[app.ownerId]?.length || 0) > 0 && (
                                <span className="font-mono text-xs text-[#E7ECE8]">
                                  Rata-rata Gabungan:{' '}
                                  <strong className="text-[#6EE7B7]">
                                    {(
                                      adminEvalsByOwner[app.ownerId].reduce(
                                        (sum, item) => sum + item.averageScore,
                                        0
                                      ) / adminEvalsByOwner[app.ownerId].length
                                    ).toFixed(1)}
                                  </strong>{' '}
                                  / 100
                                </span>
                              )}
                            </div>

                            {(adminEvalsByOwner[app.ownerId]?.length || 0) === 0 ? (
                              <p className="text-[11px] text-[#7E8982]">
                                Belum ada nilai dari Coach / Juri untuk Trainee ini.
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                {adminEvalsByOwner[app.ownerId].map((ev) => {
                                  const recText: Record<JudgeRecommendation, string> = {
                                    lolos: 'LAYAK LOLOS',
                                    pertimbangkan: 'PERLU TRIAL',
                                    belum: 'BELUM LAYAK',
                                  };
                                  return (
                                    <div
                                      key={ev.id}
                                      className="rounded-xl border border-[#2A7A53]/35 bg-[#0D1310] p-3 text-xs space-y-1.5"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-medium text-[#E7ECE8]">
                                          {ev.judgeName}
                                        </span>
                                        <div className="flex items-center gap-2 font-mono text-[11px]">
                                          <span className="text-[#6EE7B7] font-semibold">
                                            {ev.averageScore}/100
                                          </span>
                                          <span className="rounded border border-[#BFC8C1]/25 px-1.5 py-0.5 text-[10px] text-[#E7ECE8]">
                                            {recText[ev.recommendation]}
                                          </span>
                                        </div>
                                      </div>
                                      <p className="font-mono text-[10px] text-[#7E8982]">
                                        Teknik {ev.techniqueScore} · Pitch/Ritme{' '}
                                        {ev.rhythmPitchScore} · Ekspresi {ev.expressionScore}
                                      </p>
                                      {ev.feedbackNote && (
                                        <p className="text-[11px] leading-relaxed text-[#BFC8C1]">
                                          &ldquo;{ev.feedbackNote}&rdquo;
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {/* 1-Click Decision Toolbar */}
                        <div className="border-t border-[#BFC8C1]/12 pt-4 flex flex-col xl:flex-row xl:items-center gap-3">
                          <div className="flex flex-col sm:flex-row flex-1 gap-2.5">
                            <select
                              aria-label={`Tetapkan peran untuk ${app.realName}`}
                              value={roleDrafts[app.ownerId] || 'trainee'}
                              onChange={(e) =>
                                setRoleDrafts((prev) => ({
                                  ...prev,
                                  [app.ownerId]: e.target.value as MemberRole,
                                }))
                              }
                              className="rounded-xl border border-[#BFC8C1]/25 bg-[#0D1310] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                            >
                              <option value="trainee">Trainee · THE DISCOVERED</option>
                              <option value="idol">Idol · THE AWAKENED</option>
                              <option value="staff">Staff · THE COVENANT</option>
                              <option value="petinggi">Petinggi · THE SOVEREIGN</option>
                              <option value="audition">Masih Tahap Audisi</option>
                            </select>

                            <input
                              type="text"
                              maxLength={320}
                              value={noteDrafts[app.ownerId] || ''}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({
                                  ...prev,
                                  [app.ownerId]: e.target.value,
                                }))
                              }
                              placeholder="Catatan untuk pendaftar (opsional, mis. jadwal evaluasi)..."
                              className="min-w-0 flex-1 rounded-xl border border-[#BFC8C1]/20 bg-[#0D1310] px-3.5 py-2 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={busyThis}
                              onClick={() => void handleAdminDecision(app, 'accepted')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#6EE7B7]/65 bg-[#1D563A] px-3.5 py-1.5 text-xs font-medium text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                              <span>Loloskan</span>
                            </button>

                            <button
                              type="button"
                              disabled={busyThis}
                              onClick={() => void handleAdminDecision(app, 'reviewing')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-950/35 px-3.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-900/45 disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              <Clock className="h-3.5 w-3.5" />
                              <span>Trial</span>
                            </button>

                            <button
                              type="button"
                              disabled={busyThis}
                              onClick={() => void handleAdminDecision(app, 'rejected')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-950/30 px-3.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/40 disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Tolak</span>
                            </button>

                            <button
                              type="button"
                              disabled={busyThis}
                              onClick={() => void handleAdminDecision(app, 'inactive')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#BFC8C1]/25 bg-[#0D1310] px-3.5 py-1.5 text-xs font-medium text-[#7E8982] hover:text-[#E7ECE8] disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              <UserX className="h-3.5 w-3.5" />
                              <span>Nonaktifkan</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : !user ? (
          /* ================= LOGGED-OUT SIGN-IN PROMPT ================= */
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-2xl border border-[#2A7A53]/55 bg-gradient-to-b from-[#10251B]/65 to-[#0D1310] p-7 sm:p-9 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
                  FORMULIR ONLINE &amp; SEGEL HASIL SELEKSI
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl text-[#E7ECE8] text-balance">
                  Masuk dengan Google untuk Mengisi Formulir Audisi
                </h2>
                <p className="text-sm leading-relaxed text-[#BFC8C1]/90">
                  Data pribadi seperti nomor HP/kontak dan email hanya bisa dilihat oleh dirimu dan
                  admin seleksi—tidak pernah ditampilkan ke publik. Setelah mendaftar, kamu langsung
                  mendapatkan tautan Grup Base DRAEVEN’S serta tombol pembuka segel hasil seleksi.
                </p>

                {authError && (
                  <p className="rounded-xl border border-amber-500/40 bg-amber-950/35 px-4 py-3 text-xs text-amber-200">
                    {authError}
                  </p>
                )}
              </div>

              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    playGateOpen();
                    void signInWithGoogle();
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-[#6EE7B7]/75 bg-[#1D563A] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#E7ECE8] transition-colors hover:bg-[#2A7A53] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {authBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>Masuk Google &amp; Buka Formulir</span>
                </button>
                <p className="text-xs text-[#7E8982]">
                  Pengelola agensi? Masuk menggunakan akun Google admin untuk membuka Mode Admin
                  secara otomatis.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-7 sm:p-9 space-y-4">
              <p className="text-xs font-mono tracking-[0.18em] text-[#2A7A53]">
                TIGA JALUR PENDAFTARAN RESMI
              </p>
              <div className="space-y-4 border-t border-[#BFC8C1]/12 pt-4">
                <div>
                  <h3 className="font-serif text-xl text-[#E7ECE8]">01. Trainee (Vocal / Rap)</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#BFC8C1]/85">
                    Khusus divisi Vocal dan Rap. Sertakan sample rekaman suara serta tautan BandLab
                    Room untuk dicek Admin.
                  </p>
                </div>
                <div className="border-t border-[#BFC8C1]/10 pt-4">
                  <h3 className="font-serif text-xl text-[#E7ECE8]">02. Staff / THE COVENANT</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#BFC8C1]/85">
                    Tulis sendiri posisi staff yang kamu lamar. Tidak perlu sample—langsung lanjut
                    wawancara setelah masuk grup base.
                  </p>
                </div>
                <div className="border-t border-[#BFC8C1]/10 pt-4">
                  <h3 className="font-serif text-xl text-[#E7ECE8]">03. Editor Kreatif</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#BFC8C1]/85">
                    Pilih Poster, Video, Event, CCL, MVL, atau All Rounder, dan wajib lampirkan
                    sample karya.
                  </p>
                </div>
              </div>
            </div>
          </section>
        ) : myApplication && !isEditing ? (
          /* ================= APPLICANT SUSPENSE STATUS + BASE GROUP LINK ================= */
          <section aria-label="Status Pendaftaran Saya" className="space-y-6">
            <div className="rounded-2xl border border-[#BFC8C1]/20 bg-[#0D1310] p-6 sm:p-8 space-y-6">
              {/* Applicant Header Strip */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#BFC8C1]/12 pb-5">
                <div className="space-y-1">
                  <p className="text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
                    BERKAS KANDIDAT TERCATAT · {getTrackDisplayLabel(myApplication.applicantTrack)}
                    {myApplication.divisionChoice ? ` · ${myApplication.divisionChoice}` : ''}
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl text-[#E7ECE8]">
                    {myApplication.realName}
                  </h2>
                  {myApplication.attachedCallName && (
                    <p className="text-xs font-mono text-[#BFC8C1]">
                      Persona Chronicle: {myApplication.attachedCallName} ({myApplication.attachedDominion})
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setRevealPhase('sealed');
                      void refreshMyApplication();
                      void loadGroupSettings();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2 text-xs font-mono text-[#E7ECE8] hover:border-[#2A7A53] whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Perbarui Data</span>
                  </button>

                  {(myApplication.status === 'pending' || myApplication.status === 'rejected') && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        beginEditing();
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2 text-xs font-medium text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>
                        {myApplication.status === 'rejected' ? 'Daftar Ulang' : 'Edit Berkas'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {formFeedback && (
                <div
                  className={`rounded-xl border px-4 py-3 text-xs ${
                    formFeedback.type === 'ok'
                      ? 'border-[#6EE7B7]/45 bg-[#10251B]/60 text-[#6EE7B7]'
                      : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
                  }`}
                >
                  {formFeedback.text}
                </div>
              )}

              {/* SUSPENSE REVEAL MODULE (Never spoils pass/fail upfront!) */}
              {revealPhase === 'sealed' ? (
                <div className="rounded-2xl border border-[#6EE7B7]/45 bg-gradient-to-b from-[#10251B]/75 via-[#0B120E] to-[#080B09] p-6 sm:p-9 text-center space-y-5">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#6EE7B7]/50 bg-[#080B09]">
                    <Lock className="h-7 w-7 text-[#6EE7B7]" aria-hidden="true" />
                  </div>
                  <div className="max-w-lg mx-auto space-y-2">
                    <p className="text-xs font-mono tracking-[0.22em] text-[#6EE7B7]">
                      AMPLOP KEPUTUSAN DIMENSI · TERSEGEL
                    </p>
                    <h3 className="font-serif text-3xl text-[#E7ECE8]">
                      Siap Membuka Hasil Seleksi, {myApplication.realName}?
                    </h3>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#BFC8C1]/90">
                      Status kelulusanmu disimpan di balik segel gerbang. Ketuk tombol di bawah
                      untuk membuka segel dewan manajemen DRAEVEN’S secara langsung.
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={startSuspenseReveal}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-[#6EE7B7]/80 bg-[#1D563A] px-8 py-3 text-xs font-semibold tracking-[0.18em] text-[#E7ECE8] transition-colors hover:bg-[#2A7A53] whitespace-nowrap"
                    >
                      <Eye className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
                      <span>LIHAT STATUS SELEKSI</span>
                    </button>
                  </div>
                </div>
              ) : revealPhase === 'suspense' ? (
                <div className="rounded-2xl border border-[#6EE7B7]/60 bg-[#080B09] p-8 sm:p-10 text-center space-y-6">
                  <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                    <motion.div
                      animate={shouldReduceMotion ? undefined : { rotate: 360 }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-0 rounded-full border border-dashed border-[#6EE7B7]/65"
                    />
                    <motion.div
                      animate={
                        shouldReduceMotion ? undefined : { scale: [1, 1.08, 1], opacity: [0.65, 1, 0.65] }
                      }
                      transition={{ duration: 0.9, repeat: Infinity }}
                      className="flex h-16 w-16 items-center justify-center rounded-full border border-[#6EE7B7]/70 bg-[#10251B]"
                    >
                      <span className="font-serif text-3xl font-semibold text-[#6EE7B7] tabular-nums">
                        {suspenseCountdown}
                      </span>
                    </motion.div>
                  </div>

                  <div className="max-w-md mx-auto space-y-2">
                    <p className="text-xs font-mono tracking-[0.2em] text-[#6EE7B7]">
                      MEMBUKA SEGEL GERBANG DRAEVEN...
                    </p>
                    <p className="font-serif text-2xl text-[#E7ECE8]">
                      {SUSPENSE_MESSAGES[suspenseStep] || SUSPENSE_MESSAGES[0]}
                    </p>
                  </div>

                  <div className="mx-auto max-w-sm h-1.5 overflow-hidden rounded-full bg-[#0D1310]">
                    <motion.div
                      initial={{ width: '8%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: shouldReduceMotion ? 0.6 : 3.05, ease: 'easeInOut' }}
                      className="h-full bg-[#6EE7B7]"
                    />
                  </div>
                </div>
              ) : (
                currentStatusMeta && (
                  <motion.div
                    initial={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35 }}
                    className={`rounded-xl border p-6 sm:p-7 space-y-4 ${currentStatusMeta.borderClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {myApplication.status === 'accepted' ? (
                          <CheckCircle2 className="h-6 w-6 text-[#6EE7B7]" aria-hidden="true" />
                        ) : myApplication.status === 'rejected' ||
                          myApplication.status === 'inactive' ? (
                          <AlertCircle
                            className={`h-6 w-6 ${currentStatusMeta.textClass}`}
                            aria-hidden="true"
                          />
                        ) : (
                          <Clock
                            className={`h-6 w-6 ${currentStatusMeta.textClass}`}
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`font-mono text-sm sm:text-base font-semibold tracking-[0.14em] ${currentStatusMeta.textClass}`}
                        >
                          {currentStatusMeta.label}
                        </span>
                      </div>

                      <span className="font-mono text-xs text-[#E7ECE8]">
                        Peran: {ROLE_LABELS[myApplication.assignedRole]}
                      </span>
                    </div>

                    <p className="text-sm sm:text-base leading-relaxed text-[#E7ECE8]/92">
                      {currentStatusMeta.desc}
                    </p>

                    {myApplication.adminNote && (
                      <div className="border-t border-[#BFC8C1]/15 pt-3 text-xs">
                        <span className="font-mono text-[10px] tracking-[0.14em] text-[#6EE7B7]">
                          CATATAN DARI TIM SELEKSI:
                        </span>
                        <p className="mt-1 text-sm text-[#E7ECE8]">{myApplication.adminNote}</p>
                      </div>
                    )}

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-3 border-t border-[#BFC8C1]/10">
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          setRevealPhase('sealed');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-[#7E8982] hover:text-[#E7ECE8]"
                      >
                        <Lock className="h-3 w-3" />
                        <span>Tutup Kembali Segel</span>
                      </button>

                      {myApplication.status === 'accepted' && (
                        <Link
                          to="/magical-app?tab=chronicle"
                          onClick={() => playClick()}
                          className="text-xs font-medium text-[#6EE7B7] hover:text-white"
                        >
                          Cek Namamu di Daftar Anggota Chronicle →
                        </Link>
                      )}
                    </div>
                  </motion.div>
                )
              )}

              {/* POST-REGISTRATION DRAEVEN'S BASE GROUP LINK */}
              <div className="rounded-2xl border border-[#2A7A53]/50 bg-[#0B120E] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>AKSES KOMUNITAS SETELAH PENDAFTARAN</span>
                  </p>
                  <h3 className="font-serif text-2xl text-[#E7ECE8]">
                    {groupSettings?.groupLabel || "Grup Base DRAEVEN'S"}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#BFC8C1]/85 max-w-xl">
                    {activeInviteUrl
                      ? groupSettings?.groupNote ||
                        'Silakan bergabung ke grup base resmi calon Trainee & Staff DRAEVEN’S untuk briefing dan info lanjutan.'
                      : 'Tautan undangan grup base sedang disiapkan oleh pengelola agensi. Cek kembali berkala atau hubungi CP Xevian.'}
                  </p>
                </div>

                {activeInviteUrl ? (
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <a
                      href={activeInviteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playClick()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#6EE7B7]/70 bg-[#1D563A] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap shrink-0"
                    >
                      <span>GABUNG GRUP BASE</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyInviteLink()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2.5 text-xs font-mono text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#E7ECE8] whitespace-nowrap shrink-0"
                    >
                      {copiedGroupLink ? (
                        <Check className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      ) : (
                        <ClipboardCopy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedGroupLink ? 'Disalin' : 'Salin Link'}</span>
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Inline Applicant Sample Upload & Portfolio Manager (Trainee & Editor only) */}
              {myApplication.applicantTrack === 'staff' ? (
                <div className="rounded-2xl border border-[#2A7A53]/40 bg-[#080B09] p-5 sm:p-6 space-y-2">
                  <p className="text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                    TAHAP WAWANCARA STAFF · {myApplication.divisionChoice || 'THE COVENANT'}
                  </p>
                  <p className="text-sm text-[#E7ECE8]">
                    Jalur Staff tidak memerlukan unggahan sample karya. Silakan bergabung ke Grup
                    Base DRAEVEN’S di atas untuk mengikuti proses wawancara bersama tim pengurus.
                  </p>
                </div>
              ) : (
                <ApplicantSamplesManager
                  user={user}
                  pathway={myApplication.pathway}
                  uploaderName={myApplication.realName}
                  attachedCallName={myApplication.attachedCallName}
                  samples={mySamples}
                  onSamplesChanged={reloadMySamples}
                />
              )}

              {/* Privacy-Masked Submitted Personal Summary */}
              <div className="border-t border-[#BFC8C1]/12 pt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-mono tracking-[0.14em] text-[#7E8982]">
                    RINGKASAN DATA PRIBADI (TERLINDUNGI — HANYA KAMU &amp; ADMIN YANG DAPAT MELIHAT)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setShowPrivateData((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6EE7B7] hover:text-white"
                  >
                    {showPrivateData ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Sembunyikan Data Pribadi</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Tampilkan Data Pribadi Saya</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                  <div className="space-y-1">
                    <span className="block font-mono text-[10px] text-[#7E8982]">
                      EMAIL &amp; LINE KELAHIRAN
                    </span>
                    <p className="text-sm text-[#E7ECE8] font-mono">
                      {showPrivateData
                        ? `${myApplication.applicantEmail} · Line ${myApplication.birthLine}`
                        : `${maskEmail(myApplication.applicantEmail)} · Line ••••`}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="block font-mono text-[10px] text-[#7E8982]">
                      KONTAK PRIBADI (NO. HP / WA / IG)
                    </span>
                    <p className="text-sm text-[#E7ECE8] font-mono">
                      {showPrivateData
                        ? myApplication.contactHandle
                        : maskContactHandle(myApplication.contactHandle)}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="block font-mono text-[10px] text-[#7E8982]">
                      DIVISI &amp; TAUTAN TERLAMPIR
                    </span>
                    <p className="text-sm text-[#E7ECE8]">
                      {myApplication.divisionChoice || '—'}
                      {myApplication.faceClaim ? ` · FC: ${myApplication.faceClaim}` : ''}
                    </p>
                    {myApplication.bandlabRoomUrl && (
                      <a
                        href={myApplication.bandlabRoomUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs text-[#6EE7B7] hover:text-white"
                      >
                        <span>BandLab Room Terlampir</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    {myApplication.vocalRoleSnapshot && (
                      <p className="text-[#BFC8C1]">{myApplication.vocalRoleSnapshot}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#BFC8C1]/12 pt-4 text-xs font-mono text-[#7E8982]">
                <span className="tabular-nums">
                  Terakhir diperbarui: {formatDateId(myApplication.updatedAtMs)}
                </span>
                <Link
                  to="/magical-app?tab=chronicle"
                  onClick={() => playClick()}
                  className="text-[#6EE7B7] hover:text-white"
                >
                  Lihat Buku Chronicle &amp; Daftar Anggota →
                </Link>
              </div>
            </div>
          </section>
        ) : (
          /* ================= DIRECT IN-WEB REGISTRATION FORM ================= */
          <section aria-label="Formulir Pendaftaran Resmi" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={(e) => void handleSubmitApplication(e)}
              className="lg:col-span-8 rounded-2xl border border-[#2A7A53]/50 bg-[#0D1310] p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BFC8C1]/12 pb-4">
                <div>
                  <p className="text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
                    FORMULIR PENDAFTARAN LANGSUNG · PRIVASI TERJAGA
                  </p>
                  <h2 className="mt-1 font-serif text-3xl text-[#E7ECE8]">
                    {isEditing ? 'Perbarui Berkas Pendaftaran' : 'Daftar sebagai Warga DRAEVEN’S'}
                  </h2>
                </div>
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setIsEditing(false);
                    }}
                    className="rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2 text-xs text-[#BFC8C1] hover:text-[#E7ECE8]"
                  >
                    Batal
                  </button>
                )}
              </div>

              {/* Track Selector: Trainee / Staff (self-typed, no sample) / Editor (6 specializations + sample) */}
              <div className="space-y-4">
                <label className="block text-xs font-mono tracking-[0.14em] text-[#BFC8C1]">
                  01. PILIH JALUR PENDAFTARAN &amp; DIVISI *
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setApplicantTrack('trainee');
                      setSampleCategory(traineeDivision === 'Rap' ? 'trainee-rap' : 'trainee-vocal');
                    }}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      applicantTrack === 'trainee'
                        ? 'border-[#6EE7B7]/70 bg-[#10251B]/75 text-[#E7ECE8]'
                        : 'border-[#BFC8C1]/18 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-xl font-medium">Trainee</span>
                      <Mic className="h-4 w-4 text-[#6EE7B7] shrink-0" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-xs text-[#BFC8C1]/85">
                      Hanya 2 divisi: Vocal &amp; Rap + Link BandLab Room.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setApplicantTrack('staff');
                    }}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      applicantTrack === 'staff'
                        ? 'border-[#6EE7B7]/70 bg-[#10251B]/75 text-[#E7ECE8]'
                        : 'border-[#BFC8C1]/18 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-xl font-medium">Staff</span>
                      <Shield className="h-4 w-4 text-[#6EE7B7] shrink-0" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-xs text-[#BFC8C1]/85">
                      Isi posisi staff sendiri. Tanpa sample—langsung wawancara di grup.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setApplicantTrack('editor');
                      setSampleCategory(getEditorCategoryFromLabel(editorDivision));
                    }}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      applicantTrack === 'editor'
                        ? 'border-[#6EE7B7]/70 bg-[#10251B]/75 text-[#E7ECE8]'
                        : 'border-[#BFC8C1]/18 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-xl font-medium">Editor</span>
                      <Palette className="h-4 w-4 text-[#6EE7B7] shrink-0" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-xs text-[#BFC8C1]/85">
                      Poster, Video, Event, CCL, MVL, All Rounder (wajib sample).
                    </p>
                  </button>
                </div>

                {/* Track-Specific Division & BandLab Fields */}
                {applicantTrack === 'trainee' && (
                  <div className="rounded-2xl border border-[#2A7A53]/45 bg-[#080B09] p-4 sm:p-5 space-y-4">
                    <div className="space-y-2">
                      <span className="block text-xs font-mono text-[#6EE7B7]">
                        DIVISI TRAINEE (HANYA TERSEDIA VOCAL &amp; RAP) *
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        {TRAINEE_DIVISIONS.map((div) => (
                          <button
                            key={div}
                            type="button"
                            onClick={() => {
                              playClick();
                              setTraineeDivision(div);
                              setSampleCategory(div === 'Rap' ? 'trainee-rap' : 'trainee-vocal');
                            }}
                            className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                              traineeDivision === div
                                ? 'border-[#6EE7B7]/75 bg-[#10251B]/80 text-[#E7ECE8]'
                                : 'border-[#BFC8C1]/18 bg-[#0D1310] text-[#BFC8C1] hover:border-[#2A7A53]'
                            }`}
                          >
                            <p className="font-serif text-lg font-medium text-[#E7ECE8]">{div}</p>
                            <p className="text-[11px] text-[#7E8982]">
                              {div === 'Vocal'
                                ? 'Main / Lead / Sub Vocal RVN'
                                : 'Main / Lead Rapper & Rhythm'}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="block text-xs font-mono text-[#6EE7B7]">
                        LINK BANDLAB ROOM KAMU (WAJIB UNTUK DICEK ADMIN) *
                      </span>
                      <input
                        type="url"
                        required
                        maxLength={300}
                        value={bandlabRoomUrl}
                        onChange={(e) => setBandlabRoomUrl(e.target.value)}
                        placeholder="https://www.bandlab.com/..."
                        className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#0D1310] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                      />
                      <span className="block text-[11px] text-[#7E8982]">
                        Pastikan tautan BandLab Room diawali &quot;https://&quot; dan dapat diakses
                        oleh tim Admin DRAEVEN’S.
                      </span>
                    </label>
                  </div>
                )}

                {applicantTrack === 'staff' && (
                  <div className="rounded-2xl border border-[#2A7A53]/45 bg-[#080B09] p-4 sm:p-5 space-y-3">
                    <label className="block space-y-1.5">
                      <span className="block text-xs font-mono text-[#6EE7B7]">
                        TULIS POSISI / DIVISI STAFF YANG KAMU LAMAR *
                      </span>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={staffRoleInput}
                        onChange={(e) => setStaffRoleInput(e.target.value)}
                        placeholder="Ketik sendiri posisi staff yang sudah diinformasikan (mis. Admin Jadwal, Moderator, Evaluasi...)"
                        className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#0D1310] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                      />
                    </label>
                    <p className="rounded-xl border border-[#6EE7B7]/30 bg-[#10251B]/50 px-3.5 py-2.5 text-xs text-[#BFC8C1]">
                      <strong className="text-[#6EE7B7]">Info Staff:</strong> Jalur Staff tidak
                      memerlukan unggahan sample karya. Setelah mendaftar, langsung gabung ke Grup
                      Base DRAEVEN’S untuk mengikuti sesi wawancara.
                    </p>
                  </div>
                )}

                {applicantTrack === 'editor' && (
                  <div className="rounded-2xl border border-[#2A7A53]/45 bg-[#080B09] p-4 sm:p-5 space-y-2.5">
                    <span className="block text-xs font-mono text-[#6EE7B7]">
                      PILIH BIDANG EDITOR (WAJIB MENYERTAKAN SAMPLE) *
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {EDITOR_SPECIALIZATIONS.map((spec) => (
                        <button
                          key={spec.label}
                          type="button"
                          onClick={() => {
                            playClick();
                            setEditorDivision(spec.label);
                            setSampleCategory(spec.category);
                          }}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            editorDivision === spec.label
                              ? 'border-[#6EE7B7]/75 bg-[#10251B]/80 text-[#E7ECE8]'
                              : 'border-[#BFC8C1]/18 bg-[#0D1310] text-[#BFC8C1] hover:border-[#2A7A53]'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#E7ECE8]">{spec.label}</p>
                          <p className="mt-0.5 text-[11px] text-[#7E8982]">{spec.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Mandatory Social Media Follow Gate */}
              <div className="rounded-2xl border border-[#2A7A53]/50 bg-[#0B120E] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#BFC8C1]/12 pb-3">
                  <div className="space-y-1">
                    <p className="text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                      02. SYARAT WAJIB: FOLLOW MEDIA SOSIAL DRAEVEN’S
                    </p>
                    <h3 className="font-serif text-2xl text-[#E7ECE8]">
                      Wajib Follow Semua Akun Resmi Sebelum Mendaftar
                    </h3>
                    <p className="text-xs text-[#BFC8C1]/85">
                      Klik tombol Buka &amp; Follow di setiap akun di bawah ini, lalu centang tanda
                      konfirmasinya agar tombol pendaftaran terbuka.
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      allSocialsFollowed ? 'text-[#6EE7B7]' : 'text-amber-300'
                    }`}
                  >
                    {followedSocialsCount}/{draevenConfig.socials.length} Terikuti
                  </span>
                </div>

                <div className="space-y-2.5">
                  {draevenConfig.socials.map((soc) => {
                    const visited = Boolean(visitedSocials[soc.id]);
                    const checked = Boolean(followedSocials[soc.id]);
                    return (
                      <div
                        key={soc.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                          checked
                            ? 'border-[#6EE7B7]/55 bg-[#10251B]/60'
                            : 'border-[#BFC8C1]/18 bg-[#080B09]'
                        }`}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-semibold text-[#E7ECE8]">
                            {soc.platform}{' '}
                            <span className="font-mono text-[#6EE7B7] font-normal">
                              · {soc.handle}
                            </span>
                          </p>
                          <p className="text-[11px] text-[#7E8982]">{soc.description}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <a
                            href={soc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              playClick();
                              setSocialStepHint(null);
                              setVisitedSocials((prev) => ({ ...prev, [soc.id]: true }));
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#2A7A53] bg-[#1D563A] px-3 py-1.5 text-[11px] font-medium text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap"
                          >
                            <span>{visited ? 'Buka Lagi' : 'Buka & Follow'}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>

                          <button
                            type="button"
                            onClick={() => {
                              playClick();
                              if (!visited && !checked) {
                                setSocialStepHint(
                                  `Buka tautan ${soc.platform} (${soc.handle}) lewat tombol "Buka & Follow" terlebih dahulu sebelum mencentang konfirmasi.`
                                );
                                return;
                              }
                              setSocialStepHint(null);
                              setFollowedSocials((prev) => ({ ...prev, [soc.id]: !checked }));
                            }}
                            aria-pressed={checked}
                            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-mono transition-colors whitespace-nowrap ${
                              checked
                                ? 'border-[#6EE7B7] bg-[#10251B] text-[#6EE7B7]'
                                : 'border-[#BFC8C1]/25 bg-[#0D1310] text-[#BFC8C1] hover:border-[#2A7A53]'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{checked ? 'Sudah Follow' : 'Konfirmasi Follow'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {socialStepHint && (
                  <p className="rounded-xl border border-amber-400/45 bg-amber-950/30 px-3.5 py-2 text-xs text-amber-200">
                    {socialStepHint}
                  </p>
                )}

                <label className="block space-y-1.5 pt-1">
                  <span className="block text-xs font-mono text-[#BFC8C1]">
                    USERNAME AKUNMU YANG DIPAKAI FOLLOW (UNTUK CEK ADMIN) *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={followerAccounts}
                    onChange={(e) => setFollowerAccounts(e.target.value)}
                    placeholder="Contoh: TikTok @rina_rvn · YouTube Rina Official"
                    className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                  />
                </label>
              </div>

              {/* Biodata & Input Fields */}
              <div className="space-y-4">
                <p className="text-xs font-mono tracking-[0.14em] text-[#BFC8C1]">
                  03. DATA DIRI &amp; PENGALAMAN PENDAFTAR
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-mono text-[#BFC8C1]">
                      NAMA PANGGILAN / PANGGUNG *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={64}
                      value={realName}
                      onChange={(e) => setRealName(e.target.value)}
                      placeholder="Contoh: Raka / Yerin"
                      className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-xs font-mono text-[#BFC8C1]">
                      LINE / TAHUN KELAHIRAN (PRIVAT) *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      value={birthLine}
                      onChange={(e) => setBirthLine(e.target.value)}
                      placeholder="Contoh: 2008 atau 08L"
                      className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-xs font-mono text-[#BFC8C1]">
                      NO. HP / WHATSAPP / IG (KHUSUS ADMIN) *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={64}
                      value={contactHandle}
                      onChange={(e) => setContactHandle(e.target.value)}
                      placeholder="Contoh: 0812xxxx atau IG @nama"
                      className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-xs font-mono text-[#BFC8C1]">
                      FACE CLAIM / REFERENSI IDOL (OPSIONAL)
                    </span>
                    <input
                      type="text"
                      maxLength={64}
                      value={faceClaim}
                      onChange={(e) => setFaceClaim(e.target.value)}
                      placeholder="Contoh: Karina / Sunoo / OC"
                      className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-mono text-[#BFC8C1]">
                    {applicantTrack === 'staff'
                      ? 'PENGALAMAN, KESIAPAN WAWANCARA & KOMITMEN STAFF *'
                      : applicantTrack === 'editor'
                      ? 'PENGALAMAN EDITING, APLIKASI & KOMITMEN *'
                      : 'KARAKTER SUARA (VOCAL/RAP), PENGALAMAN & ALASAN BERGABUNG *'}
                  </span>
                  <textarea
                    required
                    rows={4}
                    maxLength={500}
                    value={experienceNote}
                    onChange={(e) => setExperienceNote(e.target.value)}
                    placeholder={
                      applicantTrack === 'staff'
                        ? 'Ceritakan kesiapanmu pada posisi staff tersebut, pengalaman, dan jam aktifmu...'
                        : applicantTrack === 'editor'
                        ? 'Ceritakan pengalaman mengeditmu (Poster/Video/Event/CCL/MVL) dan aplikasi yang dikuasai...'
                        : 'Ceritakan karakter suaramu di Vocal/Rap, pengalaman bernyanyi, dan alasan memilih DRAEVEN’S...'
                    }
                    className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
                  />
                </label>
              </div>

              {/* Integrated Mandatory Sample Upload (Trainee & Editor) OR Direct Interview Notice (Staff) */}
              {applicantTrack === 'staff' ? (
                <div className="rounded-2xl border border-[#2A7A53]/45 bg-[#080B09] p-5 sm:p-6 space-y-2">
                  <p className="text-xs font-mono tracking-[0.14em] text-[#6EE7B7]">
                    04. SELEKSI STAFF TANPA SAMPLE (LANGSUNG WAWANCARA)
                  </p>
                  <h3 className="font-serif text-2xl text-[#E7ECE8]">
                    Langsung Lanjut Wawancara Setelah Masuk Grup
                  </h3>
                  <p className="text-xs leading-relaxed text-[#BFC8C1]/85">
                    Khusus pelamar Staff ({staffRoleInput.trim() || 'posisi pilihanmu'}), tidak
                    diperlukan unggahan sample karya. Setelah menekan tombol kirim, kamu akan
                    langsung mendapatkan tautan Grup Base DRAEVEN’S untuk sesi wawancara.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-mono tracking-[0.14em] text-[#BFC8C1]">
                    04. LAMPIRKAN SAMPLE KARYA (WAJIB —{' '}
                    {applicantTrack === 'editor' ? editorDivision.toUpperCase() : traineeDivision.toUpperCase()}
                    )
                  </p>
                  <RegistrationSampleFields
                    pathway={pathway}
                    category={sampleCategory}
                    onCategoryChange={(nextCat) => {
                      setSampleCategory(nextCat);
                      if (applicantTrack === 'trainee') {
                        setTraineeDivision(nextCat === 'trainee-rap' ? 'Rap' : 'Vocal');
                      } else if (applicantTrack === 'editor') {
                        setEditorDivision(getEditorLabelFromCategory(nextCat));
                      }
                    }}
                    title={sampleTitle}
                    onTitleChange={setSampleTitle}
                    toolsUsed={sampleToolsUsed}
                    onToolsUsedChange={setSampleToolsUsed}
                    description={sampleDescription}
                    onDescriptionChange={setSampleDescription}
                    externalUrl={sampleExternalUrl}
                    onExternalUrlChange={setSampleExternalUrl}
                    visibility={sampleVisibility}
                    onVisibilityChange={setSampleVisibility}
                    selectedFile={sampleFile}
                    selectedFileName={sampleFileName}
                    localPreviewUrl={samplePreviewUrl}
                    localPreviewKind={samplePreviewKind}
                    onFileSelected={(file, fileName, mime, kind) => {
                      if (samplePreviewUrl) URL.revokeObjectURL(samplePreviewUrl);
                      setSampleFile(file);
                      setSampleFileName(fileName);
                      setSampleMime(mime);
                      setSamplePreviewUrl(URL.createObjectURL(file));
                      setSamplePreviewKind(kind);
                    }}
                    onClearMedia={clearInlineSampleMedia}
                    existingSamplesCount={mySamples.length}
                    required
                  />
                </div>
              )}

              <p className="text-xs text-[#7E8982]">
                Data nomor HP, kontak, dan tahun lahir dijaga privat (hanya kamu dan admin
                seleksi yang dapat melihat). Setelah mengirim, kamu langsung mendapatkan akses ke
                Grup Base DRAEVEN’S.
              </p>

              {/* Pre-submit Gate Checklist */}
              <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono">
                <span className={divisionRequirementMet ? 'text-[#6EE7B7]' : 'text-amber-300'}>
                  {divisionRequirementMet ? '✓' : '○'}{' '}
                  {applicantTrack === 'staff'
                    ? 'Posisi Staff Terisi'
                    : `Divisi: ${activeDivisionChoice}`}
                </span>
                {applicantTrack === 'trainee' && (
                  <span className={bandlabRequirementMet ? 'text-[#6EE7B7]' : 'text-amber-300'}>
                    {bandlabRequirementMet ? '✓' : '○'} Link BandLab Room (https://)
                  </span>
                )}
                <span className={socialRequirementMet ? 'text-[#6EE7B7]' : 'text-amber-300'}>
                  {socialRequirementMet ? '✓' : '○'} Follow 3 Medsos DRAEVEN’S ({followedSocialsCount}/3)
                </span>
                {applicantTrack !== 'staff' ? (
                  <span className={sampleRequirementMet ? 'text-[#6EE7B7]' : 'text-amber-300'}>
                    {sampleRequirementMet ? '✓' : '○'} Sample Karya Terlampir
                  </span>
                ) : (
                  <span className="text-[#6EE7B7]">✓ Staff Tanpa Sample (Wawancara Grup)</span>
                )}
              </div>

              {formFeedback && (
                <p
                  className={`rounded-xl border px-4 py-3 text-xs ${
                    formFeedback.type === 'ok'
                      ? 'border-[#6EE7B7]/45 bg-[#10251B]/60 text-[#6EE7B7]'
                      : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
                  }`}
                >
                  {formFeedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !canSubmitForm}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#6EE7B7]/70 bg-[#1D563A] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-[#E7ECE8] transition-colors hover:bg-[#2A7A53] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : !canSubmitForm ? (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? 'MENGIRIM PENDAFTARAN...'
                    : !divisionRequirementMet
                    ? 'ISI POSISI / DIVISI STAFF DULU UNTUK MENDAFTAR'
                    : !bandlabRequirementMet
                    ? 'ISI LINK BANDLAB ROOM (HTTPS://) DULU UNTUK MENDAFTAR'
                    : !socialRequirementMet
                    ? 'FOLLOW SEMUA MEDSOS DRAEVEN’S DULU UNTUK MENDAFTAR'
                    : !sampleRequirementMet
                    ? 'SERTAKAN MINIMAL 1 SAMPLE DULU UNTUK MENDAFTAR'
                    : isEditing
                    ? 'SIMPAN & KIRIM ULANG BERKAS PENDAFTARAN'
                    : 'KIRIM PENDAFTARAN & DAPATKAN LINK GRUP BASE'}
                </span>
              </button>
            </form>

            {/* Sidebar: Auto-Attached Lore Profile */}
            <aside className="lg:col-span-4 rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-6 space-y-5 h-fit">
              <div className="space-y-1 border-b border-[#BFC8C1]/12 pb-3">
                <p className="text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
                  DATA WARGA TERLAMPIR OTOMATIS
                </p>
                <p className="text-xs text-[#7E8982]">
                  Disinkronkan dari akun Google {maskEmail(user.email || '')}.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="space-y-1">
                  <span className="block font-mono text-[10px] text-[#7E8982]">
                    NAMA FANTASI 1-OF-1 (CHRONICLE)
                  </span>
                  {identity ? (
                    <>
                      <p className="font-serif text-xl text-[#E7ECE8]">{identity.callName}</p>
                      <p className="text-[#6EE7B7]">
                        {identity.dominionName} · {identity.citizenCode}
                      </p>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[#BFC8C1]/80">
                        Belum punya nama fantasi unik. Disarankan membuatnya agar otomatis terdata di
                        Buku Chronicle.
                      </p>
                      <Link
                        to="/magical-app?tab=quiz"
                        className="inline-block text-[#6EE7B7] hover:text-white"
                      >
                        Buat Nama di Kuis Identitas →
                      </Link>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#BFC8C1]/10 pt-3 space-y-1">
                  <span className="block font-mono text-[10px] text-[#7E8982]">
                    HASIL STUDIO VOKAL RVN
                  </span>
                  {vocalSummary ? (
                    <>
                      <p className="text-sm font-medium text-[#E7ECE8]">
                        {vocalSummary.recommendedRole}
                      </p>
                      <p className="text-[#BFC8C1]">{vocalSummary.vocalArchetype}</p>
                    </>
                  ) : (
                    <div className="space-y-1.5">
                      <p className="text-[#BFC8C1]/80">Opsional — uji suaramu di Studio Vokal RVN.</p>
                      <Link
                        to="/magical-app?tab=vocal-studio"
                        className="inline-block text-[#6EE7B7] hover:text-white"
                      >
                        Buka Studio Vokal RVN →
                      </Link>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#BFC8C1]/10 pt-3 space-y-1.5">
                  <span className="block font-mono text-[10px] text-[#7E8982]">
                    STATUS SYARAT PENDAFTARAN
                  </span>
                  <p className={divisionRequirementMet ? 'text-[#6EE7B7]' : 'text-amber-300'}>
                    {divisionRequirementMet
                      ? `• Jalur ${applicantTrack.toUpperCase()} (${activeDivisionChoice})`
                      : '• Posisi / divisi belum diisi'}
                  </p>
                  {applicantTrack === 'trainee' && (
                    <p className={bandlabRequirementMet ? 'text-[#6EE7B7]' : 'text-amber-300'}>
                      {bandlabRequirementMet
                        ? '• Link BandLab Room valid'
                        : '• Link BandLab Room belum diisi'}
                    </p>
                  )}
                  <p className={socialRequirementMet ? 'text-[#6EE7B7]' : 'text-amber-300'}>
                    {socialRequirementMet
                      ? '• Medsos DRAEVEN’S sudah di-follow'
                      : `• Follow medsos: ${followedSocialsCount}/${draevenConfig.socials.length}`}
                  </p>
                  {applicantTrack === 'staff' ? (
                    <p className="text-[#6EE7B7]">• Tanpa sample (langsung wawancara di grup)</p>
                  ) : (
                    <p className={sampleRequirementMet ? 'text-[#6EE7B7]' : 'text-amber-300'}>
                      {sampleRequirementMet
                        ? '• Sample karya siap dikirim'
                        : '• Sample karya belum dilampirkan'}
                    </p>
                  )}
                </div>
              </div>
            </aside>
          </section>
        )}

        {/* Requirements & 3-Stage Process Panel */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-6 sm:p-8">
            <p className="text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
              PERSYARATAN UMUM
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium text-[#E7ECE8]">
              Sebelum Mengirim Pendaftaran
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[#BFC8C1]/90">
              {recruitment.requirements.map((req, idx) => (
                <li
                  key={idx}
                  className="border-t border-[#BFC8C1]/10 pt-3 first:border-t-0 first:pt-0"
                >
                  {req}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
                ALUR SELEKSI · 3 TAHAP
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-[#E7ECE8]">
                Tahapan Setelah Mendaftar
              </h2>
              <ol className="mt-5 space-y-3 text-sm leading-relaxed text-[#BFC8C1]/90">
                {recruitment.selectionStages.map((stage, idx) => (
                  <li
                    key={idx}
                    className="border-t border-[#BFC8C1]/10 pt-3 first:border-t-0 first:pt-0"
                  >
                    {stage}
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-6 border-t border-[#BFC8C1]/12 pt-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <span className="text-[#7E8982]">Cadangan jalur eksternal:</span>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={recruitment.traineeFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playClick()}
                  className="inline-flex items-center gap-1 text-[#BFC8C1] hover:text-[#6EE7B7]"
                >
                  <span>Google Form Trainee</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href={recruitment.staffFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playClick()}
                  className="inline-flex items-center gap-1 text-[#BFC8C1] hover:text-[#6EE7B7]"
                >
                  <span>Google Form Staff</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>

      <KeepersSection id="contact" />
    </Layout>
  );
}
