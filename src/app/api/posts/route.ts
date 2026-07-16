import { NextRequest, NextResponse } from 'next/server';
import { db, generateId } from '@/lib/db';
import { posts, comments } from '@/lib/db/schema';
import { getUserFromRequest } from '@/lib/db/auth';
import { eq, desc } from 'drizzle-orm';

// GET /api/posts — 获取帖子列表
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tag = searchParams.get('tag');
    const city = searchParams.get('city');
    const limit = parseInt(searchParams.get('limit') || '50');

    let query = db.select().from(posts).orderBy(desc(posts.createdAt)).limit(limit);
    // 注意：Drizzle 动态查询在边缘环境可能受限，这里使用简单查询
    const result = await query;

    // 客户端过滤（避免复杂 SQL）
    let filtered = result;
    if (tag && tag !== '全部') filtered = filtered.filter(p => p.tag === tag);
    if (city && city !== '全部') filtered = filtered.filter(p => p.city === city);

    // 获取每个帖子的评论数
    const postsWithComments = await Promise.all(
      filtered.map(async (post) => {
        const cmts = await db.select().from(comments).where(eq(comments.postId, post.id));
        return { ...post, comments: cmts };
      })
    );

    return NextResponse.json({ posts: postsWithComments });
  } catch (e) {
    console.error('GET /api/posts error:', e);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// POST /api/posts — 发帖
export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '请先创建档案' }, { status: 401 });

  try {
    const { content, tag } = await req.json();
    if (!content || !tag) return NextResponse.json({ error: '内容和标签不能为空' }, { status: 400 });

    const id = generateId();
    await db.insert(posts).values({
      id, authorId: user.id, authorNickname: user.nickname,
      content, tag, city: user.city,
      createdAt: new Date().toISOString(),
    });

    const created = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
    return NextResponse.json({ post: { ...created[0], comments: [] } }, { status: 201 });
  } catch (e) {
    console.error('POST /api/posts error:', e);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// DELETE /api/posts?id=xxx — 删帖
export async function DELETE(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: '缺少帖子ID' }, { status: 400 });

  // 检查权限
  const post = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (post.length === 0) return NextResponse.json({ error: '帖子不存在' }, { status: 404 });
  if (post[0].authorId !== user.id) return NextResponse.json({ error: '无权删除' }, { status: 403 });

  await db.delete(comments).where(eq(comments.postId, id));
  await db.delete(posts).where(eq(posts.id, id));
  return NextResponse.json({ ok: true });
}
