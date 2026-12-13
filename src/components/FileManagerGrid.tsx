import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Check, ChevronRight, Copy, Eye, File, Folder, FolderPlus, LayoutGrid, List,
  LoaderCircle, Pencil, Search, Trash2, UploadCloud, X,
} from 'lucide-react';
import { getFileUrl } from '../api';
import { useFileManager, type FileItem } from '../context/FileManagerContext';

type FileType = 'image' | 'video' | 'document' | 'other';
type SortOrder = 'newest' | 'oldest' | 'name' | 'size';

const maxFiles = 10;
const maxFileSize = 10 * 1024 * 1024;
const fieldClass = 'rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900';
const iconClass = 'shrink-0 rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-primary disabled:opacity-40 dark:hover:bg-zinc-800';
const primaryClass = 'inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60';

function getFileType(file: { name: string; mimeType?: string }): FileType {
  if (file.mimeType?.startsWith('image/') || /\.(avif|bmp|gif|ico|jpe?g|png|svg|webp)$/i.test(file.name)) return 'image';
  if (file.mimeType?.startsWith('video/') || /\.(mp4|webm|ogv|ogg|mov|avi|m4v)$/i.test(file.name)) return 'video';
  if (/\.(pdf|docx?|xlsx?|pptx?|txt|csv|od[stp])$/i.test(file.name)) return 'document';
  return 'other';
}

const isPdf = (file: FileItem) => file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.name);
const formatSize = (size: number) => size >= 1024 * 1024
  ? `${(size / (1024 * 1024)).toFixed(2)} МБ`
  : `${Math.ceil(size / 1024)} КБ`;

interface UploadReport {
  folder: string;
  uploaded: number;
  failed: File[];
}

const PdfPreview = ({ url, title }: { url: string; title: string }) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    void (async () => {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('PDF request failed');
        const file = await response.blob();
        const signature = await file.slice(0, 5).text();
        if (signature !== '%PDF-') throw new Error('Invalid PDF');
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(new Blob([file], { type: 'application/pdf' }));
        setPreviewUrl(objectUrl);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    })();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  if (failed) return <p role="alert" className="p-8 text-sm">PDF файлыг урьдчилж харж чадсангүй.</p>;
  if (!previewUrl) return <p role="status" className="p-8 text-sm">PDF файлыг ачаалж байна…</p>;
  return <iframe src={previewUrl} title={title} className="h-[68dvh] w-full rounded bg-white" />;
};

