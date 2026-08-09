import type { OrderStatus } from '@/types';

// =============================================
// Date Utilities
// =============================================

/**
 * Format a date string (YYYY-MM-DD) to Vietnamese locale
 * Example: "2026-08-15" → "15/08/2026"
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  try {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

/**
 * Format a datetime ISO string to Vietnamese locale
 * Example: "2026-08-08T15:30:00Z" → "08/08/2026 22:30"
 */
export function formatDateTime(isoStr: string): string {
  if (!isoStr) return '—';
  try {
    const d = new Date(isoStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${mins}`;
  } catch {
    return isoStr;
  }
}

/**
 * Get number of days from today until deadline
 * Negative = overdue
 */
export function getDaysUntilDeadline(deadlineStr: string): number {
  if (!deadlineStr) return Infinity;
  try {
    const deadline = new Date(deadlineStr);
    deadline.setHours(23, 59, 59, 999); // End of day
    const now = new Date();
    const diff = deadline.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  } catch {
    return Infinity;
  }
}

/**
 * Determine deadline status label and styling
 */
export function getDeadlineInfo(deadlineStr: string, status: OrderStatus): {
  label: string;
  className: string;
  icon: 'overdue' | 'urgent' | 'warning' | 'normal' | 'done';
} {
  if (status === 'Hoàn thành') {
    return { label: formatDate(deadlineStr), className: 'text-slate-400', icon: 'done' };
  }
  if (!deadlineStr) {
    return { label: 'Chưa đặt', className: 'text-slate-400', icon: 'normal' };
  }

  const days = getDaysUntilDeadline(deadlineStr);

  if (days < 0) {
    return {
      label: `QUÁ HẠN ${Math.abs(days)} ngày`,
      className: 'text-red-400 font-bold',
      icon: 'overdue',
    };
  }
  if (days === 0) {
    return {
      label: `HÔM NAY (${formatDate(deadlineStr)})`,
      className: 'text-red-400 font-semibold',
      icon: 'urgent',
    };
  }
  if (days <= 1) {
    return {
      label: `CÒN 1 NGÀY (${formatDate(deadlineStr)})`,
      className: 'text-orange-400 font-semibold',
      icon: 'urgent',
    };
  }
  if (days <= 3) {
    return {
      label: `Còn ${days} ngày (${formatDate(deadlineStr)})`,
      className: 'text-yellow-400',
      icon: 'warning',
    };
  }
  return {
    label: formatDate(deadlineStr),
    className: 'text-slate-300',
    icon: 'normal',
  };
}

// =============================================
// Status Utilities
// =============================================

export const STATUS_CONFIG: Record<string, {
  label: string;
  badgeClass: string;
  dotClass: string;
}> = {
  'Chưa nhận': {
    label: 'Chưa nhận',
    badgeClass: 'bg-slate-700 text-slate-300 border border-slate-600',
    dotClass: 'bg-slate-400',
  },
  'Đang làm': {
    label: 'Đang làm',
    badgeClass: 'bg-blue-900/50 text-blue-300 border border-blue-800',
    dotClass: 'bg-blue-400',
  },
  'Cần sửa': {
    label: 'Cần sửa',
    badgeClass: 'bg-orange-900/50 text-orange-300 border border-orange-800',
    dotClass: 'bg-orange-400',
  },
  'Hoàn thành': {
    label: 'Hoàn thành',
    badgeClass: 'bg-green-900/50 text-green-300 border border-green-800',
    dotClass: 'bg-green-400',
  },
  'Đã xóa từ nguồn dữ liệu': {
    label: 'Đã xóa',
    badgeClass: 'bg-red-900/50 text-red-300 border border-red-800',
    dotClass: 'bg-red-400',
  },
};

export function getStatusConfig(status: string) {
  return STATUS_CONFIG[status] ?? {
    label: status,
    badgeClass: 'bg-slate-700 text-slate-300 border border-slate-600',
    dotClass: 'bg-slate-400',
  };
}

export const ALL_STATUSES: OrderStatus[] = [
  'Chưa nhận',
  'Đang làm',
  'Cần sửa',
  'Hoàn thành',
  'Đã xóa từ nguồn dữ liệu',
];

// =============================================
// String Utilities
// =============================================

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function truncate(str: string, maxLength: number): string {
  if (!str) return '';
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + '…';
}

export function getInitials(name: string): string {
  if (!name) return '?';
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// =============================================
// Number Utilities
// =============================================

export function formatNumber(n: number): string {
  return n.toLocaleString('vi-VN');
}
