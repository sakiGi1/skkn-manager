/**
 * Standardized API response helpers for Netlify Functions
 */

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Content-Type': 'application/json',
};

export function ok<T>(data: T, status = 200) {
  return {
    statusCode: status,
    headers: CORS_HEADERS,
    body: JSON.stringify({ success: true, data } satisfies ApiResponse<T>),
  };
}

export function error(message: string, status = 500) {
  return {
    statusCode: status,
    headers: CORS_HEADERS,
    body: JSON.stringify({ success: false, message } satisfies ApiResponse),
  };
}

export function unauthorized(message = 'Bạn chưa đăng nhập hoặc phiên đã hết hạn.') {
  return error(message, 401);
}

export function forbidden(message = 'Bạn không có quyền thực hiện thao tác này.') {
  return error(message, 403);
}

export function notFound(message = 'Không tìm thấy dữ liệu.') {
  return error(message, 404);
}

export function badRequest(message: string) {
  return error(message, 400);
}

export function optionsResponse() {
  return {
    statusCode: 204,
    headers: CORS_HEADERS,
    body: '',
  };
}