const FilePreview = ({ file, onClose, onSelect }: { file: FileItem; onClose: () => void; onSelect?: (url: string) => void }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const url = getFileUrl(file.url);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={onClose}
      onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-5xl overflow-hidden rounded-2xl bg-white text-zinc-900 shadow-2xl backdrop:bg-zinc-950/80 dark:bg-zinc-900 dark:text-white"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate font-semibold">{file.name}</h2>
            <p className="text-xs text-zinc-500">{formatSize(file.size)}</p>
          </div>
          <button type="button" onClick={onClose} className={iconClass} aria-label="Хаах"><X size={20} /></button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-zinc-100 p-3 dark:bg-zinc-950">
          {isPdf(file) ? (
            <PdfPreview url={url} title={file.name} />
          ) : getFileType(file) === 'image' ? (
            <img src={url} alt={file.name} className="max-h-[68dvh] max-w-full object-contain" />
          ) : (
            <video src={url} controls className="max-h-[68dvh] max-w-full" />
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2 p-3">
          <a href={url} target="_blank" rel="noreferrer" className={fieldClass}>Шинэ цонхонд нээх</a>
          {onSelect && <button type="button" onClick={() => onSelect(file.url)} className={primaryClass}>Файл сонгох</button>}
        </div>
      </div>
    </dialog>
  );
};

export const FileManagerGrid = ({ onSelect }: { onSelect?: (url: string) => void }) => {
  const {
    files, loading, error, uploadFiles, deleteFile, createFolder, renameFolder, deleteFolder,
    fetchFiles, currentFolder, setCurrentFolder, acceptedTypes,
  } = useFileManager();
  const imageOnly = acceptedTypes === 'image';
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterType, setFilterType] = useState<'all' | FileType>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOrder>('newest');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [folderEdit, setFolderEdit] = useState<{ path?: string; name: string } | null>(null);
  const [preview, setPreview] = useState<FileItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadReport, setUploadReport] = useState<UploadReport | null>(null);
  const uploadInFlight = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => { void fetchFiles(currentFolder); }, [currentFolder, fetchFiles]);

  const query = search.trim().toLocaleLowerCase();
  const matching = files.filter(file => file.name.toLocaleLowerCase().includes(query));
  const folders = matching.filter(file => file.type === 'folder').sort((a, b) => a.name.localeCompare(b.name));
  const visibleFiles = matching.filter(file => {
    const filter = imageOnly ? 'image' : filterType;
    return file.type === 'file' && (filter === 'all' || getFileType(file) === filter);
  }).sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'size') return b.size - a.size;
    const age = (Date.parse(b.createdAt ?? '') || 0) - (Date.parse(a.createdAt ?? '') || 0);
    return sortBy === 'newest' ? age : -age;
  });

  function navigateTo(folder: string) {
    setFolderEdit(null);
    setPendingDelete(null);
    setNotice(null);
    setSearch('');
    setCurrentFolder(folder);
  }

  async function handleUpload(chosen: File[], folder = currentFolder, previouslyUploaded = 0) {
    if (!chosen.length || uploadInFlight.current) return;
    if (chosen.length > maxFiles) {
      setNotice('Нэг удаад 10 хүртэл файл сонгоно уу.');
      return;
    }
    const oversized = chosen.filter(file => file.size > maxFileSize);
    if (oversized.length) {
      setNotice(`10 МБ-аас том файл байна. ${oversized.map(file => file.name).join(', ')}`);
      return;
    }
    if (imageOnly && chosen.some(file => getFileType({ name: file.name, mimeType: file.type }) !== 'image')) {
      setNotice('Зөвхөн зураг сонгоно уу.');
      return;
    }

    uploadInFlight.current = true;
    setNotice(null);
    setUploadReport(null);
    setProgress(0);
    try {
      const results = await uploadFiles(chosen, folder, setProgress);
      if (!Array.isArray(results) || results.length !== chosen.length ||
        results.some(result => result.status !== 'uploaded' && result.status !== 'failed')) {
        setNotice('Файл бүрийн хариу ирсэнгүй. Дахин хуулахаас өмнө хавтсаа шалгана уу.');
        return;
      }
      const failed = chosen.filter((_, index) => results[index].status === 'failed');
      setUploadReport({ folder, failed, uploaded: previouslyUploaded + chosen.length - failed.length });
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Хуулалтын хариу ирсэнгүй.';
      setNotice(`${folder || 'Бүх файл'} · ${reason}`);
    } finally {
      uploadInFlight.current = false;
      setProgress(null);
    }
  }

  async function saveFolder(event: React.FormEvent) {
    event.preventDefault();
    if (!folderEdit?.name.trim() || saving) return;
    setNotice(null);
    setSaving(true);
    try {
      if (folderEdit.path) await renameFolder(folderEdit.path, folderEdit.name);
      else await createFolder(folderEdit.name, currentFolder);
      setFolderEdit(null);
    } catch {
      // The file manager displays the API error.
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: FileItem) {
    if (pendingDelete !== item.path) {
      setPendingDelete(item.path);
      return;
    }
    setNotice(null);
    setSaving(true);
    try {
      if (item.type === 'folder') await deleteFolder(item.path);
      else await deleteFile(item.path);
      setPendingDelete(null);
    } catch {
      setPendingDelete(null);
    } finally {
      setSaving(false);
    }
  }

  async function copy(file: FileItem) {
    try {
      await navigator.clipboard.writeText(new URL(getFileUrl(file.url), window.location.origin).href);
      setCopiedPath(file.path);
      window.setTimeout(() => setCopiedPath(current => current === file.path ? null : current), 2000);
    } catch {
      setNotice('Файлын холбоосыг хуулж чадсангүй.');
    }
  }

  function deleteButton(item: FileItem, disabled = false) {
    const confirm = pendingDelete === item.path;
    const label = disabled ? 'Зөвхөн хоосон хавтас устгана' : confirm ? 'Устгахыг батлах' : 'Устгах';
    return (
      <button
        type="button"
        disabled={disabled || saving}
        onClick={() => void remove(item)}
        className={`${iconClass} hover:text-red-600 ${confirm ? 'bg-red-50 text-red-600 dark:bg-red-950/50' : ''}`}
        aria-label={label}
        title={label}
      >
        {confirm ? <span className="text-xs font-semibold">Батлах</span> : <Trash2 size={16} />}
      </button>
    );
  }

  const folderParts = currentFolder ? currentFolder.split('/') : [];
  const list = viewMode === 'list';

  return (
    <div
      className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-white"
      onDragOver={event => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        void handleUpload(Array.from(event.dataTransfer.files));
      }}
    >
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 sm:p-4">
        <label className={`${fieldClass} flex min-w-32 flex-1 items-center gap-2`}>
          <Search size={16} className="shrink-0 text-zinc-400" />
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} aria-label="Нэрээр хайх"
            placeholder="Нэрээр хайх" className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
        {!imageOnly && (
          <select value={filterType} onChange={event => setFilterType(event.target.value as typeof filterType)} aria-label="Файлын төрөл" className={fieldClass}>
            <option value="all">Бүх төрөл</option>
            <option value="image">Зураг</option>
            <option value="video">Бичлэг</option>
            <option value="document">Баримт бичиг</option>
            <option value="other">Бусад</option>
          </select>
        )}
        <select value={sortBy} onChange={event => setSortBy(event.target.value as SortOrder)} aria-label="Эрэмбэлэх" className={fieldClass}>
          <option value="newest">Шинэ нь эхэнд</option>
          <option value="oldest">Хуучин нь эхэнд</option>
          <option value="name">Нэрээр</option>
          <option value="size">Хэмжээгээр</option>
        </select>
        <div className="flex rounded-xl bg-zinc-100 p-0.5 dark:bg-zinc-800">
          <button type="button" aria-pressed={!list} aria-label="Торон харагдац" title="Торон харагдац"
            onClick={() => setViewMode('grid')} className={`${iconClass} aria-pressed:bg-white dark:aria-pressed:bg-zinc-700`}><LayoutGrid size={16} /></button>
          <button type="button" aria-pressed={list} aria-label="Жагсаалтаар харах" title="Жагсаалтаар харах"
            onClick={() => setViewMode('list')} className={`${iconClass} aria-pressed:bg-white dark:aria-pressed:bg-zinc-700`}><List size={16} /></button>
        </div>
        <button type="button" onClick={() => fileInput.current?.click()} disabled={progress !== null} className={primaryClass}>
          <UploadCloud size={17} /> Файл хуулах
        </button>
        <input ref={fileInput} type="file" multiple accept={imageOnly ? 'image/*' : undefined} className="hidden"
          onChange={event => {
            void handleUpload(Array.from(event.currentTarget.files ?? []));
            event.currentTarget.value = '';
          }} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 custom-scrollbar sm:p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Хавтасны зам" className="flex min-w-0 flex-wrap items-center gap-1 text-sm">
            <button type="button" onClick={() => navigateTo('')} aria-current={!currentFolder ? 'location' : undefined} className="font-semibold text-primary">
              Бүх файл
            </button>
            {folderParts.map((part, index) => {
              const folder = folderParts.slice(0, index + 1).join('/');
              return (
                <React.Fragment key={folder}>
                  <ChevronRight size={14} className="text-zinc-400" />
                  <button type="button" onClick={() => navigateTo(folder)} className="break-all font-semibold text-primary"
                    aria-current={folder === currentFolder ? 'location' : undefined}>{part}</button>
                </React.Fragment>
              );
            })}
          </nav>
          <button type="button" onClick={() => setFolderEdit({ name: '' })} disabled={saving} className={`${fieldClass} flex items-center gap-2 font-semibold`}>
            <FolderPlus size={16} /> Хавтас үүсгэх
          </button>
        </div>

        {folderEdit && (
          <form className="mb-4 flex flex-wrap gap-2" onSubmit={saveFolder}>
            <input key={folderEdit.path ?? ''} autoFocus required maxLength={80} value={folderEdit.name} disabled={saving}
              onChange={event => setFolderEdit({ ...folderEdit, name: event.target.value })}
              onKeyDown={event => {
                if (event.key !== 'Escape') return;
                event.stopPropagation();
                if (!saving) setFolderEdit(null);
              }}
              aria-label="Хавтасны нэр" placeholder="Хавтасны нэр" className={`${fieldClass} min-w-28 flex-1`} />
            <button disabled={saving} className={primaryClass}>{folderEdit.path ? 'Хадгалах' : 'Үүсгэх'}</button>
            <button type="button" onClick={() => setFolderEdit(null)} disabled={saving} className={fieldClass}>Болих</button>
          </form>
        )}
        {(notice || error) && (
          <p role="alert" className="mb-4 break-words rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {notice || error}
          </p>
        )}
        {progress !== null && (
          <div className="mb-4 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
            <p role="status" className="mb-2 text-sm font-medium">
              {progress < 100 ? `Файлуудыг илгээж байна · ${progress}%` : 'Файлуудыг хадгалж байна…'}
            </p>
            <progress aria-label="Хуулалтын явц" max={100} value={progress < 100 ? progress : undefined} className="block h-2 w-full accent-primary" />
          </div>
        )}
        {uploadReport && (
          <div className={`mb-4 rounded-xl border p-3 text-sm ${uploadReport.failed.length
            ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200'
            : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-200'}`}>
            <p role="status">{uploadReport.folder || 'Бүх файл'} · {uploadReport.uploaded} файл амжилттай хууллаа.</p>
            {uploadReport.failed.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-words">{uploadReport.failed.length} файл хуулж чадсангүй. {uploadReport.failed.map(file => file.name).join(', ')}</span>
                <button type="button" disabled={progress !== null} className="rounded-lg border border-current px-3 py-1 font-semibold"
                  onClick={() => void handleUpload(uploadReport.failed, uploadReport.folder, uploadReport.uploaded)}>
                  Дахин оролдох
                </button>
              </div>
            )}
          </div>
        )}

        {loading && !files.length ? (
          <div role="status" className="flex justify-center py-12 text-zinc-500">
            <LoaderCircle size={28} className="animate-spin" /><span className="sr-only">Ачаалж байна</span>
          </div>
        ) : (
          <>
            {folders.length > 0 && (
              <div className={`mb-4 grid gap-2 ${list ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'}`}>
                {folders.map(folder => {
                  const nonEmpty = (folder.itemCount ?? 0) > 0;
                  const renameLabel = nonEmpty ? 'Зөвхөн хоосон хавтасны нэрийг өөрчилнө' : 'Хавтасны нэр өөрчлөх';
                  return (
                    <div key={folder.path} className="flex min-w-0 items-center rounded-xl border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
                      <button type="button" onClick={() => navigateTo(folder.path)} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 text-left hover:text-primary">
                        <Folder size={22} className="shrink-0 text-amber-500" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold" title={folder.name}>{folder.name}</span>
                          <span className="block text-xs text-zinc-500">{folder.itemCount ?? 0} зүйл</span>
                        </span>
                      </button>
                      <button type="button" disabled={nonEmpty || saving} aria-label={renameLabel} title={renameLabel} className={iconClass}
                        onClick={() => setFolderEdit({ path: folder.path, name: folder.name })}><Pencil size={16} /></button>
                      {deleteButton(folder, nonEmpty)}
                    </div>
                  );
                })}
              </div>
            )}
            {visibleFiles.length > 0 && (
              <div className={`grid gap-3 ${list ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'}`}>
                {visibleFiles.map(file => {
                  const type = getFileType(file);
                  const canPreview = type === 'image' || type === 'video' || isPdf(file);
                  const thumbnail = (
                    <div className={`flex shrink-0 items-center justify-center overflow-hidden bg-zinc-100 text-zinc-400 dark:bg-zinc-800 ${list ? 'h-11 w-11 rounded-lg' : 'aspect-square w-full'}`}>
                      {type === 'image'
                        ? <img loading="lazy" src={getFileUrl(file.url)} alt="" className="h-full w-full object-cover" />
                        : <File size={list ? 20 : 34} />}
                    </div>
                  );
                  const details = (
                    <div className={`min-w-0 ${list ? 'flex-1' : 'w-full px-2 pt-2'}`}>
                      <p className="truncate text-sm font-semibold" title={file.name}>{file.name}</p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {formatSize(file.size)}{file.createdAt ? ` · ${new Date(file.createdAt).toLocaleDateString('mn-MN')}` : ''}
                      </p>
                    </div>
                  );
                  const itemClass = `flex min-w-0 text-left ${list ? 'flex-1 items-center gap-3' : 'w-full flex-col'}`;
                  return (
                    <div key={file.path} className={`flex min-w-0 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 ${list ? 'flex-wrap items-center gap-1 p-2' : 'flex-col'}`}>
                      {onSelect || canPreview ? (
                        <button type="button" className={`${itemClass} hover:text-primary`} title={onSelect ? 'Файл сонгох' : 'Урьдчилан харах'}
                          onClick={() => onSelect ? onSelect(file.url) : setPreview(file)}>{thumbnail}{details}</button>
                      ) : <div className={itemClass}>{thumbnail}{details}</div>}
                      <div className={`flex flex-wrap items-center justify-end ${list ? 'ml-auto' : 'mt-auto p-1'}`}>
                        {canPreview && (
                          <button type="button" onClick={() => setPreview(file)} className={iconClass} aria-label="Урьдчилан харах" title="Урьдчилан харах">
                            <Eye size={16} />
                          </button>
                        )}
                        <button type="button" onClick={() => void copy(file)} className={iconClass} aria-label="Холбоос хуулах" title="Холбоос хуулах">
                          {copiedPath === file.path ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
                        </button>
                        {deleteButton(file)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {!folders.length && !visibleFiles.length && !error && (
              <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-zinc-500">
                <File size={30} />
                <p>{query || files.length ? 'Хайлтын үр дүн олдсонгүй.' : 'Энэ хавтаст файл алга.'}</p>
              </div>
            )}
          </>
        )}
      </div>
      {dragging && (
        <div className="pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-xl border-2 border-dashed border-primary bg-white/80 font-semibold text-primary backdrop-blur-sm dark:bg-zinc-950/80">
          <UploadCloud size={24} className="mr-2" /> Хуулах файлаа энд тавина уу
        </div>
      )}
      {preview && <FilePreview file={preview} onClose={() => setPreview(null)} onSelect={onSelect} />}
    </div>
  );
};
