import type { Handler } from '@netlify/functions';
import { authenticateRequest } from './_shared/auth';
import { ok, unauthorized, error, optionsResponse } from './_shared/response';
import prisma from './_shared/db';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();

  const user = authenticateRequest(event.headers);
  if (!user) return unauthorized();

  try {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const tomorrowStr = new Date(now.getTime() + 86400000).toISOString().split('T')[0];
    const in3DaysStr = new Date(now.getTime() + 3 * 86400000).toISOString().split('T')[0];

    // Run all queries in parallel
    const [
      total,
      chuaNhan,
      dangLam,
      canSua,
      hoanThanh,
      quaHan,
      sapHanHom,
      sapHan3Ngay,
      allOrders,
      recentHistory,
      syncLogs,
    ] = await Promise.all([
      // Total (excluding permanently deleted)
      prisma.order.count({ where: { isDeletedFromSource: false } }),
      prisma.order.count({ where: { status: 'Chưa nhận' } }),
      prisma.order.count({ where: { status: 'Đang làm' } }),
      prisma.order.count({ where: { status: 'Cần sửa' } }),
      prisma.order.count({ where: { status: 'Hoàn thành' } }),
      // Overdue: deadline < today AND not completed AND not deleted
      prisma.order.count({
        where: {
          deadline: { not: '', lt: todayStr },
          status: { notIn: ['Hoàn thành', 'Đã xóa từ nguồn dữ liệu'] },
          isDeletedFromSource: false,
        },
      }),
      // Due today or tomorrow
      prisma.order.count({
        where: {
          deadline: { gte: todayStr, lte: tomorrowStr },
          status: { notIn: ['Hoàn thành', 'Đã xóa từ nguồn dữ liệu'] },
        },
      }),
      // Due within 3 days
      prisma.order.count({
        where: {
          deadline: { gte: todayStr, lte: in3DaysStr },
          status: { notIn: ['Hoàn thành', 'Đã xóa từ nguồn dữ liệu'] },
        },
      }),
      // All orders for staff workload calc (only active)
      prisma.order.findMany({
        where: { isDeletedFromSource: false },
        select: { staff: true, status: true },
      }),
      // Recent history
      prisma.orderHistory.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { order: { select: { code: true } } },
      }),
      // Recent sync logs
      prisma.syncLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    // Staff workload aggregation
    const staffMap = new Map<string, {
      username: string;
      displayName: string;
      total: number;
      chuaNhan: number;
      dangLam: number;
      canSua: number;
      hoanThanh: number;
    }>();

    for (const order of allOrders) {
      if (!order.staff) continue;
      if (!staffMap.has(order.staff)) {
        staffMap.set(order.staff, {
          username: order.staff,
          displayName: order.staff,
          total: 0, chuaNhan: 0, dangLam: 0, canSua: 0, hoanThanh: 0,
        });
      }
      const s = staffMap.get(order.staff)!;
      s.total++;
      if (order.status === 'Chưa nhận') s.chuaNhan++;
      else if (order.status === 'Đang làm') s.dangLam++;
      else if (order.status === 'Cần sửa') s.canSua++;
      else if (order.status === 'Hoàn thành') s.hoanThanh++;
    }

    // Upcoming deadlines (next 7 days, not completed)
    const in7DaysStr = new Date(now.getTime() + 7 * 86400000).toISOString().split('T')[0];
    const upcomingOrders = await prisma.order.findMany({
      where: {
        deadline: { gte: todayStr, lte: in7DaysStr },
        status: { notIn: ['Hoàn thành', 'Đã xóa từ nguồn dữ liệu'] },
      },
      orderBy: { deadline: 'asc' },
      take: 10,
    });

    return ok({
      stats: {
        total,
        chuaNhan,
        dangLam,
        canSua,
        hoanThanh,
        quaHan,
        sapHanHom,
        sapHan3Ngay,
      },
      staffWorkload: Array.from(staffMap.values()),
      upcomingDeadlines: upcomingOrders.map((o) => {
        const deadline = new Date(o.deadline);
        deadline.setHours(23, 59, 59, 999);
        const daysLeft = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return {
          code: o.code,
          deadline: o.deadline,
          status: o.status,
          staff: o.staff,
          daysLeft,
        };
      }),
      recentHistory: recentHistory.map((h) => ({
        id: h.id,
        orderId: h.orderId,
        orderCode: h.order.code,
        changedBy: h.changedBy,
        content: h.content,
        createdAt: h.createdAt.toISOString(),
      })),
      syncLogs: syncLogs.map((l) => ({
        id: l.id,
        status: l.status,
        message: l.message,
        rowsAdded: l.rowsAdded,
        rowsUpdated: l.rowsUpdated,
        rowsMarkedDeleted: l.rowsMarkedDeleted,
        triggeredBy: l.triggeredBy,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return error('Không thể tải dữ liệu dashboard. Vui lòng thử lại.');
  }
};
