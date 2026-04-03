import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../store';
import { Trash2, Plus, Info, CheckCircle2, Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { fetchAllFunds, FundSearchResult } from '../utils/fundApi';

export const FundManagement = () => {
  const { holdings, addHolding, removeHolding, getCalculatedHolding } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [allFunds, setAllFunds] = useState<FundSearchResult[]>([]);
  const [isLoadingFunds, setIsLoadingFunds] = useState(false);
  const [selectedFund, setSelectedFund] = useState<FundSearchResult | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadFunds = async () => {
      setIsLoadingFunds(true);
      const funds = await fetchAllFunds();
      setAllFunds(funds);
      setIsLoadingFunds(false);
    };
    loadFunds();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAddFund = async () => {
    if (!selectedFund) {
      toast.error('请选择要添加的基金');
      return;
    }
    
    toast.promise(addHolding(selectedFund.code, selectedFund.name), {
      loading: '正在获取基金数据...',
      success: () => {
        setSelectedFund(null);
        setSearchQuery('');
        return '添加基金成功！';
      },
      error: '添加基金失败'
    });
  };

  const handleRemoveFund = (code: string, name: string) => {
    if (window.confirm(`确定要移除基金「${name}」吗？移除后将不再显示在首页列表中。`)) {
      removeHolding(code);
      toast.success(`已移除 ${name}`);
    }
  };

  // Filter out already added funds and match search query
  const filteredFunds = allFunds
    .filter(f => !holdings.some(h => h.code === f.code))
    .filter(f => {
      if (!searchQuery) return false;
      const lowerQuery = searchQuery.toLowerCase();
      return f.code.includes(lowerQuery) || 
             f.name.toLowerCase().includes(lowerQuery) || 
             f.pinyin.toLowerCase().includes(lowerQuery);
    })
    .slice(0, 50); // limit to 50 results for performance

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <header>
        <h2 className="text-3xl font-bold text-text-100 tracking-tight">基金管理</h2>
        <p className="text-text-200 mt-2">在这里添加你关注的基金或清理已清仓的记录</p>
      </header>

      {/* Add Fund Section */}
      <section className="bg-bg-200 p-6 rounded-2xl border border-primary-300 shadow-sm">
        <h3 className="text-lg font-semibold text-text-100 mb-4 flex items-center gap-2">
          <Plus size={20} className="text-primary-100" />
          <span>添加新基金</span>
        </h3>
        
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="flex-1 w-full relative" ref={dropdownRef}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-200" size={18} />
              <input
                type="text"
                placeholder={isLoadingFunds ? "正在加载基金列表..." : "输入基金代码、名称或拼音搜索"}
                value={selectedFund ? `${selectedFund.code} - ${selectedFund.name}` : searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedFund(null);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                disabled={isLoadingFunds}
                className="w-full h-12 pl-10 pr-4 rounded-xl border border-primary-300 bg-bg-200 text-text-100 shadow-sm focus:border-primary-100 focus:ring-2 focus:ring-primary-200 transition-all placeholder:text-text-200/70"
              />
              {isLoadingFunds && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-100 animate-spin" size={18} />
              )}
            </div>

            {/* Dropdown Menu */}
            {showDropdown && searchQuery && !selectedFund && (
              <div className="absolute z-10 w-full mt-2 bg-bg-200 border border-primary-300 rounded-xl shadow-lg shadow-primary-200/50 max-h-60 overflow-y-auto">
                {filteredFunds.length === 0 ? (
                  <div className="p-4 text-center text-text-200 text-sm">
                    未找到匹配的基金
                  </div>
                ) : (
                  <ul className="py-2">
                    {filteredFunds.map((fund) => (
                      <li
                        key={fund.code}
                        onClick={() => {
                          setSelectedFund(fund);
                          setSearchQuery('');
                          setShowDropdown(false);
                        }}
                        className="px-4 py-2 hover:bg-bg-100 cursor-pointer flex justify-between items-center transition-colors"
                      >
                        <div>
                          <span className="font-medium text-text-100">{fund.name}</span>
                          <span className="ml-2 text-sm text-text-200/70">{fund.code}</span>
                        </div>
                        <span className="text-xs bg-bg-300 text-primary-100 px-2 py-0.5 rounded-full border border-primary-200">
                          {fund.type}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          
          <button
            onClick={handleAddFund}
            disabled={!selectedFund}
            className="h-12 px-6 rounded-xl bg-primary-100 text-white font-medium hover:bg-primary-100/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm shadow-primary-200 whitespace-nowrap flex items-center gap-2"
          >
            <Plus size={18} />
            确认添加
          </button>
        </div>
        
        <div className="mt-4 flex items-start gap-2 text-sm text-text-200 bg-bg-100 p-3 rounded-lg">
          <Info size={16} className="text-primary-100 mt-0.5 flex-shrink-0" />
          <p>基金列表来自数据抓取脚本的输出，确保名称与来源严格一致。如需增加更多选项请更新后台数据源。</p>
        </div>
      </section>

      {/* Managed Funds List */}
      <section className="bg-bg-200 rounded-2xl border border-primary-300 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-primary-300 bg-bg-100/50">
          <h3 className="text-lg font-semibold text-text-100">已添加的基金</h3>
        </div>
        
        <div className="divide-y divide-primary-300">
          {holdings.length === 0 ? (
            <div className="p-8 text-center text-text-200/70">
              <p>暂无已添加的基金</p>
            </div>
          ) : (
            holdings.map(h => {
              const calc = getCalculatedHolding(h.code);
              if (!calc) return null;
              
              return (
                <div key={h.code} className="p-6 flex items-center justify-between hover:bg-bg-100/50 transition-colors">
                  <div>
                    <h4 className="font-bold text-text-100 text-lg">{calc.name}</h4>
                    <p className="text-sm text-text-200/70 font-mono mt-1">代码: {h.code} | 首次添加: {new Date(calc.addedAt).toLocaleDateString()}</p>
                    
                    <div className="flex gap-4 mt-3">
                      <div className="text-sm">
                        <span className="text-text-200 mr-2">持仓金额:</span>
                        <span className="font-medium text-text-100">¥{calc.holdingAmount.toFixed(2)}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-text-200 mr-2">持仓份额:</span>
                        <span className="font-medium text-text-100">{calc.holdingShares.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleRemoveFund(h.code, calc.name)}
                    className="p-3 text-text-200/70 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
                    title="移除该基金"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
