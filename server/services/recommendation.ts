import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { config } from '../config.js';
import type {
  InvestmentAsset,
  RecommendationAnalysis,
  RecommendedAllocation,
  RiskTolerance,
} from '../../src/types.js';
import { computePortfolioSeriesMetrics } from './riskAnalysis.js';

interface CandidateScore {
  asset: InvestmentAsset;
  score: number;
  rationale: string;
}

function getTargetCategoryWeights(
  riskTolerance: RiskTolerance,
  horizonYears: number,
): Record<'Bond/Balanced' | 'Broad Index' | 'Equity Stock', number> {
  // Adjust slightly upward for longer horizons (>7 yrs)
  const horizonBoost = horizonYears >= 8 ? 0.06 : horizonYears <= 2 ? -0.1 : 0;

  if (riskTolerance === 'Conservative') {
    const equity = Math.max(0.1, 0.18 + horizonBoost * 0.5);
    const broad = 0.37;
    const bond = Number((1 - equity - broad).toFixed(2));
    return { 'Bond/Balanced': bond, 'Broad Index': broad, 'Equity Stock': equity };
  }
  if (riskTolerance === 'Moderate') {
    const equity = Math.min(0.45, Math.max(0.2, 0.35 + horizonBoost));
    const broad = 0.45;
    const bond = Number((1 - equity - broad).toFixed(2));
    return { 'Bond/Balanced': bond, 'Broad Index': broad, 'Equity Stock': equity };
  }
  // Aggressive
  const bond = horizonYears <= 3 ? 0.15 : 0.05;
  const broad = 0.35;
  const equity = Number((1 - bond - broad).toFixed(2));
  return { 'Bond/Balanced': bond, 'Broad Index': broad, 'Equity Stock': equity };
}

function scoreAssetForProfile(
  asset: InvestmentAsset,
  riskTolerance: RiskTolerance,
): CandidateScore {
  const { cagr, annualizedVolatility, sharpeRatio, riskScore } = asset.riskMetrics;

  let riskFit = 0;
  if (riskTolerance === 'Conservative') {
    riskFit = Math.max(0, 100 - riskScore * 1.35);
  } else if (riskTolerance === 'Moderate') {
    riskFit = 100 - Math.abs(riskScore - 46) * 1.4;
  } else {
    riskFit = cagr * 220 + sharpeRatio * 18 - Math.max(0, annualizedVolatility - 0.38) * 40;
  }

  const sharpeBonus = sharpeRatio * 22;
  const diversificationBonus = asset.category === 'ETF' || asset.category === 'Mutual Fund' ? 12 : 4;
  const score = Number((riskFit + sharpeBonus + diversificationBonus).toFixed(2));

  const rationale = `${asset.name} (${asset.symbol}) offers a ${(cagr * 100).toFixed(1)}% historical CAGR with ${(annualizedVolatility * 100).toFixed(1)}% annualized volatility and a ${sharpeRatio.toFixed(2)} Sharpe ratio in ${asset.sector}.`;

  return { asset, score, rationale };
}

