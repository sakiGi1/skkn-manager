import axios from 'axios';
import type {
  ApiResponse,
  LoginResponse,
  Order,
  OrderDetail,
  OrderFilters,
  PaginatedResponse,
  DashboardData,
  StaffMember,
  SyncLog,
  OrderImage,
  OrderHistory,
} from '@/types';

// =============================================
// Axios Instance
// =============================================

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('skkn_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally → redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('skkn_token');
      localStorage.removeItem('skkn_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// =============================================
// Helper
// =============================================

function extractData<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) {
    throw new Error(response.data.message ?? 'Có lỗi xảy ra');
  }
  return response.data.data as T;
}

// =============================================
// Auth APIs
// =============================================

export const authApi = {
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const res = await api.post<ApiResponse<LoginResponse>>('/auth-login', { username, password });
    return extractData(res);
  },

  me: async (): Promise<LoginResponse['user']> => {
    const res = await api.get<ApiResponse<LoginResponse['user']>>('/auth-me');
    return extractData(res);
  },
};

// =============================================
// Orders APIs
// =============================================

export const ordersApi = {
  list: async (filters: OrderFilters = {}): Promise<PaginatedResponse<Order>> => {
    const res = await api.get<ApiResponse<PaginatedResponse<Order>>>('/orders', { params: filters });
    return extractData(res);
  },

  detail: async (code: string): Promise<OrderDetail> => {
    const res = await api.get<ApiResponse<OrderDetail>>('/order-detail', { params: { code } });
    return extractData(res);
  },

  update: async (
    code: string,
    payload: { status?: string; staff?: string | null; note?: string }
  ): Promise<Order> => {
    const res = await api.patch<ApiResponse<Order>>('/order-update', { code, ...payload });
    return extractData(res);
  },

  history: async (code: string): Promise<OrderHistory[]> => {
    const res = await api.get<ApiResponse<OrderHistory[]>>('/order-history', { params: { code } });
    return extractData(res);
  },

  uploadImages: async (code: string, files: File[]): Promise<OrderImage[]> => {
    const formData = new FormData();
    formData.append('code', code);
    files.forEach((f) => formData.append('images', f));
    const res = await api.post<ApiResponse<OrderImage[]>>('/order-images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return extractData(res);
  },

  deleteImage: async (imageId: number): Promise<void> => {
    const res = await api.delete<ApiResponse>('/order-images', { params: { id: imageId } });
    extractData(res);
  },
};

// =============================================
// Dashboard API
// =============================================

export const dashboardApi = {
  getData: async (): Promise<DashboardData> => {
    const res = await api.get<ApiResponse<DashboardData>>('/dashboard');
    return extractData(res);
  },
};

// =============================================
// Sync API
// =============================================

export const syncApi = {
  trigger: async (): Promise<{ message: string; logs: SyncLog }> => {
    const res = await api.post<ApiResponse<{ message: string; logs: SyncLog }>>('/sync-sheet');
    return extractData(res);
  },

  getLogs: async (): Promise<SyncLog[]> => {
    const res = await api.get<ApiResponse<SyncLog[]>>('/sync-sheet');
    return extractData(res);
  },
};

// =============================================
// Users / Staff API
// =============================================

export const usersApi = {
  list: async (): Promise<StaffMember[]> => {
    const res = await api.get<ApiResponse<StaffMember[]>>('/users');
    return extractData(res);
  },
};

export default api;
