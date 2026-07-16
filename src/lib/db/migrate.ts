// ===== 数据库迁移运行器 =====
// 运行: npx tsx src/lib/db/migrate.ts

import { client } from './index';
import fs from 'fs';
import path from 'path';

async function migrate() {
  console.log('🔧 运行数据库迁移...');

  const migrationsDir = path.join(process.cwd(), 'drizzle');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    console.log(`  📄 ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    // Split by statement and execute each
    const statements = sql.split(';').filter(s => s.trim());
    for (const stmt of statements) {
      try {
        await client.execute(stmt.trim() + ';');
      } catch (e) {
        console.error(`  ⚠️  Skipping: ${(e as Error).message.substring(0, 80)}`);
      }
    }
  }

  console.log('✅ 迁移完成');
  process.exit(0);
}

migrate().catch(e => { console.error(e); process.exit(1); });
