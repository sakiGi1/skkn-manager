import type { Handler } from '@netlify/functions';
import { authenticateRequest } from './_shared/auth';
import { ok, unauthorized, notFound, error, badRequest, optionsResponse } from './_shared/response';
import prisma from './_shared/db';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();

  const user = authenticateRequest(event.headers);
  if (!user) return unauthorized();

  const code = event.queryStringParameters?.code?.trim();
  if (!code) return badRequest('Mã đơn hàng là bắt buộc');

  try {
    const order = await prisma.order.findUnique({
      where: { code },
      include: {
        images: { orderBy: { uploadedAt: 'desc' } },
        history: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!order) return notFound('Đơn hàng không tồn tại!');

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
      images: order.images.map((img) => ({
        id: img.id,
        orderId: img.orderId,
        fileUrl: img.fileUrl,
        originalName: img.originalName,
        uploadedAt: img.uploadedAt.toISOString(),
        uploadedBy: img.uploadedBy,
      })),
      history: order.history.map((h) => ({
        id: h.id,
        orderId: h.orderId,
        changedBy: h.changedBy,
        content: h.content,
        createdAt: h.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error('Order detail error:', err);
    return error('Không thể tải chi tiết đơn hàng. Vui lòng thử lại.');
  }
};
