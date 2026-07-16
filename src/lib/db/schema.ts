// ===== 星芽数据库 Schema (Drizzle ORM + Turso) =====

import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';

// ---- 用户档案 ----
export const profiles = sqliteTable('profiles', {
  id: text('id').primaryKey(),
  nickname: text('nickname').notNull(),
  city: text('city').notNull(),
  district: text('district').default(''),
  childAgeRange: text('child_age_range').default(''),
  childDiagnosis: text('child_diagnosis').default(''),
  bio: text('bio').default(''),
  contactPreference: text('contact_preference').default(''),
  token: text('token').notNull().unique(),       // 简易鉴权
  passwordHash: text('password_hash').default(''), // bcrypt 密码哈希
  createdAt: text('created_at').default(''),
});

// ---- 帖子 ----
export const posts = sqliteTable('posts', {
  id: text('id').primaryKey(),
  authorId: text('author_id').notNull().references(() => profiles.id),
  authorNickname: text('author_nickname').notNull(),
  content: text('content').notNull(),
  tag: text('tag').notNull(),                     // 求助/分享/资源/心情/问答
  city: text('city').notNull(),
  createdAt: text('created_at').default(''),
});

// ---- 评论 ----
export const comments = sqliteTable('comments', {
  id: text('id').primaryKey(),
  postId: text('post_id').notNull().references(() => posts.id),
  authorId: text('author_id').notNull().references(() => profiles.id),
  authorNickname: text('author_nickname').notNull(),
  content: text('content').notNull(),
  createdAt: text('created_at').default(''),
});

// ---- 好友请求 ----
export const friendRequests = sqliteTable('friend_requests', {
  id: text('id').primaryKey(),
  fromId: text('from_id').notNull().references(() => profiles.id),
  fromNickname: text('from_nickname').notNull(),
  toId: text('to_id').notNull().references(() => profiles.id),
  toNickname: text('to_nickname').notNull(),
  message: text('message').default(''),
  status: text('status').default('pending'),       // pending / accepted / declined
  createdAt: text('created_at').default(''),
});

// ---- 好友关系 ----
export const friends = sqliteTable('friends', {
  userId: text('user_id').notNull().references(() => profiles.id),
  friendId: text('friend_id').notNull().references(() => profiles.id),
  createdAt: text('created_at').default(''),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.friendId] }),
}));

// ---- 对话 ----
export const conversations = sqliteTable('conversations', {
  id: text('id').primaryKey(),
  createdAt: text('created_at').default(''),
});

// ---- 对话参与者 ----
export const conversationParticipants = sqliteTable('conversation_participants', {
  conversationId: text('conversation_id').notNull().references(() => conversations.id),
  userId: text('user_id').notNull().references(() => profiles.id),
}, (table) => ({
  pk: primaryKey({ columns: [table.conversationId, table.userId] }),
}));

// ---- 消息 ----
export const messages = sqliteTable('messages', {
  id: text('id').primaryKey(),
  conversationId: text('conversation_id').notNull().references(() => conversations.id),
  senderId: text('sender_id').notNull().references(() => profiles.id),
  senderNickname: text('sender_nickname').notNull(),
  content: text('content').notNull(),
  createdAt: text('created_at').default(''),
});

// ---- 观察记录（可选云端同步） ----
export const observations = sqliteTable('observations', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => profiles.id),
  content: text('content').notNull(),
  aiSummary: text('ai_summary'),
  createdAt: text('created_at').default(''),
});
