import React from 'react';
import { useApp } from '../../context/AppContext';
import { OrdersView } from '../OrdersView';

export const OrdersViewWrapper = () => {
  const { profile, fetchOrders } = useApp();

  if (!profile || !['admin', 'accountant', 'relationship_manager'].includes(profile.role)) return null;

  return <OrdersView onOrderUpdated={fetchOrders} />;
};
