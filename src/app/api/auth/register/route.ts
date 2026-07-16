import { NextRequest, NextResponse } from 'next/server';
import { db, generateId, generateToken } from '@/lib/db';
import { profiles } from '@/lib/db/schema';
import { hashPassword } from '@/lib/auth';
import { eq } from 'drizzle-orm';

// POST /api/auth/register
export async function POST(req: NextRequest) {
  try {
    const { nickname, city, password } = await req.json();

    if (!nickname || !city || !password) {
      return NextResponse.json({ error: '昵称、城市和密码为必填项' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: '密码至少需要6个字符' }, { status: 400 });
    }
    if (nickname.length > 20) {
      return NextResponse.json({ error: '昵称不能超过20个字符' }, { status: 400 });
    }

    // 检查昵称是否已被占用
    const existing = await db.select().from(profiles).where(eq(profiles.nickname, nickname)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: '该昵称已被使用，请换一个' }, { status: 409 });
    }

    const id = generateId();
    const token = generateToken();
    const passwordHash = hashPassword(password);

    await db.insert(profiles).values({
      id, nickname, city,
      district: '', childAgeRange: '', childDiagnosis: '',
      bio: '', contactPreference: '',
      token, passwordHash,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      profile: { id, nickname, city, token },
      token,
    }, { status: 201 });

  } catch (e) {
    console.error('Register error:', e);
    return NextResponse.json({ error: '注册失败，请稍后重试' }, { status: 500 });
  }
}
