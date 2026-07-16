// ===== 数据库客户端 =====
// 生产环境：Turso (serverless SQLite)
// 开发环境：SQLite 本地文件

import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './schema';

function getDbUrl(): { url: string; authToken?: string } {
  const url = process.env.DATABASE_URL;
  const token = process.env.DATABASE_AUTH_TOKEN;

  if (url) {
    return { url, authToken: token };
  }

  // 开发环境：使用本地 SQLite 文件
  return { url: 'file:./data.db' };
}

const { url, authToken } = getDbUrl();

export const client = createClient({ url, authToken });
export const db = drizzle(client, { schema });

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export function generateToken(): string {
  return 'tok_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 16);
}
