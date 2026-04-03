import React, { useState } from 'react';
import { useAppStore } from '../store';
import { Target, TrendingUp, AlertCircle, History, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

function formatCurrency(num: number) {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(num);
}

function formatPercent(num: number) {
  return `${num > 0 ? '+' : ''}${num.toFixed(2)}%`;
}

export const TargetCalculation = () => {
  const { holdings, getCalculatedHolding, targets, addTarget } = useAppStore();
  const [selectedFund, setSelectedFund] = useState<string>('');
  const [targetType, setTargetType] = useState<'amount' | 'rate'>('rate');
  const [targetValue, setTargetValue] = useState<string>('');

  const activeHoldings = holdings
    .map(h => getCalculatedHolding(h.code))
    .filter((h): h is NonNullable<typeof h> => h !== null);

  const currentFund = selectedFund ? activeHoldings.find(h => h.code === selectedFund) : null;
  const fundTargets = selectedFund 
    ? targets.filter(t => t.fundCode === selectedFund).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  const handleCalculate = () => {
    if (!selectedFund) {
      toast.error('请先选择一个基金');
      return;
    }
    if (!targetValue || isNaN(Number(targetValue))) {
      toast.error('请输入有效的目标数值');
      return;
    }
    
    addTarget({
      fundCode: selectedFund,
      type: targetType,
      value: Number(targetValue)
    });
    
    toast.success('计算目标已保存！', {
      icon: <CheckCircle2 className="text-green-500" size={20} />
    });
    setTargetValue('');
  };

  // 计算逻辑
  let requiredNav = 0;
  let gapAmount = 0;
  let targetReturnAmount = 0;

  if (currentFund && fundTargets.length > 0 && currentFund.holdingShares > 0) {
    const latest = fundTargets[0];
    if (latest.type === 'amount') {
      targetReturnAmount = latest.value;
      const targetTotalValue = currentFund.costAmount + targetReturnAmount;
      requiredNav = targetTotalValue / currentFund.holdingShares;
      gapAmount = targetReturnAmount - currentFund.totalReturn;
    } else {
      targetReturnAmount = currentFund.costAmount * (latest.value / 100);
      const targetTotalValue = currentFund.costAmount + targetReturnAmount;
      requiredNav = targetTotalValue / currentFund.holdingShares;
      gapAmount = targetReturnAmount - currentFund.totalReturn;
    }
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-300">
      <header>
        <h2 className="text-3xl font-bold text-text-100 tracking-tight">目标计算</h2>
        <p className="text-text-200 mt-2">设定阶段性收益目标，查看距离止盈还有多远</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Calculation Form */}
        <section className="bg-bg-200 p-6 rounded-2xl border border-primary-300 shadow-sm space-y-6 flex flex-col">
          <div>
            <label className="block text-sm font-semibold text-text-100 mb-2">1. 选择要计算的基金</label>
            <div className="relative">
              <select
                value={selectedFund}
                onChange={(e) => setSelectedFund(e.target.value)}
                className="w-full h-12 pl-4 pr-10 rounded-xl border border-primary-300 bg-bg-100 text-text-100 shadow-sm focus:border-primary-100 focus:bg-bg-200 focus:ring-2 focus:ring-primary-200 transition-all appearance-none"
              >
                <option value="" disabled>-- 选择我的持仓基金 --</option>
                {activeHoldings.map(h => (
                  <option key={h.code} value={h.code}>
                    {h.name} ({h.code})
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <span className="text-text-200">▼</span>
              </div>
            </div>
            {activeHoldings.length === 0 && (
              <p className="text-sm text-red-500 mt-2 flex items-center gap-1">
                <AlertCircle size={14} /> 暂无持仓基金，请先去「基金管理」页面添加
              </p>
            )}
          </div>

          <div className="opacity-100 transition-opacity duration-300" style={{ opacity: selectedFund ? 1 : 0.4, pointerEvents: selectedFund ? 'auto' : 'none' }}>
            <label className="block text-sm font-semibold text-text-100 mb-2">2. 当前数据总览</label>
            {currentFund ? (
              <div className="grid grid-cols-2 gap-4 mb-2">
                <div className="bg-bg-100 p-3 rounded-lg border border-primary-300">
                  <p className="text-xs text-text-200">持仓成本</p>
                  <p className="font-medium text-text-100">{formatCurrency(currentFund.costAmount)}</p>
                </div>
                <div className="bg-bg-100 p-3 rounded-lg border border-primary-300">
                  <p className="text-xs text-text-200">当前收益率</p>
                  <p className={`font-medium ${currentFund.returnRate > 0 ? 'text-red-500' : currentFund.returnRate < 0 ? 'text-green-500' : 'text-text-100'}`}>
                    {formatPercent(currentFund.returnRate)}
                  </p>
                </div>
                <div className="bg-bg-100 p-3 rounded-lg border border-primary-300">
                  <p className="text-xs text-text-200">当前收益金额</p>
                  <p className={`font-medium ${currentFund.totalReturn > 0 ? 'text-red-500' : currentFund.totalReturn < 0 ? 'text-green-500' : 'text-text-100'}`}>
                    {currentFund.totalReturn > 0 ? '+' : ''}{formatCurrency(currentFund.totalReturn)}
                  </p>
                </div>
                <div className="bg-bg-100 p-3 rounded-lg border border-primary-300">
                  <p className="text-xs text-text-200">最新净值</p>
                  <p className="font-medium text-text-100">{currentFund.latestNav.toFixed(4)}</p>
                </div>
              </div>
            ) : (
              <div className="h-32 bg-bg-100 rounded-lg border border-primary-300 flex items-center justify-center text-text-200 text-sm">
                选择基金后显示数据
              </div>
            )}
          </div>

          <div className="opacity-100 transition-opacity duration-300" style={{ opacity: selectedFund ? 1 : 0.4, pointerEvents: selectedFund ? 'auto' : 'none' }}>
            <label className="block text-sm font-semibold text-text-100 mb-2">3. 设置预期目标</label>
            <div className="flex bg-bg-100 p-1 rounded-lg mb-4 w-full md:w-2/3 border border-primary-300">
              <button 
                onClick={() => setTargetType('rate')}
                className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${targetType === 'rate' ? 'bg-bg-200 text-primary-100 shadow-sm border border-primary-200' : 'text-text-200 hover:text-text-100'}`}
              >
                目标收益率 (%)
              </button>
              <button 
                onClick={() => setTargetType('amount')}
                className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${targetType === 'amount' ? 'bg-bg-200 text-primary-100 shadow-sm border border-primary-200' : 'text-text-200 hover:text-text-100'}`}
              >
                目标金额 (元)
              </button>
            </div>
            <div className="flex gap-3">
              <div className="relative flex-1">
                <input 
                  type="number" 
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  placeholder={targetType === 'rate' ? "例如: 15" : "例如: 5000"}
                  className="w-full px-4 py-3 border border-primary-300 bg-bg-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-100"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-text-200 font-medium">
                  {targetType === 'rate' ? '%' : '元'}
                </span>
              </div>
              <button 
                onClick={handleCalculate}
                className="px-6 py-3 bg-primary-100 text-white font-medium rounded-xl hover:bg-primary-100/90 transition-colors shadow-sm whitespace-nowrap"
              >
                计算 & 保存
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Results & History */}
        <section className="space-y-6">
          {/* Active Target Result */}
          {currentFund && fundTargets.length > 0 ? (
            <div className="bg-gradient-to-br from-primary-100 to-primary-100/80 p-6 rounded-2xl shadow-lg shadow-primary-200 text-white relative overflow-hidden h-64 flex flex-col justify-between">
              <div className="absolute -top-10 -right-10 opacity-20">
                <Target size={180} />
              </div>
              
              <div className="relative z-10">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <TrendingUp size={24} className="text-white/80" />
                    计算结果
                  </h3>
                  <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-medium backdrop-blur-sm">
                    {fundTargets[0].type === 'rate' ? '按收益率' : '按金额'}计算
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-y-4">
                  <div>
                    <p className="text-white/80 text-sm mb-1">目标收益</p>
                    <p className="text-2xl font-bold font-mono">{formatCurrency(targetReturnAmount)}</p>
                  </div>
                  <div>
                    <p className="text-white/80 text-sm mb-1">达标净值需达到</p>
                    <p className="text-2xl font-bold font-mono">{requiredNav.toFixed(4)}</p>
                  </div>
                </div>
              </div>
              
              <div className="relative z-10 bg-white/10 p-4 rounded-xl border border-white/20 backdrop-blur-sm mt-auto">
                <div className="flex justify-between items-center">
                  <span className="text-white/90">当前还差</span>
                  <span className={`text-xl font-bold font-mono ${gapAmount <= 0 ? 'text-green-300' : 'text-white'}`}>
                    {gapAmount <= 0 ? '已达成目标！🎉' : formatCurrency(gapAmount)}
                  </span>
                </div>
                {gapAmount > 0 && currentFund.holdingShares > 0 && (
                  <div className="w-full bg-black/20 h-2 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="bg-accent-100 h-full rounded-full transition-all duration-1000" 
                      style={{ width: `${Math.min(100, Math.max(0, (currentFund.totalReturn / targetReturnAmount) * 100))}%` }}
                    ></div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-bg-100 border border-primary-300 border-dashed p-6 rounded-2xl shadow-sm h-64 flex flex-col items-center justify-center text-text-200">
              <Target size={48} className="mb-4 text-primary-300" />
              <p>在左侧设定目标以查看计算结果</p>
            </div>
          )}

          {/* History Records */}
          <div className="bg-bg-200 rounded-2xl border border-primary-300 shadow-sm overflow-hidden flex-1">
            <div className="px-6 py-4 border-b border-primary-300 bg-bg-100/50 flex items-center gap-2">
              <History size={18} className="text-primary-100" />
              <h3 className="text-lg font-semibold text-text-100">该基金的目标记录</h3>
            </div>
            <div className="p-0">
              {fundTargets.length === 0 ? (
                <div className="p-8 text-center text-text-200">
                  <p>{selectedFund ? '暂无历史记录' : '请先选择基金'}</p>
                </div>
              ) : (
                <ul className="divide-y divide-primary-300 max-h-60 overflow-y-auto">
                  {fundTargets.map((t, idx) => (
                    <li key={t.id} className={`px-6 py-4 flex justify-between items-center ${idx === 0 ? 'bg-primary-300/30' : 'hover:bg-bg-100/50'}`}>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-0.5 rounded font-medium ${t.type === 'amount' ? 'bg-accent-200 text-accent-100' : 'bg-primary-200 text-primary-100'}`}>
                            {t.type === 'amount' ? '目标金额' : '目标收益率'}
                          </span>
                          {idx === 0 && <span className="text-[10px] bg-primary-200 text-primary-100 px-1.5 py-0.5 rounded-sm">当前</span>}
                        </div>
                        <p className="font-semibold text-text-100 mt-1">
                          {t.type === 'amount' ? formatCurrency(t.value) : `${t.value}%`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-text-200">{new Date(t.createdAt).toLocaleDateString()}</p>
                        <p className="text-xs text-text-200/70 mt-0.5">{new Date(t.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
