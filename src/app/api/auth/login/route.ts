import { NextRequest, NextResponse } from 'next/server';
import { db, generateToken } from '@/lib/db';
import { profiles } from '@/lib/db/schema';
import { verifyPassword } from '@/lib/auth';
import { eq } from 'drizzle-orm';

// POST /api/auth/login
export async function POST(req: NextRequest) {
  try {
    const { nickname, password } = await req.json();

    if (!nickname || !password) {
      return NextResponse.json({ error: '请输入昵称和密码' }, { status: 400 });
    }

    const result = await db.select().from(profiles).where(eq(profiles.nickname, nickname)).limit(1);

    if (result.length === 0) {
      return NextResponse.json({ error: '昵称或密码不正确' }, { status: 401 });
    }

    const user = result[0];

    // 如果没有设置密码（旧用户），返回提示
    if (!user.passwordHash) {
      return NextResponse.json({ error: '该账号未设置密码，请使用旧版方式登录或联系支持' }, { status: 401 });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: '昵称或密码不正确' }, { status: 401 });
    }

    // 生成新 token 并更新
    const token = generateToken();
    await db.update(profiles).set({ token }).where(eq(profiles.id, user.id));

    return NextResponse.json({
      profile: { id: user.id, nickname: user.nickname, city: user.city, token },
      token,
    });

  } catch (e) {
    console.error('Login error:', e);
    return NextResponse.json({ error: '登录失败，请稍后重试' }, { status: 500 });
  }
}
