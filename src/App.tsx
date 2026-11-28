import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Activity,
  Briefcase,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { auth } from './lib/firebase';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { DashboardView, type WorkspaceTab } from './components/DashboardView';
import { ExplorerView } from './components/ExplorerView';
import { AnalysisView } from './components/AnalysisView';
import { PortfolioView } from './components/PortfolioView';
import { RiskView } from './components/RiskView';
import { ProfileView } from './components/ProfileView';
import { api, setAuthToken } from './services/api';
import type { InvestmentAsset, PortfolioSummary, UserProfile } from './types';

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'explorer', label: 'Explorer', icon: Compass },
  { id: 'analysis', label: 'AI Analysis', icon: Sparkles },
  { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
  { id: 'risk', label: 'Risk Analytics', icon: Activity },
  { id: 'profile', label: 'Profile & Goals', icon: UserIcon },
];

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [investments, setInvestments] = useState<InvestmentAsset[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioSummary | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const token = await fbUser.getIdToken();
          setAuthToken(token);
          const res = await api.getMe();
          setUser(res.user);
        } catch {
          setAuthToken(null);
        }
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    setDataLoading(true);
    setGlobalError(null);
    try {
      const [invRes, portRes] = await Promise.all([api.getInvestments(), api.getPortfolio()]);
      setInvestments(invRes.investments);
      setPortfolio(portRes.portfolio);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Unable to load workspace data.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadWorkspaceData();
    }
  }, [user, loadWorkspaceData]);

  async function handleDemoLaunch() {
    setDemoLoading(true);
    setGlobalError(null);
    try {
      const res = await api.demoLogin();
      setUser(res.user);
      setActiveTab('overview');
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Could not launch demo workspace.');
    } finally {
      setDemoLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
    } catch {
      // ignore if sandbox session
    }
    setAuthToken(null);
    setUser(null);
    setPortfolio(null);
    setActiveTab('overview');
  }

  async function handleAddHolding(payload: {
    symbol: string;
    quantity?: number;
    dollarAmount?: number;
    purchasePrice?: number;
  }) {
    const res = await api.addPortfolioHolding(payload);
    setPortfolio(res.portfolio);
  }

  async function handleSimulateBuy(symbol: string, dollarAmount: number) {
    const res = await api.addPortfolioHolding({ symbol, dollarAmount });
    setPortfolio(res.portfolio);
  }

  async function handleApplyAllocations(items: { symbol: string; allocatedAmount: number }[]) {
    const res = await api.applyBatchAllocations(items);
    setPortfolio(res.portfolio);
  }

  async function handleRemoveHolding(holdingId: string) {
    const res = await api.removePortfolioHolding(holdingId);
    setPortfolio(res.portfolio);
  }

  function handleInvestmentUpdated(updated: InvestmentAsset) {
    setInvestments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  }

  if (!authReady && !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading WealthWise-AI...
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LandingPage
          onOpenAuth={(mode) => setAuthModalMode(mode)}
          onStartDemo={handleDemoLaunch}
          demoLoading={demoLoading}
        />
        {authModalMode && (
          <AuthModal
            initialMode={authModalMode}
            onClose={() => setAuthModalMode(null)}
            onSuccess={(authedUser) => {
              setUser(authedUser);
              setAuthModalMode(null);
              setActiveTab('overview');
            }}
          />
        )}
      </>
    );
  }

  const currentTabMeta = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-slate-200 shrink-0">
        <div className="px-6 py-5 border-b border-slate-200">
          <div className="font-display text-lg font-bold tracking-tight text-slate-900">
            WealthWise-AI
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Paper Investment Studio</div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-800' : 'text-slate-400'}`} />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-3">
          <div>
            Paper-trading simulation only. No real money or live brokerage orders.
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-xs bg-white border-r border-slate-200 flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display text-base font-bold text-slate-900">WealthWise-AI</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active ? 'bg-blue-50 text-blue-900' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              <span>WealthWise-AI</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-medium text-slate-900">{currentTabMeta.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-2.5 text-left hover:bg-slate-50 px-2 py-1 rounded-lg transition-colors cursor-pointer"
            >
              {!avatarFailed ? (
                <img
                  src="/src/assets/images/investor_avatar_profile_1795883793997.jpg"
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-8 h-8 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-blue-800 text-white text-xs font-semibold flex items-center justify-center">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="hidden sm:block">
                <div className="text-xs font-semibold text-slate-900 leading-tight">{user.name}</div>
                <div className="text-[11px] text-slate-500 leading-tight">
                  {user.riskTolerance} Profile
                </div>
              </div>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {globalError && (
            <div className="mb-6 p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-4">
              <span>{globalError}</span>
              <button
                type="button"
                onClick={loadWorkspaceData}
                className="text-xs font-medium underline cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <DashboardView
              user={user}
              portfolio={portfolio}
              loading={dataLoading}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'explorer' && (
            <ExplorerView
              investments={investments}
              onInvestmentUpdated={handleInvestmentUpdated}
              onSimulateBuy={handleSimulateBuy}
            />
          )}

          {activeTab === 'analysis' && (
            <AnalysisView
              user={user}
              onApplyAllocations={handleApplyAllocations}
              onSimulateBuy={handleSimulateBuy}
            />
          )}

          {activeTab === 'portfolio' && (
            <PortfolioView
              portfolio={portfolio}
              investments={investments}
              onAddHolding={handleAddHolding}
              onRemoveHolding={handleRemoveHolding}
            />
          )}

          {activeTab === 'risk' && <RiskView portfolio={portfolio} />}

          {activeTab === 'profile' && (
            <ProfileView
              user={user}
              portfolioValue={portfolio?.totalValue ?? 0}
              onUserUpdated={setUser}
            />
          )}
        </main>
      </div>
    </div>
  );
}
