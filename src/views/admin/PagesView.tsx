import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Globe, Search, Camera, FolderOpen, Image as ImageIcon, Briefcase, Star, SearchX, FilePlus, ChevronRight, FileText, X, AlertCircle, Edit } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Page } from '../../types';
import { useApp } from '../../context/AppContext';
import { api, getFileUrl } from '../../api';
import { motion, AnimatePresence } from 'motion/react';

export const PagesView = () => {
  const {
    pages = [], fetchPages, deletePage,
  } = useApp();

  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchPages();
  }, [fetchPages]);

  const openCreatePage = () => {
    navigate('/pages/new');
  };

  const openEditPage = (page: Page) => {
    navigate(`/pages/edit/${page.id}`);
  };

  const pagesList = Array.isArray(pages) ? pages : [];
  const filteredPages = pagesList.filter(p =>
    (p.title || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.slug || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-12 transition-colors">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm transition-colors">
        <div>
          <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">Хуудаснууд</h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm font-medium mt-1">Статик хуудасны контент удирдах</p>
        </div>
        <button
          onClick={openCreatePage}
          className="flex items-center gap-2 bg-zinc-900 dark:bg-primary text-white dark:text-white px-6 py-3.5 rounded-2xl font-bold text-sm hover:bg-zinc-800 dark:hover:bg-primary-hover transition-all shadow-lg shadow-zinc-900/10 dark:shadow-primary/20 active:scale-95"
        >
          <Plus size={18} /> Хуудас нэмэх
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center">
        <div className="w-full relative group">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            placeholder="Хуудас хайх (гарчиг, slug)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold text-zinc-900 dark:text-white focus:ring-4 focus:ring-primary/5 focus:border-primary transition-all placeholder:text-zinc-400 shadow-sm"
          />
        </div>
        <div className="flex items-center gap-6 px-6 py-3.5 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm hidden md:flex transition-colors">
          <div className="text-center">
            <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Нийт хуудас</p>
            <p className="text-sm font-black text-zinc-900 dark:text-white">{pagesList.length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200/60 dark:border-zinc-800/60 shadow-sm overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-zinc-50/50 dark:bg-zinc-800/50 border-b border-zinc-100 dark:border-zinc-800 transition-colors">
                <th className="px-6 py-4 text-left text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Гарчиг</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Холбоос (Slug)</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest text-center px-6">Үйлдэл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredPages.length > 0 && filteredPages.map((page) => (
                <tr key={page.id} className="group hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-all cursor-default">
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 dark:text-zinc-500 overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-700">
                        {page.imageUrl ? (
                          <img src={getFileUrl(page.imageUrl)} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <FileText size={20} />
                        )}
                      </div>
                      <div>
                        <p className="font-black text-zinc-900 dark:text-white text-sm group-hover:text-primary transition-colors line-clamp-1">{page.title}</p>
                        {page.subtitle && <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium line-clamp-1 mt-0.5">{page.subtitle}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5 text-sm font-mono text-zinc-500 dark:text-zinc-400 font-medium">/{page.slug}</td>
                  <td className="px-6 py-5">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openEditPage(page)}
                        className="p-2.5 text-zinc-400 dark:text-zinc-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-xl transition-all active:scale-90"
                        title="Засах"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Энэ хуудсыг устгахдаа итгэлтэй байна уу?')) {
                            deletePage(page.id);
                          }
                        }}
                        className="p-2.5 text-zinc-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all active:scale-90"
                        title="Устгах"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredPages.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-16 h-16 rounded-full bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-300 dark:text-zinc-600">
                        <FileText size={32} />
                      </div>
                      <p className="text-zinc-500 dark:text-zinc-400 font-bold text-sm">Хуудас олдсонгүй</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
