import type { Handler } from '@netlify/functions';
import { authenticateRequest } from './_shared/auth';
import { ok, unauthorized, forbidden, error, optionsResponse } from './_shared/response';

interface UserConfig {
  username: string;
  passwordHash: string;
  role: 'admin' | 'staff';
  displayName: string;
}

function getUsers(): UserConfig[] {
  const raw = process.env.USERS_CONFIG;
  if (!raw) return [];
  try {
    return JSON.parse(raw) as UserConfig[];
  } catch {
    return [];
  }
}

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();

  const user = authenticateRequest(event.headers);
  if (!user) return unauthorized();

  // All authenticated users can get staff list (needed for assignment dropdowns)
  if (event.httpMethod === 'GET') {
    try {
      const users = getUsers();
      const staffList = users.map((u) => ({
        username: u.username,
        role: u.role,
        displayName: u.displayName,
      }));
      return ok(staffList);
    } catch (err) {
      console.error('Users fetch error:', err);
      return error('Không thể tải danh sách người dùng.');
    }
  }

  // Only admin can do other operations
  if (user.role !== 'admin') {
    return forbidden('Chỉ admin mới có quyền quản lý người dùng.');
  }

  return error('Method Not Allowed', 405);
};
