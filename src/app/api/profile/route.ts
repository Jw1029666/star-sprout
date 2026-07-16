import { NextRequest, NextResponse } from 'next/server';
import { db, generateId, generateToken } from '@/lib/db';
import { profiles } from '@/lib/db/schema';
import { getUserFromRequest } from '@/lib/db/auth';
import { eq } from 'drizzle-orm';

// GET /api/profile — 获取当前档案
export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });
  return NextResponse.json({ profile: user });
}

// POST /api/profile — 创建或更新档案
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { nickname, city, district, childAgeRange, childDiagnosis, bio, contactPreference, token } = body;

    if (!nickname || !city) {
      return NextResponse.json({ error: '昵称和城市为必填' }, { status: 400 });
    }

    // 如果有 token，更新；否则创建
    if (token) {
      const existing = await db.select().from(profiles).where(eq(profiles.token, token)).limit(1);
      if (existing.length > 0) {
        await db.update(profiles).set({
          nickname, city, district: district || '',
          childAgeRange: childAgeRange || '', childDiagnosis: childDiagnosis || '',
          bio: bio || '', contactPreference: contactPreference || '',
        }).where(eq(profiles.token, token));
        const updated = await db.select().from(profiles).where(eq(profiles.token, token)).limit(1);
        return NextResponse.json({ profile: updated[0] });
      }
    }

    // 新建
    const newToken = generateToken();
    const id = generateId();
    await db.insert(profiles).values({
      id, nickname, city, district: district || '',
      childAgeRange: childAgeRange || '', childDiagnosis: childDiagnosis || '',
      bio: bio || '', contactPreference: contactPreference || '',
      token: newToken, createdAt: new Date().toISOString(),
    });

    const created = await db.select().from(profiles).where(eq(profiles.id, id)).limit(1);
    return NextResponse.json({ profile: created[0] }, { status: 201 });
  } catch (e) {
    console.error('POST /api/profile error:', e);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
