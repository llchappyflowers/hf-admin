import React, { useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { CategoriesView } from './CategoriesView';

export const CategoriesViewWrapper = () => {
  const { 
    categories, newCategoryForm, setNewCategoryForm, categoryImageFile, 
    setCategoryImageFile, createCategory, updateCategory, deleteCategory, 
    fetchCategories, isSubmitting, error, setError 
  } = useApp();

  useEffect(() => {
    fetchCategories();
    return () => setError(null);
  }, [fetchCategories, setError]);

  return (
    <CategoriesView 
      categories={categories}
      newCategoryForm={newCategoryForm}
      setNewCategoryForm={setNewCategoryForm}
      categoryImageFile={categoryImageFile}
      setCategoryImageFile={setCategoryImageFile}
      createCategory={createCategory}
      updateCategory={updateCategory}
      deleteCategory={deleteCategory}
      isSubmitting={isSubmitting}
      error={error}
    />
  );
};
