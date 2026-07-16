import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { messages } from '@/lib/db/schema';
import { getUserFromRequest } from '@/lib/db/auth';
import { desc, eq } from 'drizzle-orm';

// GET /api/conversations/:id/messages
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: conversationId } = await params;
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const msgs = await db.select().from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.createdAt));

  return NextResponse.json({ messages: msgs.reverse() });
}

// POST /api/conversations/:id/messages
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: conversationId } = await params;
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

  try {
    const { content } = await req.json();
    if (!content) return NextResponse.json({ error: '消息不能为空' }, { status: 400 });

    const id = generateId();
    await db.insert(messages).values({
      id,
      conversationId,
      senderId: user.id,
      senderNickname: user.nickname,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, messageId: id }, { status: 201 });
  } catch (e) {
    console.error('POST message error:', e);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
