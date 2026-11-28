import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ShieldCheck, X } from 'lucide-react';
import { auth, googleAuthProvider } from '../lib/firebase';
import { api, setAuthToken } from '../services/api';
import type { InvestmentExperience, RiskTolerance, UserProfile } from '../types';

interface AuthModalProps {
  initialMode: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}

export function AuthModal({ initialMode, onClose, onSuccess }: AuthModalProps) {
  const [mode] = useState<'login' | 'register'>(initialMode);
  const [riskTolerance, setRiskTolerance] = useState<RiskTolerance>('Moderate');
  const [investmentExperience, setInvestmentExperience] =
    useState<InvestmentExperience>('Beginner');
  const [investmentHorizon, setInvestmentHorizon] = useState('5');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setError(null);
    setLoading(true);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await credential.user.getIdToken();
      setAuthToken(idToken);

      if (mode === 'register') {
        const res = await api.updateProfile({
          riskTolerance,
          investmentExperience,
          investmentHorizon: Number(investmentHorizon) || 5,
        });
        onSuccess(res.user);
      } else {
        const res = await api.getMe();
        onSuccess(res.user);
      }
    } catch (err) {
      setAuthToken(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or could not be completed.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo() {
    setError(null);
    setLoading(true);
    try {
      const res = await api.demoLogin();
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start demo session.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="auth-modal-title" className="font-display text-lg font-semibold text-slate-900">
            {mode === 'login' ? 'Sign in to WealthWise-AI' : 'Get Started with WealthWise-AI'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <p className="text-sm text-slate-600 leading-relaxed">
            Sign in with your Google account to persist your paper portfolio, AI investment
            analyses, and financial goals securely across sessions.
          </p>

          {mode === 'register' && (
            <div className="space-y-3 pt-1 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700 pt-2">
                Initial Investor Profile (Editable Anytime)
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Risk Profile
                  </label>
                  <select
                    value={riskTolerance}
                    onChange={(e) => setRiskTolerance(e.target.value as RiskTolerance)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
                  >
                    <option value="Conservative">Conservative</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Aggressive">Aggressive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Experience
                  </label>
                  <select
                    value={investmentExperience}
                    onChange={(e) =>
                      setInvestmentExperience(e.target.value as InvestmentExperience)
                    }
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Horizon (Yrs)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={investmentHorizon}
                    onChange={(e) => setInvestmentHorizon(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Continue with Google'}</span>
          </button>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Prefer a pre-populated paper account?</span>
            <button
              type="button"
              onClick={handleDemo}
              disabled={loading}
              className="font-medium text-blue-800 hover:text-blue-950 cursor-pointer"
            >
              Launch Paper Sandbox →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
