import React, { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { LoginView } from './views/LoginView';

function lazyView(load: () => Promise<React.ComponentType>) {
  return lazy(async () => ({ default: await load() }));
}

// The layout renders the matched view after checking authentication and access.
const DashboardView = lazyView(() => import('./views/DashboardView').then(view => view.DashboardView));
const UsersViewWrapper = lazyView(() => import('./views/admin/UsersViewWrapper').then(view => view.UsersViewWrapper));
const CategoriesViewWrapper = lazyView(() => import('./views/admin/CategoriesViewWrapper').then(view => view.CategoriesViewWrapper));
const ArticlesViewWrapper = lazyView(() => import('./views/admin/ArticlesViewWrapper').then(view => view.ArticlesViewWrapper));
const OrdersViewWrapper = lazyView(() => import('./views/admin/OrdersViewWrapper').then(view => view.OrdersViewWrapper));
const OrderDetailView = lazyView(() => import('./views/admin/OrderDetailView').then(view => view.OrderDetailView));
const MessagesViewWrapper = lazyView(() => import('./views/shared/MessagesViewWrapper').then(view => view.MessagesViewWrapper));
const RatingsView = lazyView(() => import('./views/RatingsView').then(view => view.RatingsView));
const FilesViewWrapper = lazyView(() => import('./views/admin/FilesViewWrapper').then(view => view.FilesViewWrapper));
const ApplicationsViewWrapper = lazyView(() => import('./views/admin/ApplicationsViewWrapper').then(view => view.ApplicationsViewWrapper));
const PagesView = lazyView(() => import('./views/admin/PagesView').then(view => view.PagesView));
const PageFormView = lazyView(() => import('./views/admin/PageFormView').then(view => view.PageFormView));
const MenusView = lazyView(() => import('./views/admin/MenusView').then(view => view.MenusView));
const ArticleFormView = lazyView(() => import('./views/admin/ArticleFormView').then(view => view.ArticleFormView));
const TranslationsView = lazyView(() => import('./views/admin/TranslationsView').then(view => view.TranslationsView));
const AssignmentsView = lazyView(() => import('./views/admin/AssignmentsView').then(view => view.AssignmentsView));
const ContractBankSettingsView = lazyView(() => import('./views/admin/ContractBankSettingsView').then(view => view.ContractBankSettingsView));

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginView />,
  },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <DashboardView />,
      },
      {
        path: 'users',
        element: <UsersViewWrapper />,
      },
      {
        path: 'ratings',
        element: <RatingsView />,
      },
      {
        path: 'assignments',
        element: <AssignmentsView />,
      },
      {
        path: 'categories',
        element: <CategoriesViewWrapper />,
      },
      {
        path: 'articles',
        element: <ArticlesViewWrapper />,
      },
      {
        path: 'articles/category/:categoryId',
        element: <ArticlesViewWrapper />,
      },
      {
        path: 'articles/category/:categoryId/new',
        element: <ArticleFormView />,
      },
      {
        path: 'articles/category/:categoryId/edit/:id',
        element: <ArticleFormView />,
      },
      {
        path: 'articles/new',
        element: <ArticleFormView />,
      },
      {
        path: 'articles/edit/:id',
        element: <ArticleFormView />,
      },
      {
        path: 'orders',
        element: <OrdersViewWrapper />,
      },
      {
        path: 'orders/:id',
        element: <OrderDetailView />,
      },
      {
        path: 'settings/contract-bank',
        element: <ContractBankSettingsView />,
      },
      {
        path: 'pages',
        element: <PagesView />,
      },
      {
        path: 'pages/new',
        element: <PageFormView />,
      },
      {
        path: 'pages/edit/:id',
        element: <PageFormView />,
      },
      {
        path: 'menus',
        element: <MenusView />,
      },
      {
        path: 'translations',
        element: <TranslationsView />,
      },
      {
        path: 'files',
        element: <FilesViewWrapper />,
      },
      {
        path: 'applications',
        element: <ApplicationsViewWrapper />,
      },
      {
        path: 'messages',
        element: <MessagesViewWrapper />,
      },
    ],
  },
]);
