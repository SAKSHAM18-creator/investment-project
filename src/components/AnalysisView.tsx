import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import type { RecommendationAnalysis, RiskTolerance, UserProfile } from '../types';
import { formatCurrency, formatPct, formatShortDate } from '../utils/format';

interface AnalysisViewProps {
  user: UserProfile;
  onApplyAllocations: (items: { symbol: string; allocatedAmount: number }[]) => Promise<void>;
  onSimulateBuy: (symbol: string, dollarAmount: number) => Promise<void>;
}

export function AnalysisView({ user, onApplyAllocations, onSimulateBuy }: AnalysisViewProps) {
  const [amount, setAmount] = useState('10000');
  const [riskTolerance, setRiskTolerance] = useState<RiskTolerance>(user.riskTolerance);
  const [horizon, setHorizon] = useState(String(user.investmentHorizon));
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [currentAnalysis, setCurrentAnalysis] = useState<RecommendationAnalysis | null>(null);
  const [history, setHistory] = useState<RecommendationAnalysis[]>([]);

  useEffect(() => {
    api
      .getAnalysisHistory()
      .then((res) => {
        setHistory(res.history);
        if (res.history[0]) {
          setCurrentAnalysis(res.history[0]);
        }
      })
      .catch(() => {
        // Non-blocking history load
      });
  }, []);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsedAmount = Number(amount);
    const parsedHorizon = Number(horizon);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 100) {
      setError('Please enter a simulated investment amount of at least $100.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.runRecommendations({
        investmentAmount: parsedAmount,
        riskTolerance,
        investmentHorizon: Number.isFinite(parsedHorizon) ? parsedHorizon : 5,
      });
      setCurrentAnalysis(res.analysis);
      setHistory((prev) => [res.analysis, ...prev.slice(0, 14)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate investment analysis.');
    } finally {
      setLoading(false);
    }
  }

  async function handleApplyAll() {
    if (!currentAnalysis) return;
    setApplying(true);
    setSuccessMsg(null);
    setError(null);
    try {
      await onApplyAllocations(
        currentAnalysis.allocations.map((a) => ({
          symbol: a.symbol,
          allocatedAmount: a.allocatedAmount,
        })),
      );
      setSuccessMsg(
        `Simulated all ${currentAnalysis.allocations.length} recommended positions (${formatCurrency(currentAnalysis.investmentAmount)}) into your paper portfolio.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply allocations.');
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          AI Investment Analysis
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Enter a simulated capital amount and risk preference to generate diversified allocations and AI investment rationale.
        </p>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleAnalyze}
        className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-4 gap-5 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Simulated Investment Amount ($)
          </label>
          <input
            type="number"
            min={100}
            max={100000000}
            step="any"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Risk Tolerance
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['Conservative', 'Moderate', 'Aggressive'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setRiskTolerance(level)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  riskTolerance === level
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Investment Horizon (Years)
          </label>
          <input
            type="number"
            min={1}
            max={50}
            required
            value={horizon}
            onChange={(e) => setHorizon(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4" />
          {loading ? 'Analyzing...' : 'Analyze & Recommend'}
        </button>
      </form>

      {error && (
        <div className="p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-4 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {currentAnalysis && (
        <div className="space-y-6">
          {/* Projected Metrics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Historical Portfolio CAGR</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                {formatPct(currentAnalysis.expectedPortfolioCagr)}
              </div>
              <div className="text-xs text-slate-500 mt-1">24-month backtested rate</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Projected Volatility</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatPct(currentAnalysis.expectedPortfolioVolatility)}
              </div>
              <div className="text-xs text-slate-500 mt-1">Annualized standard deviation</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Portfolio Sharpe Ratio</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {currentAnalysis.expectedPortfolioSharpe.toFixed(2)}
              </div>
              <div className="text-xs text-slate-500 mt-1">Risk-adjusted return efficiency</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Composite Risk Score</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {currentAnalysis.projectedRiskScore} / 100
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {currentAnalysis.riskTolerance} target profile
              </div>
            </div>
          </div>

          {/* Allocation Chart + AI Written Rationale */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recommended Weight Distribution
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                {currentAnalysis.diversificationNote}
              </p>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={currentAnalysis.allocations}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 50]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="symbol"
                      tick={{ fontSize: 12, fill: '#0F172A', fontFamily: 'JetBrains Mono' }}
                      width={58}
                    />
                    <Tooltip
                      formatter={(val) => [`${Number(val ?? 0)}%`, 'Target Weight']}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="weightPct" fill="#1E40AF" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-3">
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    AI Investment Rationale
                  </h2>
                  <span className="text-xs text-slate-500">
                    {formatShortDate(currentAnalysis.analysisDate)}
                  </span>
                </div>

                {currentAnalysis.aiSummary ? (
                  <div className="space-y-3 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {currentAnalysis.aiSummary}
                  </div>
                ) : (
                  <div className="p-4 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg">
                    {currentAnalysis.aiError ||
                      'AI narrative insight is currently unavailable; quantitative allocation table below remains active.'}
                  </div>
                )}
              </div>

              <p className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500">
                {currentAnalysis.disclaimer}
              </p>
            </div>
          </div>

          {/* Allocation Breakdown Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Suggested Allocations ({formatCurrency(currentAnalysis.investmentAmount)})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Simulate individual positions or deploy the entire allocation to your paper portfolio
                </p>
              </div>
              <button
                type="button"
                onClick={handleApplyAll}
                disabled={applying}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {applying ? 'Applying...' : 'Apply All to Paper Portfolio'}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-3 px-6 font-medium">Asset</th>
                    <th className="py-3 px-4 font-medium text-right">Weight</th>
                    <th className="py-3 px-4 font-medium text-right">Allocated</th>
                    <th className="py-3 px-4 font-medium text-right">Est. Shares</th>
                    <th className="py-3 px-4 font-medium text-right">CAGR</th>
                    <th className="py-3 px-4 font-medium text-right">Volatility</th>
                    <th className="py-3 px-4 font-medium text-right">Risk</th>
                    <th className="py-3 px-6 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {currentAnalysis.allocations.map((row) => (
                    <tr key={row.symbol} className="hover:bg-slate-50">
                      <td className="py-3 px-6">
                        <div className="font-mono font-semibold text-slate-900">{row.symbol}</div>
                        <div className="text-xs text-slate-500">
                          {row.name} · {row.category}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {row.weightPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(row.allocatedAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {row.estimatedShares.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                        {formatPct(row.cagr)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {formatPct(row.annualizedVolatility)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {row.riskScore}/100
                      </td>
                      <td className="py-3 px-6 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await onSimulateBuy(row.symbol, row.allocatedAmount);
                            setSuccessMsg(
                              `Added ${formatCurrency(row.allocatedAmount)} of ${row.symbol} to paper portfolio.`,
                            );
                          }}
                          className="text-xs font-medium text-blue-800 hover:text-blue-950 cursor-pointer whitespace-nowrap"
                        >
                          Simulate Buy
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Persisted Analysis History */}
          {history.length > 1 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
                Saved Analysis History
              </h3>
              <div className="flex flex-wrap gap-2">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentAnalysis(item)}
                    className={`px-3 py-1.5 text-xs font-mono border rounded-lg transition-colors cursor-pointer ${
                      currentAnalysis.id === item.id
                        ? 'bg-blue-50 border-blue-800 text-blue-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {formatCurrency(item.investmentAmount)} · {item.riskTolerance} ·{' '}
                    {formatShortDate(item.analysisDate)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
