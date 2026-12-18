import { prisma } from '@ielts/db';
import { workerEnv } from '../config/env.js';

const MODEL_PRICING_PER_1M: Record<string, { input: number; output: number }> = {
  'gemini-3.5-flash-lite': { input: 0.075, output: 0.3 },
  'gemini-4-hydrogen': { input: 0.35, output: 1.4 },
  'gemini-4-neon': { input: 1.25, output: 5.0 },
  'gemini-embedding-001': { input: 0.02, output: 0 },
};

export function estimateModelCostUsd(params: {
  model: string;
  tokensIn?: number;
  tokensOut?: number;
  characters?: number;
}): number {
  if (params.characters && params.model.includes('tts')) {
    const perChar = params.model.includes('lite') ? 0.000004 : 0.000012;
    return Number((params.characters * perChar).toFixed(6));
  }

  const price = MODEL_PRICING_PER_1M[params.model] ?? { input: 0.25, output: 1.0 };
  const inCost = ((params.tokensIn ?? 0) / 1_000_000) * price.input;
  const outCost = ((params.tokensOut ?? 0) / 1_000_000) * price.output;
  return Number((inCost + outCost).toFixed(6));
}

export async function recordCost(params: {
  service: 'generator' | 'validator' | 'embedding' | 'tts' | 'grading';
  model: string;
  jobId?: string;
  tokensIn?: number;
  tokensOut?: number;
  characters?: number;
}): Promise<number> {
  const costUsd = estimateModelCostUsd(params);

  await prisma.costLog.create({
    data: {
      service: params.service,
      model: params.model,
      jobId: params.jobId ?? null,
      tokensIn: params.tokensIn ?? 0,
      tokensOut: params.tokensOut ?? 0,
      characters: params.characters ?? 0,
      costUsd,
    },
  });

  return costUsd;
}

export async function checkDailyBudget(priority: number): Promise<{
  allowed: boolean;
  spentTodayUsd: number;
  limitUsd: number;
}> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const agg = await prisma.costLog.aggregate({
    where: { date: { gte: startOfDay } },
    _sum: { costUsd: true },
  });

  const spentTodayUsd = Number(agg._sum.costUsd ?? 0);
  const limitUsd = workerEnv.DAILY_AI_BUDGET_USD;

  // Kunlik budjet tugasa, faqat yuqori ustuvorlikdagi real-time vazifalar bajariladi
  const allowed = spentTodayUsd < limitUsd || priority >= 10;

  return { allowed, spentTodayUsd, limitUsd };
}
