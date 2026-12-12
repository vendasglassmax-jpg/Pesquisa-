import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getManagerAuthRow, saveManagerPasswordHash } from './db.ts';

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : EPHEMERAL_SESSION_SECRET;
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Keep constant-time work
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getManagerAuthStatus(): {
  configured: boolean;
  usingEnvOverride: boolean;
} {
  const envPass = process.env.MANAGER_PASSWORD?.trim();
  if (envPass && envPass.length > 0) {
    return { configured: true, usingEnvOverride: true };
  }
  const row = getManagerAuthRow();
  return {
    configured: Boolean(row && row.password_hash),
    usingEnvOverride: false,
  };
}

export function verifyManagerCredentials(password: string): boolean {
  const envPass = process.env.MANAGER_PASSWORD?.trim();
  if (envPass && envPass.length > 0) {
    return timingSafeEqualString(password, envPass);
  }
  const row = getManagerAuthRow();
  if (!row || !row.password_hash) return false;
  return verifyPasswordScrypt(password, row.password_hash);
}

export function claimInitialManagerPassword(password: string): { ok: boolean; error?: string } {
  const status = getManagerAuthStatus();
  if (status.usingEnvOverride || status.configured) {
    return { ok: false, error: 'A senha do gestor já foi configurada anteriormente.' };
  }
  if (password.length < 4 || password.length > 128) {
    return { ok: false, error: 'A senha deve ter entre 4 e 128 caracteres.' };
  }
  const hashed = hashPasswordScrypt(password);
  saveManagerPasswordHash(hashed);
  return { ok: true };
}

export function updateManagerPassword(
  currentPassword: string,
  newPassword: string
): { ok: boolean; error?: string } {
  const status = getManagerAuthStatus();
  if (status.usingEnvOverride) {
    return {
      ok: false,
      error:
        'A senha está definida pela variável de ambiente MANAGER_PASSWORD no servidor. Altere-a no painel de variáveis de ambiente.',
    };
  }
  if (!verifyManagerCredentials(currentPassword)) {
    return { ok: false, error: 'Senha atual incorreta.' };
  }
  if (newPassword.length < 4 || newPassword.length > 128) {
    return { ok: false, error: 'A nova senha deve ter entre 4 e 128 caracteres.' };
  }
  saveManagerPasswordHash(hashPasswordScrypt(newPassword));
  return { ok: true };
}

export function issueManagerToken(): string {
  const exp = Date.now() + 8 * 60 * 60 * 1000; // 8 hours
  const payload = Buffer.from(JSON.stringify({ role: 'manager', exp }), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyManagerToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  if (!timingSafeEqualString(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'manager' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

export function requireManagerAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Acesso restrito ao gestor. Faça login para continuar.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!verifyManagerToken(token)) {
    res.status(401).json({ error: 'Sessão expirada ou inválida. Entre novamente como gestor.' });
    return;
  }
  next();
}
