import {
  LayoutDashboard,
  Users,
  Star,
  Filter,
  ImageIcon,
  ClipboardList,
  MessageSquare,
  Plus,
  FolderOpen,
  FileText,
  Layers,
  Languages,
  Landmark,
} from 'lucide-react';

export const assignmentMenuItem = { id: 'assignments', path: '/assignments', label: 'Ажилтан холбох', icon: Plus };

export const menuItems = {
  admin: [
    { id: 'dashboard', path: '/dashboard', label: 'Хяналтын самбар', icon: LayoutDashboard },
    { id: 'orders', path: '/orders', label: 'Захиалга', icon: ClipboardList },
    { id: 'applications', path: '/applications', label: 'Ирсэн анкет', icon: FileText },
    { id: 'ratings', path: '/ratings', label: 'Үнэлгээнүүд', icon: Star },
    { id: 'users', path: '/users', label: 'Хэрэглэгчид', icon: Users },
    { id: 'messages', path: '/messages', label: 'Зурвасууд', icon: MessageSquare },
    { id: 'categories', path: '/categories', label: 'Ангилал', icon: Filter },
    { id: 'articles', path: '/articles', label: 'Нийтлэл', icon: ImageIcon },
    { id: 'pages', path: '/pages', label: 'Хуудас', icon: FileText },
    { id: 'menus', path: '/menus', label: 'Цэсний тохиргоо', icon: Layers },
    { id: 'translations', path: '/translations', label: 'Орчуулга', icon: Languages },
    { id: 'contract-bank', path: '/settings/contract-bank', label: 'Банкны дансны тохиргоо', icon: Landmark },
    { id: 'files', path: '/files', label: 'Файл менежер', icon: FolderOpen },
  ],
  household: [
    { id: 'dashboard', path: '/dashboard', label: 'Миний ажилчид', icon: Users },
    { id: 'ratings', path: '/ratings', label: 'Миний үнэлгээ', icon: Star },
    { id: 'blog', path: '/blog', label: 'Мэдээлэл', icon: ImageIcon },
    { id: 'messages', path: '/messages', label: 'Зурвасууд', icon: MessageSquare },
  ],
  worker: [
    { id: 'dashboard', path: '/dashboard', label: 'Миний самбар', icon: LayoutDashboard },
    { id: 'ratings', path: '/ratings', label: 'Үнэлгээний түүх', icon: Star },
    { id: 'blog', path: '/blog', label: 'Мэдээлэл', icon: ImageIcon },
    { id: 'messages', path: '/messages', label: 'Зурвасууд', icon: MessageSquare },
  ],
  hr: [
    { id: 'dashboard', path: '/dashboard', label: 'Хяналтын самбар', icon: LayoutDashboard },
    { id: 'applications', path: '/applications', label: 'Ирсэн анкет', icon: FileText },
    { id: 'users', path: '/users', label: 'Хэрэглэгчид', icon: Users },
    { id: 'messages', path: '/messages', label: 'Зурвасууд', icon: MessageSquare },
  ],
  accountant: [
    { id: 'dashboard', path: '/dashboard', label: 'Хяналтын самбар', icon: LayoutDashboard },
    { id: 'orders', path: '/orders', label: 'Захиалга', icon: ClipboardList },
    { id: 'ratings', path: '/ratings', label: 'Үнэлгээнүүд', icon: Star },
    { id: 'messages', path: '/messages', label: 'Зурвасууд', icon: MessageSquare },
  ],
  relationship_manager: [
    { id: 'dashboard', path: '/dashboard', label: 'Хяналтын самбар', icon: LayoutDashboard },
    { id: 'orders', path: '/orders', label: 'Захиалга', icon: ClipboardList },
    { id: 'applications', path: '/applications', label: 'Ирсэн анкет', icon: FileText },
    { id: 'ratings', path: '/ratings', label: 'Үнэлгээнүүд', icon: Star },
    { id: 'users', path: '/users', label: 'Хэрэглэгчид', icon: Users },
    { id: 'messages', path: '/messages', label: 'Зурвасууд', icon: MessageSquare },
    assignmentMenuItem,
  ],
};
