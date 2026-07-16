// ===== 数据库种子数据 =====
// 运行: npx tsx src/lib/db/seed.ts

import { db, generateId, generateToken } from './index';
import { profiles, posts, comments } from './schema';

async function seed() {
  console.log('🌱 开始填充种子数据...');

  // 创建演示用户
  const demoUsers = [
    { nickname: '星星妈妈', city: '北京', district: '朝阳区', childAgeRange: '4-6岁', childDiagnosis: '中度自闭症', bio: '孩子四岁确诊，现在在学AAC。希望能找到可以一起交流的家长。', contactPreference: '先在平台聊天，熟悉后可以加微信' },
    { nickname: '乐乐爸爸', city: '北京', district: '海淀区', childAgeRange: '6-8岁', childDiagnosis: '轻度自闭症（阿斯伯格）', bio: '孩子上小学了，社交方面有困难但学业不错。想交流融合教育经验。', contactPreference: '可以在平台留言交流' },
    { nickname: '小雨妈咪', city: '上海', district: '浦东新区', childAgeRange: '2-4岁', childDiagnosis: '刚确诊，还在了解中', bio: '两个月前确诊的，现在很迷茫。希望能听到过来人的分享。', contactPreference: '愿意加微信或线下见面' },
    { nickname: '大树的日常', city: '北京', district: '丰台区', childAgeRange: '8-12岁', childDiagnosis: '重度自闭症，无口语', bio: '走了很长的路，现在孩子用PECS沟通。有经验也有教训，愿意分享。', contactPreference: '平台聊天或线下约公园' },
  ];

  const userIds: string[] = [];
  for (const u of demoUsers) {
    const id = generateId();
    await db.insert(profiles).values({
      id, token: generateToken(), createdAt: new Date().toISOString(), ...u,
    });
    userIds.push(id);
    console.log(`  ✅ ${u.nickname} (${u.city})`);
  }

  // 创建演示帖子
  const demoPosts = [
    { authorIdx: 0, tag: '求助', content: '大家有没有推荐的北京朝阳区这边的感统训练机构？孩子四岁，中度，现在去的这家感觉不太合适。' },
    { authorIdx: 3, tag: '分享', content: '分享一个用了半年的PECS自制卡片模板，用家里的打印机就能打。比买的便宜多了，而且可以定制孩子喜欢的东西。' },
    { authorIdx: 1, tag: '心情', content: '今天老师打电话来说孩子在数学课上主动回答问题了。虽然是1+1=2，但这是他第一次在全班面前说话。' },
    { authorIdx: 2, tag: '问答', content: '刚确诊两个月，现在每天都很焦虑。想问问过来人：你们是怎么度过最开始这段时间的？' },
  ];

  for (const p of demoPosts) {
    const user = demoUsers[p.authorIdx];
    const postId = generateId();
    await db.insert(posts).values({
      id: postId,
      authorId: userIds[p.authorIdx],
      authorNickname: user.nickname,
      content: p.content,
      tag: p.tag,
      city: user.city,
      createdAt: new Date(Date.now() - Math.random() * 86400000 * 3).toISOString(),
    });
    console.log(`  📝 ${user.nickname}: "${p.content.substring(0, 30)}..."`);
  }

  console.log('✅ 种子数据填充完成');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
