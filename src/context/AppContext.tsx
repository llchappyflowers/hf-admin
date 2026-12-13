import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, ReactNode } from 'react';
import { UserProfile, UserDirectoryEntry, Rating, Assignment, Conversation, Message, WorkerAvailability, Category, Article, ArticleTag, Page, Menu, MenuModelType, Attachment, Order, Staff, UserRole } from '../types';
import { api } from '../api';
import { supabase } from '../supabase';

const authProfileRequests = new Map<string, Promise<UserProfile>>();

function getAuthProfile(accessToken: string): Promise<UserProfile> {
  const existing = authProfileRequests.get(accessToken);
  if (existing) return existing;

  const request = api.get<UserProfile>('/api/auth/me').catch((error) => {
    authProfileRequests.delete(accessToken);
    throw error;
  });

  authProfileRequests.set(accessToken, request);
  return request;
}

interface AppContextValue {
  // Auth
  user: { uid: string; email: string; displayName?: string } | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  setAuthError: (e: string | null) => void;
  handleLogin: (identifier: string, password: string) => Promise<void>;
  handleRegister: (firstName: string, lastName: string, email: string, password: string, phone: string) => Promise<void>;
  handleSetPassword: (email: string, newPwd: string) => Promise<void>;
  handleLogout: () => Promise<void>;
  handlePhotoUpload: (base64: string) => Promise<void>;
  requireSetPassword: boolean;
  setRequireSetPassword: (v: boolean) => void;
  pendingEmail: string;
  setPendingEmail: (e: string) => void;

  // Data
  workers: UserDirectoryEntry[];
  households: UserDirectoryEntry[];
  allUsers: UserProfile[];
  assignments: Assignment[];
  ratings: Rating[];
  categories: Category[];
  articleTags: ArticleTag[];
  fetchArticleTags: () => Promise<void>;
  createArticleTag: (name: string, englishName: string) => Promise<void>;
  updateArticleTag: (id: string, name: string, englishName: string) => Promise<void>;
  deleteArticleTag: (id: string) => Promise<void>;
  articles: Article[];
  totalArticles: number;
  articlesLoading: boolean;
  articleAttachments: Attachment[];
  fetchArticles: (page?: number, search?: string, category?: string, limit?: number) => void;
  fetchArticleById: (id: string) => Promise<Article | null>;
  fetchArticleAttachments: (articleId: string) => Promise<void>;
  createArticleAttachment: (articleId: string, name: string, nameEn: string, file: File) => Promise<void>;
  updateArticleAttachment: (attachmentId: string, articleId: string, name: string, nameEn: string, file: File | null) => Promise<void>;
  deleteArticleAttachment: (attachmentId: string, articleId: string) => Promise<void>;
  orders: Order[];
  totalOrders: number;
  staffs: Staff[];
  totalStaffs: number;
  fetchStaffs: (page?: number, status?: 'active' | 'pending') => Promise<number | undefined>;
  fetchStaffById: (id: string) => Promise<Staff | null>;
  confirmStaff: (id: string, data: { email: string, password?: string, first_name: string, last_name: string, phone: string, birth_date: string, team_id?: string | null }) => Promise<void>;
  conversations: Conversation[];
  activeConversation: Conversation | null;
  setActiveConversation: (c: Conversation | null) => void;
  messages: Message[];
  newMessage: string;
  setNewMessage: (m: string) => void;
  showNewChatModal: boolean;
  setShowNewChatModal: (v: boolean) => void;
  filterRole: UserRole | 'all';
  setFilterRole: (r: UserRole | 'all') => void;
  error: string | null;
  setError: (e: string | null) => void;

  // Modal
  assignForm: { workerId: string; householdId: string };
  setAssignForm: (f: { workerId: string; householdId: string }) => void;
  showRatingModal: { workerId: string; workerName: string; month?: number; year?: number } | null;
  setShowRatingModal: (v: { workerId: string; workerName: string; month?: number; year?: number } | null) => void;
  ratingForm: { score: number; comment: string; month: number; year: number };
  setRatingForm: (f: { score: number; comment: string; month: number; year: number }) => void;
  isSubmitting: boolean;
  isSuccess: boolean;

