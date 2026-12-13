import React from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { FilesView } from './FilesView';

export const FilesViewWrapper = () => {
  const { profile } = useApp();
  
  if (profile?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <FilesView />;
};
