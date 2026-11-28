import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type {
  FinancialGoal,
  InvestmentExperience,
  RiskTolerance,
  UserProfile,
} from '../types';
import { formatCurrency } from '../utils/format';

interface ProfileViewProps {
  user: UserProfile;
  portfolioValue: number;
  onUserUpdated: (user: UserProfile) => void;
}

export function ProfileView({ user, portfolioValue, onUserUpdated }: ProfileViewProps) {
  const [name, setName] = useState(user.name);
  const [experience, setExperience] = useState<InvestmentExperience>(user.investmentExperience);
  const [riskTolerance, setRiskTolerance] = useState<RiskTolerance>(user.riskTolerance);
  const [horizon, setHorizon] = useState(String(user.investmentHorizon));
  const [goalsText, setGoalsText] = useState(user.investmentGoals);
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('50000');
  const [durationYears, setDurationYears] = useState('5');
  const [goalBusy, setGoalBusy] = useState(false);

  useEffect(() => {
    api
      .getGoals()
      .then((res) => setGoals(res.goals))
      .catch(() => {});
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setProfileMsg(null);
    setProfileErr(null);
    try {
      const res = await api.updateProfile({
        name,
        investmentExperience: experience,
        riskTolerance,
        investmentHorizon: Number(horizon) || 5,
        investmentGoals: goalsText,
      });
      onUserUpdated(res.user);
      setProfileMsg('Investor profile updated.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!goalName.trim()) return;
    setGoalBusy(true);
    try {
      const res = await api.createGoal({
        goalName: goalName.trim(),
        targetAmount: Number(targetAmount) || 10000,
        investmentDurationYears: Number(durationYears) || 5,
      });
      setGoals((prev) => [res.goal, ...prev]);
      setGoalName('');
    } catch {
      // ignore invalid
    } finally {
      setGoalBusy(false);
    }
  }

  async function handleDeleteGoal(id: string) {
    try {
      await api.deleteGoal(id);
      setGoals((prev) => prev.filter((g) => g.id !== id));
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          Investor Profile &amp; Financial Goals
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your investment preferences, risk tolerance, and simulated wealth milestones.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Investor Preferences
          </h2>

          {profileErr && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {profileErr}
            </div>
          )}
          {profileMsg && (
            <div className="p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
              {profileMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-3 py-2 text-sm border border-slate-200 bg-slate-50 text-slate-500 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Risk Tolerance
              </label>
              <select
                value={riskTolerance}
                onChange={(e) => setRiskTolerance(e.target.value as RiskTolerance)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
              >
                <option value="Conservative">Conservative</option>
                <option value="Moderate">Moderate</option>
                <option value="Aggressive">Aggressive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Experience Level
              </label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value as InvestmentExperience)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Target Investment Horizon (Years)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={horizon}
              onChange={(e) => setHorizon(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Primary Investment Objective
            </label>
            <textarea
              rows={2}
              value={goalsText}
              onChange={(e) => setGoalsText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-medium text-white bg-blue-800 rounded-lg hover:bg-blue-900 transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>

        {/* Financial Goals Tracker */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Financial Goals Tracker
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Measured live against your simulated portfolio value ({formatCurrency(portfolioValue)})
            </p>
          </div>

          <form onSubmit={handleCreateGoal} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-slate-700 mb-1">Goal Name</label>
              <input
                type="text"
                required
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="Retirement Fund"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">Target ($)</label>
              <input
                type="number"
                min={100}
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={goalBusy}
                className="w-full px-3 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                Add Goal
              </button>
            </div>
          </form>

          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {goals.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No financial goals added yet.
              </div>
            ) : (
              goals.map((g) => {
                const progress =
                  g.targetAmount > 0 ? Math.min(100, (portfolioValue / g.targetAmount) * 100) : 0;
                return (
                  <div key={g.id} className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{g.goalName}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          Target: {formatCurrency(g.targetAmount)} · {g.investmentDurationYears} yr horizon
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono font-semibold text-blue-800 tabular-nums">
                          {progress.toFixed(1)}%
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(g.id)}
                          aria-label={`Delete ${g.goalName}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-800" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