  // Forms
  newWorkerForm: { firstName: string; lastName: string; phone: string; email: string; password: string };
  setNewWorkerForm: (f: { firstName: string; lastName: string; phone: string; email: string; password: string }) => void;
  newHouseholdForm: { firstName: string; lastName: string; phone: string; email: string; password: string };
  setNewHouseholdForm: (f: { firstName: string; lastName: string; phone: string; email: string; password: string }) => void;
  newCategoryForm: { name: string; description: string; englishName: string; englishDescription: string; slug: string; parentCategoryId: string; imageUrl: string; isExtended: boolean; customFields: Category['customFields'] };
  setNewCategoryForm: (f: { name: string; description: string; englishName: string; englishDescription: string; slug: string; parentCategoryId: string; imageUrl: string; isExtended: boolean; customFields: NonNullable<Category['customFields']> }) => void;
  categoryImageFile: File | null;
  setCategoryImageFile: (f: File | null) => void;
  uploadCategoryImage: (categoryId: string, file: File) => Promise<string>;

  // Actions
  fetchUsers: () => Promise<void>;
  fetchAssignments: () => void;
  fetchRatings: () => void;
  fetchCategories: () => void;
  fetchOrders: () => void;
  fetchConversations: () => void;
  createWorker: () => Promise<void>;
  createHousehold: () => Promise<void>;
  createAssignment: () => Promise<void>;
  updateAssignmentStatus: (id: string, action: 'end' | 'restore') => Promise<void>;
  submitRating: () => Promise<void>;
  createCategory: () => Promise<void>;
  updateCategory: (category: Category) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  deleteArticle: (articleId: string) => Promise<void>;
  updateAvailability: (status: WorkerAvailability) => Promise<void>;
  startConversation: (otherUser: Pick<UserProfile, 'uid' | 'name'>) => Promise<void>;
  sendMessage: () => Promise<void>;
  updateUser: (uid: string, updates: Partial<UserProfile>) => Promise<void>;
  deleteUser: (uid: string) => Promise<void>;
  
  // Pages
  pages: Page[];
  fetchPages: () => void;
  createPage: () => Promise<void>;
  updatePage: (page: Page) => Promise<void>;
  deletePage: (pageId: number) => Promise<void>;
  fetchPageById: (id: string) => Promise<Page | null>;
  newPageForm: { title: string; subtitle: string; slug: string; imageUrl: string; content: string; titleEn: string; subtitleEn: string; contentEn: string; customField: string };
  setNewPageForm: React.Dispatch<React.SetStateAction<AppContextValue['newPageForm']>>;

  // Menus
  menus: Menu[];
  fetchMenus: () => void;
  createMenu: () => Promise<void>;
  updateMenu: (id: number, data: Partial<Menu>) => Promise<void>;
  deleteMenu: (id: number) => Promise<void>;
  newMenuForm: { name: string; nameEn: string; model: MenuModelType; modelId: string; parentId: number | null; order: number; isMain: boolean; isParent: boolean; url: string };
  setNewMenuForm: (f: { name: string; nameEn: string; model: MenuModelType; modelId: string; parentId: number | null; order: number; isMain: boolean; isParent: boolean; url: string }) => void;

