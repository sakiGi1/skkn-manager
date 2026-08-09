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
    const order = await prisma.order.findUnique({ where: { code } });
    if (!order) return notFound('Đơn hàng không tồn tại!');

    const history = await prisma.orderHistory.findMany({
      where: { orderId: order.id },
      orderBy: { createdAt: 'desc' },
    });

    return ok(history.map((h) => ({
      id: h.id,
      orderId: h.orderId,
      changedBy: h.changedBy,
      content: h.content,
      createdAt: h.createdAt.toISOString(),
    })));
  } catch (err) {
    console.error('Order history error:', err);
    return error('Không thể tải lịch sử đơn hàng.');
  }
};
