import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  ExternalLink,
  ChevronRight,
  Move,
  Layout,
  Layers,
  FileText,
  Link as LinkIcon,
  X,
  Type
} from 'lucide-react';
import { Menu, MenuModelType } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';

export const MenusView = () => {
  const {
    menus, fetchMenus, createMenu, updateMenu, deleteMenu,
    newMenuForm, setNewMenuForm,
    pages, fetchPages, categories, fetchCategories, articles, fetchArticles,
    error, setError, isSubmitting
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingMenu, setEditingMenu] = useState<Menu | null>(null);

  useEffect(() => {
    fetchMenus();
    fetchPages();
    fetchCategories();
    fetchArticles();
  }, [fetchMenus, fetchPages, fetchCategories, fetchArticles]);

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

  // Build hierarchical list for display
  const buildHierarchicalList = (items: Menu[], parentId: number | null = null, depth = 0): (Menu & { depth: number })[] => {
    if (searchTerm && depth === 0) {
      return items
        .filter(m =>
          m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (m.nameEn || '').toLowerCase().includes(searchTerm.toLowerCase())
        )
        .sort((a, b) => a.order - b.order)
        .map(m => ({ ...m, depth: 0 }));
    }

    const result: (Menu & { depth: number })[] = [];
    const children = items
      .filter(m => (m.parentId === null ? null : Number(m.parentId)) === (parentId === null ? null : Number(parentId)))
      .sort((a, b) => a.order - b.order);

    children.forEach(child => {
      result.push({ ...child, depth });
      const grandChildren = buildHierarchicalList(items, child.id, depth + 1);
      result.push(...grandChildren);
    });

    // On the first call, also catch any "orphans" (items whose parentId doesn't exist)
    if (depth === 0 && !searchTerm) {
      const addedIds = new Set(result.map(m => m.id));
      const orphans = items.filter(m => !addedIds.has(m.id)).sort((a, b) => a.order - b.order);
      orphans.forEach(orphan => {
        result.push({ ...orphan, depth: 0 });
        const orphanChildren = buildHierarchicalList(items, orphan.id, 1);
        result.push(...orphanChildren);
      });
    }

    return result;
  };

  const filteredMenus = menus.length > 0 ? buildHierarchicalList(menus) : [];

  const openAddModal = () => {
    setEditingMenu(null);
    setNewMenuForm({
      name: '', nameEn: '', model: 'page', modelId: '',
      parentId: null, order: 0, isMain: true, isParent: false, url: ''
    });
    setShowModal(true);
  };

  const openEditModal = (menu: Menu) => {
    setEditingMenu(menu);
    setNewMenuForm({
      name: menu.name,
      nameEn: menu.nameEn || '',
      model: menu.model,
      modelId: menu.modelId || '',
      parentId: menu.parentId ? Number(menu.parentId) : null,
      order: menu.order,
      isMain: menu.isMain,
      isParent: menu.isParent,
      url: menu.url || ''
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (editingMenu) {
        await updateMenu(editingMenu.id, newMenuForm);
      } else {
        await createMenu();
      }
      setShowModal(false);
    } catch (err) {
      // Error handled in context
    }
  };

  const getModelIcon = (model: MenuModelType) => {
    switch (model) {
      case 'page': return <FileText size={16} />;
      case 'category': return <Layers size={16} />;
      case 'article': return <Layout size={16} />;
      case 'link': return <LinkIcon size={16} />;
      default: return <LinkIcon size={16} />;
    }
  };

  const getModelLabel = (model: MenuModelType) => {
    switch (model) {
      case 'page': return 'Хуудас';
      case 'category': return 'Ангилал';
      case 'article': return 'Нийтлэл';
      case 'link': return 'Гадаад холбоос';
      default: return '';
    }
  };

  const renderContentSelector = () => {
    switch (newMenuForm.model) {
      case 'page':
        return (
          <div className="space-y-3">
            <label className="block text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest ml-1">Хуудас сонгох</label>
            <select
              value={newMenuForm.modelId}
              onChange={(e) => setNewMenuForm({ ...newMenuForm, modelId: e.target.value })}
              className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all appearance-none outline-none"
            >
              <option value="">Сонгох...</option>
              {pages.map(p => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
        );
      case 'category':
        const buildCategoryTree = (all: any[], parentId: string | null = null, depth = 0): any[] => {
          const result: any[] = [];
          // Handle null, undefined, and empty string as top-level
          const children = all.filter(c => {
            const pid = c.parentCategoryId || null;
            const targetPid = parentId || null;
            return pid === targetPid;
          });

          children.forEach(c => {
            result.push({ ...c, depth });
            result.push(...buildCategoryTree(all, c.id, depth + 1));
          });
          return result;
        };
        const hierarchicalCategories = buildCategoryTree(categories);

        return (
          <div className="space-y-3">
            <label className="block text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest ml-1">Ангилал сонгох</label>
            <select
              value={newMenuForm.modelId}
              onChange={(e) => setNewMenuForm({ ...newMenuForm, modelId: e.target.value })}
              className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all appearance-none outline-none"
            >
              <option value="">Сонгох...</option>
              {hierarchicalCategories.map(c => (
                <option key={c.id} value={c.id}>
                  {'\u00A0'.repeat(c.depth * 4)}{c.depth > 0 ? '↳ ' : ''}{c.name}
                </option>
              ))}
            </select>
          </div>
        );
      case 'article':
        return (
          <div className="space-y-3">
            <label className="block text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest ml-1">Нийтлэл сонгох</label>
            <select
              value={newMenuForm.modelId}
              onChange={(e) => setNewMenuForm({ ...newMenuForm, modelId: e.target.value })}
              className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all appearance-none outline-none"
            >
              <option value="">Сонгох...</option>
              {articles.map(a => (
                <option key={a.id} value={a.id}>{a.title}</option>
              ))}
            </select>
          </div>
        );
      case 'link':
        return (
          <div className="space-y-3">
            <label className="block text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest ml-1">URL хаяг</label>
            <div className="relative group">
              <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300 dark:text-zinc-600 group-focus-within:text-primary transition-colors" size={18} />
              <input
                type="text"
                value={newMenuForm.url}
                onChange={(e) => setNewMenuForm({ ...newMenuForm, url: e.target.value })}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 pl-12 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                placeholder="https://example.com"
              />
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8 pb-12 transition-colors">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tight">Цэсний тохиргоо</h1>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium transition-colors">Нийт {menus.length} цэс бүртгэлтэй байна</p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 bg-zinc-900 dark:bg-primary text-white px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-zinc-800 dark:hover:bg-primary-hover transition-all shadow-xl shadow-zinc-900/10 dark:shadow-primary/20 active:scale-95"
        >
          <Plus size={18} />
          Шинэ цэс нэмэх
        </button>
      </div>

      {/* Stats & Filter Area */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative group">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-primary transition-colors" size={20} />
          <input
            type="text"
            placeholder="Цэс хайх..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-[1.25rem] py-4 pl-14 pr-6 font-bold text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-4 focus:ring-primary/5 focus:border-primary transition-all outline-none shadow-sm"
          />
        </div>
      </div>

      {/* Menus Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-zinc-50/50 dark:bg-zinc-800/50 border-b border-zinc-100 dark:border-zinc-800 transition-colors">
                <th className="px-6 py-4 text-left text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Нэр</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Төрөл</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Байршил</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest text-center">Эрэмбэ</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest text-center">Үйлдэл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredMenus.map((menu) => {
                const indent = menu.depth * 32;
                return (
                   <tr key={menu.id} className="group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-all cursor-default">
                     <td className="px-6 py-5">
                       <div className="flex items-center gap-4" style={{ marginLeft: `${indent}px` }}>
                        {menu.depth > 0 && <ChevronRight size={16} className="text-zinc-300 dark:text-zinc-600 shrink-0" />}
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all shrink-0 ${menu.isParent ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-900/30 text-amber-600 dark:text-amber-400' : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'}`}>
                           {getModelIcon(menu.model)}
                         </div>
                         <div>
                           <p className="font-black text-zinc-900 dark:text-white text-sm group-hover:text-primary transition-colors line-clamp-1">
                             {menu.name}
                           </p>
                           <p className="text-xs text-zinc-400 dark:text-zinc-500 font-medium line-clamp-1">{menu.nameEn || 'N/A'}</p>
                         </div>
                       </div>
                     </td>
                    <td className="px-6 py-5">
                      <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-full text-[10px] font-black uppercase tracking-wider transition-colors">
                        {getModelLabel(menu.model)}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col gap-1">
                        {menu.isMain && <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><div className="w-1 h-1 rounded-full bg-emerald-600 dark:bg-emerald-400" /> Үндсэн цэс</span>}
                        {menu.isParent && <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1"><div className="w-1 h-1 rounded-full bg-amber-600 dark:bg-amber-400" /> Эцэг цэс</span>}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center font-black text-zinc-900 dark:text-white text-sm">{menu.order}</td>
                    <td className="px-6 py-5">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openEditModal(menu)}
                          className="p-2.5 text-zinc-400 dark:text-zinc-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-xl transition-all active:scale-95"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm('Энэ цэсийг устгахдаа итгэлтэй байна уу?')) {
                              deleteMenu(menu.id);
                            }
                          }}
                          className="p-2.5 text-zinc-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all active:scale-95"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredMenus.length === 0 && (
            <div className="px-6 py-20 text-center">
              <div className="w-16 h-16 rounded-full bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-300 dark:text-zinc-600 mx-auto mb-4 transition-colors">
                <Layout size={32} />
              </div>
              <p className="text-zinc-500 dark:text-zinc-400 font-bold text-sm">Цэс олдсонгүй</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-250 flex items-center justify-center p-4 bg-zinc-900/40 dark:bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 rounded-[2.5rem] w-full max-w-2xl overflow-hidden shadow-2xl border border-zinc-100 dark:border-zinc-800 transition-colors"
            >
              <div className="px-8 py-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between transition-colors">
                <h2 className="text-xl font-black text-zinc-900 dark:text-white">{editingMenu ? 'Цэс засах' : 'Цэс нэмэх'}</h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-zinc-400 dark:text-zinc-500"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar transition-colors">
                {error && (
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400 text-sm font-bold transition-colors">
                    <X size={18} className="shrink-0" />
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest ml-1">Нэр (MN)</label>
                    <div className="relative group">
                      <Type className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300 dark:text-zinc-600 group-focus-within:text-primary transition-colors" size={18} />
                      <input
                        type="text"
                        value={newMenuForm.name}
                        onChange={(e) => setNewMenuForm({ ...newMenuForm, name: e.target.value })}
                        className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 pl-12 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                        placeholder="Цэсний нэр..."
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-8 px-4">
                    <div className="flex items-center gap-3">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMenuForm.isMain}
                          onChange={(e) => setNewMenuForm({ ...newMenuForm, isMain: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-zinc-200 dark:bg-zinc-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/10 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary transition-all"></div>
                      </label>
                      <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400">Үндсэн цэс</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMenuForm.isParent}
                          onChange={(e) => setNewMenuForm({ ...newMenuForm, isParent: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-zinc-200 dark:bg-zinc-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/10 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500 transition-all"></div>
                      </label>
                      <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400">Эцэг цэс</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest ml-1">Эрэмбэ</label>
                    <div className="relative group">
                      <Move className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300 dark:text-zinc-600 group-focus-within:text-primary transition-colors" size={18} />
                      <input
                        type="number"
                        value={newMenuForm.order}
                        onChange={(e) => setNewMenuForm({ ...newMenuForm, order: Number(e.target.value) })}
                        className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 pl-12 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="block text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest ml-1">Эцэг цэс сонгох</label>
                    <select
                      value={newMenuForm.parentId || ''}
                      onChange={(e) => setNewMenuForm({ ...newMenuForm, parentId: e.target.value ? Number(e.target.value) : null })}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all appearance-none outline-none"
                    >
                      <option value="">Дан цэс</option>
                      {filteredMenus
                        .filter(m => {
                          if (!editingMenu) return true;
                          // Exclude self
                          if (m.id === editingMenu.id) return false;

                          // Exclude descendants to prevent cycles
                          const isDescendant = (candidateId: number, targetId: number): boolean => {
                            const candidate = menus.find(item => item.id === candidateId);
                            if (!candidate || !candidate.parentId) return false;
                            if (Number(candidate.parentId) === targetId) return true;
                            return isDescendant(Number(candidate.parentId), targetId);
                          };
                          return !isDescendant(m.id, editingMenu.id);
                        })
                        .map(m => (
                          <option key={m.id} value={m.id}>
                            {'\u00A0'.repeat(m.depth * 4)}{m.depth > 0 ? '↳ ' : ''}{m.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest ml-1">Агуулга сонгох</label>
                    <div className="flex bg-zinc-50 dark:bg-zinc-800 p-1.5 rounded-2xl transition-colors">
                      {(['page', 'category', 'article', 'link'] as MenuModelType[]).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setNewMenuForm({ ...newMenuForm, model: type, modelId: '' })}
                          className={`flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl transition-all ${newMenuForm.model === type
                            ? 'bg-white dark:bg-zinc-700 text-primary dark:text-white shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-300'
                            }`}
                        >
                          {getModelIcon(type)}
                          <span className="text-[10px] font-black uppercase tracking-widest">{getModelLabel(type)}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col justify-end pb-1">
                    {/* renderContentSelector contents should be updated too, but they are in a helper function */}
                    {(() => {
                      const selector = renderContentSelector();
                      if (!selector) return null;
                      // Manually applying dark classes to selectors if possible, but they inherit bg-zinc-50
                      // The renderContentSelector uses bg-zinc-50 which needs to be handled
                      return selector;
                    })()}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest ml-1">Нэр (EN)</label>
                  <div className="relative group">
                    <Type className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300 dark:text-zinc-600 group-focus-within:text-primary transition-colors" size={18} />
                    <input
                      type="text"
                      value={newMenuForm.nameEn}
                      onChange={(e) => setNewMenuForm({ ...newMenuForm, nameEn: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-2xl p-4 pl-12 font-bold text-sm text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                      placeholder="Menu name in English..."
                    />
                  </div>
                </div>
              </div>

              <div className="p-8 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-end gap-4 transition-colors">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-all font-inter"
                >
                  Болих
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSubmitting}
                  className="px-10 py-4 bg-zinc-900 dark:bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-zinc-800 dark:hover:bg-primary-hover shadow-xl transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none font-inter min-w-[140px] flex items-center justify-center"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    editingMenu ? 'Хадгалах' : 'Үүсгэх'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
