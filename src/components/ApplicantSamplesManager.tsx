import { useEffect, useState } from 'react';
import {
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { useSound } from '../audio/SoundContext';
import {
  createAuditionSample,
  deleteAuditionSample,
  uploadSampleMediaFile,
  type AuditionPathway,
  type AuditionSampleRecord,
  type SampleCategory,
  type SampleMediaKind,
  type SampleVisibility,
} from '../firebase/chronicleService';
import { RegistrationSampleFields } from './RegistrationSampleFields';
import { SampleMediaViewer } from './SampleMediaViewer';

interface ApplicantSamplesManagerProps {
  user: User;
  pathway: AuditionPathway;
  uploaderName: string;
  attachedCallName: string;
  samples: AuditionSampleRecord[];
  onSamplesChanged: () => Promise<void>;
}

const REVIEW_LABEL: Record<AuditionSampleRecord['reviewStatus'], string> = {
  pending: 'Menunggu Tinjauan',
  reviewed: 'Sudah Ditinjau',
  featured: 'Karya Unggulan',
  archived: 'Diarsipkan',
};

export function ApplicantSamplesManager({
  user,
  pathway,
  uploaderName,
  attachedCallName,
  samples,
  onSamplesChanged,
}: ApplicantSamplesManagerProps) {
  const { playClick, playLock } = useSound();
  const [composerOpen, setComposerOpen] = useState(false);

  const [category, setCategory] = useState<SampleCategory>(
    pathway === 'staff' ? 'staff-editor-poster' : 'trainee-vocal'
  );
  const [title, setTitle] = useState('');
  const [toolsUsed, setToolsUsed] = useState('');
  const [description, setDescription] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [visibility, setVisibility] = useState<SampleVisibility>('admin-only');

  const [selectedFile, setSelectedFile] = useState<File | Blob | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [selectedMime, setSelectedMime] = useState('');
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [localPreviewKind, setLocalPreviewKind] = useState<'audio' | 'image' | 'video' | null>(
    null
  );

  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setCategory(pathway === 'staff' ? 'staff-editor-poster' : 'trainee-vocal');
  }, [pathway]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const clearMedia = () => {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setSelectedFile(null);
    setSelectedFileName('');
    setSelectedMime('');
    setLocalPreviewUrl(null);
    setLocalPreviewKind(null);
  };

  const handleAddExtraSample = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setMsg(null);

    const cleanTitle = title.trim();
    const cleanExternal = externalUrl.trim();

    if (cleanTitle.length < 3) {
      setMsg({ type: 'err', text: 'Judul sample karya minimal 3 karakter.' });
      return;
    }
    if (!selectedFile && !cleanExternal) {
      setMsg({
        type: 'err',
        text: 'Unggah file media atau tempelkan link Google Drive / TikTok / YouTube.',
      });
      return;
    }

    setBusy(true);
    playLock();

    try {
      let mediaUrl = '';
      let mimeType = '';
      let mediaKind: SampleMediaKind = 'link';

      if (selectedFile) {
        const up = await uploadSampleMediaFile(user, selectedFile, selectedMime);
        mediaUrl = up.mediaUrl;
        mimeType = up.mimeType;
        mediaKind = up.mediaKind;
      }

      await createAuditionSample(user, {
        pathway,
        category,
        uploaderName: uploaderName || user.displayName || 'Kandidat DRAEVEN',
        attachedCallName,
        title: cleanTitle,
        toolsUsed: toolsUsed.trim(),
        description: description.trim(),
        mediaKind,
        mediaUrl,
        mimeType,
        externalUrl: cleanExternal,
        visibility,
      });

      clearMedia();
      setTitle('');
      setToolsUsed('');
      setDescription('');
      setExternalUrl('');
      setComposerOpen(false);
      setMsg({ type: 'ok', text: 'Sample tambahan berhasil disimpan untuk Admin seleksi.' });
      await onSamplesChanged();
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengirim sample tambahan.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSample = async (sample: AuditionSampleRecord) => {
    if (deletingId) return;
    playClick();
    setDeletingId(sample.id);
    setMsg(null);
    try {
      await deleteAuditionSample(user, sample);
      await onSamplesChanged();
      setMsg({ type: 'ok', text: `Sample "${sample.title}" telah dihapus.` });
    } catch {
      setMsg({ type: 'err', text: `Gagal menghapus sample "${sample.title}".` });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#080B09] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SAMPLE KARYA TERLAMPIR ({samples.length})</span>
          </p>
          <h3 className="font-serif text-2xl text-[#E7ECE8]">
            {pathway === 'staff'
              ? 'Portofolio Staff / Sample Editor Kamu'
              : 'Sample Suara / Performance Audisi Kamu'}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => {
            playClick();
            setComposerOpen((prev) => !prev);
            setMsg(null);
          }}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2 text-xs font-semibold tracking-[0.1em] text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5 text-[#6EE7B7]" aria-hidden="true" />
          <span>{composerOpen ? 'Tutup Form Sample' : 'Tambah Sample Baru'}</span>
        </button>
      </div>

      {msg && (
        <p
          className={`rounded-xl border px-4 py-2.5 text-xs ${
            msg.type === 'ok'
              ? 'border-[#6EE7B7]/45 bg-[#10251B]/60 text-[#6EE7B7]'
              : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
          }`}
        >
          {msg.text}
        </p>
      )}

      {composerOpen && (
        <form onSubmit={(e) => void handleAddExtraSample(e)} className="space-y-4">
          <RegistrationSampleFields
            pathway={pathway}
            category={category}
            onCategoryChange={setCategory}
            title={title}
            onTitleChange={setTitle}
            toolsUsed={toolsUsed}
            onToolsUsedChange={setToolsUsed}
            description={description}
            onDescriptionChange={setDescription}
            externalUrl={externalUrl}
            onExternalUrlChange={setExternalUrl}
            visibility={visibility}
            onVisibilityChange={setVisibility}
            selectedFile={selectedFile}
            selectedFileName={selectedFileName}
            localPreviewUrl={localPreviewUrl}
            localPreviewKind={localPreviewKind}
            onFileSelected={(file, fileName, mime, kind) => {
              if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
              setSelectedFile(file);
              setSelectedFileName(fileName);
              setSelectedMime(mime);
              setLocalPreviewUrl(URL.createObjectURL(file));
              setLocalPreviewKind(kind);
            }}
            onClearMedia={clearMedia}
            existingSamplesCount={0}
            required
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                playClick();
                setComposerOpen(false);
              }}
              className="rounded-xl border border-[#BFC8C1]/25 bg-[#0D1310] px-4 py-2.5 text-xs text-[#BFC8C1] hover:text-[#E7ECE8]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#6EE7B7]/70 bg-[#1D563A] px-5 py-2.5 text-xs font-semibold text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              <span>{busy ? 'Mengunggah...' : 'Simpan Sample Tambahan'}</span>
            </button>
          </div>
        </form>
      )}

      {samples.length === 0 ? (
        <p className="text-xs text-[#7E8982]">
          Belum ada file sample di arsip media. Gunakan tombol Tambah Sample Baru jika ingin melampirkan rekaman atau editan tambahan.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {samples.map((smp) => (
            <article
              key={smp.id}
              className="rounded-xl border border-[#BFC8C1]/16 bg-[#0D1310] p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-mono text-[10px] text-[#6EE7B7]">
                    {REVIEW_LABEL[smp.reviewStatus]} · {smp.visibility === 'admin-only' ? 'Privat Admin' : 'Showcase'}
                  </p>
                  <h4 className="font-serif text-lg text-[#E7ECE8] truncate">{smp.title}</h4>
                </div>

                <button
                  type="button"
                  disabled={deletingId === smp.id}
                  onClick={() => void handleDeleteSample(smp)}
                  aria-label={`Hapus sample ${smp.title}`}
                  className="rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] p-1.5 text-[#7E8982] hover:border-rose-400/50 hover:text-rose-300 disabled:opacity-50 shrink-0"
                >
                  {deletingId === smp.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {smp.toolsUsed && (
                <p className="font-mono text-[10px] text-[#7E8982]">Tools: {smp.toolsUsed}</p>
              )}

              {smp.mediaUrl && (smp.mediaKind === 'audio' || smp.mediaKind === 'image' || smp.mediaKind === 'video') && (
                <SampleMediaViewer
                  mediaUrl={smp.mediaUrl}
                  mediaKind={smp.mediaKind}
                  title={smp.title}
                  compactAudio
                />
              )}

              {smp.externalUrl && (
                <a
                  href={smp.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#6EE7B7] hover:text-white"
                >
                  <span>Buka Tautan Sample</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              {smp.adminNote && (
                <p className="border-t border-[#BFC8C1]/10 pt-2 text-[11px] text-[#BFC8C1]">
                  <span className="font-mono text-[#6EE7B7]">Catatan Admin:</span> {smp.adminNote}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
