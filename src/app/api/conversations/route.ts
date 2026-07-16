import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { conversations, conversationParticipants, messages } from '@/lib/db/schema';
import { getUserFromRequest } from '@/lib/db/auth';
import { eq, and, desc } from 'drizzle-orm';

// GET /api/conversations — 我的对话列表
export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

  try {
    // 找到我参与的所有对话
    const parts = await db.select().from(conversationParticipants).where(
      eq(conversationParticipants.userId, user.id)
    );
    const convIds = parts.map(p => p.conversationId);

    const result: Array<{
      id: string; participants: string[]; participantNames: string[];
      lastMessage: string; lastMessageAt: string; unread: number;
    }> = [];

    for (const cid of convIds) {
      const conv = await db.select().from(conversations).where(eq(conversations.id, cid)).limit(1);
      if (conv.length === 0) continue;

      // 获取参与者
      const participants = await db.select().from(conversationParticipants).where(
        eq(conversationParticipants.conversationId, cid)
      );
      const userIds = participants.map(p => p.userId);

      // 获取最新消息
      const msgs = await db.select().from(messages).where(
        eq(messages.conversationId, cid)
      ).orderBy(desc(messages.createdAt)).limit(1);

      result.push({
        id: cid,
        participants: userIds,
        participantNames: userIds, // 客户端可以自行解析
        lastMessage: msgs.length > 0 ? msgs[0].content : '',
        lastMessageAt: (msgs.length > 0 ? msgs[0].createdAt : conv[0].createdAt) || '',
        unread: 0,
      });
    }

    return NextResponse.json({ conversations: result });
  } catch (e) {
    console.error('GET /api/conversations error:', e);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// POST /api/conversations — 创建/获取对话
export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

  try {
    const { friendId } = await req.json();
    if (!friendId) return NextResponse.json({ error: '缺少好友ID' }, { status: 400 });

    // 检查是否已有对话
    const myParts = await db.select().from(conversationParticipants).where(
      eq(conversationParticipants.userId, user.id)
    );
    for (const p of myParts) {
      const other = await db.select().from(conversationParticipants).where(
        and(
          eq(conversationParticipants.conversationId, p.conversationId),
          eq(conversationParticipants.userId, friendId)
        )
      );
      if (other.length > 0) {
        return NextResponse.json({ conversationId: p.conversationId });
      }
    }

    // 新建对话
    const cid = generateId();
    await db.insert(conversations).values({ id: cid, createdAt: new Date().toISOString() });
    await db.insert(conversationParticipants).values({ conversationId: cid, userId: user.id });
    await db.insert(conversationParticipants).values({ conversationId: cid, userId: friendId });

    return NextResponse.json({ conversationId: cid }, { status: 201 });
  } catch (e) {
    console.error('POST /api/conversations error:', e);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// GET /api/conversations/[id]/messages — 获取消息
// POST /api/conversations/[id]/messages — 发送消息
const messageHandler = {
  async GET(req: NextRequest, conversationId: string) {
    const user = await getUserFromRequest(req);
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const msgs = await db.select().from(messages).where(
      eq(messages.conversationId, conversationId)
    ).orderBy(desc(messages.createdAt));

    return NextResponse.json({ messages: msgs.reverse() });
  },

  async POST(req: NextRequest, conversationId: string) {
    const user = await getUserFromRequest(req);
    if (!user) return NextResponse.json({ error: '未登录' }, { status: 401 });

    try {
      const { content } = await req.json();
      if (!content) return NextResponse.json({ error: '消息不能为空' }, { status: 400 });

      const id = generateId();
      await db.insert(messages).values({
        id, conversationId, senderId: user.id, senderNickname: user.nickname,
        content: content.trim(),
        createdAt: new Date().toISOString(),
      });

      return NextResponse.json({ ok: true, messageId: id }, { status: 201 });
    } catch (e) {
      console.error('POST message error:', e);
      return NextResponse.json({ error: '服务器错误' }, { status: 500 });
    }
  },
};

// Route handler for /api/conversations/[id]/messages
export async function GET_conv(req: NextRequest, { params }: { params: { id: string } }) {
  return messageHandler.GET(req, params.id);
}
export async function POST_conv(req: NextRequest, { params }: { params: { id: string } }) {
  return messageHandler.POST(req, params.id);
}
