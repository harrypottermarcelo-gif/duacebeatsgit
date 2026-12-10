import { NextRequest, NextResponse } from "next/server";
import { requireUserPermission } from "@/server/auth";
import { readDb } from "@/server/db";
import { isFfmpegAvailable } from "@/server/ai-video-generator";

export async function GET(req: NextRequest) {
  const auth = await requireUserPermission(req, "marketplace.manage");
  if (!auth.ok) return auth.response;

  const [db, ffmpegReady] = await Promise.all([readDb(), isFfmpegAvailable()]);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

  const monthlyLogs = db.aiCostLogs.filter(
    (l) => new Date(l.createdAt).getTime() >= monthStart
  );
  const monthlySpendUsd =
    Math.round(monthlyLogs.reduce((acc, l) => acc + l.costUsd, 0) * 10000) / 10000;

  const byCategory = {
    AUDIO_ANALYSIS: 0,
    NAMING: 0,
    COPY: 0,
    IMAGE_COVER: 0,
    VIDEO_VISUALIZER: 0,
  };
  const byProvider: Record<string, { calls: number; costUsd: number }> = {};

  for (const log of monthlyLogs) {
    byCategory[log.category] = Math.round((byCategory[log.category] + log.costUsd) * 10000) / 10000;
    if (!byProvider[log.provider]) byProvider[log.provider] = { calls: 0, costUsd: 0 };
    byProvider[log.provider].calls += 1;
    byProvider[log.provider].costUsd =
      Math.round((byProvider[log.provider].costUsd + log.costUsd) * 10000) / 10000;
  }

  const totalProjects = db.aiBeatProjects.length;
  const avgCostPerBeatUsd =
    totalProjects > 0
      ? Math.round(
          (db.aiBeatProjects.reduce((acc, p) => acc + p.totalCostUsd, 0) / totalProjects) * 10000
        ) / 10000
      : 0;

  const budgetUsedPct =
    db.aiSettings.monthlyBudgetUsd > 0
      ? Math.min(100, Math.round((monthlySpendUsd / db.aiSettings.monthlyBudgetUsd) * 100))
      : 0;

  return NextResponse.json({
    projects: db.aiBeatProjects,
    settings: db.aiSettings,
    providersAvailability: {
      localDsp: true,
      ffmpegVisualizer: ffmpegReady,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
      runwayConfigured: Boolean(process.env.RUNWAY_API_KEY),
      replicateConfigured: Boolean(process.env.REPLICATE_API_TOKEN),
      pythonAudioWorkerConfigured: Boolean(process.env.AI_AUDIO_WORKER_URL),
    },
    costs: {
      monthlySpendUsd,
      monthlyBudgetUsd: db.aiSettings.monthlyBudgetUsd,
      budgetUsedPct,
      alertTriggered: budgetUsedPct >= db.aiSettings.alertThresholdPercent,
      avgCostPerBeatUsd,
      totalCallsThisMonth: monthlyLogs.length,
      byCategory,
      byProvider,
      recentLogs: db.aiCostLogs.slice(0, 40),
    },
  });
}

