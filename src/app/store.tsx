import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { fetchRealtimeNav, fetchHistoryNav } from './utils/fundApi';

// Types
export interface FundBasicInfo {
  code: string;
  name: string;
  latestNav: number;
  dailyChangeRate: number;
  historyNav: { date: string; nav: number }[];
}

export interface Transaction {
  id: string;
  fundCode: string;
  date: string;
  type: 'buy' | 'sell';
  amount: number;
  nav: number; // Net Asset Value at time of transaction
  shares: number; // Calculated: amount / nav
}

export interface Target {
  id: string;
  fundCode: string;
  type: 'amount' | 'rate';
  value: number;
  createdAt: string;
}

export interface FundHolding {
  code: string;
  addedAt: string;
}

interface AppState {
  holdings: FundHolding[];
  transactions: Transaction[];
  targets: Target[];
  loadedFunds: Record<string, FundBasicInfo>;
}

interface AppContextType extends AppState {
  addHolding: (code: string, name: string) => Promise<void>;
  removeHolding: (code: string) => void;
  addTransaction: (tx: Omit<Transaction, 'id' | 'shares'>) => void;
  removeTransaction: (id: string) => void;
  updateTransaction: (id: string, tx: Partial<Omit<Transaction, 'id' | 'shares'>>) => void;
  addTarget: (target: Omit<Target, 'id' | 'createdAt'>) => void;
  getFundData: (code: string) => FundBasicInfo | undefined;
  getCalculatedHolding: (code: string) => CalculatedHolding | null;
  getTransactions: (code: string) => Transaction[];
  refreshFundData: (code: string, name: string) => Promise<void>;
}

