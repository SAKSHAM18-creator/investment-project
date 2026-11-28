import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw, Search } from 'lucide-react';
import { api } from '../services/api';
import type { InvestmentAsset } from '../types';
import { formatCurrency, formatMonthLabel, formatPct } from '../utils/format';

interface ExplorerViewProps {
  investments: InvestmentAsset[];
  onInvestmentUpdated: (asset: InvestmentAsset) => void;
  onSimulateBuy: (symbol: string, dollarAmount: number) => Promise<void>;
}

export function ExplorerView({
  investments,
  onInvestmentUpdated,
  onSimulateBuy,
}: ExplorerViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | 'Stock' | 'Mutual Fund' | 'ETF'>('All');
  const [riskFilter, setRiskFilter] = useState<'All' | 'Low' | 'Moderate' | 'High'>('All');
  const [selectedSymbol, setSelectedSymbol] = useState<string>(investments[0]?.symbol || 'SPY');
  const [refreshing, setRefreshing] = useState(false);
  const [buyAmount, setBuyAmount] = useState('1000');
  const [buying, setBuying] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = investments.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (riskFilter !== 'All' && item.riskMetrics.riskLevel !== riskFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        item.symbol.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.sector.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selected =
    investments.find((i) => i.symbol === selectedSymbol) || filtered[0] || investments[0];

  useEffect(() => {
    if (!selected && filtered[0]) {
      setSelectedSymbol(filtered[0].symbol);
    }
  }, [filtered, selected]);

  async function handleRefreshQuote() {
    if (!selected) return;
    setRefreshing(true);
    setFeedback(null);
    try {
      const res = await api.refreshMarketHistorical(selected.symbol);
      onInvestmentUpdated(res.investment);
      setFeedback(
        res.investment.dataSource === 'Yahoo Finance Live'
          ? `Updated ${selected.symbol} with live Yahoo Finance market series.`
          : `Live quote provider unreachable in this sandbox; showing labeled ${res.investment.dataSource}.`,
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to refresh market quote.');
    } finally {
      setRefreshing(false);
    }
  }

  async function handleQuickBuy(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const amt = Number(buyAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFeedback('Please enter a valid positive simulated amount.');
      return;
    }
    setBuying(true);
    setFeedback(null);
    try {
      await onSimulateBuy(selected.symbol, amt);
      setFeedback(`Simulated purchase of ${formatCurrency(amt)} in ${selected.symbol} added to your portfolio.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not simulate buy.');
    } finally {
      setBuying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          Investment Explorer
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Compare historical CAGR, volatility, Beta, Sharpe ratio, and composite risk scores across stocks, ETFs, and mutual funds.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbol, fund name, or sector..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['All', 'Stock', 'Mutual Fund', 'ETF'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by risk level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as typeof riskFilter)}
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-800"
          >
            <option value="All">All Risk Levels</option>
            <option value="Low">Low Risk (0–33)</option>
            <option value="Moderate">Moderate Risk (34–64)</option>
            <option value="High">High Risk (65–100)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Asset Table */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Asset</th>
                  <th className="py-3 px-3 font-medium">Category</th>
                  <th className="py-3 px-3 font-medium text-right">Price</th>
                  <th className="py-3 px-3 font-medium text-right">2Y CAGR</th>
                  <th className="py-3 px-3 font-medium text-right">Sharpe</th>
                  <th className="py-3 px-4 font-medium text-right">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                      No assets match your current search and filter criteria.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => {
                    const isSelected = selected?.symbol === item.symbol;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => {
                          setSelectedSymbol(item.symbol);
                          setFeedback(null);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-mono font-semibold text-slate-900">{item.symbol}</div>
                          <div className="text-xs text-slate-500 truncate max-w-[180px]">
                            {item.name}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {item.category} · {item.expectedHorizon}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                          {formatCurrency(item.currentPrice)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono tabular-nums ${
                            item.riskMetrics.cagr >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {formatPct(item.riskMetrics.cagr)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                          {item.riskMetrics.sharpeRatio.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                          {item.riskMetrics.riskScore}/100
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Asset Detail Inspector */}
        {selected && (
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">
                  {selected.category} · {selected.sector} · Horizon {selected.expectedHorizon}
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                  {selected.name} ({selected.symbol})
                </h2>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(selected.currentPrice)}
                </div>
                <div
                  className={`font-mono text-xs tabular-nums ${
                    selected.dayChangePct >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {formatPct(selected.dayChangePct, true)}
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{selected.description}</p>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-500">
                Source: <span className="font-medium text-slate-700">{selected.dataSource}</span>
              </span>
              <button
                type="button"
                onClick={handleRefreshQuote}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Refreshing...' : 'Refresh Quote'}
              </button>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={selected.historicalPrices.map((p) => ({
                    ...p,
                    label: formatMonthLabel(p.date),
                  }))}
                  margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    tickFormatter={(v) => `$${v}`}
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    formatter={(v) => [formatCurrency(Number(v ?? 0)), selected.symbol]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="price"
                    stroke="#1E40AF"
                    strokeWidth={2}
                    fill="#DBEAFE"
                    fillOpacity={0.45}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Quantitative Metrics Grid */}
            <div className="grid grid-cols-3 gap-3 border-y border-slate-100 py-4 text-xs">
              <div>
                <div className="text-slate-500">CAGR (2Y)</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {formatPct(selected.riskMetrics.cagr)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Volatility</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {formatPct(selected.riskMetrics.annualizedVolatility)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Beta vs SPY</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {selected.riskMetrics.beta.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Sharpe Ratio</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {selected.riskMetrics.sharpeRatio.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Max Drawdown</div>
                <div className="font-mono font-semibold text-red-700 mt-0.5 tabular-nums">
                  {formatPct(selected.riskMetrics.maxDrawdown)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Risk Score</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {selected.riskMetrics.riskScore}/100 ({selected.riskMetrics.riskLevel})
                </div>
              </div>
            </div>

            {/* Simulate Buy Form */}
            <form onSubmit={handleQuickBuy} className="space-y-3">
              <label className="block text-xs font-medium text-slate-700">
                Simulate Paper Purchase ({selected.symbol})
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500">
                    $
                  </span>
                  <input
                    type="number"
                    min={10}
                    step="any"
                    value={buyAmount}
                    onChange={(e) => setBuyAmount(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
                  />
                </div>
                <button
                  type="submit"
                  disabled={buying}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {buying ? 'Simulating...' : 'Simulate Buy'}
                </button>
              </div>
              {feedback && (
                <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  {feedback}
                </p>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
