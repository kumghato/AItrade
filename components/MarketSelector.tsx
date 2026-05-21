'use client';

import React, { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { Search, Globe, ChevronDown, Check, Coins, TrendingUp } from 'lucide-react';
import { GROWW_STOCKS, BINANCE_CRYPTOS, type AssetInfo, type MarketType } from '@/lib/constants';

interface Props {
  selectedAsset: AssetInfo;
  onAssetSelect: (asset: AssetInfo) => void;
}

export default function MarketSelector({ selectedAsset, onAssetSelect }: Props) {
  const [marketType, setMarketType] = useState<MarketType>(selectedAsset.marketType);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('All');
  const [showDropdown, setShowDropdown] = useState(false);

  // Switch market type
  const handleMarketTypeChange = (type: MarketType) => {
    setMarketType(type);
    setSelectedSector('All');
    setSearchQuery('');
    // Select first asset of that type
    const firstAsset = type === 'STOCKS' ? GROWW_STOCKS[0] : BINANCE_CRYPTOS[0];
    onAssetSelect(firstAsset);
  };

  // Get active list
  const currentList = useMemo(() => {
    return marketType === 'STOCKS' ? GROWW_STOCKS : BINANCE_CRYPTOS;
  }, [marketType]);

  // Extract sectors/categories
  const sectors = useMemo(() => {
    const list = marketType === 'STOCKS' ? GROWW_STOCKS : BINANCE_CRYPTOS;
    const unique = Array.from(new Set(list.map(item => item.sector)));
    return ['All', ...unique];
  }, [marketType]);

  // Filtered assets based on sector and search
  const filteredAssets = useMemo(() => {
    return currentList.filter(asset => {
      const matchesSector = selectedSector === 'All' || asset.sector === selectedSector;
      const matchesSearch = 
        asset.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || 
        asset.label.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSector && matchesSearch;
    });
  }, [currentList, selectedSector, searchQuery]);

  return (
    <div className="w-full bg-[#0D0F14] border border-white/10 rounded-2xl p-5 shadow-xl relative z-30">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest text-indigo-400">Select Market Instrument</h3>
          <p className="text-[11px] text-gray-500 mt-0.5">Toggle between Indian stock market equities & globally-traded cryptocurrencies</p>
        </div>

        {/* Market Type Toggle */}
        <div className="flex bg-black/40 border border-white/10 rounded-xl p-1 relative">
          <button
            onClick={() => handleMarketTypeChange('STOCKS')}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5",
              marketType === 'STOCKS' 
                ? 'bg-blue-600 text-white shadow-lg' 
                : 'text-gray-400 hover:text-white'
            )}
          >
            🇮🇳 Stocks
          </button>
          <button
            onClick={() => handleMarketTypeChange('CRYPTO')}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5",
              marketType === 'CRYPTO' 
                ? 'bg-amber-600 text-white shadow-lg' 
                : 'text-gray-400 hover:text-white'
            )}
          >
            ₿ Crypto
          </button>
        </div>
      </div>

      {/* Main Bar: Search + Quick Selector Dropdown */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch relative">
        {/* Search */}
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder={marketType === 'STOCKS' ? "Search 150+ Indian stocks (Reliance, TCS, Zomato...)" : "Search 100+ Crypto coins (BTC, ETH, SOL, PEPE...)"}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-black/30 border border-white/15 focus:border-indigo-500/50 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all font-medium"
          />
        </div>

        {/* Quick select selector trigger */}
        <button
          onClick={() => setShowDropdown(prev => !prev)}
          className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors rounded-xl text-xs font-bold text-white cursor-pointer min-w-[200px]"
        >
          <span className="flex items-center gap-2">
            <span className={cn(
              "w-2 h-2 rounded-full",
              marketType === 'STOCKS' ? 'bg-blue-500' : 'bg-amber-500'
            )} />
            {selectedAsset.symbol} - {selectedAsset.label}
          </span>
          <ChevronDown size={14} className="text-gray-400" />
        </button>

        {/* Dropdown Options */}
        {showDropdown && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />
            <div className="absolute top-full right-0 mt-2 w-80 bg-[#0D0F14] border border-white/15 rounded-2xl shadow-2xl shadow-black/80 p-2 z-50 max-h-80 overflow-y-auto">
              <div className="text-[10px] font-black uppercase text-gray-500 tracking-widest px-3 py-1.5 border-b border-white/5">
                Quick Selection ({filteredAssets.length} assets)
              </div>
              <div className="p-1 space-y-0.5 max-h-60 overflow-y-auto">
                {filteredAssets.map(asset => {
                  const isSelected = selectedAsset.symbol === asset.symbol;
                  return (
                    <button
                      key={asset.symbol}
                      onClick={() => {
                        onAssetSelect(asset);
                        setShowDropdown(false);
                      }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-all cursor-pointer",
                        isSelected 
                          ? "bg-indigo-600/20 border border-indigo-500/30 text-indigo-400" 
                          : "hover:bg-white/5 text-gray-300 hover:text-white"
                      )}
                    >
                      <div className="flex flex-col">
                        <span className="text-xs font-black">{asset.symbol}</span>
                        <span className="text-[10px] text-gray-500 truncate max-w-[180px]">{asset.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-semibold text-gray-500 uppercase px-1.5 py-0.5 rounded bg-white/5 border border-white/5">
                          {asset.sector}
                        </span>
                        {isSelected && <Check size={12} className="text-indigo-400" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Sector filter tags */}
      <div className="flex items-center gap-1.5 overflow-x-auto mt-4 pb-1 scrollbar-hide">
        <span className="text-[9px] font-black uppercase tracking-wider text-gray-500 mr-1.5 flex-shrink-0">
          Filters:
        </span>
        {sectors.map(sec => (
          <button
            key={sec}
            onClick={() => setSelectedSector(sec)}
            className={cn(
              "px-3 py-1 rounded-full text-[10px] font-bold uppercase transition-all cursor-pointer flex-shrink-0 border",
              selectedSector === sec
                ? marketType === 'STOCKS' 
                  ? 'bg-blue-500/20 border-blue-500/40 text-blue-400' 
                  : 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10'
            )}
          >
            {sec}
          </button>
        ))}
      </div>

      {/* Grid watchlist for selected sector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 mt-4 max-h-56 overflow-y-auto pr-1">
        {filteredAssets.map(asset => {
          const isSelected = selectedAsset.symbol === asset.symbol;
          return (
            <button
              key={asset.symbol}
              onClick={() => onAssetSelect(asset)}
              className={cn(
                "px-3 py-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center relative overflow-hidden group",
                isSelected
                  ? marketType === 'STOCKS'
                    ? 'bg-blue-600/10 border-blue-500/40 shadow-[0_0_15px_rgba(59,130,246,0.1)]'
                    : 'bg-amber-600/10 border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.1)]'
                  : 'bg-white/5 border-white/5 hover:border-white/15'
              )}
            >
              {/* Highlight bar */}
              {isSelected && (
                <div className={cn(
                  "absolute top-0 inset-x-0 h-0.5",
                  marketType === 'STOCKS' ? 'bg-blue-500' : 'bg-amber-500'
                )} />
              )}
              <span className={cn(
                "text-xs font-black transition-colors",
                isSelected 
                  ? marketType === 'STOCKS' ? 'text-blue-400' : 'text-amber-400'
                  : 'text-white'
              )}>
                {asset.symbol}
              </span>
              <span className="text-[9px] text-gray-500 font-semibold truncate w-full mt-0.5 group-hover:text-gray-400 transition-colors">
                {asset.label}
              </span>
            </button>
          );
        })}
        {filteredAssets.length === 0 && (
          <div className="col-span-full py-8 text-center text-xs text-gray-500">
            No assets match search query or selected sector filter.
          </div>
        )}
      </div>
    </div>
  );
}
