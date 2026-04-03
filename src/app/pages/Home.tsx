import React, { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { Settings, TrendingUp, TrendingDown, ArrowRight, Wallet } from 'lucide-react';
import { useAppStore, CalculatedHolding } from '../store';

function formatCurrency(num: number) {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(num);
}

function formatPercent(num: number) {
  return `${num > 0 ? '+' : ''}${num.toFixed(2)}%`;
}

export const Home = () => {
  const navigate = useNavigate();
  const { holdings, getCalculatedHolding } = useAppStore();

  const calculatedHoldings: CalculatedHolding[] = useMemo(() => {
    return holdings
      .map(h => getCalculatedHolding(h.code))
      .filter((h): h is CalculatedHolding => h !== null)
      .sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
  }, [holdings, getCalculatedHolding]);

  const totalHoldingAmount = calculatedHoldings.reduce((sum, h) => sum + h.holdingAmount, 0);
  const totalCostAmount = calculatedHoldings.reduce((sum, h) => sum + h.costAmount, 0);
  const totalReturn = totalHoldingAmount - totalCostAmount;
  const totalReturnRate = totalCostAmount > 0 ? (totalReturn / totalCostAmount) * 100 : 0;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-300">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-text-100 tracking-tight">我的持仓</h2>
          <p className="text-text-200 mt-1">你的财富积累历程</p>
        </div>
        <button
          onClick={() => navigate('/manage')}
          className="flex items-center gap-2 px-4 py-2 bg-bg-200 border border-primary-300 text-text-100 rounded-lg hover:bg-bg-100 hover:border-primary-200 transition-all font-medium shadow-sm"
        >
          <Settings size={18} />
          <span>管理基金</span>
        </button>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-bg-200 p-6 rounded-2xl border border-primary-300 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-text-200 mb-4">
            <Wallet size={20} />
            <span className="font-medium">总持仓金额</span>
          </div>
          <div className="text-3xl font-bold text-text-100">
            {formatCurrency(totalHoldingAmount)}
          </div>
        </div>
        <div className="bg-bg-200 p-6 rounded-2xl border border-primary-300 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-text-200 mb-4">
            <TrendingUp size={20} />
            <span className="font-medium">总收益金额</span>
          </div>
          <div className={`text-3xl font-bold ${totalReturn > 0 ? 'text-red-500' : totalReturn < 0 ? 'text-green-500' : 'text-text-100'}`}>
            {totalReturn > 0 ? '+' : ''}{formatCurrency(totalReturn)}
          </div>
        </div>
        <div className="bg-bg-200 p-6 rounded-2xl border border-primary-300 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-text-200 mb-4">
            <TrendingUp size={20} />
            <span className="font-medium">总收益率</span>
          </div>
          <div className={`text-3xl font-bold ${totalReturnRate > 0 ? 'text-red-500' : totalReturnRate < 0 ? 'text-green-500' : 'text-text-100'}`}>
            {formatPercent(totalReturnRate)}
          </div>
        </div>
      </div>

      {/* Fund List */}
      <div>
        <h3 className="text-lg font-bold text-text-100 mb-4 flex items-center gap-2">
          <span>基金列表</span>
          <span className="text-xs font-medium bg-bg-100 text-text-200 px-2 py-0.5 rounded-full">
            {calculatedHoldings.length}
          </span>
        </h3>
        {calculatedHoldings.length === 0 ? (
          <div className="bg-bg-200 border border-primary-300 border-dashed rounded-2xl p-12 text-center text-text-200 flex flex-col items-center">
            <Wallet size={48} className="text-primary-300 mb-4" />
            <p className="text-lg font-medium text-text-100">暂无基金</p>
            <p className="text-sm mt-1 mb-6">你还没有添加任何基金，先去管理页面添加吧</p>
            <button
              onClick={() => navigate('/manage')}
              className="px-6 py-2 bg-primary-100 text-white rounded-lg hover:bg-primary-100/90 transition-colors font-medium shadow-sm shadow-primary-200"
            >
              去添加基金
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {calculatedHoldings.map((fund) => (
              <div
                key={fund.code}
                onClick={() => navigate(`/fund/${fund.code}`)}
                className="group bg-bg-200 p-5 rounded-xl border border-primary-300 shadow-sm hover:shadow-md hover:border-primary-200 cursor-pointer transition-all"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-bold text-text-100 text-lg group-hover:text-primary-100 transition-colors">{fund.name}</h4>
                    <p className="text-sm text-text-200/70 font-mono mt-0.5">{fund.code}</p>
                  </div>
                  <div className="p-2 bg-bg-100 rounded-lg group-hover:bg-bg-300 transition-colors">
                    <ArrowRight size={18} className="text-text-200/70 group-hover:text-primary-100" />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-y-4 gap-x-2">
                  <div>
                    <p className="text-xs text-text-200 mb-1">持仓金额</p>
                    <p className="font-semibold text-text-100">{formatCurrency(fund.holdingAmount)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-text-200 mb-1">收益金额 / 收益率</p>
                    <p className="font-semibold flex items-baseline gap-2">
                      <span className={fund.totalReturn > 0 ? 'text-red-500' : fund.totalReturn < 0 ? 'text-green-500' : 'text-text-100'}>
                        {fund.totalReturn > 0 ? '+' : ''}{formatCurrency(fund.totalReturn)}
                      </span>
                      <span className={`text-sm ${fund.returnRate > 0 ? 'text-red-500/80' : fund.returnRate < 0 ? 'text-green-500/80' : 'text-text-200'}`}>
                        ({formatPercent(fund.returnRate)})
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
