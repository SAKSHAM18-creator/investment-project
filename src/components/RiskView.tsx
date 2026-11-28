import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PortfolioSummary } from '../types';
import { formatMonthLabel, formatPct } from '../utils/format';

interface RiskViewProps {
  portfolio: PortfolioSummary | null;
}

export function RiskView({ portfolio }: RiskViewProps) {
  const metrics = portfolio?.portfolioRiskMetrics;
  const isEmpty = !portfolio || portfolio.holdingsCount === 0 || !metrics;

  if (isEmpty) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Risk Analysis Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Quantitative volatility, Beta, Sharpe ratio, maximum drawdown, and diversification metrics.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Add at least one simulated holding in your portfolio to compute live portfolio risk analytics.
        </div>
      </div>
    );
  }

  const drawdownData = portfolio.equityCurve.map((pt) => ({
    label: formatMonthLabel(pt.date),
    drawdownPct: pt.drawdownPct,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          Risk Analysis Dashboard
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Portfolio-level statistical dispersion, benchmark sensitivity, and diversification diagnostics.
        </p>
      </div>

      {/* 6 Quantitative Risk Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Composite Risk Score</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {metrics.riskScore} / 100
          </div>
          <div className="mt-1 text-xs text-slate-500">Classification: {metrics.riskLevel} Risk</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Annualized Volatility</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatPct(metrics.annualizedVolatility)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Monthly Std Dev: {formatPct(metrics.standardDeviation)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Portfolio Beta (vs SPY)</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {metrics.beta.toFixed(2)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {metrics.beta > 1.05
              ? 'More volatile than S&P 500'
              : metrics.beta < 0.9
                ? 'Defensive relative to S&P 500'
                : 'Aligned with broad market'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Sharpe Ratio</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {metrics.sharpeRatio.toFixed(2)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Excess return over 4.25% risk-free rate</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Maximum Drawdown</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-red-700 tabular-nums">
            {formatPct(metrics.maxDrawdown)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Worst historical peak-to-trough decline</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Diversification Score (HHI)</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {portfolio.diversificationScore} / 100
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across {portfolio.allocationBySector.length} sectors &amp; {portfolio.holdingsCount} assets
          </div>
        </div>
      </div>

      {/* Drawdown Chart & Score Decomposition */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Historical Portfolio Drawdown Curve
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Percentage decline from rolling historical equity peak
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={drawdownData} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  formatter={(v) => [`${Number(v ?? 0).toFixed(2)}%`, 'Drawdown']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="drawdownPct"
                  stroke="#DC2626"
                  strokeWidth={2}
                  fill="#FEE2E2"
                  fillOpacity={0.65}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Risk Score Methodology Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Contribution of each historical factor to your {metrics.riskScore}/100 score
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">Volatility Factor (max 45 pts)</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {metrics.scoreBreakdown.volatilityComponent} pts
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-800"
                    style={{ width: `${(metrics.scoreBreakdown.volatilityComponent / 45) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">Drawdown Factor (max 30 pts)</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {metrics.scoreBreakdown.drawdownComponent} pts
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-700"
                    style={{ width: `${(metrics.scoreBreakdown.drawdownComponent / 30) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">Market Beta Factor (max 25 pts)</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {metrics.scoreBreakdown.betaComponent} pts
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-700"
                    style={{ width: `${(metrics.scoreBreakdown.betaComponent / 25) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <p className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
            {metrics.scoreBreakdown.formulaNote}
          </p>
        </div>
      </div>

      {/* Sector Concentration */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
          Sector &amp; Strategy Exposure
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {portfolio.allocationBySector.map((sec) => (
            <div key={sec.sector} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-700 font-medium">{sec.sector}</span>
                <span className="font-mono text-slate-900 tabular-nums">{sec.pct.toFixed(1)}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-800" style={{ width: `${sec.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
