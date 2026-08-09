import React, { useEffect, useState } from 'react';
import { Users, Shield, User, AlertTriangle } from 'lucide-react';
import { usersApi } from '@/services/api';
import type { StaffMember } from '@/types';
import { getInitials } from '@/lib/utils';
import { LoadingSpinner } from '@/components/ui/Loading';

export function UsersPage() {
  const [users, setUsers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    usersApi.list()
      .then(setUsers)
      .catch((e) => setError(e instanceof Error ? e.message : 'Không thể tải danh sách'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Users size={22} className="text-primary-400" />
          Quản lý nhân sự
        </h1>
        <p className="text-slate-400 text-sm mt-0.5">
          Danh sách người dùng hệ thống
        </p>
      </div>

      <div className="card border-amber-900/30 bg-amber-950/20">
        <div className="flex items-start gap-2 text-amber-300">
          <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
          <p className="text-sm">
            Để thêm/sửa/xóa người dùng, hãy cập nhật biến môi trường{' '}
            <code className="text-amber-200 bg-amber-900/30 px-1.5 py-0.5 rounded text-xs">USERS_CONFIG</code>{' '}
            trong Netlify Dashboard và chạy lệnh{' '}
            <code className="text-amber-200 bg-amber-900/30 px-1.5 py-0.5 rounded text-xs">npm run generate-hashes</code>{' '}
            để tạo mật khẩu hash mới.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="md" text="Đang tải..." />
        </div>
      ) : error ? (
        <div className="card border-red-900/50 text-center py-8">
          <AlertTriangle size={36} className="text-red-400 mx-auto mb-2" />
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map((user) => (
            <div key={user.username} className="card-hover">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center text-base font-bold text-white flex-shrink-0 shadow-lg">
                  {getInitials(user.displayName)}
                </div>
                <div>
                  <p className="font-semibold text-white">{user.displayName}</p>
                  <p className="text-sm text-slate-500">@{user.username}</p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-800 flex items-center gap-2">
                {user.role === 'admin' ? (
                  <span className="badge bg-purple-900/50 text-purple-300 border border-purple-800">
                    <Shield size={10} />
                    Admin
                  </span>
                ) : (
                  <span className="badge bg-slate-700 text-slate-300 border border-slate-600">
                    <User size={10} />
                    Nhân viên
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