export interface CalculatedHolding {
  code: string;
  name: string;
  holdingShares: number;
  averageCost: number;
  holdingAmount: number;
  costAmount: number;
  totalReturn: number;
  returnRate: number;
  latestNav: number;
  dailyChangeRate: number;
  addedAt: string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('fund_app_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed.loadedFunds) parsed.loadedFunds = {};
        return parsed;
      } catch (e) {
        console.error('Failed to parse saved state', e);
      }
    }
    // Default initial state
    return { holdings: [], transactions: [], targets: [], loadedFunds: {} };
  });

  useEffect(() => {
    localStorage.setItem('fund_app_state', JSON.stringify(state));
  }, [state]);

  const refreshFundData = async (code: string, name: string) => {
    try {
      const [realtime, history] = await Promise.all([
        fetchRealtimeNav(code),
        fetchHistoryNav(code, 1, 30)
      ]);

      const fundInfo: FundBasicInfo = {
        code,
        name: realtime?.name || name || '未知基金',
        latestNav: realtime?.dwjz ? parseFloat(realtime.dwjz) : 0,
        dailyChangeRate: realtime?.gszzl ? parseFloat(realtime.gszzl) : 0,
        historyNav: []
      };

      if (history?.Data?.LSJZList) {
        fundInfo.historyNav = history.Data.LSJZList.map((item: any) => ({
          date: item.FSRQ,
          nav: parseFloat(item.DWJZ) || 0
        })).reverse(); // reverse to make chronological
      } else {
        // Fallback to empty chart data if history failed
        fundInfo.historyNav = Array.from({ length: 30 }).map((_, i) => ({
          date: new Date(Date.now() - (29 - i) * 86400000).toISOString().split('T')[0],
          nav: fundInfo.latestNav
        }));
      }

      setState(s => ({
        ...s,
        loadedFunds: {
          ...s.loadedFunds,
          [code]: fundInfo
        }
      }));
    } catch (e) {
      console.error('Error fetching data for fund:', code, e);
      // Create empty fallback
      setState(s => ({
        ...s,
        loadedFunds: {
          ...s.loadedFunds,
          [code]: {
            code,
            name: name || '未知基金',
            latestNav: 0,
            dailyChangeRate: 0,
            historyNav: Array.from({ length: 30 }).map((_, i) => ({
              date: new Date(Date.now() - (29 - i) * 86400000).toISOString().split('T')[0],
              nav: 0
            }))
          }
        }
      }));
    }
  };

  // Initial load data for existing holdings
  useEffect(() => {
    state.holdings.forEach(h => {
      // Don't block mounting, just trigger refreshes in background
      refreshFundData(h.code, state.loadedFunds[h.code]?.name || '');
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addHolding = async (code: string, name: string) => {
    if (state.holdings.some(h => h.code === code)) return;
    setState(s => ({
      ...s,
      holdings: [{ code, addedAt: new Date().toISOString() }, ...s.holdings]
    }));
    await refreshFundData(code, name);
  };

  const removeHolding = (code: string) => {
    setState(s => ({
      ...s,
      holdings: s.holdings.filter(h => h.code !== code),
      // Optionally clean up transactions and targets?
      // transactions: s.transactions.filter(t => t.fundCode !== code),
      // targets: s.targets.filter(t => t.fundCode !== code)
    }));
  };

  const addTransaction = (tx: Omit<Transaction, 'id' | 'shares'>) => {
    const newTx: Transaction = {
      ...tx,
      id: Math.random().toString(36).substr(2, 9),
      shares: tx.amount / tx.nav
    };
    setState(s => ({
      ...s,
      transactions: [...s.transactions, newTx]
    }));
  };

  const removeTransaction = (id: string) => {
    setState(s => ({
      ...s,
      transactions: s.transactions.filter(t => t.id !== id)
    }));
  };

  const updateTransaction = (id: string, partialTx: Partial<Omit<Transaction, 'id' | 'shares'>>) => {
    setState(s => ({
      ...s,
      transactions: s.transactions.map(t => {
        if (t.id === id) {
          const merged = { ...t, ...partialTx };
          merged.shares = merged.amount / merged.nav;
          return merged;
        }
        return t;
      })
    }));
  };

  const addTarget = (target: Omit<Target, 'id' | 'createdAt'>) => {
    const newTarget: Target = {
      ...target,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString()
    };
    setState(s => ({
      ...s,
      targets: [newTarget, ...s.targets]
    }));
  };

  const getFundData = (code: string) => state.loadedFunds[code];

  const getTransactions = (code: string) => {
    return state.transactions.filter(t => t.fundCode === code).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const getCalculatedHolding = (code: string): CalculatedHolding | null => {
    const fund = getFundData(code);
    const holding = state.holdings.find(h => h.code === code);
    if (!fund || !holding) return null;

    const txs = getTransactions(code);
    let holdingShares = 0;
    let totalCost = 0;

    txs.forEach(t => {
      if (t.type === 'buy') {
        holdingShares += t.shares;
        totalCost += t.amount;
      } else if (t.type === 'sell') {
        const avgCost = holdingShares > 0 ? totalCost / holdingShares : 0;
        holdingShares -= t.shares;
        totalCost -= (avgCost * t.shares);
      }
    });

    holdingShares = Math.max(0, holdingShares);
    totalCost = Math.max(0, totalCost);

    const averageCost = holdingShares > 0 ? totalCost / holdingShares : 0;
    const holdingAmount = holdingShares * fund.latestNav;
    const costAmount = holdingShares * averageCost;
    const totalReturn = holdingAmount - costAmount;
    const returnRate = costAmount > 0 ? (totalReturn / costAmount) * 100 : 0;

    return {
      code: fund.code,
      name: fund.name,
      holdingShares,
      averageCost,
      holdingAmount,
      costAmount,
      totalReturn,
      returnRate,
      latestNav: fund.latestNav,
      dailyChangeRate: fund.dailyChangeRate,
      addedAt: holding.addedAt
    };
  };

  return (
    <AppContext.Provider value={{
      ...state,
      addHolding, removeHolding, addTransaction, removeTransaction, updateTransaction, addTarget,
      getFundData, getCalculatedHolding, getTransactions, refreshFundData
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppStore = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppStore must be used within an AppProvider');
  }
  return context;
};
