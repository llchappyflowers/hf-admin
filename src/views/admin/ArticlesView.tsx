import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImageIcon, Trash2, FolderOpen, Edit, FileText, ChevronRight, Search, Plus, Star, ChevronLeft, LoaderCircle, Tag, X, Pencil } from 'lucide-react';
import { Article, ArticleTag, Category, Attachment } from '../../types';
import { AttachmentModal } from '../../components/modals/AttachmentModal';
import { useFileManager } from '../../context/FileManagerContext';
import { motion, AnimatePresence } from 'motion/react';
import { getFileUrl } from '../../api';

interface ArticlesPaginationData {
  data: Article[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ArticlesViewProps {
  articles: ArticlesPaginationData | null;
  isLoading?: boolean;
  categories: Category[];
  onPageChange?: (page: number) => void;
  onFilterChange?: (searchTerm: string, categoryId: string) => void;
  deleteArticle: (articleId: string) => Promise<void>;
  articleAttachments: Attachment[];
  fetchArticleAttachments: (articleId: string) => Promise<void>;
  createArticleAttachment: (articleId: string, name: string, nameEn: string, file: File) => Promise<void>;
  updateArticleAttachment: (attachmentId: string, articleId: string, name: string, nameEn: string, file: File | null) => Promise<void>;
  deleteArticleAttachment: (attachmentId: string, articleId: string) => Promise<void>;
  currentSearchTerm?: string;
  currentCategory?: string;
  articleTags: ArticleTag[];
  fetchArticleTags: () => Promise<void>;
  createArticleTag: (name: string, englishName: string) => Promise<void>;
  updateArticleTag: (id: string, name: string, englishName: string) => Promise<void>;
  deleteArticleTag: (id: string) => Promise<void>;
}

export const ArticlesView = ({
  articles,
  isLoading = false,
  categories,
  deleteArticle,
  articleAttachments,
  fetchArticleAttachments,
  createArticleAttachment,
  updateArticleAttachment,
  deleteArticleAttachment,
  onPageChange,
  onFilterChange,
  currentSearchTerm = '',
  currentCategory = 'all',
  articleTags,
  fetchArticleTags,
  createArticleTag,
  updateArticleTag,
  deleteArticleTag,
}: ArticlesViewProps) => {
  const { openFileManager } = useFileManager();
  const navigate = useNavigate();

  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [showTagManager, setShowTagManager] = useState(false);
  const [tagName, setTagName] = useState('');
  const [tagEnglishName, setTagEnglishName] = useState('');
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [tagError, setTagError] = useState('');
  const [tagSaving, setTagSaving] = useState(false);

  useEffect(() => {
    if (showTagManager) fetchArticleTags().catch((error) => setTagError(error.message || 'Tag ачааллахад алдаа гарлаа'));
  }, [showTagManager, fetchArticleTags]);

  const resetTagForm = () => {
    setTagName('');
    setTagEnglishName('');
    setEditingTagId(null);
    setTagError('');
  };

  const saveTag = async () => {
    if (!tagName.trim()) { setTagError('Tag-ийн монгол нэр оруулна уу'); return; }
    if (!tagEnglishName.trim()) { setTagError('Tag-ийн англи нэр оруулна уу'); return; }
    setTagSaving(true);
    setTagError('');
    try {
      if (editingTagId) await updateArticleTag(editingTagId, tagName.trim(), tagEnglishName.trim());
      else await createArticleTag(tagName.trim(), tagEnglishName.trim());
      resetTagForm();
    } catch (error: any) {
      setTagError(error.message || 'Tag хадгалахад алдаа гарлаа');
    } finally {
      setTagSaving(false);
    }
  };

  const artData = articles?.data || [];
  const totalArticles = articles?.total || 0;
  const totalPages = articles?.totalPages || 1;
  const currentPage = articles?.page || 1;

  const handlePageChange = (page: number) => {
    onPageChange?.(page);
  };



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


  const openCreateModal = () => {
    navigate(currentCategory !== 'all' ? `/articles/category/${currentCategory}/new` : '/articles/new');
  };

  const openEditModal = async (article: Article) => {
    navigate(currentCategory !== 'all' ? `/articles/category/${currentCategory}/edit/${article.id}` : `/articles/edit/${article.id}`);
  };

  const scopedCategory = categories.find(category => category.id === currentCategory);
  const isScopedExtendedCategory = Boolean(scopedCategory?.isExtended);
  const collectionName = isScopedExtendedCategory ? scopedCategory!.name : 'Нийтлэл';

  return (
    <div className="space-y-8 pb-12">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tight">{isScopedExtendedCategory ? `${collectionName} удирдлага` : 'Нийтлэлийн сан'}</h2>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium mt-1">{isScopedExtendedCategory ? `${collectionName} үүсгэх, засварлах, удирдах` : 'Нийтлэл бичих, засварлах, файл хавсаргах'}</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button onClick={() => { setShowTagManager(true); resetTagForm(); }} className="flex items-center justify-center gap-3 rounded-2xl border border-zinc-200 bg-white px-7 py-4 text-sm font-black text-zinc-700 transition-colors hover:border-primary/40 hover:text-primary dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
            <Tag size={20} /> Tag удирдах
          </button>
          <button
            onClick={openCreateModal}
            className="bg-primary text-white px-8 py-4 rounded-2xl font-black text-sm hover:bg-primary-hover transition-all shadow-xl shadow-primary/20 flex items-center gap-2 group"
          >
            <Plus size={20} className="group-hover:rotate-90 transition-transform" />
            {collectionName} нэмэх
          </button>
        </div>
      </header>

      {/* Stats & Filter Bar */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-[2rem] border border-zinc-200/50 dark:border-zinc-800/50 shadow-premium flex flex-col md:flex-row items-center gap-4 transition-colors">
        <div className="relative flex-1 w-full">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
          <input
            type="text"
            placeholder={`${collectionName} хайх...`}
            value={currentSearchTerm}
            onChange={(e) => onFilterChange?.(e.target.value, currentCategory)}
            className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl pl-12 pr-4 py-3 text-sm font-bold text-zinc-900 dark:text-white focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
          />
        </div>
        {!isScopedExtendedCategory && <div className="w-full md:w-64 relative">
          <FolderOpen size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
          <select
            value={currentCategory}
            onChange={(e) => onFilterChange?.(currentSearchTerm, e.target.value)}
            className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl pl-12 pr-10 py-3 text-sm font-bold text-zinc-900 dark:text-white focus:ring-2 focus:ring-primary/10 transition-all appearance-none cursor-pointer"
          >
            <option value="all">Бүх ангилал</option>
            {hierarchicalCategories.map(({ category, level }) => (
              <option key={category.id} value={category.id}>
                {'\u00A0'.repeat(level * 4)}{level > 0 ? '↳ ' : ''}{category.name}
              </option>
            ))}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400 dark:text-zinc-500">
            <ChevronRight size={16} className="rotate-90" />
          </div>
        </div>}
        <div className="flex items-center gap-6 px-4 py-2 border-l border-zinc-100 dark:border-zinc-800 hidden lg:flex">
          <div className="text-center">
            <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Нийт</p>
            <p className="text-sm font-black text-zinc-900 dark:text-white">{totalArticles}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Нийтлэгдсэн</p>
            <p className="text-sm font-black text-emerald-500">{artData.filter(a => a.published).length}</p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[2rem] border border-zinc-200/70 bg-white shadow-premium dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-800/50">
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">{collectionName}</th>
                {!isScopedExtendedCategory && <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Ангилал</th>}
                <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Төлөв</th>
                <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Огноо</th>
                <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400">Үйлдэл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            <AnimatePresence initial={false}>
          {isLoading ? (
            <motion.tr
              key="articles-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <td colSpan={isScopedExtendedCategory ? 4 : 5} className="px-6 py-20">
                <div className="flex flex-col items-center justify-center gap-3 text-zinc-400">
                  <LoaderCircle size={28} className="animate-spin text-primary" aria-hidden="true" />
                  <span className="text-sm font-bold">{collectionName} ачаалж байна...</span>
                </div>
              </td>
            </motion.tr>
          ) : (
            <>
          {artData.map((art, i) => {
            const cat = categories.find(c => c.id === art.categoryId);
            return (
              <motion.tr
                key={art.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ delay: i * 0.03 }}
                className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
              >
                <td className="px-6 py-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                      {art.thumbnailUrl ? (
                        <img src={getFileUrl(art.thumbnailUrl)} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-300 dark:text-zinc-600">
                          <ImageIcon size={24} strokeWidth={1.5} />
                        </div>
                      )}
                      {art.isFeatured && (
                        <div className="absolute right-1.5 top-1.5 rounded-md bg-primary p-1 text-white shadow-sm">
                          <Star size={10} className="fill-current" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 max-w-md">
                      <button onClick={() => openEditModal(art)} className="line-clamp-1 text-left text-sm font-black text-zinc-900 transition-colors hover:text-primary dark:text-white">
                        {art.title}
                      </button>
                      <p className="mt-1 line-clamp-1 text-xs font-medium text-zinc-400">{art.subtitle || 'Дэд гарчиггүй'}</p>
                    </div>
                  </div>
                </td>
                {!isScopedExtendedCategory && <td className="px-5 py-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-600 dark:text-zinc-300">
                    <FileText size={15} className="shrink-0 text-zinc-400" />
                    <span className="line-clamp-2">{cat?.name || 'Ангилалгүй'}</span>
                  </div>
                </td>}
                <td className="px-5 py-4">
                  <span className={`inline-flex rounded-full border px-3 py-1.5 text-[9px] font-black uppercase tracking-widest ${art.published ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-500' : 'border-amber-500/20 bg-amber-500/10 text-amber-500'}`}>
                    {art.published ? 'Нийтлэгдсэн' : 'Ноорог'}
                  </span>
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-xs font-bold text-zinc-500 dark:text-zinc-400">
                  {new Intl.DateTimeFormat('mn-MN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(art.createdAt))}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => openEditModal(art)} title="Засах" aria-label="Засах" className="rounded-xl bg-zinc-100 p-2.5 text-zinc-500 transition-all hover:bg-primary hover:text-white dark:bg-zinc-800 dark:text-zinc-300">
                      <Edit size={16} />
                    </button>
                    <button onClick={() => { setSelectedArticleId(art.id); setShowAttachmentModal(true); }} title="Файл хавсаргах" aria-label="Файл хавсаргах" className="rounded-xl bg-zinc-100 p-2.5 text-zinc-500 transition-all hover:bg-blue-500 hover:text-white dark:bg-zinc-800 dark:text-zinc-300">
                      <FolderOpen size={16} />
                    </button>
                    <button onClick={() => { if (window.confirm('Өгөгдөл устгах уу?')) deleteArticle(art.id); }} title="Устгах" aria-label="Устгах" className="rounded-xl bg-rose-50 p-2.5 text-rose-500 transition-all hover:bg-rose-500 hover:text-white dark:bg-rose-500/10">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </motion.tr>
            );
          })}
            {artData.length === 0 && (
              <tr>
                <td colSpan={isScopedExtendedCategory ? 4 : 5} className="px-6 py-16 text-center text-sm font-bold text-zinc-400">{collectionName} олдсонгүй</td>
              </tr>
            )}
            </>
          )}
            </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-3 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-zinc-900 dark:text-white"
          >
            <ChevronLeft size={18} />
          </button>
          
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              onClick={() => handlePageChange(page)}
              className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${
                page === currentPage
                  ? 'bg-primary text-white shadow-lg shadow-primary/20'
                  : 'bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white'
              }`}
            >
              {page}
            </button>
          ))}
          
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-3 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-zinc-900 dark:text-white"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      <AttachmentModal
        isOpen={showAttachmentModal}
        onClose={() => setShowAttachmentModal(false)}
        articleId={selectedArticleId}
        articleAttachments={articleAttachments}
        fetchArticleAttachments={fetchArticleAttachments}
        createArticleAttachment={createArticleAttachment}
        updateArticleAttachment={updateArticleAttachment}
        deleteArticleAttachment={deleteArticleAttachment}
      />

      <AnimatePresence>
        {showTagManager && (
          <motion.div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setShowTagManager(false); }}>
            <motion.section role="dialog" aria-modal="true" aria-labelledby="tag-manager-title" className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] bg-white shadow-2xl dark:bg-zinc-900" initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}>
              <header className="flex items-center justify-between border-b border-zinc-100 px-7 py-6 dark:border-zinc-800 sm:px-10">
                <div className="flex items-center gap-5">
                  <div className="rounded-2xl bg-rose-50 p-4 text-primary dark:bg-rose-950/40"><Tag size={28} /></div>
                  <div><h2 id="tag-manager-title" className="text-2xl font-black text-zinc-900 dark:text-white">Tag удирдах</h2><p className="mt-1 text-sm font-medium text-zinc-500">Нийтлэлийн tag нэмэх, засах (Монгол / Англи хэлээр)</p></div>
                </div>
                <button onClick={() => setShowTagManager(false)} aria-label="Хаах" className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"><X size={24} /></button>
              </header>
              <div className="space-y-4 overflow-y-auto px-7 py-7 sm:px-10">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <input value={tagName} onChange={(event) => setTagName(event.target.value)} placeholder="Монгол нэр..." aria-label="Tag-ийн монгол нэр" className="min-w-0 rounded-2xl border-0 bg-zinc-100 px-6 py-4 text-lg font-bold text-zinc-900 outline-none ring-primary/20 focus:ring-2 dark:bg-zinc-800 dark:text-white" />
                  <input value={tagEnglishName} onChange={(event) => setTagEnglishName(event.target.value)} placeholder="English name..." aria-label="Tag-ийн англи нэр" className="min-w-0 rounded-2xl border-0 bg-zinc-100 px-6 py-4 text-lg font-bold text-zinc-900 outline-none ring-primary/20 focus:ring-2 dark:bg-zinc-800 dark:text-white" />
                  <button onClick={saveTag} disabled={tagSaving} className="flex items-center justify-center gap-3 rounded-2xl bg-primary px-7 py-4 font-black text-white transition-colors hover:bg-primary-hover disabled:opacity-60"><Plus size={22} />{tagSaving ? 'Хадгалж байна' : editingTagId ? 'Хадгалах' : 'Нэмэх'}</button>
                </div>
                {tagError && <p role="alert" className="font-bold text-rose-500">{tagError}</p>}
                <div className="max-h-[50vh] space-y-3 overflow-y-auto pr-1">
                  {articleTags.map((tag) => (
                    <div key={tag.id} className="flex items-center gap-4 rounded-2xl bg-zinc-50 px-5 py-4 dark:bg-zinc-800/70">
                      <p className="min-w-0 flex-1 truncate text-lg font-bold text-zinc-800 dark:text-zinc-100">{tag.name}</p>
                      <span className="max-w-[40%] truncate rounded-lg bg-blue-100 px-3 py-1 text-sm font-bold text-blue-600 dark:bg-blue-950 dark:text-blue-300">EN: {tag.englishName}</span>
                      <button onClick={() => { setEditingTagId(tag.id); setTagName(tag.name); setTagEnglishName(tag.englishName); setTagError(''); }} title="Засах" aria-label={`${tag.name} tag засах`} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-700 dark:hover:text-white"><Pencil size={19} /></button>
                      <button onClick={async () => { if (!window.confirm(`“${tag.name}” tag-ийг устгах уу?`)) return; try { await deleteArticleTag(tag.id); if (editingTagId === tag.id) resetTagForm(); } catch (error: any) { setTagError(error.message || 'Tag устгахад алдаа гарлаа'); } }} title="Устгах" aria-label={`${tag.name} tag устгах`} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"><Trash2 size={19} /></button>
                    </div>
                  ))}
                  {articleTags.length === 0 && <p className="rounded-2xl bg-zinc-50 px-6 py-10 text-center font-semibold text-zinc-400 dark:bg-zinc-800">Tag бүртгэгдээгүй байна</p>}
                </div>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
