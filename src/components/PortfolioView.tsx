import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { InvestmentAsset, PortfolioSummary } from '../types';
import { formatCurrency, formatPct, formatShortDate } from '../utils/format';

interface PortfolioViewProps {
  portfolio: PortfolioSummary | null;
  investments: InvestmentAsset[];
  onAddHolding: (payload: {
    symbol: string;
    quantity?: number;
    dollarAmount?: number;
    purchasePrice?: number;
  }) => Promise<void>;
  onRemoveHolding: (holdingId: string) => Promise<void>;
}

export function PortfolioView({
  portfolio,
  investments,
  onAddHolding,
  onRemoveHolding,
}: PortfolioViewProps) {
  const [symbol, setSymbol] = useState(investments[0]?.symbol || 'SPY');
  const [entryMode, setEntryMode] = useState<'dollar' | 'shares'>('dollar');
  const [amountValue, setAmountValue] = useState('2500');
  const [customPrice, setCustomPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const selectedAsset = investments.find((i) => i.symbol === symbol);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const val = Number(amountValue);
    if (!Number.isFinite(val) || val <= 0) {
      setError('Please enter a valid positive amount or share quantity.');
      return;
    }

    const parsedCustomPrice = customPrice.trim() ? Number(customPrice) : undefined;
    if (
      parsedCustomPrice !== undefined &&
      (!Number.isFinite(parsedCustomPrice) || parsedCustomPrice <= 0)
    ) {
      setError('Custom purchase price must be a positive number.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddHolding({
        symbol,
        ...(entryMode === 'dollar' ? { dollarAmount: val } : { quantity: val }),
        ...(parsedCustomPrice ? { purchasePrice: parsedCustomPrice } : {}),
      });
      setMessage(`Simulated position in ${symbol} added to your paper portfolio.`);
      setCustomPrice('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add simulated holding.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(id: string, assetSymbol: string) {
    setError(null);
    setMessage(null);
    setRemovingId(id);
    try {
      await onRemoveHolding(id);
      setMessage(`Closed simulated ${assetSymbol} position and recorded paper SELL transaction.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove holding.');
    } finally {
      setRemovingId(null);
    }
  }

  const holdings = portfolio?.holdings ?? [];
  const transactions = portfolio?.recentTransactions ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          Portfolio Management
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Simulate paper investments, monitor individual asset profit/loss, and review your transaction ledger.
        </p>
      </div>

      {/* Add Simulated Position Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Add Simulated Investment
          </h2>
          {selectedAsset && (
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Current Quote ({selectedAsset.symbol}): {formatCurrency(selectedAsset.currentPrice)}
            </span>
          )}
        </div>

        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Asset</label>
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
            >
              {investments.map((asset) => (
                <option key={asset.id} value={asset.symbol}>
                  {asset.symbol} — {asset.name} ({asset.category})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Input By</label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setEntryMode('dollar')}
                className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  entryMode === 'dollar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Dollars
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('shares')}
                className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  entryMode === 'shares'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Shares
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {entryMode === 'dollar' ? 'Amount ($)' : 'Shares'}
            </label>
            <input
              type="number"
              min="0.01"
              step="any"
              required
              value={amountValue}
              onChange={(e) => setAmountValue(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Entry Price (Optional)
            </label>
            <input
              type="number"
              min="0.01"
              step="any"
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
              placeholder={selectedAsset ? String(selectedAsset.currentPrice) : 'Market'}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {submitting ? 'Adding...' : 'Simulate Buy'}
            </button>
          </div>
        </div>
      </form>

      {/* Active Holdings Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Active Paper Holdings ({holdings.length})
          </h2>
          <div className="text-xs font-mono text-slate-600 tabular-nums">
            Total Value: {formatCurrency(portfolio?.totalValue ?? 0)}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 px-6 font-medium">Asset</th>
                <th className="py-3 px-4 font-medium text-right">Shares</th>
                <th className="py-3 px-4 font-medium text-right">Avg Buy</th>
                <th className="py-3 px-4 font-medium text-right">Current</th>
                <th className="py-3 px-4 font-medium text-right">Value</th>
                <th className="py-3 px-4 font-medium text-right">Weight</th>
                <th className="py-3 px-4 font-medium text-right">Unrealized P&amp;L</th>
                <th className="py-3 px-6 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {holdings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                    No simulated holdings yet. Use the form above to add your first paper position.
                  </td>
                </tr>
              ) : (
                holdings.map((h) => {
                  const isGain = h.profitLoss >= 0;
                  return (
                    <tr key={h.id} className="hover:bg-slate-50">
                      <td className="py-3 px-6">
                        <div className="font-mono font-semibold text-slate-900">{h.symbol}</div>
                        <div className="text-xs text-slate-500">
                          {h.assetName} · {h.category}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {h.quantity.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {formatCurrency(h.purchasePrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(h.currentPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-slate-900">
                        {formatCurrency(h.currentValue)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {h.weightPct.toFixed(1)}%
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums ${
                          isGain ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        <div>{formatCurrency(h.profitLoss)}</div>
                        <div className="text-xs">
                          {formatPct(h.profitLossPct, true)} ({isGain ? 'Gain' : 'Loss'})
                        </div>
                      </td>
                      <td className="py-3 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemove(h.id, h.symbol)}
                          disabled={removingId === h.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{removingId === h.id ? 'Closing...' : 'Sell'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Paper Transaction History
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 px-6 font-medium">Asset</th>
                <th className="py-2.5 px-4 font-medium">Type</th>
                <th className="py-2.5 px-4 font-medium text-right">Quantity</th>
                <th className="py-2.5 px-4 font-medium text-right">Execution Price</th>
                <th className="py-2.5 px-4 font-medium text-right">Total</th>
                <th className="py-2.5 px-6 font-medium text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                    No paper transactions recorded yet.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-6">
                      <span className="font-mono font-semibold text-slate-900">{tx.symbol}</span>
                      <span className="text-slate-400 mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-500">{tx.asset}</span>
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
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatCurrency(tx.price)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrency(tx.totalAmount)}
                    </td>
                    <td className="py-2.5 px-6 text-right text-xs text-slate-500 tabular-nums">
                      {formatShortDate(tx.timestamp)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
