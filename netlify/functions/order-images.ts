import type { Handler } from '@netlify/functions';
import { authenticateRequest } from './_shared/auth';
import { ok, unauthorized, forbidden, notFound, error, badRequest, optionsResponse } from './_shared/response';
import prisma from './_shared/db';
import { uploadToCloudinary, deleteFromCloudinary } from './services/cloudinary';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return optionsResponse();

  const user = authenticateRequest(event.headers);
  if (!user) return unauthorized();

  // ============================================
  // POST - Upload images
  // ============================================
  if (event.httpMethod === 'POST') {
    try {
      if (!event.body) return badRequest('Request body is required');
      if (!event.isBase64Encoded) return badRequest('Expected base64 encoded body');

      const contentType = event.headers['content-type'] ?? '';
      const boundaryMatch = contentType.match(/boundary=(.+)/);
      if (!boundaryMatch) return badRequest('Invalid multipart request');

      const boundary = boundaryMatch[1];
      const bodyBuffer = Buffer.from(event.body, 'base64');
      const parts = parseMultipart(bodyBuffer, boundary);

      const orderCode = parts.find((p) => p.name === 'code')?.text?.trim();
      if (!orderCode) return badRequest('Mã đơn hàng là bắt buộc');

      const order = await prisma.order.findUnique({ where: { code: orderCode } });
      if (!order) return notFound('Đơn hàng không tồn tại!');

      const imageFiles = parts.filter((p) => p.name === 'images' && p.buffer);

      if (imageFiles.length === 0) return badRequest('Không có tệp nào được chọn!');

      // Validate files
      for (const file of imageFiles) {
        if (!ALLOWED_MIME_TYPES.includes(file.mimeType ?? '')) {
          return badRequest(`Tệp "${file.filename}" không đúng định dạng. Chỉ chấp nhận JPG, PNG, WEBP.`);
        }
        if ((file.buffer?.length ?? 0) > MAX_FILE_SIZE) {
          return badRequest(`Tệp "${file.filename}" vượt quá giới hạn 10MB.`);
        }
      }

      const uploadedImages = [];
      for (const file of imageFiles) {
        const cloudinaryUrl = await uploadToCloudinary(
          file.buffer!,
          file.filename ?? 'image',
          file.mimeType ?? 'image/jpeg'
        );

        const img = await prisma.orderImage.create({
          data: {
            orderId: order.id,
            fileUrl: cloudinaryUrl,
            originalName: file.filename ?? 'image',
            uploadedBy: user.displayName,
          },
        });

        uploadedImages.push({
          id: img.id,
          orderId: img.orderId,
          fileUrl: img.fileUrl,
          originalName: img.originalName,
          uploadedAt: img.uploadedAt.toISOString(),
          uploadedBy: img.uploadedBy,
        });
      }

      // Log history
      const fileNames = imageFiles.map((f) => f.filename).join(', ');
      await prisma.orderHistory.create({
        data: {
          orderId: order.id,
          changedBy: user.displayName,
          content: `Tải lên ${imageFiles.length} ảnh góp ý: ${fileNames}`,
        },
      });

      return ok(uploadedImages, 201);
    } catch (err) {
      console.error('Image upload error:', err);
      return error('Tải lên ảnh thất bại. Vui lòng thử lại.');
    }
  }

  // ============================================
  // DELETE - Delete image
  // ============================================
  if (event.httpMethod === 'DELETE') {
    try {
      const imageId = parseInt(event.queryStringParameters?.id ?? '', 10);
      if (isNaN(imageId)) return badRequest('ID ảnh không hợp lệ');

      const img = await prisma.orderImage.findUnique({
        where: { id: imageId },
        include: { order: true },
      });

      if (!img) return notFound('Không tìm thấy ảnh!');

      // Only admin can delete images
      if (user.role !== 'admin') {
        return forbidden('Chỉ admin mới có thể xóa ảnh.');
      }

      // Delete from Cloudinary
      try {
        await deleteFromCloudinary(img.fileUrl);
      } catch (cloudErr) {
        console.warn('Cloudinary deletion warning:', cloudErr);
      }

      await prisma.orderImage.delete({ where: { id: imageId } });

      await prisma.orderHistory.create({
        data: {
          orderId: img.orderId,
          changedBy: user.displayName,
          content: `Đã xóa ảnh góp ý: ${img.originalName}`,
        },
      });

      return ok({ message: 'Đã xóa ảnh thành công!' });
    } catch (err) {
      console.error('Image delete error:', err);
      return error('Xóa ảnh thất bại. Vui lòng thử lại.');
    }
  }

  return error('Method Not Allowed', 405);
};

// =============================================
// Multipart parser
// =============================================

interface MultipartPart {
  name: string;
  filename?: string;
  mimeType?: string;
  text?: string;
  buffer?: Buffer;
}

function parseMultipart(body: Buffer, boundary: string): MultipartPart[] {
  const parts: MultipartPart[] = [];
  const delimiter = Buffer.from(`--${boundary}`);
  const endDelimiter = Buffer.from(`--${boundary}--`);

  let start = 0;
  while (start < body.length) {
    const delimIdx = indexOf(body, delimiter, start);
    if (delimIdx === -1) break;

    const afterDelim = delimIdx + delimiter.length;
    if (body.slice(afterDelim, afterDelim + 2).toString() === '--') break;

    // Skip CRLF after boundary
    const headerStart = afterDelim + 2;
    const headerEnd = indexOf(body, Buffer.from('\r\n\r\n'), headerStart);
    if (headerEnd === -1) break;

    const headerStr = body.slice(headerStart, headerEnd).toString();
    const contentStart = headerEnd + 4;
    const nextDelim = indexOf(body, delimiter, contentStart);
    const contentEnd = nextDelim === -1 ? body.length : nextDelim - 2;

    const content = body.slice(contentStart, contentEnd);

    // Parse headers
    const nameMatch = headerStr.match(/name="([^"]+)"/);
    const filenameMatch = headerStr.match(/filename="([^"]+)"/);
    const mimeMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);

    if (nameMatch) {
      const part: MultipartPart = {
        name: nameMatch[1],
        filename: filenameMatch?.[1],
        mimeType: mimeMatch?.[1]?.trim(),
      };
      if (filenameMatch) {
        part.buffer = content;
      } else {
        part.text = content.toString();
      }
      parts.push(part);
    }

    start = nextDelim === -1 ? body.length : nextDelim;
    if (indexOf(body, endDelimiter, start) === start) break;
  }

  return parts;
}

function indexOf(haystack: Buffer, needle: Buffer, offset = 0): number {
  for (let i = offset; i <= haystack.length - needle.length; i++) {
    if (haystack.slice(i, i + needle.length).equals(needle)) return i;
  }
  return -1;
}
