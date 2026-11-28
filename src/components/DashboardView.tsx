import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Compass, Sparkles } from 'lucide-react';
import type { PortfolioSummary, UserProfile } from '../types';
import { formatCompactCurrency, formatCurrency, formatMonthLabel, formatPct, formatShortDate } from '../utils/format';

export type WorkspaceTab = 'overview' | 'explorer' | 'analysis' | 'portfolio' | 'risk' | 'profile';

interface DashboardViewProps {
  user: UserProfile;
  portfolio: PortfolioSummary | null;
  loading: boolean;
  onNavigate: (tab: WorkspaceTab) => void;
}

const ALLOCATION_COLORS = ['#1E40AF', '#0F766E', '#475569', '#D97706'];

export function DashboardView({ user, portfolio, loading, onNavigate }: DashboardViewProps) {
  const [timeframe, setTimeframe] = useState<'6M' | '1Y' | '2Y'>('2Y');

  const chartData = useMemo(() => {
    if (!portfolio || portfolio.equityCurve.length === 0) return [];
    const sliceCount = timeframe === '6M' ? 7 : timeframe === '1Y' ? 13 : portfolio.equityCurve.length;
    return portfolio.equityCurve.slice(-sliceCount).map((pt) => ({
      ...pt,
      label: formatMonthLabel(pt.date),
    }));
  }, [portfolio, timeframe]);

  if (loading && !portfolio) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  const isEmpty = !portfolio || portfolio.holdingsCount === 0;
  const totalValue = portfolio?.totalValue ?? 0;
  const totalInvested = portfolio?.totalInvested ?? 0;
  const pnl = portfolio?.totalProfitLoss ?? 0;
  const returnPct = portfolio?.overallReturnPct ?? 0;
  const riskScore = portfolio?.riskScore ?? 0;
  const isGain = pnl >= 0;

  return (
    <div className="space-y-6">
      {/* Header summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Portfolio Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Simulated paper portfolio · {user.riskTolerance} Risk Profile · {user.investmentHorizon}-year horizon
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('analysis')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-800" />
            Run AI Analysis
          </button>
          <button
            type="button"
            onClick={() => onNavigate('portfolio')}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors cursor-pointer whitespace-nowrap"
          >
            Simulate Investment
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Simulated Value</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(totalValue)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {portfolio?.holdingsCount ?? 0} active positions
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Invested Basis</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(totalInvested)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Paper capital deployed</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Overall Return &amp; P&amp;L</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`font-mono text-2xl font-semibold tabular-nums ${
                isEmpty ? 'text-slate-900' : isGain ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {formatCurrency(pnl)}
            </span>
          </div>
          <div
            className={`mt-1.5 inline-flex items-center gap-1 text-xs font-mono font-medium tabular-nums ${
              isEmpty ? 'text-slate-500' : isGain ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {!isEmpty &&
              (isGain ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              ))}
            <span>
              {isEmpty ? 'No positions' : `${formatPct(returnPct, true)} (${isGain ? 'Gain' : 'Loss'})`}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Portfolio Risk Score</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {isEmpty ? '—' : `${riskScore} / 100`}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {isEmpty
              ? 'Add assets to score'
              : `${portfolio?.portfolioRiskMetrics?.riskLevel ?? 'Moderate'} Risk · Diversification ${portfolio?.diversificationScore ?? 0}%`}
          </div>
        </div>
      </div>

      {isEmpty ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Compass className="w-9 h-9 text-blue-800 mx-auto mb-3" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Your simulated portfolio is ready to build
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-lg mx-auto">
            Add paper positions manually in Portfolio Management, browse 14 stocks, ETFs, and mutual
            funds in the Explorer, or let our AI Analysis engine build an allocation tailored to your
            risk profile.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors cursor-pointer"
            >
              Generate AI Recommendations
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Explore Investments
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Simulated Portfolio Performance vs. S&amp;P 500 (SPY)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Backtested historical trajectory of your current holdings
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                  {(['6M', '1Y', '2Y'] as const).map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setTimeframe(tf)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        timeframe === tf
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="portfolioGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1E40AF" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="#1E40AF" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompactCurrency(Number(v))}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      width={72}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(val, name) => [
                        formatCurrency(Number(val ?? 0)),
                        name === 'portfolioValue' ? 'Simulated Portfolio' : 'S&P 500 Proxy',
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="portfolioValue"
                      stroke="#1E40AF"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#portfolioGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="benchmarkValue"
                      stroke="#94A3B8"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      fillOpacity={0}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Asset Allocation
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Weight by asset category
                </p>

                <div className="h-48 w-full mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={portfolio.allocationByCategory}
                        dataKey="value"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={74}
                        paddingAngle={2}
                      >
                        {portfolio.allocationByCategory.map((entry, idx) => (
                          <Cell
                            key={entry.category}
                            fill={ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => formatCurrency(Number(val ?? 0))}
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-4">
                {portfolio.allocationByCategory.map((item, idx) => (
                  <div key={item.category} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-slate-700">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{
                          backgroundColor: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
                        }}
                      />
                      <span>{item.category}</span>
                    </div>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {item.pct.toFixed(1)}% · {formatCompactCurrency(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recommendations Banner & Recent Transactions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Recent Paper Transactions
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('portfolio')}
                  className="text-xs font-medium text-blue-800 hover:text-blue-950 cursor-pointer"
                >
                  Manage Holdings →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 px-6 font-medium">Asset</th>
                      <th className="py-2.5 px-4 font-medium">Type</th>
                      <th className="py-2.5 px-4 font-medium text-right">Shares</th>
                      <th className="py-2.5 px-4 font-medium text-right">Price</th>
                      <th className="py-2.5 px-6 font-medium text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {portfolio.recentTransactions.slice(0, 6).map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-6">
                          <span className="font-mono font-semibold text-slate-900">{tx.symbol}</span>
                          <span className="text-slate-400 mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-slate-500 truncate max-w-[160px] inline-block align-bottom">
                            {tx.asset}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`text-xs font-mono font-medium ${
                              tx.transactionType === 'BUY' ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {tx.transactionType}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {tx.quantity.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                          {formatCurrency(tx.price)}
                        </td>
                        <td className="py-2.5 px-6 text-right text-xs text-slate-500 tabular-nums">
                          {formatShortDate(tx.timestamp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Quantitative Risk Snapshot
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Computed against S&amp;P 500 (SPY) historical benchmark
                </p>

                <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
                  <div className="py-2.5 flex items-center justify-between text-sm">
                    <span className="text-slate-600">Annualized Volatility</span>
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {formatPct(portfolio.portfolioRiskMetrics?.annualizedVolatility ?? 0)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between text-sm">
                    <span className="text-slate-600">Portfolio Beta</span>
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {(portfolio.portfolioRiskMetrics?.beta ?? 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between text-sm">
                    <span className="text-slate-600">Sharpe Ratio</span>
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {(portfolio.portfolioRiskMetrics?.sharpeRatio ?? 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between text-sm">
                    <span className="text-slate-600">Max Historical Drawdown</span>
                    <span className="font-mono font-medium text-red-700 tabular-nums">
                      {formatPct(portfolio.portfolioRiskMetrics?.maxDrawdown ?? 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onNavigate('risk')}
                  className="text-xs font-medium text-blue-800 hover:text-blue-950 cursor-pointer"
                >
                  Open Full Risk Dashboard →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('analysis')}
                  className="text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  Optimize Allocation
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
