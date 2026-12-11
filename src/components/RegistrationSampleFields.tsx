import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AudioLines,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Mic,
  Square,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useSound } from '../audio/SoundContext';
import type {
  AuditionPathway,
  SampleCategory,
  SampleVisibility,
} from '../firebase/chronicleService';

export const SAMPLE_CATEGORY_OPTIONS: Array<{
  id: SampleCategory;
  pathway: AuditionPathway;
  label: string;
  hint: string;
}> = [
  {
    id: 'trainee-vocal',
    pathway: 'trainee',
    label: 'Trainee · Vocal',
    hint: 'Rekaman suara nyanyian RVN, vokal utama, high note, atau harmoni',
  },
  {
    id: 'trainee-rap',
    pathway: 'trainee',
    label: 'Trainee · Rap',
    hint: 'Demo rap verse, flow cepat, ritme, atau ad-libs RVN',
  },
  {
    id: 'staff-editor-poster',
    pathway: 'staff',
    label: 'Editor Poster',
    hint: 'Desain poster debut, flyer event, atau visual promosi',
  },
  {
    id: 'staff-editor-video',
    pathway: 'staff',
    label: 'Editor Video',
    hint: 'Video edit TikTok/Reels, transisi, teaser, atau cover video RVN',
  },
  {
    id: 'staff-editor-event',
    pathway: 'staff',
    label: 'Editor Event',
    hint: 'Desain kebutuhan event agensi, pengumuman, dan konten acara',
  },
  {
    id: 'staff-editor-ccl',
    pathway: 'staff',
    label: 'Editor CCL',
    hint: 'Color Coded Lyrics, line distribution, atau typography lyric',
  },
  {
    id: 'staff-editor-mvl',
    pathway: 'staff',
    label: 'Editor MVL',
    hint: 'Music Video Lyric & thumbnail/visual MVL agensi',
  },
  {
    id: 'staff-editor-all',
    pathway: 'staff',
    label: 'All Rounder Editor',
    hint: 'Menguasai lebih dari satu bidang (Poster, Video, Event, CCL, MVL)',
  },
];

const EDITOR_TOOL_PRESETS = [
  'Editing App DRAEVEN',
  'CapCut',
  'Alight Motion',
  'Photoshop',
  'Canva',
  'Premiere Pro / AE',
];

const TRAINEE_TOOL_PRESETS = [
  'Studio Vokal RVN',
  'BandLab',
  'FL Studio / Audacity',
  'Rekam Langsung HP',
];

export interface RegistrationSampleFieldsProps {
  pathway: AuditionPathway;
  category: SampleCategory;
  onCategoryChange: (next: SampleCategory) => void;
  title: string;
  onTitleChange: (next: string) => void;
  toolsUsed: string;
  onToolsUsedChange: (next: string) => void;
  description: string;
  onDescriptionChange: (next: string) => void;
  externalUrl: string;
  onExternalUrlChange: (next: string) => void;
  visibility: SampleVisibility;
  onVisibilityChange: (next: SampleVisibility) => void;
  selectedFile: File | Blob | null;
  selectedFileName: string;
  localPreviewUrl: string | null;
  localPreviewKind: 'audio' | 'image' | 'video' | null;
  onFileSelected: (
    file: File | Blob,
    fileName: string,
    mime: string,
    kind: 'audio' | 'image' | 'video'
  ) => void;
  onClearMedia: () => void;
  existingSamplesCount?: number;
  required?: boolean;
}

