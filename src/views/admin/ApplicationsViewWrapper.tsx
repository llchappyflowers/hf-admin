import React from 'react';
import { ApplicationsView } from './ApplicationsView';
import { useApp } from '../../context/AppContext';
import { Navigate } from 'react-router-dom';

export const ApplicationsViewWrapper = () => {
  const { profile } = useApp();
  if (!profile || !['admin', 'hr', 'relationship_manager'].includes(profile.role)) return <Navigate to="/dashboard" replace />;
  return <ApplicationsView />;
};
