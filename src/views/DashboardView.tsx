import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { AdminDashboardView } from './admin/AdminDashboardView';
import { HouseholdDashboardView } from './household/HouseholdDashboardView';
import { WorkerDashboardView } from './worker/WorkerDashboardView';

export const DashboardView = () => {
  const { 
    profile, 
    workers, 
    households, 
    ratings, 
    assignments, 
    categories,
    totalArticles,
    totalOrders,
    setShowRatingModal,
    setRatingForm,
    updateAvailability,
    fetchUsers,
    fetchAssignments,
    fetchRatings,
    fetchCategories,
    fetchArticles,
    fetchOrders
  } = useApp();

  useEffect(() => {
    if (!profile) return;
    const { role } = profile;
    if (role !== 'worker') void fetchUsers();
    if (role === 'admin' || role === 'relationship_manager' || role === 'household') fetchAssignments();
    if (role !== 'worker' && role !== 'hr') fetchRatings();
    if (role === 'admin') {
      fetchCategories();
      fetchArticles();
    }
    if (role === 'admin' || role === 'accountant' || role === 'relationship_manager') fetchOrders();
  }, [profile, fetchUsers, fetchAssignments, fetchRatings, fetchCategories, fetchArticles, fetchOrders]);

  if (!profile) return null;

  switch (profile.role) {
    case 'admin':
    case 'hr':
    case 'accountant':
    case 'relationship_manager':
      return (
        <AdminDashboardView
          role={profile.role}
          workers={workers}
          households={households}
          ratings={ratings}
          assignments={assignments}
          categoryCount={categories.length}
          totalArticles={totalArticles}
          totalOrders={totalOrders}
        />
      );
    case 'household':
      return (
        <HouseholdDashboardView 
          assignments={assignments}
          workers={workers}
          ratings={ratings}
          setShowRatingModal={setShowRatingModal}
          setRatingForm={setRatingForm}
        />
      );
    case 'worker':
      return (
        <WorkerDashboardView 
          profile={profile}
          updateAvailability={updateAvailability}
        />
      );
    default:
      return <div>Role not supported: {profile.role}</div>;
  }
};
