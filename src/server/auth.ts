import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import {
  getManagerAuthRow,
  getOrCreateSessionSecret,
  saveManagerPasswordHash,
} from './db.ts';

export const MIN_MANAGER_PASSWORD_LENGTH = 8;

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
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function getManagerAuthStatus(): Promise<{
  configured: boolean;
  usingEnvOverride: boolean;
}> {
  const envPass = process.env.MANAGER_PASSWORD?.trim();
  if (envPass && envPass.length >= MIN_MANAGER_PASSWORD_LENGTH) {
    return { configured: true, usingEnvOverride: true };
  }
  const row = await getManagerAuthRow();
  return {
    configured: Boolean(row && row.password_hash),
    usingEnvOverride: false,
  };
}

export async function verifyManagerCredentials(password: string): Promise<boolean> {
  if (typeof password !== 'string' || password.length < MIN_MANAGER_PASSWORD_LENGTH) {
    return false;
  }
  const envPass = process.env.MANAGER_PASSWORD?.trim();
  if (envPass && envPass.length >= MIN_MANAGER_PASSWORD_LENGTH) {
    return timingSafeEqualString(password, envPass);
  }
  const row = await getManagerAuthRow();
  if (!row || !row.password_hash) return false;
  return verifyPasswordScrypt(password, row.password_hash);
}

export async function registerInitialManagerPassword(
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const status = await getManagerAuthStatus();
  if (status.configured || status.usingEnvOverride) {
    return {
      ok: false,
      error: 'A senha do gestor já está cadastrada. Faça login para acessar.',
    };
  }
  if (password.length < MIN_MANAGER_PASSWORD_LENGTH || password.length > 128) {
    return {
      ok: false,
      error: `A senha deve ter entre ${MIN_MANAGER_PASSWORD_LENGTH} e 128 caracteres.`,
    };
  }
  await saveManagerPasswordHash(hashPasswordScrypt(password));
  return { ok: true };
}

export async function updateManagerPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const status = await getManagerAuthStatus();
  if (status.usingEnvOverride) {
    return {
      ok: false,
      error:
        'A senha está definida pela variável de ambiente MANAGER_PASSWORD no servidor. Altere-a no painel de variáveis de ambiente.',
    };
  }
  if (!(await verifyManagerCredentials(currentPassword))) {
    return { ok: false, error: 'Senha atual incorreta.' };
  }
  if (newPassword.length < MIN_MANAGER_PASSWORD_LENGTH || newPassword.length > 128) {
    return {
      ok: false,
      error: `A nova senha deve ter entre ${MIN_MANAGER_PASSWORD_LENGTH} e 128 caracteres.`,
    };
  }
  await saveManagerPasswordHash(hashPasswordScrypt(newPassword));
  return { ok: true };
}

export async function issueManagerToken(): Promise<string> {
  const secret = await getOrCreateSessionSecret();
  const exp = Date.now() + 8 * 60 * 60 * 1000; // 8 hours
  const payload = Buffer.from(JSON.stringify({ role: 'manager', exp }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export async function verifyManagerToken(token: string): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const secret = await getOrCreateSessionSecret();
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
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
  verifyManagerToken(token)
    .then((valid) => {
      if (!valid) {
        res.status(401).json({ error: 'Sessão expirada ou inválida. Entre novamente como gestor.' });
        return;
      }
      next();
    })
    .catch(() => {
      res.status(401).json({ error: 'Falha ao validar sessão do gestor.' });
    });
}
