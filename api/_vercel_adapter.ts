import type { IncomingMessage, ServerResponse } from 'http';
import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';

function getRawBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', (err) => reject(err));
  });
}

export function handleVercel(netlifyHandler: Handler) {
  return async (req: IncomingMessage & { body?: any; query?: any }, res: ServerResponse) => {
    let body: string | null = null;
    let isBase64Encoded = false;

    // Normalizing request method
    const httpMethod = req.method || 'GET';

    // Parse body for write methods
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(httpMethod)) {
      const contentType = req.headers['content-type'] ?? '';
      const isMultipart = contentType.includes('multipart/form-data');

      if (isMultipart) {
        // Read raw body stream
        const rawBody = await getRawBody(req);
        body = rawBody.toString('base64');
        isBase64Encoded = true;
      } else if (req.body !== undefined && req.body !== null) {
        body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      } else if (req.readable) {
        // Fallback: Read raw body stream only if the stream is still readable
        const contentLength = parseInt(req.headers['content-length'] ?? '0', 10);
        if (contentLength > 0) {
          const rawBody = await getRawBody(req);
          body = rawBody.toString('utf-8');
        } else {
          body = '';
        }
      } else {
        body = '';
      }
    }

    // Convert query parameters
    const queryStringParameters: Record<string, string | undefined> = {};
    const query = req.query || {};
    for (const key of Object.keys(query)) {
      const val = query[key];
      if (Array.isArray(val)) {
        queryStringParameters[key] = val[0];
      } else {
        queryStringParameters[key] = val;
      }
    }

    // Convert headers
    const headers: Record<string, string | undefined> = {};
    for (const key of Object.keys(req.headers)) {
      const val = req.headers[key];
      if (Array.isArray(val)) {
        headers[key] = val.join(', ');
      } else {
        headers[key] = val;
      }
    }

    const event: HandlerEvent = {
      rawUrl: req.url || '',
      rawQuery: req.url?.split('?')[1] || '',
      path: req.url?.split('?')[0] || '',
      httpMethod,
      headers,
      multiValueHeaders: {},
      queryStringParameters,
      multiValueQueryStringParameters: {},
      body,
      isBase64Encoded,
    };

    const context: HandlerContext = {} as any;

    try {
      const result = await netlifyHandler(event, context);
      if (!result) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: 'No response from handler' }));
        return;
      }

      // Set headers
      if (result.headers) {
        for (const [key, value] of Object.entries(result.headers)) {
          if (value !== undefined) {
            res.setHeader(key, String(value));
          }
        }
      }

      res.statusCode = result.statusCode || 200;

      if (result.body) {
        res.end(result.body);
      } else {
        res.end();
      }
    } catch (err) {
      console.error('Vercel adapter error:', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, message: 'Internal Server Error in Vercel adapter' }));
    }
  };
}
