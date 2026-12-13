import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBeforeUnload, useBlocker, useNavigate, useParams } from 'react-router-dom';
import { ImageIcon, FolderOpen, Eye, X, Trash2, AlertCircle, ArrowLeft } from 'lucide-react';
import { RichTextEditor } from '../../components/RichTextEditor';
import { useApp } from '../../context/AppContext';
import { useFileManager } from '../../context/FileManagerContext';
import { api, getFileUrl } from '../../api';
import { Article, Category } from '../../types';
import { ArticlePreview } from './ArticlePreview';

function initialArticleForm(categoryId = '', article?: Article) {
  return {
    title: article?.title ?? '',
    subtitle: article?.subtitle ?? '',
    content: article?.content ?? '',
    englishTitle: article?.englishTitle ?? '',
    englishSubtitle: article?.englishSubtitle ?? '',
    englishContent: article?.englishContent ?? '',
    categoryId: categoryId || article?.categoryId || '',
    tagIds: article?.tagIds ?? [],
    published: article?.published ?? false,
    thumbnailUrl: article?.thumbnailUrl ?? '',
    videoEmbed: article?.videoEmbed ?? '',
    isFeatured: article?.isFeatured ?? false,
    customFieldValues: Object.fromEntries((article?.customFields ?? [])
      .filter(field => field.value != null).map(field => [field.id, field.value])),
    createdAt: article ? (article.createdAt?.slice(0, 10) ?? '') : new Date().toISOString().slice(0, 10),
  };
}

