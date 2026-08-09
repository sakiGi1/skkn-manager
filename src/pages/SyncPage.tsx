import React, { useEffect, useState, useCallback } from 'react';
import {
  RefreshCw, Play, CheckCircle, XCircle, Clock,
  AlertTriangle, Loader2, FileSpreadsheet, Info
} from 'lucide-react';
import { syncApi } from '@/services/api';
import type { SyncLog } from '@/types';
import { formatDateTime } from '@/lib/utils';
import { LoadingSpinner } from '@/components/ui/Loading';

interface SyncPageProps {
  showToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export function SyncPage({ showToast }: SyncPageProps) {
  const [logs, setLogs] = useState<SyncLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await syncApi.getLogs();
      setLogs(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải lịch sử đồng bộ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadLogs(); }, [loadLogs]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncApi.trigger();
      showToast(res.message, 'success');
      await loadLogs();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Đồng bộ thất bại', 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <RefreshCw size={22} className="text-primary-400" />
          Đồng bộ Google Sheet
        </h1>
        <p className="text-slate-400 text-sm mt-0.5">
          Đồng bộ dữ liệu đơn hàng từ Google Sheet vào hệ thống
        </p>
      </div>

      {/* Info card */}
      <div className="card border-blue-900/30 bg-blue-950/20">
        <div className="flex items-start gap-3 text-blue-300">
          <Info size={18} className="flex-shrink-0 mt-0.5" />
          <div className="text-sm space-y-1.5">
            <p className="font-medium text-blue-200">Nguyên tắc đồng bộ:</p>
            <ul className="space-y-1 text-blue-300/80">
              <li>✅ <strong>Mã mới</strong>: Tạo đơn hàng với trạng thái "Chưa nhận"</li>
              <li>🔄 <strong>Mã đã tồn tại</strong>: Chỉ cập nhật Deadline và Link Drive, giữ nguyên trạng thái/ghi chú/lịch sử</li>
              <li>🗑️ <strong>Mã bị xóa khỏi Sheet</strong>: Đánh dấu "Đã xóa từ nguồn dữ liệu", không xóa khỏi DB</li>
            </ul>
            <p className="mt-2 text-blue-300/60 text-xs">
              Cấu hình URL Sheet: biến môi trường{' '}
              <code className="text-blue-200 bg-blue-900/30 px-1 py-0.5 rounded">GOOGLE_SHEET_URL</code>
            </p>
          </div>
        </div>
      </div>

      {/* Sync button */}
      <div className="card flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-green-900/30 text-green-400">
            <FileSpreadsheet size={20} />
          </div>
          <div>
            <p className="font-medium text-white">Đồng bộ ngay</p>
            <p className="text-sm text-slate-400">
              {logs.length > 0
                ? `Lần cuối: ${formatDateTime(logs[0].createdAt)}`
                : 'Chưa đồng bộ lần nào'}
            </p>
          </div>
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          id="sync-now-btn"
          className="btn-primary"
        >
          {syncing ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Đang đồng bộ...
            </>
          ) : (
            <>
              <Play size={16} />
              Đồng bộ ngay
            </>
          )}
        </button>
      </div>

      {/* Sync logs */}
      <div>
        <h2 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
          <Clock size={16} className="text-slate-500" />
          Lịch sử đồng bộ (20 lần gần nhất)
        </h2>

        {loading ? (
          <div className="flex justify-center py-10">
            <LoadingSpinner size="md" text="Đang tải..." />
          </div>
        ) : error ? (
          <div className="card border-red-900/50 text-center py-8">
            <AlertTriangle size={30} className="text-red-400 mx-auto mb-2" />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state card">
            <RefreshCw size={36} className="text-slate-700 mb-2" />
            <p className="text-slate-500 text-sm">Chưa có lịch sử đồng bộ</p>
          </div>
        ) : (
          <div className="space-y-2">
            {logs.map((log) => (
              <div
                key={log.id}
                className={`card py-3 border ${
                  log.status === 'success'
                    ? 'border-green-900/50'
                    : 'border-red-900/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  {log.status === 'success' ? (
                    <CheckCircle size={18} className="text-green-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
                      <span className={`text-sm font-medium ${log.status === 'success' ? 'text-green-300' : 'text-red-300'}`}>
                        {log.status === 'success' ? 'Đồng bộ thành công' : 'Đồng bộ thất bại'}
                      </span>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{formatDateTime(log.createdAt)}</span>
                        <span>·</span>
                        <span>bởi {log.triggeredBy}</span>
                      </div>
                    </div>
                    <p className="text-sm text-slate-400">{log.message}</p>
                    {log.status === 'success' && (
                      <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-500">
                        <span className="text-green-400">+{log.rowsAdded} thêm mới</span>
                        <span className="text-blue-400">~{log.rowsUpdated} cập nhật</span>
                        <span className="text-orange-400">×{log.rowsMarkedDeleted} đánh dấu xóa</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
