// ===== 简易 Token 鉴权 =====

import { NextRequest } from 'next/server';
import { db } from './index';
import { profiles } from './schema';
import { eq } from 'drizzle-orm';

export async function getUserFromRequest(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);

  try {
    const result = await db.select().from(profiles).where(eq(profiles.token, token)).limit(1);
    return result[0] || null;
  } catch {
    return null;
  }
}
