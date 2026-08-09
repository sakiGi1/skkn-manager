import type { Handler } from '@netlify/functions';
import { authenticateRequest } from './_shared/auth';
import { ok, unauthorized, error, optionsResponse } from './_shared/response';
import prisma from './_shared/db';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();

  const user = authenticateRequest(event.headers);
  if (!user) return unauthorized();

  try {
    const params = event.queryStringParameters ?? {};
    const search = params.search?.trim() ?? '';
    const status = params.status?.trim() ?? '';
    const staff = params.staff?.trim() ?? '';
    const sortBy = params.sortBy ?? 'deadline';
    const sortOrder = (params.sortOrder ?? 'asc') as 'asc' | 'desc';
    const page = Math.max(1, parseInt(params.page ?? '1', 10));
    const pageSize = Math.min(100, Math.max(10, parseInt(params.pageSize ?? '20', 10)));

    // Build where clause
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};

    if (search) {
      where.code = { contains: search, mode: 'insensitive' };
    }
    if (status) {
      where.status = status;
    }
    if (staff === 'unassigned') {
      where.staff = null;
    } else if (staff) {
      where.staff = staff;
    }

    // Allowed sort fields
    const allowedSortFields: Record<string, string> = {
      code: 'code',
      deadline: 'deadline',
      status: 'status',
      updatedAt: 'updatedAt',
      createdAt: 'createdAt',
    };
    const orderByField = allowedSortFields[sortBy] ?? 'deadline';

    const [total, items] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { [orderByField]: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return ok({
      items: items.map(serializeOrder),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    console.error('Orders fetch error:', err);
    return error('Không thể tải danh sách đơn hàng. Vui lòng thử lại.');
  }
};

function serializeOrder(o: {
  id: number;
  code: string;
  deadline: string;
  fileUrl: string;
  status: string;
  staff: string | null;
  note: string;
  isDeletedFromSource: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: o.id,
    code: o.code,
    deadline: o.deadline,
    fileUrl: o.fileUrl,
    status: o.status,
    staff: o.staff,
    note: o.note,
    isDeletedFromSource: o.isDeletedFromSource,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}
