// ===== 数据库客户端 =====
// Vercel 生产：Turso 云端
// 本地开发：SQLite 本地文件

import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './schema';

// Turso 云端配置（生产环境）
const TURSO_URL = 'libsql://111-jw1029.aws-ap-northeast-1.turso.io';
const TURSO_TOKEN = 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIta1lLTW9DNkVmR2k5S0xqOUZKRkVnIiwib3JnX2lkIjoxMDAwMjAyMTE5fQ.uBIxSS-Wo_UTQMsKKpMKcRVYSXT3cS88Va0QHz5cQ4ss4XL0ayU-vtLeq7G3avAmFGXyeoIxMPNEebMCnHMBCA';

function getDbConfig(): { url: string; authToken?: string } {
  // 优先使用环境变量
  const envUrl = process.env.DATABASE_URL;
  const envToken = process.env.DATABASE_AUTH_TOKEN;
  if (envUrl) return { url: envUrl, authToken: envToken };

  // Vercel 生产环境：直接使用 Turso 配置
  if (process.env.VERCEL) return { url: TURSO_URL, authToken: TURSO_TOKEN };

  // 本地开发：SQLite 文件
  return { url: 'file:./data.db' };
}

const cfg = getDbConfig();

export const client = createClient({ url: cfg.url, authToken: cfg.authToken });
export const db = drizzle(client, { schema });

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export function generateToken(): string {
  return 'tok_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 16);
}
