import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, Package, Clock, Wrench, CheckCircle2,
  AlertTriangle, TrendingUp, Users, RefreshCw, CalendarClock,
  ArrowRight, Loader2
} from 'lucide-react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import { dashboardApi } from '@/services/api';
import type { DashboardData } from '@/types';
import { formatDate, formatDateTime, formatNumber, getDeadlineInfo } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner, SkeletonBlock } from '@/components/ui/Loading';

const STATUS_COLORS = {
  'Chưa nhận': '#64748b',
  'Đang làm': '#3b82f6',
  'Cần sửa': '#f97316',
  'Hoàn thành': '#22c55e',
};

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  subLabel?: string;
  color?: string;
  href?: string;
}

function StatCard({ icon, label, value, subLabel, color = 'text-primary-400', href }: StatCardProps) {
  const content = (
    <div className="stat-card group">
      <div className="flex items-start justify-between">
        <div className={`p-2.5 rounded-xl bg-slate-800/80 ${color}`}>{icon}</div>
        {href && (
          <ArrowRight
            size={16}
            className="text-slate-600 group-hover:text-slate-400 transition-colors"
          />
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-white mt-2">{formatNumber(value)}</p>
        <p className="text-sm text-slate-400 font-medium">{label}</p>
        {subLabel && <p className="text-xs text-slate-600 mt-0.5">{subLabel}</p>}
      </div>
    </div>
  );
  if (href) {
    return <Link to={href} className="block">{content}</Link>;
  }
  return content;
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError('');
    try {
      const d = await dashboardApi.getData();
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <SkeletonBlock className="h-7 w-40 mb-2" />
            <SkeletonBlock className="h-4 w-64" />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card border-red-900/50 text-center py-12">
        <AlertTriangle size={40} className="text-red-400 mx-auto mb-3" />
        <p className="text-red-300 mb-4">{error}</p>
        <button onClick={() => load()} className="btn-secondary">Thử lại</button>
      </div>
    );
  }

  if (!data) return null;

  const { stats, staffWorkload, upcomingDeadlines, recentHistory, syncLogs } = data;

  const pieData = [
    { name: 'Chưa nhận', value: stats.chuaNhan, color: STATUS_COLORS['Chưa nhận'] },
    { name: 'Đang làm', value: stats.dangLam, color: STATUS_COLORS['Đang làm'] },
    { name: 'Cần sửa', value: stats.canSua, color: STATUS_COLORS['Cần sửa'] },
    { name: 'Hoàn thành', value: stats.hoanThanh, color: STATUS_COLORS['Hoàn thành'] },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <LayoutDashboard size={22} className="text-primary-400" />
            Dashboard
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Tổng quan hệ thống quản lý đơn hàng SKKN
          </p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          id="dashboard-refresh"
          className="btn-secondary btn-sm"
        >
          {refreshing ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          Làm mới
        </button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard
          icon={<Package size={20} />}
          label="Tổng đơn"
          value={stats.total}
          color="text-primary-400"
          href="/orders"
        />
        <StatCard
          icon={<Clock size={20} />}
          label="Chưa nhận"
          value={stats.chuaNhan}
          color="text-slate-400"
          href="/orders?status=Chưa nhận"
        />
        <StatCard
          icon={<TrendingUp size={20} />}
          label="Đang làm"
          value={stats.dangLam}
          color="text-blue-400"
          href="/orders?status=Đang làm"
        />
        <StatCard
          icon={<Wrench size={20} />}
          label="Cần sửa"
          value={stats.canSua}
          color="text-orange-400"
          href="/orders?status=Cần sửa"
        />
        <StatCard
          icon={<CheckCircle2 size={20} />}
          label="Hoàn thành"
          value={stats.hoanThanh}
          color="text-green-400"
          href="/orders?status=Hoàn thành"
        />
        <StatCard
          icon={<AlertTriangle size={20} />}
          label="Quá hạn"
          value={stats.quaHan}
          color="text-red-400"
          subLabel={stats.sapHanHom > 0 ? `+${stats.sapHanHom} sắp hết hôm nay` : undefined}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pie chart */}
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Phân bổ trạng thái</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#e2e8f0',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => [`${value} đơn`, name]}
                />
                <Legend
                  formatter={(value) => (
                    <span style={{ color: '#94a3b8', fontSize: '12px' }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-slate-500 text-sm">
              Chưa có dữ liệu
            </div>
          )}
        </div>

        {/* Staff workload bar chart */}
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <Users size={16} className="text-primary-400" />
            Khối lượng theo nhân viên
          </h3>
          {staffWorkload.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={staffWorkload} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="displayName" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: '11px' }}>{v}</span>} />
                <Bar dataKey="dangLam" name="Đang làm" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="canSua" name="Cần sửa" fill="#f97316" radius={[3, 3, 0, 0]} />
                <Bar dataKey="hoanThanh" name="Hoàn thành" fill="#22c55e" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-slate-500 text-sm">
              Chưa có dữ liệu phân công
            </div>
          )}
        </div>
      </div>

      {/* Upcoming deadlines + Recent activity row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Upcoming deadlines */}
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
            <CalendarClock size={16} className="text-orange-400" />
            Sắp đến hạn (7 ngày tới)
          </h3>
          {upcomingDeadlines.length > 0 ? (
            <div className="space-y-2">
              {upcomingDeadlines.map((order) => {
                const dl = getDeadlineInfo(order.deadline, order.status as never);
                return (
                  <Link
                    key={order.code}
                    to={`/orders/${order.code}`}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/50 hover:bg-slate-800 transition-colors group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <code className="text-xs bg-slate-700 text-primary-300 px-2 py-0.5 rounded font-mono">
                        {order.code}
                      </code>
                      <span className="text-xs text-slate-500 truncate">{order.staff ?? 'Chưa phân công'}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <StatusBadge status={order.status} showDot={false} />
                      <span className={`text-xs font-medium ${dl.className}`}>
                        {order.daysLeft !== undefined ? `${order.daysLeft} ngày` : formatDate(order.deadline)}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">Không có đơn nào sắp đến hạn</p>
          )}
        </div>

        {/* Recent activity */}
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-300 mb-3">Hoạt động gần đây</h3>
          {recentHistory.length > 0 ? (
            <div className="space-y-2.5">
              {recentHistory.map((h) => (
                <div key={h.id} className="flex gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-1.5 h-1.5 bg-primary-500 rounded-full" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-medium text-slate-300">{h.changedBy}</span>
                      <span className="text-xs text-slate-600">·</span>
                      <Link
                        to={`/orders/${(h as { orderCode?: string }).orderCode ?? ''}`}
                        className="text-xs text-primary-400 hover:text-primary-300 font-mono"
                      >
                        {(h as { orderCode?: string }).orderCode}
                      </Link>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{h.content}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{formatDateTime(h.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">Chưa có hoạt động nào</p>
          )}
        </div>
      </div>

      {/* Last sync info */}
      {syncLogs.length > 0 && (
        <div className="card border-slate-800/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <RefreshCw size={14} className="text-slate-500" />
              <span className="text-slate-500">Đồng bộ lần cuối:</span>
              <span className={`font-medium ${syncLogs[0].status === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                {formatDateTime(syncLogs[0].createdAt)}
              </span>
              <span className="text-slate-600">bởi {syncLogs[0].triggeredBy}</span>
            </div>
            <Link to="/sync" className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1">
              Xem chi tiết <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
