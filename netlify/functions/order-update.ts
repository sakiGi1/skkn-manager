import type { Handler } from '@netlify/functions';
import { authenticateRequest } from './_shared/auth';
import { ok, unauthorized, notFound, error, badRequest, optionsResponse } from './_shared/response';
import prisma from './_shared/db';

const VALID_STATUSES = ['Chưa nhận', 'Đang làm', 'Cần sửa', 'Hoàn thành', 'Đã xóa từ nguồn dữ liệu'];

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();

  const user = authenticateRequest(event.headers);
  if (!user) return unauthorized();

  if (event.httpMethod !== 'PATCH' && event.httpMethod !== 'PUT') {
    return error('Method Not Allowed', 405);
  }

  try {
    if (!event.body) return badRequest('Request body is required');

    const { code, status, staff, note } = JSON.parse(event.body) as {
      code?: string;
      status?: string;
      staff?: string | null;
      note?: string;
    };

    if (!code?.trim()) return badRequest('Mã đơn hàng là bắt buộc');

    const order = await prisma.order.findUnique({ where: { code } });
    if (!order) return notFound('Đơn hàng không tồn tại!');

    const changes: string[] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: Record<string, any> = {};

    // Validate and apply status change
    if (status !== undefined && status !== order.status) {
      if (!VALID_STATUSES.includes(status)) {
        return badRequest(`Trạng thái không hợp lệ: ${status}`);
      }
      changes.push(`Trạng thái: "${order.status}" → "${status}"`);
      updateData.status = status;
    }

    // Staff assignment (admin only for assigning, staff can unassign self)
    if (staff !== undefined) {
      const normalizedStaff = staff?.trim() || null;
      const currentStaff = order.staff || null;
      if (normalizedStaff !== currentStaff) {
        // Only admin can assign/reassign staff
        if (user.role !== 'admin' && normalizedStaff !== user.username) {
          return error('Chỉ admin mới có thể phân công nhân viên', 403);
        }
        const oldLabel = currentStaff ?? 'Chưa phân công';
        const newLabel = normalizedStaff ?? 'Gỡ phân công';
        changes.push(`Nhân sự: "${oldLabel}" → "${newLabel}"`);
        updateData.staff = normalizedStaff;
      }
    }

    // Note update
    if (note !== undefined) {
      const normalizedNote = note.trim();
      const currentNote = order.note ?? '';
      if (normalizedNote !== currentNote) {
        changes.push(`Ghi chú đã được cập nhật`);
        updateData.note = normalizedNote;
      }
    }

    if (changes.length === 0) {
      // Nothing changed, return current order
      return ok({
        id: order.id,
        code: order.code,
        deadline: order.deadline,
        fileUrl: order.fileUrl,
        status: order.status,
        staff: order.staff,
        note: order.note,
        isDeletedFromSource: order.isDeletedFromSource,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
      });
    }

    const updated = await prisma.order.update({
      where: { code },
      data: updateData,
    });

    // Record history
    await prisma.orderHistory.create({
      data: {
        orderId: order.id,
        changedBy: user.displayName,
        content: changes.join('. '),
      },
    });

    return ok({
      id: updated.id,
      code: updated.code,
      deadline: updated.deadline,
      fileUrl: updated.fileUrl,
      status: updated.status,
      staff: updated.staff,
      note: updated.note,
      isDeletedFromSource: updated.isDeletedFromSource,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    console.error('Order update error:', err);
    return error('Cập nhật đơn hàng thất bại. Vui lòng thử lại.');
  }
};
