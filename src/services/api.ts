import type {
  FinancialGoal,
  InvestmentAsset,
  InvestmentExperience,
  PortfolioSummary,
  RecommendationAnalysis,
  RiskMetrics,
  RiskTolerance,
  UserProfile,
} from '../types';

let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryAuthToken) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(`Unexpected server response (${res.status})`);
  }

  if (!res.ok) {
    const msg =
      typeof json.error === 'string' ? json.error : `Request failed with status ${res.status}`;
    throw new Error(msg);
  }

  return json as T;
}

export const api = {
  // Auth & Profile Bootstrap
  async demoLogin(): Promise<{ token: string; user: UserProfile }> {
    const data = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/demo', {
      method: 'POST',
    });
    setAuthToken(data.token);
    return data;
  },

  async getMe(): Promise<{ user: UserProfile }> {
    return apiRequest<{ user: UserProfile }>('/api/auth/me');
  },

  // Profile & Goals
  async updateProfile(payload: {
    name?: string;
    riskTolerance?: RiskTolerance;
    investmentExperience?: InvestmentExperience;
    investmentGoals?: string;
    investmentHorizon?: number;
  }): Promise<{ user: UserProfile }> {
    return apiRequest<{ user: UserProfile }>('/api/users/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async getGoals(): Promise<{ goals: FinancialGoal[] }> {
    return apiRequest<{ goals: FinancialGoal[] }>('/api/users/goals');
  },

  async createGoal(payload: {
    goalName: string;
    targetAmount: number;
    investmentDurationYears: number;
  }): Promise<{ goal: FinancialGoal }> {
    return apiRequest<{ goal: FinancialGoal }>('/api/users/goals', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteGoal(goalId: string): Promise<{ success: boolean }> {
    return apiRequest<{ success: boolean }>(`/api/users/goals/${encodeURIComponent(goalId)}`, {
      method: 'DELETE',
    });
  },

  // Investments & Market
  async getInvestments(params?: {
    category?: string;
    risk?: string;
    q?: string;
  }): Promise<{ investments: InvestmentAsset[] }> {
    const search = new URLSearchParams();
    if (params?.category) search.set('category', params.category);
    if (params?.risk) search.set('risk', params.risk);
    if (params?.q) search.set('q', params.q);
    const qs = search.toString();
    return apiRequest<{ investments: InvestmentAsset[] }>(
      `/api/investments${qs ? `?${qs}` : ''}`,
    );
  },

  async refreshMarketHistorical(symbol: string): Promise<{ investment: InvestmentAsset }> {
    return apiRequest<{ investment: InvestmentAsset }>(
      `/api/market/historical/${encodeURIComponent(symbol)}`,
    );
  },

  // Portfolio
  async getPortfolio(): Promise<{ portfolio: PortfolioSummary }> {
    return apiRequest<{ portfolio: PortfolioSummary }>('/api/portfolio');
  },

  async addPortfolioHolding(payload: {
    symbol: string;
    quantity?: number;
    dollarAmount?: number;
    purchasePrice?: number;
  }): Promise<{ portfolio: PortfolioSummary }> {
    return apiRequest<{ portfolio: PortfolioSummary }>('/api/portfolio/add', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async applyBatchAllocations(
    items: { symbol: string; allocatedAmount: number }[],
  ): Promise<{ portfolio: PortfolioSummary; addedCount: number }> {
    return apiRequest<{ portfolio: PortfolioSummary; addedCount: number }>(
      '/api/portfolio/apply-batch',
      {
        method: 'POST',
        body: JSON.stringify({ items }),
      },
    );
  },

  async removePortfolioHolding(holdingId: string): Promise<{ portfolio: PortfolioSummary }> {
    return apiRequest<{ portfolio: PortfolioSummary }>(
      `/api/portfolio/${encodeURIComponent(holdingId)}`,
      {
        method: 'DELETE',
      },
    );
  },

  // Analysis
  async runRiskAnalysis(symbol?: string): Promise<{
    portfolioRiskMetrics?: RiskMetrics | null;
    riskMetrics?: RiskMetrics;
  }> {
    return apiRequest('/api/analysis/risk', {
      method: 'POST',
      body: JSON.stringify(symbol ? { symbol } : {}),
    });
  },

  async runRecommendations(payload: {
    investmentAmount: number;
    riskTolerance: RiskTolerance;
    investmentHorizon: number;
  }): Promise<{ analysis: RecommendationAnalysis }> {
    return apiRequest<{ analysis: RecommendationAnalysis }>('/api/analysis/recommendations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getAnalysisHistory(): Promise<{ history: RecommendationAnalysis[] }> {
    return apiRequest<{ history: RecommendationAnalysis[] }>('/api/analysis/history');
  },
};
