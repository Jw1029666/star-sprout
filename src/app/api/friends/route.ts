import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { profiles, friends, friendRequests } from '@/lib/db/schema';
import { getUserFromRequest } from '@/lib/db/auth';
import { eq, and, or } from 'drizzle-orm';

// GET /api/friends — 好友列表
// GET /api/friends?type=requests — 好友请求
export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    if (searchParams.get('type') === 'requests') {
      const received = await db.select().from(friendRequests).where(
        and(eq(friendRequests.toId, user.id), eq(friendRequests.status, 'pending'))
      );
      const sent = await db.select().from(friendRequests).where(
        and(eq(friendRequests.fromId, user.id), eq(friendRequests.status, 'pending'))
      );
      return NextResponse.json({ received, sent });
    }

    const result = await db.select().from(friends).where(eq(friends.userId, user.id));
    const friendIds = result.map(r => r.friendId);

    const friendProfiles: typeof profiles.$inferSelect[] = [];
    for (const fid of friendIds) {
      const p = await db.select().from(profiles).where(eq(profiles.id, fid)).limit(1);
      if (p.length > 0) friendProfiles.push(p[0]);
    }

    return NextResponse.json({ friends: friendProfiles });
  } catch (e) {
    console.error('GET /api/friends error:', e);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// DELETE /api/friends?id=xxx — 删除好友
export async function DELETE(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const friendId = searchParams.get('id');
  if (!friendId) return NextResponse.json({ error: '缺少好友ID' }, { status: 400 });

  await db.delete(friends).where(
    and(eq(friends.userId, user.id), eq(friends.friendId, friendId))
  );
  await db.delete(friends).where(
    and(eq(friends.userId, friendId), eq(friends.friendId, user.id))
  );

  return NextResponse.json({ ok: true });
}

// POST /api/friends/requests — 发送好友请求
export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

  try {
    const { toId, toNickname, message } = await req.json();
    if (!toId || !toNickname) return NextResponse.json({ error: '缺少目标用户信息' }, { status: 400 });

    // 检查是否已经是好友
    const existing = await db.select().from(friends).where(
      and(eq(friends.userId, user.id), eq(friends.friendId, toId))
    );
    if (existing.length > 0) return NextResponse.json({ error: '已经是好友' }, { status: 409 });

    // 检查是否有待处理的请求
    const pending = await db.select().from(friendRequests).where(
      and(
        eq(friendRequests.fromId, user.id),
        eq(friendRequests.toId, toId),
        eq(friendRequests.status, 'pending')
      )
    );
    if (pending.length > 0) return NextResponse.json({ error: '已发送过请求' }, { status: 409 });

    const id = generateId();
    await db.insert(friendRequests).values({
      id, fromId: user.id, fromNickname: user.nickname,
      toId, toNickname, message: message || '',
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, requestId: id }, { status: 201 });
  } catch (e) {
    console.error('POST /api/friends/requests error:', e);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// PUT /api/friends/requests — 接受/拒绝好友请求
export async function PUT(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

  try {
    const { requestId, action } = await req.json();
    if (!requestId || !action) return NextResponse.json({ error: '缺少参数' }, { status: 400 });

    const reqs = await db.select().from(friendRequests).where(eq(friendRequests.id, requestId)).limit(1);
    if (reqs.length === 0) return NextResponse.json({ error: '请求不存在' }, { status: 404 });
    const fr = reqs[0];
    if (fr.toId !== user.id) return NextResponse.json({ error: '无权操作' }, { status: 403 });

    if (action === 'accept') {
      await db.update(friendRequests).set({ status: 'accepted' }).where(eq(friendRequests.id, requestId));
      // 双向添加好友
      await db.insert(friends).values({
        userId: fr.fromId, friendId: fr.toId,
        createdAt: new Date().toISOString(),
      });
      await db.insert(friends).values({
        userId: fr.toId, friendId: fr.fromId,
        createdAt: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true, status: 'accepted' });
    }

    if (action === 'decline') {
      await db.update(friendRequests).set({ status: 'declined' }).where(eq(friendRequests.id, requestId));
      return NextResponse.json({ ok: true, status: 'declined' });
    }

    return NextResponse.json({ error: '无效操作' }, { status: 400 });
  } catch (e) {
    console.error('PUT /api/friends/requests error:', e);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
