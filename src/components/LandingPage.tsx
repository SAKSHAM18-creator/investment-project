import { useState } from 'react';
import { ArrowRight, BarChart3, ShieldCheck, TrendingUp } from 'lucide-react';

interface LandingPageProps {
  onOpenAuth: (mode: 'register' | 'login') => void;
  onStartDemo: () => void;
  demoLoading: boolean;
}

export function LandingPage({ onOpenAuth, onStartDemo, demoLoading }: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            WealthWise-AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#platform"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Platform
            </a>
            <a
              href="#methodology"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Risk Engine
            </a>
            <a
              href="#ai-analysis"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              AI Analysis
            </a>
            <a
              href="#simulation"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Paper Ledger
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium text-slate-500 tracking-wide mb-4">
                  Paper-Investing Simulation · Quantitative Risk Modeling · AI Synthesis
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-slate-900 leading-[1.1] text-balance"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
                >
                  Disciplined portfolio decisions backed by quantitative risk math.
                </h1>
                <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                  WealthWise-AI helps you evaluate stocks, ETFs, and mutual funds using historical
                  CAGR, annualized volatility, Beta, Sharpe ratio, and maximum drawdown—paired with
                  personalized AI portfolio analysis in a risk-free paper trading workspace.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors cursor-pointer"
                  >
                    Create Free Account
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="px-5 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={onStartDemo}
                    disabled={demoLoading}
                    className="px-4 py-2.5 text-sm font-medium text-blue-800 hover:text-blue-950 underline underline-offset-4 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {demoLoading ? 'Loading Sandbox...' : 'Launch Paper Sandbox'}
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-3 gap-6">
                <div>
                  <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    0–100
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Composite Risk Scale</div>
                </div>
                <div>
                  <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    14 Assets
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Stocks, ETFs & Mutual Funds</div>
                </div>
                <div>
                  <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    100% Paper
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Zero Real Money Risk</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] lg:min-h-[440px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_wealth_architecture_1795883794292.jpg"
                    alt="Modern private wealth advisory workspace overlooking city skyline"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-900 to-slate-800 text-white">
                    <BarChart3 className="w-10 h-10 text-blue-300 mb-3" />
                    <p className="font-display text-lg font-semibold">
                      WealthWise-AI Quantitative Studio
                    </p>
                    <p className="text-sm text-slate-300 mt-1 text-center max-w-sm">
                      Paper-investing simulation and risk analytics across equities, ETFs, and
                      index mutual funds.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Full-width 4-Column Quantitative Strip */}
        <section id="platform" className="border-y border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="text-xs font-medium text-slate-500 mb-1.5">01. Return Analytics</div>
              <div className="font-display text-base font-semibold text-slate-900">
                Daily, Monthly & CAGR
              </div>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Track compounded multi-year growth rates alongside annualized return consistency.
              </p>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500 mb-1.5">02. Risk Modeling</div>
              <div className="font-display text-base font-semibold text-slate-900">
                Volatility, Beta & Sharpe
              </div>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Measure sensitivity against the S&P 500 benchmark and risk-adjusted return per unit
                of volatility.
              </p>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500 mb-1.5">
                03. Downside Protection
              </div>
              <div className="font-display text-base font-semibold text-slate-900">
                Maximum Drawdown & HHI
              </div>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Quantify worst historical peak-to-trough declines and portfolio concentration
                balance.
              </p>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500 mb-1.5">04. Safe Simulation</div>
              <div className="font-display text-base font-semibold text-slate-900">
                Paper Portfolio Ledger
              </div>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Simulate buys, track unrealized P&L, and measure progress toward financial goals
                without real capital.
              </p>
            </div>
          </div>
        </section>

        {/* Mechanism-to-Outcome Bento Section */}
        <section id="methodology" className="max-w-7xl mx-auto px-6 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How WealthWise-AI evaluates every opportunity
            </h2>
            <p className="text-slate-600 mt-2 text-base">
              Transparent mathematical formulas paired with AI reasoning—never black-box predictions.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div
              id="ai-analysis"
              className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <span className="text-xs font-medium text-slate-500">
                    Transparent Risk Score Formula · 0 to 100 Scale
                  </span>
                  <ShieldCheck className="w-5 h-5 text-blue-800 shrink-0" />
                </div>
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  Every risk score decomposes into verifiable market metrics
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Instead of opaque labels, each asset and simulated portfolio receives a 0–100 score
                  calculated directly from 24-month return series:
                </p>

                <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 font-medium">Annualized Volatility Weight</span>
                    <span className="font-mono text-slate-900 tabular-nums">45%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-800" style={{ width: '45%' }} />
                  </div>

                  <div className="flex items-center justify-between text-sm pt-2">
                    <span className="text-slate-700 font-medium">
                      Maximum Drawdown Severity Weight
                    </span>
                    <span className="font-mono text-slate-900 tabular-nums">30%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-slate-700" style={{ width: '30%' }} />
                  </div>

                  <div className="flex items-center justify-between text-sm pt-2">
                    <span className="text-slate-700 font-medium">
                      Benchmark Beta Exposure Weight (vs SPY)
                    </span>
                    <span className="font-mono text-slate-900 tabular-nums">25%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-slate-400" style={{ width: '25%' }} />
                  </div>
                </div>
              </div>

              <p className="mt-6 text-xs text-slate-500 border-t border-slate-100 pt-4">
                Note: Quantitative risk scores reflect historical variability and are not guaranteed
                predictions of future market losses.
              </p>
            </div>

            <div
              id="simulation"
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <span className="text-xs font-medium text-slate-500">
                    Personalized AI Portfolio Synthesis
                  </span>
                  <TrendingUp className="w-5 h-5 text-emerald-700 shrink-0" />
                </div>
                <h3 className="font-display text-xl font-semibold text-slate-900">
                  Tailored to your capital, horizon, and risk profile
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Select Conservative, Moderate, or Aggressive tolerance and enter any simulated
                  amount. Our engine balances fixed income, broad index funds, and individual
                  equities, then generates an objective written rationale.
                </p>

                <div className="mt-6 border border-slate-200 rounded-lg divide-y divide-slate-100">
                  <div className="px-4 py-3 flex items-center justify-between text-sm">
                    <span className="text-slate-600">Conservative Profile</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      ~45% Bonds · 37% Index
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between text-sm">
                    <span className="text-slate-600">Moderate Profile</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      ~20% Bonds · 45% Index
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between text-sm">
                    <span className="text-slate-600">Aggressive Profile</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      ~5% Bonds · 60% Growth
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                <span className="text-xs text-slate-500">Paper simulation · No real trades</span>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="text-sm font-medium text-blue-800 hover:text-blue-950 cursor-pointer whitespace-nowrap"
                >
                  Open Simulator →
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-display font-semibold text-slate-900">WealthWise-AI</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>Paper-Investing & Portfolio Analytics Platform</span>
          </div>
          <div>
            Educational simulation only. Does not accept deposits, hold funds, or execute real
            brokerage orders.
          </div>
        </div>
      </footer>
    </div>
  );
}
