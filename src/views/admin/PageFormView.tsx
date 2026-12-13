import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ImageIcon, Trash2, FolderOpen, X, ChevronRight, AlertCircle, ArrowLeft } from 'lucide-react';
import { RichTextEditor } from '../../components/RichTextEditor';
import { useApp } from '../../context/AppContext';
import { useFileManager } from '../../context/FileManagerContext';
import { motion } from 'motion/react';
import { getFileUrl } from '../../api';
import { Page } from '../../types';

export const PageFormView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    fetchPageById,
    createPage,
    updatePage,
    newPageForm,
    setNewPageForm,
    error,
    setError,
    isSubmitting
  } = useApp();
  const { openFileManager } = useFileManager();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'mn' | 'en'>('mn');
  const [englishEditorOpened, setEnglishEditorOpened] = useState(false);
  const [editingPage, setEditingPage] = useState<Page | null>(null);

  useEffect(() => {
    const loadPage = async () => {
      if (id) {
        const page = await fetchPageById(id);
        if (page) {
          setEditingPage(page);
          setNewPageForm({
            title: page.title,
            subtitle: page.subtitle || '',
            slug: page.slug,
            imageUrl: page.imageUrl || '',
            content: page.content,
            titleEn: page.titleEn || '',
            subtitleEn: page.subtitleEn || '',
            contentEn: page.contentEn || '',
            customField: page.customField || '',
          });
        }
      } else {
        setNewPageForm({
          title: '',
          subtitle: '',
          slug: '',
          imageUrl: '',
          content: '',
          titleEn: '',
          subtitleEn: '',
          contentEn: '',
          customField: '',
        });
      }
      setLoading(false);
    };

    loadPage();
  }, [id, fetchPageById, setNewPageForm]);

  const handleSave = async () => {
    try {
      if (editingPage) {
        await updatePage(editingPage);
      } else {
        await createPage();
      }
      navigate('/pages');
    } catch (err) {
      // Error handled in context
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/pages')}
            className="w-12 h-12 flex items-center justify-center bg-white dark:bg-zinc-900 rounded-2xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-all border border-zinc-100 dark:border-zinc-800 shadow-premium group"
          >
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          </button>
          <div>
            <h2 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tight">
              {id ? 'Хуудас засах' : 'Хуудас үүсгэх'}
            </h2>
            <p className="text-zinc-500 dark:text-zinc-400 font-medium mt-1">Хуудасны мэдээллийг тохируулах</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/pages')}
            className="px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-all"
          >
            Болих
          </button>
          <button
            onClick={handleSave}
            disabled={isSubmitting || !newPageForm.title || !newPageForm.slug}
            className="px-10 py-4 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary-hover transition-all shadow-xl shadow-primary/20 active:scale-95 disabled:opacity-50"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              id ? 'Хадгалах' : 'Үүсгэх'
            )}
          </button>
        </div>
      </header>

      <div className="bg-white dark:bg-zinc-900 rounded-[3rem] shadow-premium border border-zinc-100 dark:border-zinc-800 overflow-hidden">
        <div className="p-10 space-y-10">
          {/* Language Tabs */}
          <div className="flex p-1 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/50 rounded-2xl w-fit transition-colors">
            <button
              onClick={() => setActiveTab('mn')}
              className={`px-8 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'mn' ? 'bg-white dark:bg-zinc-700 text-primary shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
            >
              Монгол
            </button>
            <button
              onClick={() => { setActiveTab('en'); setEnglishEditorOpened(true); }}
              className={`px-8 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${activeTab === 'en' ? 'bg-white dark:bg-zinc-700 text-primary shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
            >
              English
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2 space-y-8">
              <div className={activeTab === 'mn' ? 'space-y-8' : 'hidden'}>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Гарчиг</label>
                  <input
                    type="text"
                    value={newPageForm.title}
                    onChange={(e) => setNewPageForm({ ...newPageForm, title: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-5 font-bold text-lg text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                    placeholder="Хуудасны гарчиг..."
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Дэд гарчиг</label>
                  <textarea
                    value={newPageForm.subtitle}
                    onChange={(e) => setNewPageForm({ ...newPageForm, subtitle: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-5 font-medium text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all min-h-[100px] outline-none"
                    placeholder="Богино хэмжээний танилцуулга..."
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Агуулга</label>
                  <div className="rounded-2xl border border-zinc-100 dark:border-zinc-800 overflow-hidden ck-editor-wrapper">
                    <RichTextEditor
                      data={newPageForm.content}
                      onChange={(html) => setNewPageForm(current => ({ ...current, content: html }))}
                    />
                  </div>
                </div>
              </div>

              <div className={activeTab === 'en' ? 'space-y-8' : 'hidden'}>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Title (EN)</label>
                  <input
                    type="text"
                    value={newPageForm.titleEn}
                    onChange={(e) => setNewPageForm({ ...newPageForm, titleEn: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-5 font-bold text-lg text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                    placeholder="Page title in English..."
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Subtitle (EN)</label>
                  <textarea
                    value={newPageForm.subtitleEn}
                    onChange={(e) => setNewPageForm({ ...newPageForm, subtitleEn: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-5 font-medium text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all min-h-[100px] outline-none"
                    placeholder="Short description in English..."
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Content (EN)</label>
                  <div className="rounded-2xl border border-zinc-100 dark:border-zinc-800 overflow-hidden ck-editor-wrapper">
                    {englishEditorOpened && <RichTextEditor
                      data={newPageForm.contentEn}
                      onChange={(html) => setNewPageForm(current => ({ ...current, contentEn: html }))}
                    />}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Хуудасны хаяг (Slug)</label>
                <div className="relative group">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 font-mono text-sm group-focus-within:text-primary transition-colors">/</span>
                  <input
                    type="text"
                    value={newPageForm.slug}
                    onChange={(e) => setNewPageForm({ ...newPageForm, slug: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 pl-8 font-mono text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                    placeholder="about-us"
                  />
                </div>
                <p className="text-[10px] text-zinc-400 dark:text-zinc-500 px-1 font-medium italic">* Зөвхөн англи үсэг, тоо, зураас ашиглана уу</p>
              </div>
              
              <div className="space-y-3">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Нэмэлт талбар (Custom Field)</label>
                <input
                  type="text"
                  value={newPageForm.customField}
                  onChange={(e) => setNewPageForm({ ...newPageForm, customField: e.target.value })}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                  placeholder="Нэмэлт утга..."
                />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Нүүр зураг</label>
                {newPageForm.imageUrl ? (
                  <div className="relative group rounded-[2rem] overflow-hidden aspect-video border border-zinc-200 dark:border-zinc-700 transition-colors">
                    <img src={getFileUrl(newPageForm.imageUrl)} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-3">
                      <button
                        onClick={() => openFileManager({
                          onSelect: (url) => setNewPageForm({ ...newPageForm, imageUrl: url }),
                          acceptedTypes: 'image'
                        })}
                        className="p-3 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white rounded-2xl hover:scale-110 transition-all shadow-xl"
                      >
                        <ImageIcon size={20} />
                      </button>
                      <button
                        onClick={() => setNewPageForm({ ...newPageForm, imageUrl: '' })}
                        className="p-3 bg-red-500 text-white rounded-2xl hover:scale-110 transition-all shadow-xl"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => openFileManager({
                      onSelect: (url) => setNewPageForm({ ...newPageForm, imageUrl: url }),
                      acceptedTypes: 'image'
                    })}
                    className="w-full aspect-video rounded-[2rem] border-2 border-dashed border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center gap-3 text-zinc-400 dark:text-zinc-500 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all group"
                  >
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-2xl group-hover:bg-primary/10 transition-all">
                      <FolderOpen size={32} />
                    </div>
                    <span className="text-xs font-black uppercase tracking-widest">Зураг сонгох</span>
                  </button>
                )}
              </div>

              {error && (
                <div className="flex items-center gap-2 text-red-500 px-4 py-3 bg-red-50 dark:bg-red-900/20 rounded-2xl border border-red-100 dark:border-red-900/50 animate-shake">
                  <AlertCircle size={16} className="shrink-0" />
                  <p className="text-xs font-bold">{error}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