export const ArticleFormView = () => {
  const { id } = useParams();
  const { categoryId: routeCategoryId } = useParams();
  const navigate = useNavigate();
  const returnPath = routeCategoryId ? `/articles/category/${routeCategoryId}` : '/articles';
  const { categories, fetchCategories, articleTags, fetchArticleTags, fetchArticleById } = useApp();
  const { openFileManager } = useFileManager();
  const [newArticleForm, setNewArticleForm] = useState(() => initialArticleForm(routeCategoryId));
  const initialForm = useRef(newArticleForm);
  const skipLeaveWarning = useRef(false);
  const leaveDialog = useRef<HTMLDialogElement>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [loadFailed, setLoadFailed] = useState(false);
  const [activeTab, setActiveTab] = useState<'mn' | 'en'>('mn');
  const [englishEditorOpened, setEnglishEditorOpened] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [savingAction, setSavingAction] = useState<'draft' | 'publish' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasChanges = !loading && !loadFailed && JSON.stringify(newArticleForm) !== JSON.stringify(initialForm.current);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => hasChanges && !skipLeaveWarning.current && (
    currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search
  ));
  const leaving = blocker.state === 'blocked';

  useEffect(() => {
    if (leaving) leaveDialog.current?.showModal();
  }, [leaving]);

  useBeforeUnload(useCallback(event => {
    if (hasChanges && !skipLeaveWarning.current) {
      event.preventDefault();
      event.returnValue = '';
    }
  }, [hasChanges]));

  useEffect(() => {
    fetchCategories();
    void fetchArticleTags().catch(() => {});
  }, [fetchCategories, fetchArticleTags]);

  useEffect(() => {
    if (!id) return;
    let current = true;
    void fetchArticleById(id).then(article => {
      if (!current) return;
      if (article) {
        const values = initialArticleForm(routeCategoryId, article);
        initialForm.current = values;
        setNewArticleForm(values);
      } else {
        setLoadFailed(true);
      }
      setLoading(false);
    });
    return () => { current = false; };
  }, [id, routeCategoryId, fetchArticleById]);

  const hierarchicalCategories = useMemo(() => {
    const result: Array<{ category: Category; level: number }> = [];

    const buildTree = (parentId: string | null = null, level = 0) => {
      const children = categories.filter(c =>
        parentId ? c.parentCategoryId === parentId : !c.parentCategoryId
      );

      children.forEach(child => {
        result.push({ category: child, level });
        buildTree(child.id, level + 1);
      });
    };

    buildTree();

    // Add orphaned children just in case
    const addedIds = new Set(result.map(r => r.category.id));
    categories.filter(c => !addedIds.has(c.id)).forEach(child => {
      result.push({ category: child, level: 0 });
      buildTree(child.id, 1);
    });

    return result;
  }, [categories]);

  const selectedCategory = categories.find(category => category.id === newArticleForm.categoryId);
  const lockedCategoryId = routeCategoryId || (selectedCategory?.isExtended ? selectedCategory.id : undefined);
  const formCollectionName = selectedCategory?.isExtended ? selectedCategory.name : 'Нийтлэл';
  const availableCategories = lockedCategoryId ? categories.filter(category => category.id === lockedCategoryId) : hierarchicalCategories.map(item => item.category);

  const handleSave = async (publish: boolean) => {
    if (savingAction) return;
    setError(null);
    if (!newArticleForm.title.trim()) {
      setActiveTab('mn');
      setError('Монгол гарчиг оруулна уу.');
      return;
    }
    if (!newArticleForm.categoryId) {
      setError('Ангилал сонгоно уу.');
      return;
    }
    if (publish && !newArticleForm.content.trim()) {
      setActiveTab('mn');
      setError('Нийтлэхийн өмнө монгол агуулгыг оруулна уу.');
      return;
    }
    if (!publish && newArticleForm.published && !window.confirm('Нийтлэлийг ноорог болговол сайтаас бууна. Үргэлжлүүлэх үү?')) return;

    setSavingAction(publish ? 'publish' : 'draft');
    const payload = {
      ...newArticleForm,
      title: newArticleForm.title.trim(),
      published: publish,
      createdAt: id && newArticleForm.createdAt === initialForm.current.createdAt ? undefined : newArticleForm.createdAt,
    };
    try {
      if (id) await api.put(`/api/articles/${encodeURIComponent(id)}`, payload);
      else await api.post('/api/articles', payload);
      skipLeaveWarning.current = true;
      navigate(returnPath, { replace: true, state: { articleSaved: publish ? 'published' : 'draft' } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Нийтлэлийг хадгалж чадсангүй. Дахин оролдоно уу.');
    } finally {
      setSavingAction(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (loadFailed) {
    return (
      <div className="mx-auto max-w-5xl rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
        <p role="alert">Засах нийтлэлийг ачаалж чадсангүй.</p>
        <button type="button" onClick={() => navigate(returnPath)} className="mt-3 rounded-xl border border-current px-4 py-2 font-semibold">Жагсаалт руу буцах</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" aria-label="Жагсаалт руу буцах" onClick={() => navigate(returnPath)} disabled={Boolean(savingAction)} className="flex size-11 items-center justify-center rounded-xl border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h1 className="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
            {id ? `${formCollectionName} засах` : `${formCollectionName} үүсгэх`}
          </h1>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${newArticleForm.published
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
            : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'}`}>
            {newArticleForm.published ? 'Нийтлэгдсэн' : 'Ноорог'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setShowPreview(true)} disabled={Boolean(savingAction)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-200 px-4 text-sm font-bold text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800">
            <Eye size={17} aria-hidden="true" /> Урьдчилж харах
          </button>
          <button type="button" onClick={() => void handleSave(false)} disabled={Boolean(savingAction)} className="min-h-11 rounded-xl border border-zinc-200 px-4 text-sm font-bold text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800">
            {savingAction === 'draft' ? 'Хадгалж байна…' : newArticleForm.published ? 'Ноорог болгох' : 'Ноорог хадгалах'}
          </button>
          <button type="button" onClick={() => void handleSave(true)} disabled={Boolean(savingAction)} className="min-h-11 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50">
            {savingAction === 'publish' ? 'Нийтэлж байна…' : newArticleForm.published ? 'Өөрчлөлт нийтлэх' : 'Нийтлэх'}
          </button>
        </div>
        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
            <AlertCircle size={18} aria-hidden="true" className="shrink-0" /> {error}
          </p>
        )}
      </header>

      <div className="overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-premium dark:border-zinc-800 dark:bg-zinc-900">
        <fieldset disabled={Boolean(savingAction)} className="min-w-0 space-y-7 p-4 sm:space-y-10 sm:p-8">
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

          {/* Thumbnail Section */}
          <section>
            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-4">Нүүр зураг</p>
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="w-full md:w-80 aspect-video bg-zinc-100 dark:bg-zinc-800 rounded-[2rem] border-2 border-dashed border-zinc-200 dark:border-zinc-700 flex flex-col items-center justify-center relative overflow-hidden group transition-all hover:border-primary/50">
                {newArticleForm.thumbnailUrl ? (
                  <>
                    <img src={getFileUrl(newArticleForm.thumbnailUrl)} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-zinc-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                      <button
                        onClick={() => setNewArticleForm({ ...newArticleForm, thumbnailUrl: '' })}
                        className="px-6 py-2.5 bg-red-500 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
                      >
                        <Trash2 size={14} /> Устгах
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-4 py-8">
                    <div className="p-4 bg-white dark:bg-zinc-700 rounded-2xl shadow-sm border border-zinc-100 dark:border-zinc-600 text-zinc-300 dark:text-zinc-500">
                      <ImageIcon size={32} />
                    </div>
                    <div className="flex flex-col items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openFileManager({ acceptedTypes: 'image', onSelect: (url: string) => setNewArticleForm(current => ({ ...current, thumbnailUrl: url })) })}
                        className="px-6 py-2 bg-primary text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
                      >
                        <FolderOpen size={12} /> Менежерээс сонгох
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-4 pt-4">
                <div className="flex items-center gap-3 p-4 bg-primary/5 rounded-2xl border border-primary/10">
                  <AlertCircle size={20} className="text-primary" />
                  <p className="text-xs text-primary/80 font-bold">Санал болгох хэмжээ 1200x800px. Зөвхөн JPG, PNG формат.</p>
                </div>
                <p className="text-xs text-zinc-500 font-medium leading-relaxed max-w-sm">
                  Нийтлэлийн нүүр зураг нь хэрэглэгчийн анхаарлыг татах хамгийн чухал хэсэг юм. Чанартай зураг ашиглана уу.
                </p>
              </div>
            </div>
          </section>

          {/* Form Fields */}
          <div className="space-y-8">
            <div className={activeTab === 'mn' ? 'space-y-8' : 'hidden'}>
              <div className="grid grid-cols-1 gap-8">
                <div className="space-y-3">
                  <label htmlFor="article-title" className="text-[10px] font-black text-zinc-600 uppercase tracking-widest px-1 dark:text-zinc-300">Гарчиг</label>
                  <input
                    id="article-title"
                    type="text"
                    aria-required="true"
                    value={newArticleForm.title}
                    onChange={(e) => setNewArticleForm({ ...newArticleForm, title: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-[1.5rem] p-5 font-bold text-lg text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-zinc-300 dark:placeholder:text-zinc-600"
                    placeholder="Нийтлэлийн гарчиг..."
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Дэд гарчиг</label>
                  <textarea
                    value={newArticleForm.subtitle}
                    onChange={(e) => setNewArticleForm({ ...newArticleForm, subtitle: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-[1.5rem] p-5 font-medium text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-zinc-300 dark:placeholder:text-zinc-600 min-h-[100px] outline-none"
                    placeholder="Богино хэмжээний танилцуулга..."
                  />
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Агуулга</label>
                <div className="rounded-[1.5rem] border border-zinc-100 dark:border-zinc-800 overflow-hidden ck-editor-wrapper transition-colors">
                  <RichTextEditor
                    data={newArticleForm.content}
                    disabled={Boolean(savingAction)}
                    onChange={(html) => setNewArticleForm(current => ({ ...current, content: html }))}
                  />
                </div>
              </div>
            </div>

            <div className={activeTab === 'en' ? 'space-y-8' : 'hidden'}>
              <div className="grid grid-cols-1 gap-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">English Title</label>
                  <input
                    type="text"
                    value={newArticleForm.englishTitle}
                    onChange={(e) => setNewArticleForm({ ...newArticleForm, englishTitle: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-[1.5rem] p-5 font-bold text-lg text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-zinc-300 dark:placeholder:text-zinc-600"
                    placeholder="Article title..."
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">English Subtitle</label>
                  <textarea
                    value={newArticleForm.englishSubtitle}
                    onChange={(e) => setNewArticleForm({ ...newArticleForm, englishSubtitle: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-[1.5rem] p-5 font-medium text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-zinc-300 dark:placeholder:text-zinc-600 min-h-[100px] outline-none"
                    placeholder="Short description..."
                  />
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">English Content</label>
                <div className="rounded-[1.5rem] border border-zinc-100 dark:border-zinc-800 overflow-hidden ck-editor-wrapper transition-colors">
                  {englishEditorOpened && <RichTextEditor
                    data={newArticleForm.englishContent}
                    disabled={Boolean(savingAction)}
                    onChange={(html) => setNewArticleForm(current => ({ ...current, englishContent: html }))}
                  />}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-8 pt-6">
              <div className="space-y-3">
                <label htmlFor="article-category" className="text-[10px] font-black text-zinc-600 uppercase tracking-widest px-1 dark:text-zinc-300">Ангилал</label>
                <select
                  id="article-category"
                  aria-required="true"
                  value={newArticleForm.categoryId}
                  onChange={(e) => setNewArticleForm({ ...newArticleForm, categoryId: e.target.value, customFieldValues: {} })}
                  disabled={Boolean(lockedCategoryId)}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all appearance-none"
                >
                  <option value="">Сонгох...</option>
                  {availableCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              {selectedCategory?.isExtended && (selectedCategory.customFields || []).map(field => (
                <div key={field.id} className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">{field.name}</label>
                  {field.type === 'textarea' ? <textarea value={String(newArticleForm.customFieldValues[field.id] ?? '')} onChange={e => setNewArticleForm({ ...newArticleForm, customFieldValues: { ...newArticleForm.customFieldValues, [field.id]: e.target.value } })} className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 text-sm text-zinc-900 dark:text-white" /> : field.type === 'boolean' ? <label className="flex items-center gap-3 p-3"><input type="checkbox" checked={Boolean(newArticleForm.customFieldValues[field.id])} onChange={e => setNewArticleForm({ ...newArticleForm, customFieldValues: { ...newArticleForm.customFieldValues, [field.id]: e.target.checked } })} className="h-4 w-4 accent-primary" /><span className="text-sm">Тийм</span></label> : <input type={field.type} value={String(newArticleForm.customFieldValues[field.id] ?? '')} onChange={e => setNewArticleForm({ ...newArticleForm, customFieldValues: { ...newArticleForm.customFieldValues, [field.id]: field.type === 'number' && e.target.value ? Number(e.target.value) : e.target.value } })} className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 text-sm text-zinc-900 dark:text-white" />}
                </div>
              ))}
              <div className="sm:col-span-2 space-y-3">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Нийтлэлийн tag</label>
                <div className="max-h-52 overflow-y-auto rounded-2xl bg-zinc-50 p-3 dark:bg-zinc-800">
                  {articleTags.length ? <div className="flex flex-wrap items-start gap-2">
                    {articleTags.map((tag) => {
                    const selected = (newArticleForm.tagIds || []).includes(tag.id);
                    return <label key={tag.id} className={`inline-flex max-w-full cursor-pointer items-center gap-2 rounded-full border px-3 py-2 transition-colors ${selected ? 'border-rose-200 bg-rose-50 text-primary dark:border-rose-900 dark:bg-rose-950/30' : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700'}`}>
                      <input type="checkbox" checked={selected} onChange={(event) => setNewArticleForm({ ...newArticleForm, tagIds: event.target.checked ? [...(newArticleForm.tagIds || []), tag.id] : (newArticleForm.tagIds || []).filter((id) => id !== tag.id) })} className="h-4 w-4 shrink-0 accent-rose-500" />
                      <span className="text-xs font-semibold">{tag.name}</span>
                    </label>;
                    })}
                  </div> : <p className="px-2 py-3 text-sm font-medium text-zinc-400">Tag бүртгэгдээгүй байна. /articles хуудасны Tag удирдах хэсгээс нэмнэ үү.</p>}
                </div>
              </div>
              <input
                type="text"
                value={newArticleForm.videoEmbed}
                onChange={(e) => setNewArticleForm({ ...newArticleForm, videoEmbed: e.target.value })}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-zinc-300 dark:placeholder:text-zinc-600 outline-none"
                placeholder="YouTube URL..."
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-1">Үүсгэсэн огноо</label>
              <input
                type="date"
                value={newArticleForm.createdAt}
                onChange={(e) => setNewArticleForm({ ...newArticleForm, createdAt: e.target.value })}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-8 pt-4">
            <label className="flex items-center gap-3 cursor-pointer group">
              <div className={`w-10 h-6 rounded-full transition-all relative ${newArticleForm.isFeatured ? 'bg-amber-500' : 'bg-zinc-200 dark:bg-zinc-700'}`}>
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${newArticleForm.isFeatured ? 'left-5' : 'left-1'}`} />
              </div>
              <input
                type="checkbox"
                checked={newArticleForm.isFeatured}
                onChange={(e) => setNewArticleForm({ ...newArticleForm, isFeatured: e.target.checked })}
                className="hidden"
              />
              <span className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-widest">Онцлох</span>
            </label>
          </div>
        </fieldset>
      </div>
      {showPreview && <ArticlePreview article={newArticleForm} initialLanguage={activeTab} onClose={() => setShowPreview(false)} />}
      {blocker.state === 'blocked' && (
        <dialog
          ref={leaveDialog}
          aria-labelledby="discard-article-title"
          onCancel={event => { event.preventDefault(); blocker.reset(); }}
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-5 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/60 dark:bg-zinc-900 dark:text-white"
        >
          <h2 id="discard-article-title" className="text-lg font-bold">Хадгалаагүй өөрчлөлт байна</h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">Энэ хуудаснаас гарвал хийсэн өөрчлөлтүүд алдагдана.</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" autoFocus onClick={blocker.reset} className="min-h-11 rounded-xl border border-zinc-200 px-4 text-sm font-bold dark:border-zinc-700">Үргэлжлүүлэн засах</button>
            <button type="button" onClick={blocker.proceed} className="min-h-11 rounded-xl bg-red-700 px-4 text-sm font-bold text-white hover:bg-red-800">Хадгалалгүй гарах</button>
          </div>
        </dialog>
      )}
    </div>
  );
};
