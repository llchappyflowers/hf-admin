import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../api';
import type { UserProfile } from '../../types';
import { UsersView } from './UsersView';

export const UsersViewWrapper = () => {
  const { profile, allUsers, filterRole, setFilterRole, startConversation, fetchUsers } = useApp();
  const [params] = useSearchParams();
  const userId = params.get('user');
  const [lookup, setLookup] = useState<{ id: string; user: UserProfile | null }>();
  const visibleUsers = profile?.role === 'admin' ? allUsers : allUsers.filter(user => user.role !== 'admin');
  const listedUser = visibleUsers.find(user => user.uid === userId);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (!userId || listedUser) {
      setLookup(undefined);
      return;
    }
    let current = true;
    api.get<UserProfile>(`/api/users/${encodeURIComponent(userId)}`).then(user => {
      if (current) setLookup({ id: userId, user });
    }).catch(() => {
      if (current) setLookup({ id: userId, user: null });
    });
    return () => { current = false; };
  }, [userId, listedUser, allUsers]);

  if (!profile) return null;
  const selectedUser = listedUser ?? (lookup?.id === userId ? lookup.user : undefined);
  if (userId && !selectedUser) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
        <p role="status">{selectedUser === null ? 'Хэрэглэгчийг нээж чадсангүй.' : 'Хэрэглэгч ачаалж байна…'}</p>
        <Link to="/users" className="font-bold text-primary">Бүх хэрэглэгч</Link>
      </div>
    );
  }
  return (
    <UsersView 
      allUsers={visibleUsers}
      selectedUser={selectedUser}
      filterRole={filterRole}
      setFilterRole={setFilterRole}
      startConversation={startConversation}
      currentRole={profile.role}
    />
  );
};
