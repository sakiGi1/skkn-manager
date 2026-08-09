import type { Handler } from '@netlify/functions';
import * as bcrypt from 'bcryptjs';
import { signToken } from './_shared/auth';
import { ok, error, badRequest, optionsResponse } from './_shared/response';

// =============================================
// Users config from environment variable
// Format: JSON array of user objects
// =============================================

interface UserConfig {
  username: string;
  passwordHash: string;
  role: 'admin' | 'staff';
  displayName: string;
}

function getUsers(): UserConfig[] {
  const raw = process.env.USERS_CONFIG;
  if (!raw) {
    console.warn('USERS_CONFIG not set. No users available.');
    return [];
  }
  try {
    return JSON.parse(raw) as UserConfig[];
  } catch {
    console.error('USERS_CONFIG is invalid JSON');
    return [];
  }
}

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();
  if (event.httpMethod !== 'POST') {
    return error('Method Not Allowed', 405);
  }

  try {
    if (!event.body) return badRequest('Request body is required');

    const { username, password } = JSON.parse(event.body) as {
      username?: string;
      password?: string;
    };

    if (!username?.trim() || !password?.trim()) {
      return badRequest('Tên đăng nhập và mật khẩu là bắt buộc');
    }

    const users = getUsers();
    const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase().trim());

    if (!user) {
      return error('Sai tên đăng nhập hoặc mật khẩu!', 401);
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      return error('Sai tên đăng nhập hoặc mật khẩu!', 401);
    }

    const token = signToken({
      username: user.username,
      role: user.role,
      displayName: user.displayName,
    });

    return ok({
      token,
      user: {
        username: user.username,
        role: user.role,
        displayName: user.displayName,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return error('Có lỗi xảy ra khi đăng nhập. Vui lòng thử lại.');
  }
};