export function RegistrationSampleFields({
  pathway,
  category,
  onCategoryChange,
  title,
  onTitleChange,
  toolsUsed,
  onToolsUsedChange,
  description,
  onDescriptionChange,
  externalUrl,
  onExternalUrlChange,
  visibility,
  onVisibilityChange,
  selectedFile,
  selectedFileName,
  localPreviewUrl,
  localPreviewKind,
  onFileSelected,
  onClearMedia,
  existingSamplesCount = 0,
  required = true,
}: RegistrationSampleFieldsProps) {
  const { playClick, playLock, playGateOpen } = useSound();

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (recordIntervalRef.current) window.clearInterval(recordIntervalRef.current);
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const filteredCategories = useMemo(
    () => SAMPLE_CATEGORY_OPTIONS.filter((opt) => opt.pathway === pathway),
    [pathway]
  );

  const handleFilePicked = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaError(null);

    if (file.size > 20 * 1024 * 1024) {
      setMediaError(
        'Ukuran file maksimal 20 MB. Kompres media atau tempel tautan Google Drive / TikTok.'
      );
      return;
    }

    const rawMime = (file.type || '').split(';')[0].trim().toLowerCase();
    const ext = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() || '' : '';

    let mime = rawMime && rawMime !== 'application/octet-stream' ? rawMime : '';
    let kind: 'audio' | 'image' | 'video' | null = null;

    if (mime.startsWith('audio/')) kind = 'audio';
    else if (mime.startsWith('image/')) kind = 'image';
    else if (mime.startsWith('video/')) kind = 'video';

    if (!kind) {
      const extLookup: Record<string, { mime: string; kind: 'audio' | 'image' | 'video' }> = {
        mp3: { mime: 'audio/mpeg', kind: 'audio' },
        wav: { mime: 'audio/wav', kind: 'audio' },
        m4a: { mime: 'audio/mp4', kind: 'audio' },
        aac: { mime: 'audio/aac', kind: 'audio' },
        ogg: { mime: 'audio/ogg', kind: 'audio' },
        opus: { mime: 'audio/ogg', kind: 'audio' },
        flac: { mime: 'audio/flac', kind: 'audio' },
        weba: { mime: 'audio/webm', kind: 'audio' },
        amr: { mime: 'audio/amr', kind: 'audio' },
        png: { mime: 'image/png', kind: 'image' },
        jpg: { mime: 'image/jpeg', kind: 'image' },
        jpeg: { mime: 'image/jpeg', kind: 'image' },
        webp: { mime: 'image/webp', kind: 'image' },
        gif: { mime: 'image/gif', kind: 'image' },
        heic: { mime: 'image/heic', kind: 'image' },
        heif: { mime: 'image/heif', kind: 'image' },
        mp4: { mime: 'video/mp4', kind: 'video' },
        webm: { mime: 'video/webm', kind: 'video' },
        mov: { mime: 'video/quicktime', kind: 'video' },
        mkv: { mime: 'video/x-matroska', kind: 'video' },
        '3gp': { mime: 'video/3gpp', kind: 'video' },
      };
      const matched = extLookup[ext];
      if (matched) {
        mime = matched.mime;
        kind = matched.kind;
      }
    }

    if (!kind || !mime) {
      setMediaError(
        'Format file tidak didukung. Pilih Audio (MP3/WAV/M4A/OGG), Gambar (PNG/JPG/WEBP), atau Video (MP4/MOV/WEBM).'
      );
      return;
    }

    onFileSelected(file, file.name, mime, kind);
    if (!title.trim()) {
      const base = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 60);
      onTitleChange(base.length >= 3 ? base : 'Sample Karya DRAEVEN');
    }
    e.target.value = '';
    playLock();
  };

  const startDirectRecording = async () => {
    setMediaError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMediaError(
        'Browser ini tidak mendukung rekaman mic langsung. Gunakan Unggah File atau Tautan Drive.'
      );
      return;
    }
    try {
      playLock();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recordChunksRef.current = [];
      setRecordSeconds(0);

      if (recordIntervalRef.current) window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        if (recordIntervalRef.current) {
          window.clearInterval(recordIntervalRef.current);
          recordIntervalRef.current = null;
        }
        const mime = (recorder.mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
        const blob = new Blob(recordChunksRef.current, { type: mime });
        const safeMime = mime.startsWith('audio/') ? mime : 'audio/webm';
        onFileSelected(blob, `Rekaman-RVN-${Date.now()}.webm`, safeMime, 'audio');
        if (!title.trim()) {
          onTitleChange('Rekaman Audisi Vokal RVN');
        }
        playGateOpen();
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      setMediaError('Akses mikrofon ditolak. Kamu tetap bisa unggah file audio atau tempel link Drive.');
    }
  };

  const stopDirectRecording = () => {
    playClick();
    setIsRecording(false);
    mediaRecorderRef.current?.stop();
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
  };

  const hasValidLink = /^https:\/\/.+$/.test(externalUrl.trim());
  const sampleReady = Boolean(selectedFile || hasValidLink || (!required && existingSamplesCount > 0) || existingSamplesCount > 0);

  return (
    <div className="rounded-2xl border border-[#2A7A53]/45 bg-[#080B09] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#BFC8C1]/12 pb-3.5">
        <div className="space-y-1">
          <p className="text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
            {pathway === 'staff'
              ? 'SAMPLE PORTOFOLIO EDITOR (WAJIB)'
              : 'SAMPLE SUARA TRAINEE — VOCAL / RAP (WAJIB)'}
          </p>
          <h3 className="font-serif text-2xl text-[#E7ECE8]">
            {pathway === 'staff'
              ? 'Sertakan Sample Karya Editor'
              : 'Sertakan Sample Rekaman Vocal atau Rap'}
          </h3>
          <p className="text-xs text-[#BFC8C1]/80">
            {pathway === 'staff'
              ? 'Unggah hasil edit Poster/Video/Event/CCL/MVL (gambar/video) atau tempel tautan portofolio Drive/TikTok/YouTube.'
              : 'Rekam suaramu langsung, unggah file audio/video, atau tempel tautan Drive/TikTok/YouTube.'}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 font-mono text-[11px] whitespace-nowrap ${
            sampleReady ? 'text-[#6EE7B7]' : 'text-amber-300'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {selectedFile || hasValidLink
              ? 'Sample siap dikirim'
              : existingSamplesCount > 0
              ? `${existingSamplesCount} sample sudah tersimpan`
              : 'Belum ada sample dilampirkan'}
          </span>
        </span>
      </div>

      {/* Category Selection */}
      <div className="space-y-2">
        <span className="block text-xs font-mono text-[#BFC8C1]">JENIS SAMPLE KARYA *</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filteredCategories.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                playClick();
                onCategoryChange(opt.id);
              }}
              className={`rounded-xl border p-3 text-left transition-colors ${
                category === opt.id
                  ? 'border-[#6EE7B7]/75 bg-[#10251B]/80 text-[#E7ECE8]'
                  : 'border-[#BFC8C1]/18 bg-[#0D1310] text-[#BFC8C1] hover:border-[#2A7A53]'
              }`}
            >
              <p className="text-xs font-semibold text-[#E7ECE8]">{opt.label}</p>
              <p className="mt-0.5 text-[11px] text-[#7E8982]">{opt.hint}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Sample Title & Tools */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="block text-xs font-mono text-[#BFC8C1]">
            JUDUL SAMPLE KARYA {selectedFile || hasValidLink || existingSamplesCount === 0 ? '*' : '(OPSIONAL)'}
          </span>
          <input
            type="text"
            maxLength={100}
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={
              pathway === 'staff'
                ? 'Mis. Edit Poster Debut MVL / Edit CCL'
                : 'Mis. Cover RVN - Supernova (Reff)'
            }
            className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#0D1310] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
          />
        </label>

        <div className="space-y-1.5">
          <span className="block text-xs font-mono text-[#BFC8C1]">
            {pathway === 'staff' ? 'APLIKASI EDIT YANG DIPAKAI' : 'MEDIA / PERANGKAT REKAM'}
          </span>
          <input
            type="text"
            maxLength={120}
            value={toolsUsed}
            onChange={(e) => onToolsUsedChange(e.target.value)}
            placeholder={
              pathway === 'staff'
                ? 'CapCut, Alight Motion, Photoshop...'
                : 'Studio Vokal RVN, BandLab, Mic HP...'
            }
            className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#0D1310] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
          />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(pathway === 'staff' ? EDITOR_TOOL_PRESETS : TRAINEE_TOOL_PRESETS).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  playClick();
                  onToolsUsedChange(
                    toolsUsed.includes(preset)
                      ? toolsUsed
                      : toolsUsed.trim()
                      ? `${toolsUsed.trim()}, ${preset}`
                      : preset
                  );
                }}
                className="rounded-md border border-[#BFC8C1]/20 bg-[#0D1310] px-2 py-0.5 text-[10px] font-mono text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#6EE7B7]"
              >
                + {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* File Upload + Recorder OR External Link */}
      <div className="space-y-3 rounded-xl border border-[#BFC8C1]/15 bg-[#0D1310] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono text-[#6EE7B7]">
            PILIH MEDIA SAMPLE (UNGGAH / REKAM LANGSUNG / LINK HTTPS)
          </span>
          {selectedFile && (
            <button
              type="button"
              onClick={() => {
                playClick();
                onClearMedia();
              }}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-rose-300 hover:text-rose-200"
            >
              <X className="h-3.5 w-3.5" />
              <span>Hapus File</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#6EE7B7]/60 bg-[#1D563A] px-4 py-2 text-xs font-medium text-[#E7ECE8] hover:bg-[#2A7A53]">
            <Upload className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
            <span>
              {pathway === 'staff'
                ? 'Pilih File Gambar / Video / Audio'
                : 'Pilih File Audio / Video'}
            </span>
            <input
              type="file"
              accept="audio/*,image/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac,.weba,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mov,.mkv"
              onChange={handleFilePicked}
              className="sr-only"
            />
          </label>

          {pathway === 'trainee' && (
            <button
              type="button"
              onClick={() => (isRecording ? stopDirectRecording() : void startDirectRecording())}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition-colors ${
                isRecording
                  ? 'border-rose-400/75 bg-rose-950/60 text-rose-200 hover:bg-rose-900/60'
                  : 'border-[#BFC8C1]/25 bg-[#080B09] text-[#E7ECE8] hover:border-[#2A7A53]'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop Rekam ({recordSeconds} dtk)</span>
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5 text-[#6EE7B7]" />
                  <span>Rekam Suara Langsung</span>
                </>
              )}
            </button>
          )}
        </div>

        {mediaError && <p className="text-xs text-rose-300">{mediaError}</p>}

        {localPreviewUrl && (
          <div className="rounded-xl border border-[#2A7A53]/45 bg-[#080B09] p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#6EE7B7]">
              <span className="inline-flex items-center gap-1.5 truncate">
                {localPreviewKind === 'audio' ? (
                  <AudioLines className="h-3.5 w-3.5 shrink-0" />
                ) : localPreviewKind === 'image' ? (
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Video className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{selectedFileName}</span>
              </span>
              <span className="shrink-0 text-[#7E8982]">Pratinjau</span>
            </div>

            {localPreviewKind === 'audio' && (
              <audio controls src={localPreviewUrl} className="w-full h-9" />
            )}
            {localPreviewKind === 'image' && (
              <img
                src={localPreviewUrl}
                alt="Pratinjau sample editor"
                referrerPolicy="no-referrer"
                className="max-h-52 w-full rounded-lg object-contain bg-black/50"
              />
            )}
            {localPreviewKind === 'video' && (
              <video controls src={localPreviewUrl} className="max-h-56 w-full rounded-lg bg-black" />
            )}
          </div>
        )}

        <label className="block space-y-1.5 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#BFC8C1]">
            <Film className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
            <span>ATAU TEMPEL LINK SAMPLE (GOOGLE DRIVE / TIKTOK / YOUTUBE / CAPCUT)</span>
          </span>
          <input
            type="url"
            maxLength={320}
            value={externalUrl}
            onChange={(e) => onExternalUrlChange(e.target.value)}
            placeholder="https://drive.google.com/... atau https://www.tiktok.com/..."
            className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
          />
        </label>
      </div>

      {/* Description & Privacy Choice */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <label className="block space-y-1.5">
          <span className="block text-xs font-mono text-[#BFC8C1]">
            CATATAN SAMPLE UNTUK ADMIN (OPSIONAL)
          </span>
          <input
            type="text"
            maxLength={400}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="Mis. Bagian chorus, teknik mixing, atau gaya edit..."
            className="w-full rounded-xl border border-[#BFC8C1]/25 bg-[#0D1310] px-3.5 py-2.5 text-sm text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
          />
        </label>

        <div className="space-y-1.5">
          <span className="block text-xs font-mono text-[#BFC8C1]">PRIVASI SAMPLE</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                playClick();
                onVisibilityChange('admin-only');
              }}
              className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                visibility === 'admin-only'
                  ? 'border-[#6EE7B7]/70 bg-[#10251B]/80 text-[#E7ECE8]'
                  : 'border-[#BFC8C1]/18 bg-[#0D1310] text-[#BFC8C1]'
              }`}
            >
              <span className="block font-semibold">Privat Admin</span>
              <span className="block text-[10px] text-[#7E8982]">Hanya dilihat Admin</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                onVisibilityChange('public-showcase');
              }}
              className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                visibility === 'public-showcase'
                  ? 'border-[#6EE7B7]/70 bg-[#10251B]/80 text-[#E7ECE8]'
                  : 'border-[#BFC8C1]/18 bg-[#0D1310] text-[#BFC8C1]'
              }`}
            >
              <span className="block font-semibold">Showcase Agensi</span>
              <span className="block text-[10px] text-[#7E8982]">Boleh dipajang Admin</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
