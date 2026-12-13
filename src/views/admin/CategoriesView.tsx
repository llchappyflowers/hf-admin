import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Category, CategoryCustomField } from '../../types';
import { useFileManager } from '../../context/FileManagerContext';
import { FolderOpen, AlertCircle, X } from 'lucide-react';
import { getFileUrl } from '../../api';

interface CategoriesViewProps {
  categories: Category[];
  newCategoryForm: { name: string; slug: string; description: string; englishName: string; englishDescription: string; parentCategoryId: string; imageUrl: string; isExtended: boolean; customFields: CategoryCustomField[] };
  setNewCategoryForm: (form: any) => void;
  categoryImageFile: File | null;
  setCategoryImageFile: (file: File | null) => void;
  createCategory: () => Promise<void>;
  updateCategory: (category: Category) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
}

export const CategoriesView = ({
  categories,
  newCategoryForm,
  setNewCategoryForm,
  categoryImageFile,
  setCategoryImageFile,
  createCategory,
  updateCategory,
  deleteCategory,
  isSubmitting,
  error,
}: CategoriesViewProps) => {
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set());
  const [fieldName, setFieldName] = useState('');
  const [fieldType, setFieldType] = useState<CategoryCustomField['type']>('text');
  const { openFileManager } = useFileManager();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowModal(false);
      }
    };
    if (showModal) {
      window.addEventListener('keydown', handleEsc);
    }
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showModal]);

  const groupedCategories = useMemo(() => {
    const buildTree = (parentId: string | null): any[] => {
      const children = categories.filter(cat => 
        (parentId ? cat.parentCategoryId === parentId : !cat.parentCategoryId)
      );
      return children.map(child => ({
        ...child,
        children: buildTree(child.id)
      }));
    };
    return buildTree(null);
  }, [categories]);

  const filteredGroups = useMemo(() => {
    const trimmed = searchTerm.trim().toLowerCase();
    if (!trimmed) {
      return groupedCategories;
    }

    const filterTree = (nodes: any[]): any[] => {
      return nodes.map(node => {
        const match = node.name.toLowerCase().includes(trimmed) || node.slug.toLowerCase().includes(trimmed);
        const filteredChildren = filterTree(node.children || []);
        if (match || filteredChildren.length > 0) {
          return { ...node, children: filteredChildren };
        }
        return null;
      }).filter(Boolean);
    };

    return filterTree(groupedCategories);
  }, [groupedCategories, searchTerm]);

  const resetForm = () => {
    setNewCategoryForm({ name: '', description: '', englishName: '', englishDescription: '', slug: '', parentCategoryId: '', imageUrl: '', isExtended: false, customFields: [] });
    setCategoryImageFile(null);
    setEditingCategory(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setNewCategoryForm({
      name: category.name,
      description: category.description || '',
      englishName: category.englishName || '',
      englishDescription: category.englishDescription || '',
      slug: category.slug,
      parentCategoryId: category.parentCategoryId || '',
      imageUrl: category.imageUrl || '',
      isExtended: Boolean(category.isExtended),
      customFields: category.customFields || [],
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    resetForm();
  };

  const saveCategory = async () => {
    if (editingCategory) {
      await updateCategory({
        ...editingCategory,
        ...newCategoryForm,
      });
    } else {
      await createCategory();
    }
    closeModal();
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Таньд энэ ангиллыг устгах уу?');
    if (!confirmed) return;
    await deleteCategory(id);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white dark:bg-zinc-900/50 p-6 rounded-3xl border border-zinc-200/60 dark:border-zinc-800/50 shadow-soft gap-4 transition-colors">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <h3 className="text-2xl font-black text-zinc-900 dark:text-white">Ангилал</h3>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Ангилал хайх..."
            className="w-full md:w-72 p-3 border border-zinc-200 dark:border-zinc-700/50 rounded-xl bg-zinc-50 dark:bg-zinc-800 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 outline-none transition-all"
          />
        </div>
        <button
          onClick={openCreateModal}
          className="bg-primary text-white px-6 py-3 rounded-2xl font-black text-sm hover:bg-primary-hover transition-all"
        >
          + Ангилал нэмэх
        </button>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-950 w-full max-w-2xl rounded-3xl shadow-heavy overflow-hidden max-h-[90vh] flex flex-col transition-all border border-zinc-100 dark:border-zinc-800">
            <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between flex-shrink-0 bg-white dark:bg-zinc-950/50 transition-colors">
              <h3 className="text-2xl font-black text-zinc-900 dark:text-white">{editingCategory ? 'Ангилал засах' : 'Ангилал үүсгэх'}</h3>
              <button onClick={closeModal} className="text-zinc-500 hover:text-zinc-800 dark:hover:text-white transition-colors">Хаах</button>
            </div>
            <div className="p-8 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Нэр</label>
                  <input
                    type="text"
                    value={newCategoryForm.name}
                    onChange={(e) => setNewCategoryForm({ ...newCategoryForm, name: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                    placeholder="Ангиллын нэр"
                  />
                </div>
                <div className="md:col-span-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
                  <label className="flex items-center gap-3 font-bold text-sm text-zinc-800 dark:text-zinc-200">
                    <input type="checkbox" checked={newCategoryForm.isExtended} onChange={e => setNewCategoryForm({ ...newCategoryForm, isExtended: e.target.checked })} className="h-4 w-4 accent-primary" />
                    Өргөтгөсөн ангилал
                  </label>
                  {newCategoryForm.isExtended && <>
                    <p className="text-xs text-zinc-500">Энэ ангиллын нийтлэлд оруулах нэмэлт талбаруудыг тохируулна.</p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input value={fieldName} onChange={e => setFieldName(e.target.value)} placeholder="Талбарын нэр" className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-3 text-sm" />
                      <select value={fieldType} onChange={e => setFieldType(e.target.value as CategoryCustomField['type'])} className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-3 text-sm">
                        <option value="text">Текст</option><option value="textarea">Олон мөр текст</option><option value="number">Тоо</option><option value="date">Огноо</option><option value="url">Холбоос</option><option value="boolean">Тийм / Үгүй</option>
                      </select>
                      <button type="button" disabled={!fieldName.trim()} onClick={() => { const name = fieldName.trim(); setNewCategoryForm({ ...newCategoryForm, customFields: [...newCategoryForm.customFields, { id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, name, type: fieldType }] }); setFieldName(''); }} className="rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white disabled:opacity-50">Нэмэх</button>
                    </div>
                    {newCategoryForm.customFields.map(field => <div key={field.id} className="grid grid-cols-1 sm:grid-cols-[1fr_220px_auto] items-center gap-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 p-3">
                      <input
                        value={field.name}
                        aria-label={`${field.name} талбарын нэр`}
                        onChange={event => setNewCategoryForm({ ...newCategoryForm, customFields: newCategoryForm.customFields.map(item => item.id === field.id ? { ...item, name: event.target.value } : item) })}
                        className="min-w-0 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-900 dark:text-white"
                      />
                      <select
                        value={field.type}
                        aria-label={`${field.name} талбарын төрөл`}
                        onChange={event => setNewCategoryForm({ ...newCategoryForm, customFields: newCategoryForm.customFields.map(item => item.id === field.id ? { ...item, type: event.target.value as CategoryCustomField['type'] } : item) })}
                        className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-900 dark:text-white"
                      >
                        <option value="text">Текст</option><option value="textarea">Олон мөр текст</option><option value="number">Тоо</option><option value="date">Огноо</option><option value="url">Холбоос</option><option value="boolean">Тийм / Үгүй</option>
                      </select>
                      <button type="button" onClick={() => setNewCategoryForm({ ...newCategoryForm, customFields: newCategoryForm.customFields.filter(item => item.id !== field.id) })} className="px-2 py-2 text-sm font-semibold text-red-500 hover:text-red-700">Устгах</button>
                    </div>)}
                  </>}
                </div>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Name (EN)</label>
                  <input
                    type="text"
                    value={newCategoryForm.englishName}
                    onChange={(e) => setNewCategoryForm({ ...newCategoryForm, englishName: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                    placeholder="Category name in English"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Slug</label>
                  <input
                    type="text"
                    value={newCategoryForm.slug}
                    onChange={(e) => setNewCategoryForm({ ...newCategoryForm, slug: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                    placeholder="category-slug"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Эцэг ангилал</label>
                  <div className="relative">
                    <select
                      value={newCategoryForm.parentCategoryId}
                      onChange={(e) => setNewCategoryForm({ ...newCategoryForm, parentCategoryId: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all appearance-none outline-none"
                    >
                      <option value="">- Үндсэн (Эцэг) -</option>
                      {(() => {
                        const renderOptions = (cats: any[], depth = 0): React.ReactNode => {
                          return cats.map(cat => (
                            <React.Fragment key={cat.id}>
                              <option value={cat.id}>
                                {'\u00A0'.repeat(depth * 4)}{depth > 0 ? '↳ ' : ''}{cat.name}
                              </option>
                              {cat.children && renderOptions(cat.children, depth + 1)}
                            </React.Fragment>
                          ));
                        };
                        return renderOptions(groupedCategories);
                      })()}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400">
                       <FolderOpen size={16} />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Зураг</label>
                  <div className="flex items-center gap-4">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setCategoryImageFile(file);
                        const previewUrl = URL.createObjectURL(file);
                        setNewCategoryForm((prev: any) => ({ ...prev, imageUrl: previewUrl }));
                      }}
                      className="w-full text-sm text-zinc-500"
                    />
                    <button
                      type="button"
                      onClick={() => openFileManager({ 
                        acceptedTypes: 'image',
                        onSelect: (url: string) => {
                          setCategoryImageFile(null); // clear file input if previously selected
                          if (fileInputRef.current) fileInputRef.current.value = '';
                          setNewCategoryForm((prev: any) => ({ ...prev, imageUrl: url }));
                        }
                      })}
                      className="shrink-0 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                    >
                      <FolderOpen size={14} /> Менежерээс сонгох
                    </button>
                  </div>
                  {newCategoryForm.imageUrl && (
                    <div className="relative mt-4 inline-block group">
                      <img src={getFileUrl(newCategoryForm.imageUrl)} alt="preview" className="h-24 w-24 object-cover rounded-xl border border-zinc-200 dark:border-zinc-700" />
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryImageFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                          setNewCategoryForm((prev: any) => ({ ...prev, imageUrl: '' }));
                        }}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow hover:bg-red-600 transition-colors"
                        title="Зураг устгах"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Тайлбар</label>
                  <textarea
                    value={newCategoryForm.description}
                    onChange={(e) => setNewCategoryForm({ ...newCategoryForm, description: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all min-h-[100px] outline-none"
                    placeholder="Ангиллын тайлбар..."
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Description (EN)</label>
                  <textarea
                    value={newCategoryForm.englishDescription}
                    onChange={(e) => setNewCategoryForm({ ...newCategoryForm, englishDescription: e.target.value })}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all min-h-[100px] outline-none"
                    placeholder="Category description in English..."
                  />
                </div>
              </div>
            </div>
            <div className="sticky bottom-0 p-6 border-t border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-950/50 flex flex-col gap-4 transition-colors">
              {error && (
                <div className="flex items-center gap-2 text-red-500 text-xs font-bold bg-red-50 dark:bg-red-900/20 p-3 rounded-xl animate-shake">
                  <AlertCircle size={14} /> {error}
                </div>
              )}
              <div className="flex items-center gap-3">
                <button
                  onClick={saveCategory}
                  disabled={isSubmitting || !newCategoryForm.name || !newCategoryForm.slug || (newCategoryForm.isExtended && newCategoryForm.customFields.some(field => !field.name.trim()))}
                  className="bg-primary text-white px-8 py-4 rounded-2xl font-black text-sm hover:bg-primary-hover transition-all shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center min-w-[120px]"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    editingCategory ? 'Хадгалах' : 'Үүсгэх'
                  )}
                </button>
                <button
                  onClick={closeModal}
                  className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-400 px-5 py-3 rounded-2xl font-bold text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all"
                >
                  Болих
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-zinc-900/50 rounded-3xl border border-zinc-200/60 dark:border-zinc-800/50 shadow-soft overflow-hidden transition-colors">
        <div className="p-8 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 transition-colors">
          <h3 className="font-black text-xl text-zinc-900 dark:text-white">Бүх ангиллууд</h3>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {filteredGroups.length === 0 && (
            <div className="p-10 text-center text-zinc-500 text-sm">
              {searchTerm
                ? `${searchTerm} хайлт таарч тохирох ангилал олдсонгүй.`
                : 'Анхныхан ангилал алга байна. Ангилал нэмнэ үү.'}
            </div>
          )}

          {(() => {
            const renderRows = (cats: any[], depth = 0): React.ReactNode => {
              return cats.map(node => {
                const isExpanded = expandedParents.has(node.id);
                const hasChildren = node.children && node.children.length > 0;
                return (
                  <React.Fragment key={node.id}>
                    <div className={`p-6 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all ${depth > 0 ? 'border-l-2 border-zinc-200 dark:border-zinc-800 gap-4' : ''}`} style={{ marginLeft: depth > 0 ? `${(depth - 1) * 1.5 + 1.5}rem` : '0', paddingLeft: depth > 0 ? '3rem' : '1.5rem' }}>
                      <div className="flex items-center gap-4">
                        {hasChildren ? (
                          <button
                            onClick={() => {
                              setExpandedParents(prev => {
                                const next = new Set(prev);
                                if (next.has(node.id)) next.delete(node.id);
                                else next.add(node.id);
                                return next;
                              });
                            }}
                            className="h-9 w-9 shrink-0 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 flex items-center justify-center transition-all"
                            aria-label={isExpanded ? 'Collapse category' : 'Expand category'}
                          >
                            {isExpanded ? '▾' : '▸'}
                          </button>
                        ) : (
                          <div className="h-9 w-9 shrink-0" />
                        )}

                        {node.imageUrl ? (
                          <img src={getFileUrl(node.imageUrl)} alt={node.name} className={`h-${depth > 0 ? '10 w-10' : '12 w-12'} rounded-lg object-cover border`} />
                        ) : (
                          <div className={`h-${depth > 0 ? '10 w-10' : '12 w-12'} rounded-lg bg-zinc-100 dark:bg-zinc-800 border dark:border-zinc-700 flex items-center justify-center text-zinc-400`}>?</div>
                        )}

                        <div>
                          <h4 className={`${depth > 0 ? 'font-bold text-zinc-800 dark:text-zinc-200' : 'font-black text-zinc-900 dark:text-white'}`}>{node.name} {hasChildren && <span className="text-xs font-medium text-zinc-500">({node.children.length} хүүхэд)</span>}</h4>
                          <p className="text-xs text-zinc-500 font-medium">{node.description || 'Тайлбар байхгүй'}</p>
                          {node.englishName && <p className="text-xs text-blue-600">EN: {node.englishName}</p>}
                          {node.englishDescription && <p className="text-[10px] text-blue-600">EN: {node.englishDescription}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 rounded-lg uppercase tracking-widest">{node.slug}</span>
                        <button
                          onClick={() => openEditModal(node)}
                          className="text-xs px-3 py-1 rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 transition-all"
                        >
                          Засах
                        </button>
                        <button
                          onClick={() => handleDelete(node.id)}
                          className="text-xs px-3 py-1 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 transition-all"
                        >
                          Устгах
                        </button>
                      </div>
                    </div>

                    {isExpanded && hasChildren && renderRows(node.children, depth + 1)}
                  </React.Fragment>
                );
              });
            };

            return renderRows(filteredGroups);
          })()}
        </div>
      </div>
    </div>
  );
};
