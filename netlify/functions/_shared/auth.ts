import * as jwt from 'jsonwebtoken';

export interface JwtPayload {
  username: string;
  role: 'admin' | 'staff';
  displayName: string;
  iat?: number;
  exp?: number;
}

const JWT_SECRET = process.env.JWT_SECRET ?? 'fallback_dev_secret_change_in_production';

/**
 * Sign a JWT token
 */
export function signToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

/**
 * Verify and decode a JWT token
 * Returns null if invalid or expired
 */
export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Extract JWT token from Authorization header
 * Expected format: "Bearer <token>"
 */
export function extractToken(authHeader: string | undefined | null): string | null {
  if (!authHeader) return null;
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null;
  return parts[1];
}

/**
 * Authenticate a request from Netlify Function event headers
 * Returns user payload or null if unauthenticated
 */
export function authenticateRequest(headers: Record<string, string | undefined>): JwtPayload | null {
  const authHeader = headers['authorization'] ?? headers['Authorization'];
  const token = extractToken(authHeader);
  if (!token) return null;
  return verifyToken(token);
}
