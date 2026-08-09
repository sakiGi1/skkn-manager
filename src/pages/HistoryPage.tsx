import React, { useEffect, useState, useCallback } from 'react';
import { History, RefreshCw, Loader2, AlertTriangle, User } from 'lucide-react';
import { dashboardApi } from '@/services/api';
import type { DashboardData } from '@/types';
import { formatDateTime } from '@/lib/utils';
import { LoadingSpinner } from '@/components/ui/Loading';

export function HistoryPage() {
  const [history, setHistory] = useState<DashboardData['recentHistory']>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dashboardApi.getData();
      setHistory(data.recentHistory ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải lịch sử');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <History size={22} className="text-primary-400" />
            Lịch sử hoạt động
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">10 hoạt động gần nhất trong hệ thống</p>
        </div>
        <button
          onClick={() => load()}
          disabled={loading}
          className="btn-secondary btn-sm"
          id="history-refresh"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          Làm mới
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <LoadingSpinner size="lg" text="Đang tải lịch sử..." />
        </div>
      ) : error ? (
        <div className="card border-red-900/50 text-center py-10">
          <AlertTriangle size={36} className="text-red-400 mx-auto mb-2" />
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      ) : history.length === 0 ? (
        <div className="empty-state card">
          <History size={40} className="text-slate-700 mb-3" />
          <p className="text-slate-500">Chưa có lịch sử hoạt động nào</p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((h) => (
            <div key={h.id} className="card flex gap-4 py-4">
              <div className="flex-shrink-0">
                <div className="w-9 h-9 rounded-lg bg-primary-900/50 border border-primary-800/50 flex items-center justify-center">
                  <User size={16} className="text-primary-400" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-sm font-semibold text-slate-200">{h.changedBy}</span>
                  {(h as { orderCode?: string }).orderCode && (
                    <>
                      <span className="text-slate-600">·</span>
                      <code className="text-xs bg-slate-800 text-primary-300 px-2 py-0.5 rounded font-mono">
                        {(h as { orderCode?: string }).orderCode}
                      </code>
                    </>
                  )}
                  <span className="text-slate-600">·</span>
                  <span className="text-xs text-slate-500">{formatDateTime(h.createdAt)}</span>
                </div>
                <p className="text-sm text-slate-400">{h.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
