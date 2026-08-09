import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  History,
  Users,
  RefreshCw,
  LogOut,
  BookOpen,
  ChevronRight,
} from 'lucide-react';
import type { User } from '@/types';
import { cn, getInitials } from '@/lib/utils';

interface SidebarProps {
  user: User;
  onLogout: () => void;
  collapsed?: boolean;
}

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
  { to: '/orders', icon: <FileText size={18} />, label: 'Đơn hàng' },
  { to: '/history', icon: <History size={18} />, label: 'Lịch sử' },
  { to: '/users', icon: <Users size={18} />, label: 'Nhân sự', adminOnly: true },
  { to: '/sync', icon: <RefreshCw size={18} />, label: 'Đồng bộ Sheet', adminOnly: true },
];

export function Sidebar({ user, onLogout }: SidebarProps) {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user.role === 'admin'
  );

  return (
    <aside className="flex flex-col w-64 min-h-screen bg-slate-900 border-r border-slate-800 flex-shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center flex-shrink-0 shadow-lg">
          <BookOpen size={18} className="text-white" />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-white text-sm leading-tight">SKKN Manager</p>
          <p className="text-xs text-slate-500 truncate">Quản lý đơn hàng</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn('sidebar-link', isActive && 'active')
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User info + Logout */}
      <div className="border-t border-slate-800 p-3">
        <div className="flex items-center gap-3 px-2 py-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
            {getInitials(user.displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-200 truncate">{user.displayName}</p>
            <p className="text-xs text-slate-500 capitalize">
              {user.role === 'admin' ? '👑 Admin' : '👤 Nhân viên'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-900/20"
        >
          <LogOut size={18} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
