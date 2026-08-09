import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, ExternalLink, Edit3, Save, X, Upload, Trash2,
  AlertTriangle, CheckCircle, Clock, Image, History,
  ChevronDown, Loader2, ZoomIn
} from 'lucide-react';
import { ordersApi, usersApi } from '@/services/api';
import type { OrderDetail, StaffMember, User } from '@/types';
import { formatDate, formatDateTime, getDeadlineInfo, ALL_STATUSES, getInitials } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingSpinner } from '@/components/ui/Loading';

interface OrderDetailPageProps {
  currentUser: User;
  showToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export function OrderDetailPage({ currentUser, showToast }: OrderDetailPageProps) {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  // Edit state
  const [editing, setEditing] = useState(false);
  const [editStatus, setEditStatus] = useState('');
  const [editStaff, setEditStaff] = useState('');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);

  // Image upload
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'info' | 'images' | 'history'>('info');

  const loadOrder = useCallback(async () => {
    if (!code) return;
    setLoading(true);
    setError('');
    try {
      const o = await ordersApi.detail(code);
      setOrder(o);
      setEditStatus(o.status);
      setEditStaff(o.staff ?? '');
      setEditNote(o.note ?? '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tải chi tiết đơn');
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => { loadOrder(); }, [loadOrder]);
  useEffect(() => { usersApi.list().then(setStaffList).catch(() => {}); }, []);

  const handleSave = async () => {
    if (!order || !code) return;
    setSaving(true);
    try {
      await ordersApi.update(code, {
        status: editStatus,
        staff: editStaff || null,
        note: editNote,
      });
      showToast('Đã cập nhật đơn hàng thành công!', 'success');
      setEditing(false);
      await loadOrder();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Cập nhật thất bại', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImages = async (files: FileList) => {
    if (!code || files.length === 0) return;
    setUploading(true);
    try {
      const fileArray = Array.from(files);
      await ordersApi.uploadImages(code, fileArray);
      showToast(`Đã tải lên ${fileArray.length} ảnh thành công!`, 'success');
      await loadOrder();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Tải ảnh thất bại', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteImage = async (imageId: number, imageName: string) => {
    if (!confirm(`Bạn có chắc muốn xóa ảnh "${imageName}"?`)) return;
    try {
      await ordersApi.deleteImage(imageId);
      showToast('Đã xóa ảnh thành công!', 'success');
      await loadOrder();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Xóa ảnh thất bại', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <LoadingSpinner size="lg" text="Đang tải chi tiết đơn..." />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="card border-red-900/50 text-center py-12">
        <AlertTriangle size={40} className="text-red-400 mx-auto mb-3" />
        <p className="text-red-300 mb-4">{error || 'Không tìm thấy đơn hàng'}</p>
        <button onClick={() => navigate('/orders')} className="btn-secondary">
          <ArrowLeft size={16} />
          Quay lại
        </button>
      </div>
    );
  }

  const dl = getDeadlineInfo(order.deadline, order.status as never);
  const isAdmin = currentUser.role === 'admin';

  return (
    <div className="space-y-5 animate-fade-in max-w-4xl">
      {/* Back button + title */}
      <div className="flex items-center gap-3">
        <Link to="/orders" className="btn-ghost btn-sm">
          <ArrowLeft size={16} />
          Đơn hàng
        </Link>
        <span className="text-slate-700">/</span>
        <code className="text-sm bg-slate-800 text-primary-300 px-3 py-1 rounded font-mono font-medium">
          {order.code}
        </code>
        <StatusBadge status={order.status} />
        {order.isDeletedFromSource && (
          <span className="badge bg-red-900/50 text-red-300 border border-red-800">
            Đã xóa khỏi Sheet
          </span>
        )}
      </div>

      {/* Main card */}
      <div className="card">
        {/* Header with actions */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold text-white">{order.code}</h2>
            <p className={`text-sm mt-0.5 font-medium ${dl.className}`}>{dl.label}</p>
          </div>
          <div className="flex items-center gap-2">
            {order.fileUrl && (
              <a href={order.fileUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm">
                <ExternalLink size={14} />
                Mở Drive
              </a>
            )}
            {!editing && (
              <button onClick={() => setEditing(true)} id="order-edit-btn" className="btn-primary btn-sm">
                <Edit3 size={14} />
                Chỉnh sửa
              </button>
            )}
          </div>
        </div>

        {/* Info grid */}
        {!editing ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <p className="label text-xs text-slate-500 mb-1">Trạng thái</p>
              <StatusBadge status={order.status} />
            </div>
            <div>
              <p className="label text-xs text-slate-500 mb-1">Người phụ trách</p>
              {order.staff ? (
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-primary-800 flex items-center justify-center text-xs font-bold text-primary-200">
                    {getInitials(order.staff)}
                  </div>
                  <span className="text-sm text-slate-300">{order.staff}</span>
                </div>
              ) : (
                <span className="text-slate-500 italic text-sm">Chưa phân công</span>
              )}
            </div>
            <div>
              <p className="label text-xs text-slate-500 mb-1">Deadline</p>
              <p className={`text-sm font-medium ${dl.className}`}>{formatDate(order.deadline) || '—'}</p>
            </div>
            <div>
              <p className="label text-xs text-slate-500 mb-1">Cập nhật lần cuối</p>
              <p className="text-sm text-slate-400">{formatDateTime(order.updatedAt)}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="label text-xs text-slate-500 mb-1">Ghi chú</p>
              {order.note ? (
                <p className="text-sm text-slate-300 bg-slate-800/50 rounded-lg p-3 whitespace-pre-wrap">
                  {order.note}
                </p>
              ) : (
                <span className="text-slate-600 italic text-sm">Chưa có ghi chú</span>
              )}
            </div>
          </div>
        ) : (
          /* Edit form */
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Trạng thái</label>
                <select
                  id="edit-status"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="input"
                >
                  {ALL_STATUSES.filter(s => s !== 'Đã xóa từ nguồn dữ liệu').map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              {isAdmin && (
                <div>
                  <label className="label">Người phụ trách</label>
                  <select
                    id="edit-staff"
                    value={editStaff}
                    onChange={(e) => setEditStaff(e.target.value)}
                    className="input"
                  >
                    <option value="">-- Chưa phân công --</option>
                    {staffList.map((s) => (
                      <option key={s.username} value={s.username}>{s.displayName}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div>
              <label className="label">Ghi chú</label>
              <textarea
                id="edit-note"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="input resize-none"
                rows={4}
                placeholder="Nhập ghi chú..."
              />
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleSave} disabled={saving} id="order-save-btn" className="btn-primary">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Lưu thay đổi
              </button>
              <button onClick={() => setEditing(false)} className="btn-secondary" disabled={saving}>
                <X size={16} />
                Hủy
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-800">
        <div className="flex gap-1">
          {[
            { id: 'info' as const, label: 'Thông tin', icon: <CheckCircle size={14} /> },
            { id: 'images' as const, label: `Ảnh góp ý (${order.images.length})`, icon: <Image size={14} /> },
            { id: 'history' as const, label: `Lịch sử (${order.history.length})`, icon: <History size={14} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-400'
                  : 'border-transparent text-slate-400 hover:text-slate-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === 'images' && (
        <div className="space-y-4 animate-fade-in">
          {/* Upload button */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              id="upload-images-btn"
              className="btn-primary"
            >
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {uploading ? 'Đang tải lên...' : 'Tải ảnh lên'}
            </button>
            <span className="text-xs text-slate-500">Tối đa 10MB/file, định dạng JPG, PNG, WEBP</span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            id="image-file-input"
            multiple
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="hidden"
            onChange={(e) => e.target.files && handleUploadImages(e.target.files)}
          />

          {/* Image grid */}
          {order.images.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {order.images.map((img) => (
                <div key={img.id} className="group relative rounded-xl overflow-hidden border border-slate-800 bg-slate-900 aspect-square">
                  <img
                    src={img.fileUrl}
                    alt={img.originalName}
                    className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                    <button
                      onClick={() => setPreviewImage(img.fileUrl)}
                      id={`preview-img-${img.id}`}
                      className="btn-secondary btn-sm p-2"
                    >
                      <ZoomIn size={16} />
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteImage(img.id, img.originalName)}
                        id={`delete-img-${img.id}`}
                        className="btn-danger btn-sm p-2"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 translate-y-full group-hover:translate-y-0 transition-transform">
                    <p className="text-xs text-white truncate">{img.originalName}</p>
                    <p className="text-xs text-slate-400">{img.uploadedBy} · {formatDate(img.uploadedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state card">
              <Image size={36} className="text-slate-700 mb-2" />
              <p className="text-slate-500 text-sm">Chưa có ảnh góp ý nào</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-3 animate-fade-in">
          {order.history.length > 0 ? (
            <div className="relative">
              <div className="absolute left-4 top-0 bottom-0 w-px bg-slate-800" />
              <div className="space-y-4">
                {order.history.map((h) => (
                  <div key={h.id} className="relative flex gap-4 pl-10">
                    <div className="absolute left-3 top-3 w-2.5 h-2.5 rounded-full bg-primary-600 border-2 border-slate-950" />
                    <div className="card flex-1 py-3 px-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-slate-200">{h.changedBy}</span>
                        <span className="text-xs text-slate-500">{formatDateTime(h.createdAt)}</span>
                      </div>
                      <p className="text-sm text-slate-400 whitespace-pre-wrap">{h.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state card">
              <History size={36} className="text-slate-700 mb-2" />
              <p className="text-slate-500 text-sm">Chưa có lịch sử nào</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'info' && (
        <div className="animate-fade-in card">
          <p className="text-sm text-slate-400">
            Thông tin chi tiết đã được hiển thị ở phía trên.
            Sử dụng các tab <strong className="text-slate-300">Ảnh góp ý</strong> và{' '}
            <strong className="text-slate-300">Lịch sử</strong> để xem thêm thông tin.
          </p>
        </div>
      )}

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="modal-backdrop"
          onClick={() => setPreviewImage(null)}
          id="image-preview-modal"
        >
          <div className="relative max-w-5xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-10 right-0 text-white/70 hover:text-white"
            >
              <X size={24} />
            </button>
            <img
              src={previewImage}
              alt="Preview"
              className="w-full h-auto rounded-xl max-h-[85vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
