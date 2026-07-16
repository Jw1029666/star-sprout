import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from './prompts';
import type { AIAnalysis } from '@/types';

// ===== Claude API 客户端 =====

function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('未配置 ANTHROPIC_API_KEY 环境变量。请在 .env.local 中设置。');
  }
  return new Anthropic({ apiKey });
}

// ===== 分析单条观察 =====

export async function analyzeObservation(
  content: string,
  previousSummaries: string[]
): Promise<AIAnalysis> {
  const client = getClient();

  const contextBlock = previousSummaries.length > 0
    ? `\n\n## 该孩子此前的观察摘要（供参考，帮助你发现持续的模式）\n${previousSummaries.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
    : '';

  const userMessage = `请分析以下家长观察记录。${contextBlock}

## 本次观察
"${content}"

请根据观察内容，返回你的分析 JSON。记住：提供的是可能性线索，不是确定性判断。`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    temperature: 0.7,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  // 解析 Claude 返回的 JSON
  const text = response.content
    .filter(block => block.type === 'text')
    .map(block => (block as { type: 'text'; text: string }).text)
    .join('\n');

  // 提取 JSON（可能在 markdown 代码块中）
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\})/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : text.trim();

  try {
    const analysis: AIAnalysis = JSON.parse(jsonStr);
    return analysis;
  } catch (e) {
    console.error('Failed to parse Claude response as JSON:', text);
    // 返回一个优雅的降级结果
    return {
      patterns: [{
        title: '值得继续观察',
        description: '这次的记录包含了一些有趣的细节。建议继续观察孩子在类似情境下的表现。',
        confidence: 'glimmer',
        relatedAbilities: [],
      }],
      possibilities: [],
      similarGlimmers: [],
      reflectiveQuestion: '下次在类似情境中，能否留意孩子花了多少时间、用了什么方式？',
      summary: '感谢你的记录。有时候一次观察不足以看到全貌，但每一次记录都是一束光，慢慢会连成孩子的独特轮廓。请继续记录。',
      caveat: '这只是 AI 看到的一种可能性，不是诊断——你比 AI 更了解你的孩子。',
    };
  }
}

// ===== 生成综合洞察（针对多条观察） =====

export async function generateSynthesisInsights(
  observationContents: string[],
  patternSummaries: string[]
): Promise<{
  overallSummary: string;
  emergingThemes: string[];
  suggestedNextSteps: string[];
}> {
  const client = getClient();

  const userMessage = `以下是关于同一个孩子的多条观察记录和初步分析。请综合这些信息，给出一个整体性的反馈。

## 观察记录
${observationContents.map((c, i) => `${i + 1}. ${c}`).join('\n')}

## 初步分析摘要
${patternSummaries.map((s, i) => `${i + 1}. ${s}`).join('\n')}

请返回以下 JSON：
{
  "overallSummary": "一段温暖的整体性描述（4-6句话），描绘你看到的孩子的独特轮廓",
  "emergingThemes": ["2-4个反复出现的主题或能力倾向"],
  "suggestedNextSteps": ["3-5个具体的、温和的下一步行动建议，以支持孩子的探索"]
}`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    temperature: 0.7,
    messages: [{ role: 'user', content: userMessage }],
  });

  const text = response.content
    .filter(block => block.type === 'text')
    .map(block => (block as { type: 'text'; text: string }).text)
    .join('\n');

  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\})/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : text.trim();

  try {
    return JSON.parse(jsonStr);
  } catch {
    return {
      overallSummary: '每一次观察都是了解孩子的窗口。目前已经积累了一些有趣的线索。',
      emergingThemes: ['继续观察中'],
      suggestedNextSteps: ['保持记录习惯', '关注孩子自发投入的活动', '尝试给孩子更多选择的自由'],
    };
  }
}