  showMobileSidebar: boolean;
  setShowMobileSidebar: (v: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<{ uid: string; email: string; displayName?: string } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [requireSetPassword, setRequireSetPassword] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');

  const [userDirectory, setUserDirectory] = useState<{
    scope: string;
    profiles: UserProfile[];
    entries: UserDirectoryEntry[];
  } | null>(null);
  const directoryScope = profile ? `${profile.uid}:${profile.role}` : null;
  const { allUsers, workers, households } = useMemo(() => {
    const directory = userDirectory?.scope === directoryScope ? userDirectory : null;
    return {
      allUsers: directory?.profiles ?? [],
      workers: directory?.entries.filter(user => user.role === 'worker') ?? [],
      households: directory?.entries.filter(user => user.role === 'household') ?? [],
    };
  }, [directoryScope, userDirectory]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [articleTags, setArticleTags] = useState<ArticleTag[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [totalArticles, setTotalArticles] = useState(0);
  const [articlesLoading, setArticlesLoading] = useState(false);
  const [articleAttachments, setArticleAttachments] = useState<Attachment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [staffs, setStaffs] = useState<Staff[]>([]);
  const [totalStaffs, setTotalStaffs] = useState(0);
  const staffListRequest = useRef(0);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [filterRole, setFilterRole] = useState<UserRole | 'all'>('all');
  const [error, setError] = useState<string | null>(null);
  const [assignForm, setAssignForm] = useState({ workerId: '', householdId: '' });
  const [showRatingModal, setShowRatingModal] = useState<{ workerId: string; workerName: string; month?: number; year?: number } | null>(null);
  const [ratingForm, setRatingForm] = useState({ score: 5, comment: '', month: new Date().getMonth() + 1, year: new Date().getFullYear() });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [newWorkerForm, setNewWorkerForm] = useState({ firstName: '', lastName: '', phone: '', email: '', password: '' });
  const [newHouseholdForm, setNewHouseholdForm] = useState({ firstName: '', lastName: '', phone: '', email: '', password: '' });
  const [newCategoryForm, setNewCategoryForm] = useState({ name: '', description: '', englishName: '', englishDescription: '', slug: '', parentCategoryId: '', imageUrl: '', isExtended: false, customFields: [] as NonNullable<Category['customFields']> });
  const [categoryImageFile, setCategoryImageFile] = useState<File | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [newPageForm, setNewPageForm] = useState({ title: '', subtitle: '', slug: '', imageUrl: '', content: '', titleEn: '', subtitleEn: '', contentEn: '', customField: '' });
  const [newMenuForm, setNewMenuForm] = useState<{ name: string; nameEn: string; model: MenuModelType; modelId: string; parentId: number | null; order: number; isMain: boolean; isParent: boolean; url: string }>({
    name: '', nameEn: '', model: 'page', modelId: '', parentId: null, order: 0, isMain: true, isParent: false, url: ''
  });
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  useEffect(() => {
    let isActive = true;

    const applySession = async (session: { access_token?: string; user?: unknown } | null) => {
      if (!session?.user || !session.access_token) {
        if (!isActive) return;
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const p = await getAuthProfile(session.access_token);
        if (!isActive) return;
        setProfile(p);
        setUser({ uid: p.uid, email: p.email, displayName: p.name });
      } catch {
        if (!isActive) return;
        setUser(null);
        setProfile(null);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    // 1. Check current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      applySession(session);
    });

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session);
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!activeConversation) { setMessages([]); return; }
    api.get<Message[]>(`/api/conversations/${activeConversation.id}/messages`).then(setMessages).catch(() => setMessages([]));
  }, [activeConversation]);

  const fetchUsers = useCallback(async () => {
    if (!profile || !directoryScope) return;
    try {
      if (['admin', 'hr', 'relationship_manager'].includes(profile.role)) {
        const includeAssignmentPhone = profile.role === 'admin' || profile.role === 'relationship_manager';
        const profiles = await api.get<UserProfile[]>(includeAssignmentPhone ? '/api/users?assignmentPhone=1' : '/api/users');
        setUserDirectory({ scope: directoryScope, profiles, entries: profiles });
      } else {
        const entries = await api.get<UserDirectoryEntry[]>('/api/users');
        setUserDirectory({ scope: directoryScope, profiles: [], entries });
      }
    } catch (err) {
      console.error('Fetch users error:', err);
      setError(err.message || 'Хэрэглэгчдийн жагсаалт авахад алдаа гарлаа');
    }
  }, [profile, directoryScope]);

  const fetchAssignments = useCallback(() => {
    if (!profile) return;
    const applyAssignments = (items: Assignment[]) => {
      const unique = Array.from(
        new Map(items.map(item => [`${item.workerId}:${item.householdId}`, item])).values()
      );
      setAssignments(unique);
    };

    if (profile.role === 'admin' || profile.role === 'relationship_manager') {
      api.get<Assignment[]>('/api/assignments').then(applyAssignments).catch(() => { });
    } else if (profile.role === 'household') {
      api.get<Assignment[]>('/api/assignments').then(applyAssignments).catch(() => { });
    } else if (profile.role === 'worker') {
      api.get<Assignment[]>('/api/assignments').then(applyAssignments).catch(() => { });
    }
  }, [profile]);

  const fetchRatings = useCallback(() => {
    if (!profile) return;
    if (['admin', 'accountant', 'relationship_manager'].includes(profile.role)) {
      api.get<Rating[]>('/api/ratings').then(setRatings).catch(() => { });
    } else if (profile.role === 'household') {
      api.get<Rating[]>('/api/ratings').then(setRatings).catch(() => { });
    } else if (profile.role === 'worker') {
      api.get<Rating[]>('/api/ratings').then(setRatings).catch(() => { });
    }
  }, [profile]);

  const fetchConversations = useCallback(() => {
    if (!profile) return;
    api.get<Conversation[]>('/api/conversations').then(setConversations).catch(() => { });
  }, [profile]);

  const fetchCategories = useCallback(() => {
    if (!profile) return;
    api.get<Category[]>('/api/categories').then(setCategories).catch(() => { });
  }, [profile]);

  const fetchArticleTags = useCallback(async () => {
    if (!profile) return;
    const tags = await api.get<ArticleTag[]>('/api/article-tags');
    setArticleTags(tags);
  }, [profile]);

  const createArticleTag = useCallback(async (name: string, englishName: string) => {
    await api.post('/api/article-tags', { name, englishName });
    await fetchArticleTags();
  }, [fetchArticleTags]);

  const updateArticleTag = useCallback(async (id: string, name: string, englishName: string) => {
    await api.put(`/api/article-tags/${id}`, { name, englishName });
    await fetchArticleTags();
  }, [fetchArticleTags]);

  const deleteArticleTag = useCallback(async (id: string) => {
    await api.delete(`/api/article-tags/${id}`);
    await fetchArticleTags();
  }, [fetchArticleTags]);

  const fetchArticles = useCallback((page: number = 1, search: string = '', category: string = 'all', limit: number = 10) => {
    if (profile?.role !== 'admin') return;
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (search) params.append('search', search);
    if (category !== 'all') params.append('category', category);
    setArticlesLoading(true);
    api.get<{ data: Article[], total: number }>(`/api/articles?${params.toString()}`).then((res) => {
      setArticles(res.data || []);
      setTotalArticles(res.total || 0);
    }).catch(() => {
      setArticles([]);
      setTotalArticles(0);
    }).finally(() => setArticlesLoading(false));
  }, [profile]);

  const fetchArticleById = useCallback(async (id: string): Promise<Article | null> => {
    if (profile?.role !== 'admin') return null;
    try {
      return await api.get<Article>(`/api/articles/${id}`);
    } catch (err) {
      console.error('Fetch article error:', err);
      return null;
    }
  }, [profile]);

  const fetchPages = useCallback(() => {
    if (!profile) return;
    api.get<Page[]>('/api/pages').then(setPages).catch(() => { });
  }, [profile]);

  const fetchPageById = useCallback(async (id: string): Promise<Page | null> => {
    if (!profile) return null;
    try {
      return await api.get<Page>(`/api/pages/${id}`);
    } catch (err) {
      console.error('Fetch page error:', err);
      return null;
    }
  }, [profile]);

  const fetchMenus = useCallback(() => {
    if (!profile) return;
    api.get<Menu[]>('/api/menus').then(setMenus).catch(() => { });
  }, [profile]);

  const fetchArticleAttachments = useCallback(async (articleId: string) => {
    if (!profile) return;
    try {
      const attachments = await api.get<Attachment[]>(`/api/articles/${articleId}/attachments`);
      setArticleAttachments(attachments);
    } catch (err) {
      setArticleAttachments([]);
    }
  }, [profile]);

  const createArticleAttachment = useCallback(async (articleId: string, name: string, nameEn: string, file: File) => {
    if (!profile) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    if (nameEn) formData.append('nameEn', nameEn);
    try {
      await api.upload(`/api/articles/${articleId}/attachments`, formData);
      await fetchArticleAttachments(articleId);
    } catch (err: any) {
      setError(err.message || 'Attachment upload failed');
      throw err;
    }
  }, [profile, fetchArticleAttachments]);

  const deleteArticleAttachment = useCallback(async (attachmentId: string, articleId: string) => {
    if (!profile) return;
    try {
      await api.delete(`/api/attachments/${attachmentId}`);
      await fetchArticleAttachments(articleId);
    } catch (err: any) {
      setError(err.message || 'Attachment delete failed');
    }
  }, [profile, fetchArticleAttachments]);

  const updateArticleAttachment = useCallback(async (attachmentId: string, articleId: string, name: string, nameEn: string, file: File | null) => {
    if (!profile) return;
    const formData = new FormData();
    if (file) formData.append('file', file);
    formData.append('name', name);
    if (nameEn) formData.append('nameEn', nameEn);
    try {
      await api.upload(`/api/attachments/${attachmentId}`, formData, 'PUT');
      await fetchArticleAttachments(articleId);
    } catch (err: any) {
      setError(err.message || 'Attachment update failed');
      throw err;
    }
  }, [profile, fetchArticleAttachments]);

  const fetchOrders = useCallback(() => {
    if (!profile || !['admin', 'accountant', 'relationship_manager'].includes(profile.role)) {
      setOrders([]);
      setTotalOrders(0);
      return;
    }
    api.get<{ data: Order[], total: number }>('/api/orders').then((res) => {
      setOrders(res.data || []);
      setTotalOrders(res.total || 0);
    }).catch(() => {
      setOrders([]);
      setTotalOrders(0);
    });
  }, [profile]);

  const fetchStaffs = useCallback(async (page: number = 1, status?: 'active' | 'pending') => {
    if (!profile || !['admin', 'hr', 'relationship_manager'].includes(profile.role)) return;
    const request = ++staffListRequest.current;
    try {
      let url = `/api/staffs?page=${page}`;
      if (status) url += `&status=${status}`;
      const res = await api.get<{ data: Staff[], total: number }>(url);
      if (request !== staffListRequest.current) return;
      setStaffs(res.data);
      setTotalStaffs(res.total);
      return res.total;
    } catch (err) {
      if (request !== staffListRequest.current) return;
      setStaffs([]);
      setTotalStaffs(0);
    }
  }, [profile]);

  const fetchStaffById = useCallback(async (id: string): Promise<Staff | null> => {
    if (!profile || !['admin', 'hr', 'relationship_manager'].includes(profile.role)) return null;
    try {
      return await api.get<Staff>(`/api/staffs/${id}`);
    } catch (err) {
      return null;
    }
  }, [profile]);

  const confirmStaff = useCallback(async (id: string, data: { email: string, password?: string, first_name: string, last_name: string, phone: string, birth_date: string, team_id?: string | null }) => {
    if (!profile || !['admin', 'hr', 'relationship_manager'].includes(profile.role)) return;
    try {
      const res = await api.patch<Staff>(`/api/staffs/${id}/confirm`, data);
      setStaffs(prev => prev.map(s => s.id === id ? res : s));
      fetchUsers(); // Refresh users list to show the new worker
    } catch (err: any) {
      const msg = err.details ? `${err.message}: ${err.details}` : (err.message || 'Анкет батлахад алдаа гарлаа');
      setError(msg);
      throw err;
    }
  }, [profile, fetchUsers, setError]);

  // NOTE: Data fetching is done per-view (lazy loading).
  // Each view/wrapper component is responsible for calling fetch functions when mounted.

  const handleLogin = async (identifier: string, password: string) => {
    setAuthError(null);
    try {
      const result = await api.post<{ session: { access_token: string; refresh_token: string } | null }>(
        '/api/auth/login',
        { identifier, password },
      );
      if (!result.session) throw new Error('Нэвтрэх сесс үүссэнгүй. Дахин оролдоно уу.');
      const { error: sessionError } = await supabase.auth.setSession(result.session);
      if (sessionError) throw sessionError;
      // The auth state listener will load the user's profile.
    } catch (err: any) {
      setAuthError(err.message || 'Нэвтрэхэд алдаа гарлаа');
    }
  };

  const handleSetPassword = async (email: string, newPwd: string) => {
    setAuthError(null);
    try {
      await api.post('/api/auth/set-password', { email, newPassword: newPwd });
      setRequireSetPassword(false);
    } catch (err: any) {
      setAuthError(err.message || 'Алдаа гарлаа');
    }
  };

  const handleRegister = async (firstName: string, lastName: string, email: string, password: string, phone: string) => {
    setAuthError(null);
    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { firstName, lastName, phone, role: 'household' }
        }
      });
      if (authError) throw authError;

      // Note: We also need to hit our backend to create the profile in public.users
      // because Supabase Auth trigger or custom logic is needed for sync.
      // But since routes.ts /auth/register DOES the sync, we should actually call IT.
      
      const res = await api.post<{ user: UserProfile, session: any }>('/api/auth/register', { 
        email, password, firstName, lastName, phone 
      });
      
      setProfile(res.user);
      setUser({ uid: res.user.uid, email: res.user.email, displayName: res.user.name });
    } catch (err: any) {
      setAuthError(err.message || 'Бүртгүүлэхэд алдаа гарлаа');
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);
      setUserDirectory(null);
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  const handlePhotoUpload = async (base64: string) => {
    if (!profile) return;
    try {
      const updatedProfile = await api.post<UserProfile>('/api/users/photo', { photoURL: base64 });
      setProfile(updatedProfile);
    } catch (err: any) {
      setError(err.message || 'Зураг хадгалахад алдаа гарлаа');
    }
  };

  const createWorker = async () => {
    try {
      await api.post('/api/users', { ...newWorkerForm, role: 'worker' });
      setNewWorkerForm({ firstName: '', lastName: '', phone: '', email: '', password: '' });
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Ажилтан нэмэхэд алдаа гарлаа');
    }
  };

  const createHousehold = async () => {
    try {
      await api.post('/api/users', { ...newHouseholdForm, role: 'household' });
      setNewHouseholdForm({ firstName: '', lastName: '', phone: '', email: '', password: '' });
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Айл нэмэхэд алдаа гарлаа');
    }
  };

  const createAssignment = async () => {
    try {
      const worker = workers.find(w => w.uid === assignForm.workerId);
      const household = households.find(h => h.uid === assignForm.householdId);
      if (!worker || !household) {
        setError('Ажилтан болон айлыг бүрэн сонгоно уу');
        return;
      }

      await api.post('/api/assignments', {
        workerId: worker.uid,
        householdId: household.uid,
        workerName: worker.name,
        householdName: household.name,
      });
      setAssignForm({ workerId: '', householdId: '' });
      fetchAssignments();
    } catch (err: any) {
      setError(err.message || 'Холбоход алдаа гарлаа');
    }
  };

  const updateAssignmentStatus = async (id: string, action: 'end' | 'restore') => {
    const updated = await api.patch<Assignment>(`/api/assignments/${encodeURIComponent(id)}/${action}`);
    setAssignments(current => current.map(assignment => assignment.id === updated.id ? updated : assignment));
  };

  const submitRating = async () => {
    if (!showRatingModal || !profile) return;
    const assignment = assignments.find(item => item.workerId === showRatingModal.workerId);
    if (!assignment) {
      setError('Холбогдсон ажилтны мэдээлэл олдсонгүй');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/api/ratings', {
        workerId: showRatingModal.workerId,
        householdId: assignment.householdId,
        workerName: assignment.workerName,
        householdName: assignment.householdName,
        month: showRatingModal.month ?? ratingForm.month,
        year: showRatingModal.year ?? ratingForm.year,
        score: ratingForm.score,
        comment: ratingForm.comment
      });
      setIsSuccess(true);
      fetchRatings();
      setTimeout(() => {
        setIsSuccess(false);
        setShowRatingModal(null);
        setRatingForm({ score: 5, comment: '', month: new Date().getMonth() + 1, year: new Date().getFullYear() });
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Үнэлгээ хадгалахад алдаа гарлаа');
    } finally {
      setIsSubmitting(false);
    }
  };

  const startConversation = async (otherUser: Pick<UserProfile, 'uid' | 'name'>) => {
    try {
      const participants = [profile?.uid, otherUser.uid].sort();
      const existing = conversations.find(c =>
        c.participants.includes(otherUser.uid) && c.participants.includes(profile?.uid || '')
      );
      if (existing) {
        setActiveConversation(existing);
      } else {
        const newConv = await api.post<Conversation>('/api/conversations', {
          participants,
          participantNames: {
            [profile?.uid || '']: profile?.name || 'Me',
            [otherUser.uid]: otherUser.name
          }
        });
        setConversations(prev => [newConv, ...prev]);
        setActiveConversation(newConv);
      }
      setShowNewChatModal(false);
    } catch (err: any) {
      setError(err.message || 'Чат эхлүүлэхэд алдаа гарлаа');
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeConversation || !profile) return;
    try {
      const msg = await api.post<Message>(`/api/conversations/${activeConversation.id}/messages`, {
        text: newMessage,
        senderName: profile.name
      });
      setMessages(prev => [...prev, msg]);
      setNewMessage('');
      fetchConversations();
    } catch (err: any) {
      setError(err.message || 'Зурвас илгээхэд алдаа гарлаа');
    }
  };

  const uploadCategoryImage = async (categoryId: string, file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    try {
      const data = await api.upload<{ imageUrl: string }>(`/api/categories/${categoryId}/image`, formData);
      return data.imageUrl;
    } catch (err: any) {
      setError(err.message || 'Зураг upload хийхад алдаа гарлаа');
      throw err;
    }
  };

  const createCategory = async () => {
    setIsSubmitting(true);
    try {
      const payload = { ...newCategoryForm };
      if (categoryImageFile || payload.imageUrl?.startsWith('blob:')) {
        delete (payload as any).imageUrl;
      }
      const createdCategory = await api.post<Category>('/api/categories', payload);
      if (categoryImageFile) {
        const imageUrl = await uploadCategoryImage(createdCategory.id, categoryImageFile);
        await api.put(`/api/categories/${createdCategory.id}`, { ...createdCategory, imageUrl });
      }
      setNewCategoryForm({ name: '', description: '', englishName: '', englishDescription: '', slug: '', parentCategoryId: '', imageUrl: '', isExtended: false, customFields: [] });
      setCategoryImageFile(null);
      fetchCategories();
    } catch (err: any) {
      setError(err.message || 'Ангилал үүсгэхэд алдаа гарлаа');
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateCategory = async (category: Category) => {
    setIsSubmitting(true);
    try {
      const payload = { ...category, ...newCategoryForm };
      if (categoryImageFile || payload.imageUrl?.startsWith('blob:')) {
        payload.imageUrl = category.imageUrl;
      }
      await api.put(`/api/categories/${category.id}`, payload);
      if (categoryImageFile) {
        const imageUrl = await uploadCategoryImage(category.id, categoryImageFile);
        await api.put(`/api/categories/${category.id}`, { ...payload, imageUrl });
      }
      setCategoryImageFile(null);
      fetchCategories();
    } catch (err: any) {
      setError(err.message || 'Ангилал засахад алдаа гарлаа');
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteCategory = async (categoryId: string) => {
    try {
      await api.delete(`/api/categories/${categoryId}`);
      fetchCategories();
    } catch (err: any) {
      setError(err.message || 'Ангилал устгахад алдаа гарлаа');
    }
  };

  const deleteArticle = async (articleId: string) => {
    try {
      await api.delete(`/api/articles/${articleId}`);
      fetchArticles();
    } catch (err: any) {
      setError(err.message || 'Нийтлэл устгахад алдаа гарлаа');
    }
  };

  const updateUser = async (uid: string, updates: Partial<UserProfile>) => {
    try {
      await api.patch(`/api/users/${uid}`, updates);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Хэрэглэгч засахад алдаа гарлаа');
      throw err;
    }
  };

  const deleteUser = async (uid: string) => {
    try {
      await api.delete(`/api/users/${uid}`);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Хэрэглэгч устгахад алдаа гарлаа');
      throw err;
    }
  };

  const createPage = async () => {
    if (!profile) return;
    setIsSubmitting(true);
    try {
      await api.post('/api/pages', newPageForm);
      setNewPageForm({ title: '', subtitle: '', slug: '', imageUrl: '', content: '', titleEn: '', subtitleEn: '', contentEn: '' });
      fetchPages();
    } catch (err: any) {
      setError(err.message || 'Хуудас үүсгэхэд алдаа гарлаа');
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const updatePage = async (page: Page) => {
    if (!profile) return;
    setIsSubmitting(true);
    try {
      await api.patch(`/api/pages/${page.id}`, newPageForm);
      fetchPages();
    } catch (err: any) {
      setError(err.message || 'Хуудас засахад алдаа гарлаа');
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const deletePage = async (pageId: number) => {
    if (!profile) return;
    try {
      await api.delete(`/api/pages/${pageId}`);
      fetchPages();
    } catch (err: any) {
      setError(err.message || 'Хуудас устгахад алдаа гарлаа');
    }
  };

  const createMenu = async () => {
    if (!profile) return;
    setIsSubmitting(true);
    try {
      await api.post('/api/menus', newMenuForm);
      setNewMenuForm({ name: '', nameEn: '', model: 'page', modelId: '', parentId: null, order: 0, isMain: true, isParent: false, url: '' });
      fetchMenus();
    } catch (err: any) {
      setError(err.message || 'Цэс үүсгэхэд алдаа гарлаа');
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateMenu = async (id: number, data: Partial<Menu>) => {
    if (!profile) return;
    setIsSubmitting(true);
    try {
      await api.patch(`/api/menus/${id}`, data);
      fetchMenus();
    } catch (err: any) {
      setError(err.message || 'Цэс засахад алдаа гарлаа');
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteMenu = async (id: number) => {
    if (!profile) return;
    try {
      await api.delete(`/api/menus/${id}`);
      fetchMenus();
    } catch (err: any) {
      setError(err.message || 'Цэс устгахад алдаа гарлаа');
    }
  };

  const updateAvailability = async (status: WorkerAvailability) => {
    if (profile?.role !== 'worker') return;
    setError(null);
    try {
      const updated = await api.patch<UserProfile>(`/api/users/${encodeURIComponent(profile.uid)}`, { availability: status });
      setProfile(current => current?.uid === updated.uid ? updated : current);
    } catch (err: any) {
      setError(err.message || 'Төлөв шинэчлэхэд алдаа гарлаа');
    }
  };

  const value: AppContextValue = {
    user, profile, loading, authError, setAuthError,
    handleLogin, handleRegister, handleSetPassword, handleLogout, handlePhotoUpload,
    requireSetPassword, setRequireSetPassword, pendingEmail, setPendingEmail,
    workers, households, allUsers, assignments, ratings, categories, articleTags, fetchArticleTags, createArticleTag, updateArticleTag, deleteArticleTag, articles, totalArticles, articlesLoading, articleAttachments, orders, totalOrders,
    conversations, activeConversation, setActiveConversation,
    messages, newMessage, setNewMessage, showNewChatModal, setShowNewChatModal,
    filterRole, setFilterRole, error, setError,
    assignForm, setAssignForm,
    showRatingModal, setShowRatingModal, ratingForm, setRatingForm,
    isSubmitting, isSuccess,
    newWorkerForm, setNewWorkerForm, newHouseholdForm, setNewHouseholdForm,
    newCategoryForm, setNewCategoryForm, categoryImageFile, setCategoryImageFile,
    fetchUsers, fetchAssignments, fetchRatings, fetchCategories, fetchArticles, fetchArticleById, fetchArticleAttachments, fetchOrders, fetchStaffs, fetchStaffById, confirmStaff, fetchConversations,
    createWorker, createHousehold, createAssignment, updateAssignmentStatus, submitRating,
    createCategory, updateCategory, deleteCategory, uploadCategoryImage, deleteArticle,
    createArticleAttachment, deleteArticleAttachment, updateArticleAttachment,
    updateAvailability, startConversation, sendMessage,
    updateUser, deleteUser,
    showMobileSidebar, setShowMobileSidebar,
    staffs, totalStaffs,
    pages, fetchPages, fetchPageById, createPage, updatePage, deletePage, newPageForm, setNewPageForm,
    menus, fetchMenus, createMenu, updateMenu, deleteMenu, newMenuForm, setNewMenuForm,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
