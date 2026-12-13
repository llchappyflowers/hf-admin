import React, { useState, useEffect } from 'react';
import { X, Upload, Trash2, FolderOpen } from 'lucide-react';
import { Attachment } from '../../types';
import { useFileManager } from '../../context/FileManagerContext';
import { getFileUrl } from '../../api';

interface AttachmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  articleId: string | null;
  articleAttachments: Attachment[];
  fetchArticleAttachments: (articleId: string) => Promise<void>;
  createArticleAttachment: (articleId: string, name: string, nameEn: string, file: File) => Promise<void>;
  updateArticleAttachment: (attachmentId: string, articleId: string, name: string, nameEn: string, file: File | null) => Promise<void>;
  deleteArticleAttachment: (attachmentId: string, articleId: string) => Promise<void>;
}

export const AttachmentModal: React.FC<AttachmentModalProps> = ({
  isOpen,
  onClose,
  articleId,
  articleAttachments,
  fetchArticleAttachments,
  createArticleAttachment,
  updateArticleAttachment,
  deleteArticleAttachment,
}) => {
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentNameEn, setAttachmentNameEn] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const { openFileManager } = useFileManager();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNameEn, setEditNameEn] = useState('');
  const [editFile, setEditFile] = useState<File | null>(null);

  useEffect(() => {
    if (isOpen && articleId) {
      fetchArticleAttachments(articleId);
    }
  }, [isOpen, articleId, fetchArticleAttachments]);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  const handleAddAttachment = async () => {
    if (!articleId) return;
    if (!attachmentName.trim()) {
      setAttachmentError('Файлын нэр оруулна уу');
      return;
    }
    if (!attachmentFile) {
      setAttachmentError('Файл сонгоно уу');
      return;
    }

    try {
      setAttachmentError(null);
      await createArticleAttachment(articleId, attachmentName.trim(), attachmentNameEn.trim(), attachmentFile);
      setAttachmentName('');
      setAttachmentNameEn('');
      setAttachmentFile(null);
    } catch (error) {
      setAttachmentError('Файл нэмэхэд алдаа гарлаа');
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!articleId) return;
    const confirmed = window.confirm('Энэ хавсаргасан файлыг устгах уу?');
    if (!confirmed) return;
    await deleteArticleAttachment(attachmentId, articleId);
  };

  const startEdit = (att: Attachment) => {
    setEditingId(att.id);
    setEditName(att.name);
    setEditNameEn(att.nameEn || '');
    setEditFile(null);
    setAttachmentError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditNameEn('');
    setEditFile(null);
  };

  const handleUpdateAttachment = async () => {
    if (!articleId || !editingId) return;
    if (!editName.trim()) {
      setAttachmentError('Файлын нэр оруулна уу');
      return;
    }
    try {
      setAttachmentError(null);
      await updateArticleAttachment(editingId, articleId, editName.trim(), editNameEn.trim(), editFile);
      cancelEdit();
    } catch (error) {
      setAttachmentError('Файл засахад алдаа гарлаа');
    }
  };

  const resetForm = () => {
    setAttachmentName('');
    setAttachmentNameEn('');
    setAttachmentFile(null);
    setAttachmentError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-950 w-full max-w-2xl rounded-3xl shadow-heavy overflow-hidden max-h-[calc(100vh-4rem)] border border-zinc-100 dark:border-zinc-800 transition-colors">
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white dark:bg-zinc-950 z-10 transition-colors">
            <h3 className="text-2xl font-black text-zinc-900 dark:text-white">Нийтлэлд файл хавсаргах</h3>
            <button onClick={handleClose} className="text-zinc-500 hover:text-zinc-800 dark:hover:text-white transition-colors">
              <X size={24} />
            </button>
          </div>
          <div className="p-8 space-y-6 overflow-y-auto h-[calc(100vh-12rem)] custom-scrollbar">
            <div className="border border-zinc-100 dark:border-zinc-800 rounded-3xl p-6 bg-zinc-50 dark:bg-zinc-900/50 space-y-4 transition-colors">
              <h4 className="text-sm font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Шинэ файл нэмэх</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Файлын нэр"
                    value={attachmentName}
                    onChange={(e) => setAttachmentName(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-sm text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                  />
                  <input
                    type="text"
                    placeholder="File name (EN)"
                    value={attachmentNameEn}
                    onChange={(e) => setAttachmentNameEn(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-sm text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex-1 flex items-center justify-between gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-sm cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-zinc-900 dark:text-white font-bold">
                    <span className="truncate">{attachmentFile ? attachmentFile.name : 'Файл хуулах'}</span>
                    <Upload size={16} className="shrink-0 text-zinc-400" />
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => setAttachmentFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => openFileManager({
                      onSelect: async (url) => {
                        try {
                          const res = await fetch(url);
                          const blob = await res.blob();
                          const filename = url.split('/').pop() || 'file';
                          setAttachmentFile(new File([blob], filename, { type: blob.type }));
                        } catch (err) {
                          setAttachmentError('Файл татахад алдаа');
                        }
                      }
                    })}
                    className="flex shrink-0 items-center justify-center gap-2 p-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors font-bold text-sm"
                  >
                    <FolderOpen size={16} /> Менежерээс сонгох
                  </button>
                </div>

              {attachmentError && <p className="text-xs text-red-500 font-bold">{attachmentError}</p>}
              <button
                onClick={handleAddAttachment}
                className="px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all"
              >
                Файл нэмэх
              </button>
            </div>
            <div className="space-y-4">
              <h4 className="text-sm font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400">Хавсаргасан файлууд</h4>
              {articleAttachments.length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-500 font-medium">Файл хавсаргаагүй байна.</p>
              ) : (
                articleAttachments.map((att, idx) => (
                  <div key={att.id || `att-${idx}`} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 transition-colors">
                    {editingId === att.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <input
                            type="text"
                            placeholder="Файлын нэр"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-sm text-zinc-900 dark:text-white font-bold outline-none"
                          />
                          <input
                            type="text"
                            placeholder="File name (EN)"
                            value={editNameEn}
                            onChange={(e) => setEditNameEn(e.target.value)}
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-sm text-zinc-900 dark:text-white font-bold outline-none"
                          />
                          <label className="w-full flex items-center justify-between gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 text-sm cursor-pointer whitespace-nowrap overflow-hidden text-zinc-900 dark:text-white font-bold">
                            <span className="truncate">{editFile ? editFile.name : 'Шинэ файл сонгох...'}</span>
                            <Upload size={16} className="shrink-0 text-zinc-400" />
                            <input
                              type="file"
                              className="hidden"
                              onChange={(e) => setEditFile(e.target.files?.[0] ?? null)}
                              accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,*/*"
                            />
                          </label>
                        </div>
                        {attachmentError && editingId === att.id && <p className="text-xs text-red-600">{attachmentError}</p>}
                        <div className="flex gap-2 justify-end">
                          <button onClick={cancelEdit} className="px-3 py-1.5 bg-zinc-100 text-zinc-700 rounded-lg text-xs font-bold hover:bg-zinc-200">Болих</button>
                          <button onClick={handleUpdateAttachment} className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-bold hover:bg-primary-hover">Хадгалах</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <a href={getFileUrl(att.fileUrl)} target="_blank" rel="noreferrer" className="text-sm font-black text-primary hover:underline transition-all">
                            {att.name} {att.nameEn ? ` (${att.nameEn})` : ''}
                          </a>
                          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-1">{new Date(att.createdAt).toLocaleString('mn-MN')}</p>
                        </div>
                        <div className="flex gap-2 shrink-0 ml-4">
                          <button
                            onClick={() => startEdit(att)}
                            className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                          >
                            Засах
                          </button>
                          <button
                            onClick={() => handleDeleteAttachment(att.id)}
                            className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all flex items-center gap-1.5"
                          >
                            <Trash2 size={12} /> Устгах
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};