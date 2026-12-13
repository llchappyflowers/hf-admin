import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ArticlesView } from './ArticlesView';
import { useLocation, useParams } from 'react-router-dom';

export const ArticlesViewWrapper = () => {
  const { categoryId } = useParams();
  const { state } = useLocation();
  const { 
    articles, 
    totalArticles,
    articlesLoading,
    categories, 
    deleteArticle,
    fetchArticles,
    fetchCategories,
    articleAttachments,
    fetchArticleAttachments,
    createArticleAttachment,
    updateArticleAttachment,
    deleteArticleAttachment,
    articleTags,
    fetchArticleTags,
    createArticleTag,
    updateArticleTag,
    deleteArticleTag,
  } = useApp();

  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(categoryId || 'all');

  useEffect(() => {
    setCategoryFilter(categoryId || 'all');
    setPage(1);
  }, [categoryId]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchArticles(page, searchTerm, categoryFilter, 12);
  }, [page, searchTerm, categoryFilter, fetchArticles]);

  const handlePageChange = React.useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handleFilterChange = React.useCallback((search: string, category: string) => {
    setSearchTerm(search);
    setCategoryFilter(category);
    setPage(1); // Reset to first page when filtering
  }, []);

  return (
    <>
      {(state?.articleSaved === 'draft' || state?.articleSaved === 'published') && (
        <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
          {state.articleSaved === 'draft' ? 'Ноорог хадгалагдлаа.' : 'Нийтлэл нийтлэгдлээ.'}
        </p>
      )}
      <ArticlesView
        articles={{
          data: articles,
          total: totalArticles,
          page: page,
          limit: 12,
          totalPages: Math.ceil(totalArticles / 12)
        }}
        isLoading={articlesLoading}
        categories={categories}
        deleteArticle={deleteArticle}
        articleAttachments={articleAttachments}
        fetchArticleAttachments={fetchArticleAttachments}
        createArticleAttachment={createArticleAttachment}
        updateArticleAttachment={updateArticleAttachment}
        deleteArticleAttachment={deleteArticleAttachment}
        articleTags={articleTags}
        fetchArticleTags={fetchArticleTags}
        createArticleTag={createArticleTag}
        updateArticleTag={updateArticleTag}
        deleteArticleTag={deleteArticleTag}
        onPageChange={handlePageChange}
        onFilterChange={handleFilterChange}
        currentSearchTerm={searchTerm}
        currentCategory={categoryFilter}
      />
    </>
  );
};
