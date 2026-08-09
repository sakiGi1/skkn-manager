import type { Handler } from '@netlify/functions';
import { authenticateRequest } from './_shared/auth';
import { ok, unauthorized, forbidden, error, optionsResponse } from './_shared/response';
import prisma from './_shared/db';
import { fetchSheetRows } from './services/google-sheet';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();

  const user = authenticateRequest(event.headers);
  if (!user) return unauthorized();

  // ============================================
  // GET - Get sync logs
  // ============================================
  if (event.httpMethod === 'GET') {
    try {
      const logs = await prisma.syncLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      return ok(logs.map((l) => ({
        id: l.id,
        status: l.status,
        message: l.message,
        rowsAdded: l.rowsAdded,
        rowsUpdated: l.rowsUpdated,
        rowsMarkedDeleted: l.rowsMarkedDeleted,
        triggeredBy: l.triggeredBy,
        createdAt: l.createdAt.toISOString(),
      })));
    } catch (err) {
      console.error('Sync logs fetch error:', err);
      return error('Không thể tải lịch sử đồng bộ.');
    }
  }

  // ============================================
  // POST - Trigger sync
  // ============================================
  if (event.httpMethod !== 'POST') return error('Method Not Allowed', 405);

  if (user.role !== 'admin') {
    return forbidden('Chỉ admin mới có thể đồng bộ Google Sheet.');
  }

  const now = new Date();
  let rowsAdded = 0;
  let rowsUpdated = 0;
  let rowsMarkedDeleted = 0;

  try {
    const sheetRows = await fetchSheetRows();

    const sheetCodes = new Set(sheetRows.map((r) => r.code));
    const existingOrders = await prisma.order.findMany();
    const ordersMap = new Map(existingOrders.map((o) => [o.code, o]));

    // Process each row from sheet
    for (const row of sheetRows) {
      if (!row.code) continue;

      if (ordersMap.has(row.code)) {
        // Existing order - only update deadline and fileUrl
        const existing = ordersMap.get(row.code)!;
        const needsUpdate =
          existing.deadline !== row.deadline ||
          existing.fileUrl !== row.fileUrl ||
          existing.isDeletedFromSource;

        if (needsUpdate) {
          const changes: string[] = [];
          if (existing.deadline !== row.deadline) {
            changes.push(`Deadline: "${existing.deadline || 'Trống'}" → "${row.deadline || 'Trống'}"`);
          }
          if (existing.fileUrl !== row.fileUrl) {
            changes.push(`Link Drive đã được cập nhật`);
          }

          let historyContent = '';
          if (existing.isDeletedFromSource) {
            historyContent = `Đơn hàng xuất hiện lại trên Google Sheet. `;
          }
          if (changes.length > 0) {
            historyContent += `Cập nhật từ Google Sheet: ${changes.join(', ')}`;
          }

          await prisma.order.update({
            where: { code: row.code },
            data: {
              deadline: row.deadline,
              fileUrl: row.fileUrl,
              isDeletedFromSource: false,
              // Restore status if it was marked deleted
              ...(existing.isDeletedFromSource ? { status: 'Chưa nhận' } : {}),
            },
          });

          if (historyContent) {
            await prisma.orderHistory.create({
              data: {
                orderId: existing.id,
                changedBy: 'System',
                content: historyContent,
              },
            });
          }

          rowsUpdated++;
        }
      } else {
        // New order
        const newOrder = await prisma.order.create({
          data: {
            code: row.code,
            deadline: row.deadline,
            fileUrl: row.fileUrl,
            status: 'Chưa nhận',
            isDeletedFromSource: false,
          },
        });

        await prisma.orderHistory.create({
          data: {
            orderId: newOrder.id,
            changedBy: 'System',
            content: 'Tạo mới đơn hàng tự động từ Google Sheet',
          },
        });

        rowsAdded++;
      }
    }

    // Mark orders not in sheet as deleted
    for (const [code, existing] of ordersMap.entries()) {
      if (!sheetCodes.has(code) && !existing.isDeletedFromSource) {
        await prisma.order.update({
          where: { code },
          data: {
            isDeletedFromSource: true,
            status: 'Đã xóa từ nguồn dữ liệu',
          },
        });

        await prisma.orderHistory.create({
          data: {
            orderId: existing.id,
            changedBy: 'System',
            content: 'Đơn hàng bị xóa khỏi Google Sheet. Trạng thái cập nhật: "Đã xóa từ nguồn dữ liệu".',
          },
        });

        rowsMarkedDeleted++;
      }
    }

    // Save sync log
    const syncLog = await prisma.syncLog.create({
      data: {
        status: 'success',
        message: `Đồng bộ thành công. Thêm mới: ${rowsAdded}, Cập nhật: ${rowsUpdated}, Đánh dấu xóa: ${rowsMarkedDeleted}.`,
        rowsAdded,
        rowsUpdated,
        rowsMarkedDeleted,
        triggeredBy: user.displayName,
      },
    });

    return ok({
      message: `Đồng bộ thành công lúc ${now.toLocaleString('vi-VN')}`,
      log: {
        id: syncLog.id,
        status: syncLog.status,
        message: syncLog.message,
        rowsAdded: syncLog.rowsAdded,
        rowsUpdated: syncLog.rowsUpdated,
        rowsMarkedDeleted: syncLog.rowsMarkedDeleted,
        triggeredBy: syncLog.triggeredBy,
        createdAt: syncLog.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('Sync error:', err);
    const errMessage = err instanceof Error ? err.message : 'Lỗi không xác định';

    // Save failure log
    try {
      await prisma.syncLog.create({
        data: {
          status: 'error',
          message: `Đồng bộ thất bại: ${errMessage}`,
          rowsAdded: 0,
          rowsUpdated: 0,
          rowsMarkedDeleted: 0,
          triggeredBy: user.displayName,
        },
      });
    } catch (logErr) {
      console.error('Failed to save sync log:', logErr);
    }

    return error(`Đồng bộ Google Sheet thất bại: ${errMessage}`);
  }
};
