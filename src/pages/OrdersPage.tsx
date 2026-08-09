import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search, Filter, ArrowUpDown, FileText, ExternalLink,
  ChevronLeft, ChevronRight, Loader2, AlertTriangle, X,
  ArrowUp, ArrowDown
} from 'lucide-react';
import { ordersApi, usersApi } from '@/services/api';
import type { Order, OrderFilters, StaffMember } from '@/types';
import { formatDate, formatDateTime, getDeadlineInfo, ALL_STATUSES } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SkeletonRows } from '@/components/ui/Loading';

const PAGE_SIZE = 20;

interface SortButtonProps {
  field: string;
  current: string;
  order: 'asc' | 'desc';
  onSort: (field: string) => void;
  children: React.ReactNode;
}

function SortButton({ field, current, order, onSort, children }: SortButtonProps) {
  return (
    <button
      onClick={() => onSort(field)}
      className="flex items-center gap-1 hover:text-slate-200 transition-colors"
    >
      {children}
      {current === field ? (
        order === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
      ) : (
        <ArrowUpDown size={12} className="opacity-40" />
      )}
    </button>
  );
}

export function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  // Filters from URL params
  const search = searchParams.get('search') ?? '';
  const status = searchParams.get('status') ?? '';
  const staff = searchParams.get('staff') ?? '';
  const sortBy = (searchParams.get('sortBy') ?? 'deadline') as OrderFilters['sortBy'];
  const sortOrder = (searchParams.get('sortOrder') ?? 'asc') as 'asc' | 'desc';
  const page = parseInt(searchParams.get('page') ?? '1', 10);

  const searchTimeout = useRef<ReturnType<typeof setTimeout>>();

  const updateParams = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v) next.set(k, v);
      else next.delete(k);
    });
    if (!('page' in updates)) next.set('page', '1');
    setSearchParams(next);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      updateParams({ sortOrder: sortOrder === 'asc' ? 'desc' : 'asc' });
    } else {
      updateParams({ sortBy: field, sortOrder: 'asc' });
    }
  };

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await ordersApi.list({
        search: search || undefined,
        status: status || undefined,
        staff: staff || undefined,
        sortBy,
        sortOrder,
        page,
        pageSize: PAGE_SIZE,
      });
      setOrders(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải danh sách đơn');
    } finally {
      setLoading(false);
    }
  }, [search, status, staff, sortBy, sortOrder, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    usersApi.list().then(setStaffList).catch(() => {});
  }, []);

  const handleSearch = (val: string) => {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      updateParams({ search: val });
    }, 400);
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
  };
  const hasFilters = !!(search || status || staff);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText size={22} className="text-primary-400" />
            Đơn hàng
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {total > 0 ? `${total} đơn hàng` : 'Danh sách đơn hàng SKKN'}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card py-3 flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            id="orders-search"
            type="text"
            defaultValue={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="input pl-9 text-sm py-2"
            placeholder="Tìm mã đơn..."
          />
        </div>

        {/* Status filter */}
        <select
          id="orders-status-filter"
          value={status}
          onChange={(e) => updateParams({ status: e.target.value })}
          className="input py-2 text-sm w-44"
        >
          <option value="">Tất cả trạng thái</option>
          {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Staff filter */}
        <select
          id="orders-staff-filter"
          value={staff}
          onChange={(e) => updateParams({ staff: e.target.value })}
          className="input py-2 text-sm w-44"
        >
          <option value="">Tất cả nhân viên</option>
          <option value="unassigned">Chưa phân công</option>
          {staffList.map((s) => (
            <option key={s.username} value={s.username}>{s.displayName}</option>
          ))}
        </select>

        {hasFilters && (
          <button onClick={clearFilters} className="btn-ghost btn-sm text-red-400 hover:text-red-300">
            <X size={14} />
            Xóa bộ lọc
          </button>
        )}
      </div>

      {/* Table */}
      {error ? (
        <div className="card border-red-900/50 text-center py-10">
          <AlertTriangle size={36} className="text-red-400 mx-auto mb-2" />
          <p className="text-red-300 text-sm mb-3">{error}</p>
          <button onClick={loadOrders} className="btn-secondary btn-sm">Thử lại</button>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>
                  <SortButton field="code" current={sortBy ?? ''} order={sortOrder} onSort={handleSort}>
                    Mã đơn
                  </SortButton>
                </th>
                <th>
                  <SortButton field="deadline" current={sortBy ?? ''} order={sortOrder} onSort={handleSort}>
                    Deadline
                  </SortButton>
                </th>
                <th>
                  <SortButton field="status" current={sortBy ?? ''} order={sortOrder} onSort={handleSort}>
                    Trạng thái
                  </SortButton>
                </th>
                <th>Người làm</th>
                <th>Link Drive</th>
                <th>
                  <SortButton field="updatedAt" current={sortBy ?? ''} order={sortOrder} onSort={handleSort}>
                    Cập nhật
                  </SortButton>
                </th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8">
                    <SkeletonRows lines={8} />
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      <FileText size={40} className="text-slate-700 mb-3" />
                      <p className="text-slate-400 font-medium">Không tìm thấy đơn hàng nào</p>
                      <p className="text-slate-600 text-sm mt-1">Thử thay đổi bộ lọc hoặc đồng bộ Google Sheet</p>
                    </div>
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const dl = getDeadlineInfo(order.deadline, order.status as never);
                  return (
                    <tr key={order.id} className="cursor-pointer">
                      <td>
                        <code className="text-xs bg-slate-800 text-primary-300 px-2 py-1 rounded font-mono">
                          {order.code}
                        </code>
                      </td>
                      <td>
                        <span className={`text-xs font-medium ${dl.className}`}>
                          {dl.label}
                        </span>
                      </td>
                      <td><StatusBadge status={order.status} /></td>
                      <td>
                        <span className="text-sm text-slate-400">
                          {order.staff ?? <span className="text-slate-600 italic">Chưa phân công</span>}
                        </span>
                      </td>
                      <td>
                        {order.fileUrl ? (
                          <a
                            href={order.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300"
                          >
                            <ExternalLink size={12} />
                            Mở Drive
                          </a>
                        ) : (
                          <span className="text-slate-600 text-xs">—</span>
                        )}
                      </td>
                      <td>
                        <span className="text-xs text-slate-500">{formatDateTime(order.updatedAt)}</span>
                      </td>
                      <td>
                        <Link
                          to={`/orders/${order.code}`}
                          id={`order-row-${order.code}`}
                          className="btn-ghost btn-sm text-primary-400 hover:text-primary-300"
                        >
                          Chi tiết
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500">
            Trang {page} / {totalPages} ({total} đơn)
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => updateParams({ page: String(page - 1) })}
              className="btn-secondary btn-sm disabled:opacity-40"
              id="pagination-prev"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => updateParams({ page: String(page + 1) })}
              className="btn-secondary btn-sm disabled:opacity-40"
              id="pagination-next"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
