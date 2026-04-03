import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAppStore, Transaction, Target } from '../store';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, Target as TargetIcon, TrendingUp, Wallet, Clock, Plus, Trash2, Edit2, Lightbulb, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

function formatCurrency(num: number) {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(num);
}

function formatPercent(num: number) {
  return `${num > 0 ? '+' : ''}${num.toFixed(2)}%`;
}

export const FundDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { 
    getFundData, 
    getCalculatedHolding, 
    getTransactions, 
    addTransaction, 
    removeTransaction,
    targets,
    addTarget
  } = useAppStore();

  const [showTxModal, setShowTxModal] = useState(false);
  const [txForm, setTxForm] = useState({ date: new Date().toISOString().split('T')[0], type: 'buy', amount: '', nav: '' });
  
  const [targetType, setTargetType] = useState<'amount' | 'rate'>('rate');
  const [targetValue, setTargetValue] = useState<string>('');

  const fund = id ? getFundData(id) : undefined;
  const holding = id ? getCalculatedHolding(id) : null;
  const transactions = id ? getTransactions(id) : [];
  const fundTargets = targets.filter(t => t.fundCode === id).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const latestTarget = fundTargets[0];

  if (!fund || !holding) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p>未找到该基金信息或尚未添加至关注列表。</p>
        <button onClick={() => navigate('/')} className="mt-4 text-indigo-600 hover:underline">返回首页</button>
      </div>
    );
  }

  const handleSaveTx = () => {
    if (!txForm.amount || !txForm.nav || isNaN(Number(txForm.amount)) || isNaN(Number(txForm.nav))) {
      toast.error('请输入有效的金额和净值');
      return;
    }
    addTransaction({
      fundCode: fund.code,
      date: txForm.date,
      type: txForm.type as 'buy' | 'sell',
      amount: Number(txForm.amount),
      nav: Number(txForm.nav)
    });
    setShowTxModal(false);
    setTxForm({ date: new Date().toISOString().split('T')[0], type: 'buy', amount: '', nav: '' });
    toast.success('交易记录已保存');
  };

  const handleSaveTarget = () => {
    if (!targetValue || isNaN(Number(targetValue))) {
      toast.error('请输入有效的目标数值');
      return;
    }
    addTarget({
      fundCode: fund.code,
      type: targetType,
      value: Number(targetValue)
    });
    toast.success('收益目标已设置');
    setTargetValue('');
  };

  // 目标计算逻辑
  let requiredNav = 0;
  let gapAmount = 0;
  if (latestTarget && holding.holdingShares > 0) {
    if (latestTarget.type === 'amount') {
      const targetTotalValue = holding.costAmount + latestTarget.value;
      requiredNav = targetTotalValue / holding.holdingShares;
      gapAmount = latestTarget.value - holding.totalReturn;
    } else {
      const targetReturnAmount = holding.costAmount * (latestTarget.value / 100);
      const targetTotalValue = holding.costAmount + targetReturnAmount;
      requiredNav = targetTotalValue / holding.holdingShares;
      gapAmount = targetReturnAmount - holding.totalReturn;
    }
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-300 pb-20">
      <header className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate('/')} className="p-2 hover:bg-bg-300 rounded-full transition-colors text-text-200">
          <ArrowLeft size={24} />
        </button>
        <div>
          <h2 className="text-3xl font-bold text-text-100 tracking-tight flex items-center gap-3">
            {fund.name}
            <span className="text-sm font-normal bg-primary-300 text-primary-100 px-3 py-1 rounded-full border border-primary-200">
              {fund.code}
            </span>
          </h2>
        </div>
      </header>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-bg-200 p-5 rounded-2xl border border-primary-300 shadow-sm">
          <p className="text-sm text-text-200 mb-1">最新净值 (日涨跌)</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-text-100">{fund.latestNav.toFixed(4)}</span>
            <span className={`text-sm font-medium ${fund.dailyChangeRate > 0 ? 'text-red-500' : 'text-green-500'}`}>
              {formatPercent(fund.dailyChangeRate)}
            </span>
          </div>
        </div>
        <div className="bg-bg-200 p-5 rounded-2xl border border-primary-300 shadow-sm">
          <p className="text-sm text-text-200 mb-1">持仓金额</p>
          <p className="text-2xl font-bold text-text-100">{formatCurrency(holding.holdingAmount)}</p>
        </div>
        <div className="bg-bg-200 p-5 rounded-2xl border border-primary-300 shadow-sm">
          <p className="text-sm text-text-200 mb-1">累计收益</p>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-bold ${holding.totalReturn > 0 ? 'text-red-500' : holding.totalReturn < 0 ? 'text-green-500' : 'text-text-100'}`}>
              {holding.totalReturn > 0 ? '+' : ''}{formatCurrency(holding.totalReturn)}
            </span>
          </div>
        </div>
        <div className="bg-bg-200 p-5 rounded-2xl border border-primary-300 shadow-sm">
          <p className="text-sm text-text-200 mb-1">持仓成本 / 份额</p>
          <p className="text-lg font-bold text-text-100">{holding.averageCost.toFixed(4)} / {holding.holdingShares.toFixed(2)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        
        {/* Left Column: Chart & Transactions */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Chart Area */}
          <section className="bg-bg-200 p-6 rounded-2xl border border-primary-300 shadow-sm h-80 flex flex-col">
            <h3 className="text-lg font-semibold text-text-100 mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-primary-100" />
              净值走势图 (近30日)
            </h3>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={fund.historyNav} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-primary-300)" />
                  <XAxis dataKey="date" tick={{fontSize: 12, fill: 'var(--color-text-200)'}} axisLine={false} tickLine={false} tickFormatter={(val) => val.slice(5)} />
                  <YAxis domain={['auto', 'auto']} tick={{fontSize: 12, fill: 'var(--color-text-200)'}} axisLine={false} tickLine={false} width={40} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'var(--color-bg-200)' }}
                    labelStyle={{ color: 'var(--color-text-200)', marginBottom: '4px' }}
                  />
                  <Line type="monotone" dataKey="nav" stroke="var(--color-primary-100)" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: 'var(--color-primary-100)', stroke: '#fff', strokeWidth: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Transactions Table */}
          <section className="bg-bg-200 rounded-2xl border border-primary-300 shadow-sm overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-primary-300 bg-bg-100/50 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-text-100 flex items-center gap-2">
                <Clock size={18} className="text-primary-100" />
                交易记录
              </h3>
              <button 
                onClick={() => setShowTxModal(true)}
                className="text-sm bg-primary-100 text-white px-3 py-1.5 rounded-lg hover:bg-primary-100/90 transition-colors flex items-center gap-1 shadow-sm"
              >
                <Plus size={16} />
                新增记录
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-bg-200 text-text-200 text-sm border-b border-primary-300">
                    <th className="px-6 py-3 font-medium">日期</th>
                    <th className="px-6 py-3 font-medium">类型</th>
                    <th className="px-6 py-3 font-medium text-right">金额</th>
                    <th className="px-6 py-3 font-medium text-right">成交净值</th>
                    <th className="px-6 py-3 font-medium text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-300">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-text-200/70">暂无交易记录</td>
                    </tr>
                  ) : (
                    transactions.map(tx => (
                      <tr key={tx.id} className="hover:bg-bg-100/50 transition-colors">
                        <td className="px-6 py-4 text-text-100">{tx.date}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${tx.type === 'buy' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>
                            {tx.type === 'buy' ? '买入' : '卖出'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-medium text-text-100">{tx.amount.toFixed(2)}</td>
                        <td className="px-6 py-4 text-right text-text-200">{tx.nav.toFixed(4)}</td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => removeTransaction(tx.id)}
                            className="text-text-200/70 hover:text-red-500 transition-colors p-1"
                            title="删除记录"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Column: Goal & Suggestions */}
        <div className="space-y-6">
          
          {/* Goal Setting */}
          <section className="bg-primary-100 p-6 rounded-2xl shadow-lg shadow-primary-200 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-20">
              <TargetIcon size={100} />
            </div>
            
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 relative z-10">
              <TargetIcon size={22} className="text-white/80" />
              收益目标设置
            </h3>
            
            <div className="bg-white/20 rounded-xl p-1 mb-4 relative z-10 flex">
              <button 
                onClick={() => setTargetType('rate')}
                className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition-all ${targetType === 'rate' ? 'bg-white text-primary-100 shadow-sm' : 'text-white/80 hover:text-white'}`}
              >
                目标收益率
              </button>
              <button 
                onClick={() => setTargetType('amount')}
                className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition-all ${targetType === 'amount' ? 'bg-white text-primary-100 shadow-sm' : 'text-white/80 hover:text-white'}`}
              >
                目标金额
              </button>
            </div>

            <div className="relative z-10 flex gap-2 mb-6">
              <div className="relative flex-1">
                <input 
                  type="number" 
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  placeholder={targetType === 'rate' ? "例如: 15" : "例如: 5000"}
                  className="w-full bg-black/10 border border-white/30 text-white placeholder-white/50 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-white/50"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70">
                  {targetType === 'rate' ? '%' : '元'}
                </span>
              </div>
              <button 
                onClick={handleSaveTarget}
                className="bg-white text-primary-100 px-4 py-2 rounded-lg font-medium hover:bg-bg-100 transition-colors shadow-sm whitespace-nowrap"
              >
                设置
              </button>
            </div>

            {/* Goal Calculation Results */}
            {latestTarget && holding.holdingShares > 0 && (
              <div className="bg-black/10 rounded-xl p-4 relative z-10 border border-white/20 backdrop-blur-sm">
                <p className="text-white/80 text-xs mb-2 flex justify-between">
                  <span>当前目标: {latestTarget.type === 'amount' ? `收益 ${latestTarget.value} 元` : `收益率 ${latestTarget.value}%`}</span>
                  <span>{new Date(latestTarget.createdAt).toLocaleDateString()}</span>
                </p>
                <div className="space-y-3">
                  <div>
                    <p className="text-white/90 text-sm mb-0.5">达标需要净值达到</p>
                    <p className="text-2xl font-bold font-mono">{requiredNav.toFixed(4)}</p>
                  </div>
                  <div className="h-px w-full bg-white/20"></div>
                  <div>
                    <p className="text-white/90 text-sm mb-0.5">当前收益差距</p>
                    <p className={`text-xl font-bold font-mono ${gapAmount <= 0 ? 'text-green-300' : 'text-white'}`}>
                      {gapAmount <= 0 ? '已达标 🎉' : `还差 ${formatCurrency(gapAmount)}`}
                    </p>
                  </div>
                </div>
              </div>
            )}
            {!latestTarget && (
              <div className="bg-black/5 border border-white/10 rounded-xl p-4 relative z-10 text-center text-white/70 text-sm">
                尚未设置目标，设定一个目标让投资更有动力
              </div>
            )}
          </section>

          {/* Trade Suggestions (Placeholder) */}
          <section className="bg-accent-200 rounded-2xl border border-accent-100/30 p-6 relative overflow-hidden">
            <h3 className="text-lg font-semibold text-text-100 mb-2 flex items-center gap-2">
              <Lightbulb size={18} className="text-accent-100" />
              交易建议
              <span className="text-xs bg-white/50 text-text-200 px-2 py-0.5 rounded-full font-medium ml-auto">
                暂不开发
              </span>
            </h3>
            <p className="text-text-200 text-sm leading-relaxed relative z-10">
              此区域未来将根据您的持仓成本、目标收益率和市场近期波动情况，结合量化算法，提供网格交易或定投建议。目前作为功能保留区。
            </p>
            <div className="absolute -bottom-6 -right-4 opacity-20 text-accent-100 rotate-12">
              <Lightbulb size={120} />
            </div>
          </section>

        </div>
      </div>

      {/* Add Transaction Modal */}
      {showTxModal && (
        <div className="fixed inset-0 bg-text-100/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-bg-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-primary-300 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-text-100">新增交易记录</h3>
              <button onClick={() => setShowTxModal(false)} className="text-text-200 hover:text-text-100">×</button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-100 mb-1">交易类型</label>
                <div className="flex bg-bg-100 p-1 rounded-lg border border-primary-300">
                  <button 
                    onClick={() => setTxForm({...txForm, type: 'buy'})}
                    className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${txForm.type === 'buy' ? 'bg-bg-200 text-red-600 shadow-sm border border-primary-200' : 'text-text-200 hover:text-text-100'}`}
                  >
                    买入
                  </button>
                  <button 
                    onClick={() => setTxForm({...txForm, type: 'sell'})}
                    className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${txForm.type === 'sell' ? 'bg-bg-200 text-green-600 shadow-sm border border-primary-200' : 'text-text-200 hover:text-text-100'}`}
                  >
                    卖出
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-text-100 mb-1">交易日期</label>
                <input 
                  type="date" 
                  value={txForm.date}
                  onChange={(e) => setTxForm({...txForm, date: e.target.value})}
                  className="w-full px-3 py-2 border border-primary-300 bg-bg-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-100 mb-1">交易金额 (元)</label>
                <input 
                  type="number" 
                  value={txForm.amount}
                  onChange={(e) => setTxForm({...txForm, amount: e.target.value})}
                  placeholder="0.00"
                  className="w-full px-3 py-2 border border-primary-300 bg-bg-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-100 mb-1">成交净值</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={txForm.nav}
                    onChange={(e) => setTxForm({...txForm, nav: e.target.value})}
                    placeholder="例如: 1.5000"
                    step="0.0001"
                    className="w-full px-3 py-2 border border-primary-300 bg-bg-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-100 pr-24"
                  />
                  <button 
                    onClick={() => setTxForm({...txForm, nav: fund.latestNav.toString()})}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-xs bg-bg-100 text-text-200 px-2 py-1 rounded border border-primary-300 hover:bg-primary-300 transition-colors"
                  >
                    最新净值
                  </button>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-bg-100 border-t border-primary-300 flex justify-end gap-3">
              <button 
                onClick={() => setShowTxModal(false)}
                className="px-4 py-2 text-text-200 font-medium hover:bg-primary-300 rounded-lg transition-colors"
              >
                取消
              </button>
              <button 
                onClick={handleSaveTx}
                className="px-4 py-2 bg-primary-100 text-white font-medium hover:bg-primary-100/90 rounded-lg transition-colors shadow-sm"
              >
                保存记录
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
