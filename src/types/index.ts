// =============================================
// Core Domain Types
// =============================================

export type OrderStatus =
  | 'Chưa nhận'
  | 'Đang làm'
  | 'Cần sửa'
  | 'Hoàn thành'
  | 'Đã xóa từ nguồn dữ liệu';

export type UserRole = 'admin' | 'staff';

export interface User {
  username: string;
  role: UserRole;
  displayName: string;
}

export interface Order {
  id: number;
  code: string;
  deadline: string;
  fileUrl: string;
  status: OrderStatus;
  staff: string | null;
  note: string;
  isDeletedFromSource: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderImage {
  id: number;
  orderId: number;
  fileUrl: string;
  originalName: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface OrderHistory {
  id: number;
  orderId: number;
  changedBy: string;
  content: string;
  createdAt: string;
}

export interface OrderDetail extends Order {
  images: OrderImage[];
  history: OrderHistory[];
}

export interface SyncLog {
  id: number;
  status: 'success' | 'error';
  message: string;
  rowsAdded: number;
  rowsUpdated: number;
  rowsMarkedDeleted: number;
  triggeredBy: string;
  createdAt: string;
}

// =============================================
// API Response Types
// =============================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// =============================================
// Dashboard Types
// =============================================

export interface DashboardStats {
  total: number;
  chuaNhan: number;
  dangLam: number;
  canSua: number;
  hoanThanh: number;
  quaHan: number;
  sapHanHom: number; // 0-1 day
  sapHan3Ngay: number; // 1-3 days
}

export interface StaffWorkload {
  username: string;
  displayName: string;
  total: number;
  chuaNhan: number;
  dangLam: number;
  canSua: number;
  hoanThanh: number;
}

export interface DeadlineOrder {
  code: string;
  deadline: string;
  status: OrderStatus;
  staff: string | null;
  daysLeft: number;
}

export interface DashboardData {
  stats: DashboardStats;
  staffWorkload: StaffWorkload[];
  upcomingDeadlines: DeadlineOrder[];
  recentHistory: OrderHistory[];
  syncLogs: SyncLog[];
}

// =============================================
// Filter / Sort Types
// =============================================

export interface OrderFilters {
  search?: string;
  status?: string;
  staff?: string;
  sortBy?: 'code' | 'deadline' | 'status' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

// =============================================
// Staff Types (simplified user for dropdowns)
// =============================================

export interface StaffMember {
  username: string;
  displayName: string;
  role: UserRole;
}