export async function generateInvestmentAnalysis(params: {
  investmentAmount: number;
  riskTolerance: RiskTolerance;
  investmentHorizon: number;
  allAssets: InvestmentAsset[];
  benchmarkAsset: InvestmentAsset;
}): Promise<RecommendationAnalysis> {
  const { investmentAmount, riskTolerance, investmentHorizon, allAssets, benchmarkAsset } = params;

  const bucketWeights = getTargetCategoryWeights(riskTolerance, investmentHorizon);

  const bondBalancedPool = allAssets
    .filter((a) => a.symbol === 'BND' || a.symbol === 'VBIAX' || a.symbol === 'JNJ')
    .map((a) => scoreAssetForProfile(a, riskTolerance))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const broadIndexPool = allAssets
    .filter(
      (a) =>
        (a.category === 'ETF' || a.category === 'Mutual Fund') &&
        a.symbol !== 'BND' &&
        a.symbol !== 'VBIAX',
    )
    .map((a) => scoreAssetForProfile(a, riskTolerance))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const equityStockPool = allAssets
    .filter((a) => a.category === 'Stock' && a.symbol !== 'JNJ')
    .map((a) => scoreAssetForProfile(a, riskTolerance))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const selectedWithWeights: { item: CandidateScore; weightPct: number }[] = [];

  const allocateBucket = (pool: CandidateScore[], bucketRatio: number) => {
    if (pool.length === 0 || bucketRatio <= 0) return;
    if (pool.length === 1) {
      selectedWithWeights.push({ item: pool[0], weightPct: Number((bucketRatio * 100).toFixed(1)) });
      return;
    }
    const firstShare = Number((bucketRatio * 0.6 * 100).toFixed(1));
    const secondShare = Number((bucketRatio * 100 - firstShare).toFixed(1));
    selectedWithWeights.push({ item: pool[0], weightPct: firstShare });
    selectedWithWeights.push({ item: pool[1], weightPct: secondShare });
  };

  allocateBucket(bondBalancedPool, bucketWeights['Bond/Balanced']);
  allocateBucket(broadIndexPool, bucketWeights['Broad Index']);
  allocateBucket(equityStockPool, bucketWeights['Equity Stock']);

  // Normalize weights to sum cleanly to 100.0
  const totalWeight = selectedWithWeights.reduce((acc, s) => acc + s.weightPct, 0);
  if (selectedWithWeights.length > 0 && Math.abs(totalWeight - 100) > 0.01) {
    selectedWithWeights[0].weightPct = Number(
      (selectedWithWeights[0].weightPct + (100 - totalWeight)).toFixed(1),
    );
  }

  const allocations: RecommendedAllocation[] = selectedWithWeights.map(({ item, weightPct }) => {
    const allocatedAmount = Number(((investmentAmount * weightPct) / 100).toFixed(2));
    const estimatedShares = Number((allocatedAmount / item.asset.currentPrice).toFixed(4));
    return {
      investmentId: item.asset.id,
      symbol: item.asset.symbol,
      name: item.asset.name,
      category: item.asset.category,
      sector: item.asset.sector,
      weightPct,
      allocatedAmount,
      estimatedShares,
      currentPrice: item.asset.currentPrice,
      cagr: item.asset.riskMetrics.cagr,
      annualizedVolatility: item.asset.riskMetrics.annualizedVolatility,
      sharpeRatio: item.asset.riskMetrics.sharpeRatio,
      riskScore: item.asset.riskMetrics.riskScore,
      rationale: item.rationale,
    };
  });

  // Compute combined portfolio metrics from the weighted historical series
  const { riskMetrics: combinedMetrics } = computePortfolioSeriesMetrics(
    selectedWithWeights.map((s) => ({
      weight: s.weightPct / 100,
      prices: s.item.asset.historicalPrices,
    })),
    benchmarkAsset.historicalPrices,
    investmentAmount,
  );

  const expectedPortfolioCagr = combinedMetrics?.cagr ?? 0.09;
  const expectedPortfolioVolatility = combinedMetrics?.annualizedVolatility ?? 0.14;
  const expectedPortfolioSharpe = combinedMetrics?.sharpeRatio ?? 0.85;
  const projectedRiskScore = combinedMetrics?.riskScore ?? 45;

  const diversificationNote = `Balanced across ${new Set(allocations.map((a) => a.category)).size} asset classes (${Array.from(new Set(allocations.map((a) => a.category))).join(', ')}) and ${new Set(allocations.map((a) => a.sector)).size} distinct market sectors to limit single-company concentration.`;

  // Call Gemini API server-side for personalized natural-language analysis
  let aiSummary: string | null = null;
  let aiError: string | null = null;

  if (!config.geminiApiKey) {
    aiError =
      'Gemini API key is not configured on the server. Quantitative model allocations are shown above; configure GEMINI_API_KEY in Settings > Secrets to generate narrative AI insights.';
  } else {
    try {
      const ai = new GoogleGenAI({
        apiKey: config.geminiApiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const summaryPrompt = `You are a quantitative investment educator for a paper-investing simulation platform called WealthWise-AI.
Analyze this simulated portfolio recommendation for a user:
- Simulated Investment Amount: $${investmentAmount.toLocaleString('en-US')}
- Risk Tolerance: ${riskTolerance}
- Investment Horizon: ${investmentHorizon} years
- Projected Historical Portfolio CAGR: ${(expectedPortfolioCagr * 100).toFixed(2)}%
- Projected Historical Annualized Volatility: ${(expectedPortfolioVolatility * 100).toFixed(2)}%
- Projected Sharpe Ratio: ${expectedPortfolioSharpe.toFixed(2)}
- Composite Risk Score: ${projectedRiskScore}/100

Recommended Allocations:
${allocations
  .map(
    (a) =>
      `- ${a.symbol} (${a.name}, ${a.category}): ${a.weightPct}% ($${a.allocatedAmount.toLocaleString('en-US')}) | Historical CAGR ${(a.cagr * 100).toFixed(1)}%, Volatility ${(a.annualizedVolatility * 100).toFixed(1)}%, Risk ${a.riskScore}/100`,
  )
  .join('\n')}

Write a clear, grounded 3-paragraph investment thesis in plain English:
1. Why this asset mix aligns with a ${riskTolerance} profile over a ${investmentHorizon}-year horizon.
2. How the core index/bond holdings stabilize volatility while growth allocations drive risk-adjusted returns (reference the Sharpe ratio and diversification).
3. Key risk factors to watch (drawdowns, concentration, interest-rate sensitivity) and an explicit reminder that historical performance does not guarantee future returns and this is a paper simulation.`;

      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: summaryPrompt,
            config: {
              systemInstruction:
                'Be concise, analytical, objective, and educational. Never promise guaranteed returns. Use plain paragraphs without markdown bullet clutter or hype.',
            },
          });
          aiSummary = response.text?.trim() || null;
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : '';
          const isTransient = msg.includes('503') || msg.includes('429') || msg.includes('UNAVAILABLE');
          if (!isTransient || attempt === 2) {
            throw err;
          }
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        }
      }
      if (lastErr) throw lastErr;
      if (!aiSummary) {
        aiError = 'AI narrative response was empty. Quantitative allocations remain valid.';
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown Gemini API error';
      aiError = `AI narrative generation unavailable: ${msg}`;
    }
  }

  return {
    id: `anl_${crypto.randomUUID().slice(0, 12)}`,
    investmentAmount,
    riskTolerance,
    investmentHorizon,
    expectedPortfolioCagr,
    expectedPortfolioVolatility,
    expectedPortfolioSharpe,
    projectedRiskScore,
    diversificationNote,
    aiSummary,
    aiError,
    allocations,
    disclaimer:
      'Paper-investing simulation only. Historical CAGR, volatility, Beta, Sharpe ratio, and risk scores measure past market variability and do not guarantee future returns.',
    analysisDate: new Date().toISOString(),
  };
}
