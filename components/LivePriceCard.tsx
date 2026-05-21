'use client';

import React, { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { RefreshCw, TrendingUp, TrendingDown, Clock, Activity, Coins, BarChart3 } from 'lucide-react';
import type { LivePriceData, MarketType } from '@/lib/constants';
import { buildLivePriceUrl, getQuerySymbol } from '@/lib/market-url';

interface Props {
  symbol: string;
  marketType: MarketType;
  yahooSymbol?: string;
  binanceSymbol?: string;
  label: string;
  onPriceUpdate?: (data: LivePriceData) => void;
}

export default function LivePriceCard({
  symbol,
  marketType,
  yahooSymbol,
  binanceSymbol,
  label,
  onPriceUpdate,
}: Props) {
  const [data, setData] = useState<LivePriceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(true);
  const [priceFlash, setPriceFlash] = useState<'up' | 'down' | null>(null);
  const prevPriceRef = useRef<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchPrice = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    setError(null);

    const querySymbol = getQuerySymbol({ symbol, marketType, yahooSymbol, binanceSymbol });

    try {
      const res = await fetch(buildLivePriceUrl(querySymbol, marketType));
      if (!res.ok) {
        throw new Error('Failed to retrieve price data');
      }
      const priceData: LivePriceData = await res.json();
      priceData.symbol = symbol;

      // Determine flash color on tick
      if (prevPriceRef.current !== null && priceData.price !== prevPriceRef.current) {
        const direction = priceData.price > prevPriceRef.current ? 'up' : 'down';
        setPriceFlash(direction);
        const flashTimeout = setTimeout(() => setPriceFlash(null), 1000);
        prevPriceRef.current = priceData.price;
      } else if (prevPriceRef.current === null) {
        prevPriceRef.current = priceData.price;
      }

      setData(priceData);
      onPriceUpdate?.(priceData);
    } catch (err: any) {
      console.error('[LivePriceCard] Fetch error:', err);
      setError(err.message || 'Error updating price');
    } finally {
      setLoading(false);
    }
  };

  // Poll for prices
  useEffect(() => {
    fetchPrice(true);
    prevPriceRef.current = null;

    if (timerRef.current) clearInterval(timerRef.current);

    if (isPolling) {
      timerRef.current = setInterval(() => {
        fetchPrice(false);
      }, 5000); // 5 seconds polling
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [symbol, marketType, isPolling]);

  // Calculate day range progress
  const getRangeProgress = () => {
    if (!data || data.high === data.low) return 50;
    const progress = ((data.price - data.low) / (data.high - data.low)) * 100;
    return Math.min(100, Math.max(0, progress));
  };

  const isPositive = data ? data.change >= 0 : true;
  const currencySymbol = marketType === 'STOCKS' ? '₹' : '$';

  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-[#0D0F14]/90 to-[#07080A]/95 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/80">
      {/* Background radial highlight */}
      <div className={cn(
        "absolute -top-24 -right-24 w-48 h-48 rounded-full blur-[80px] opacity-20 transition-all duration-1000",
        loading ? "bg-indigo-500" : isPositive ? "bg-emerald-500" : "bg-red-500"
      )} />

      {/* Header Info */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 relative z-10">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className={cn(
              "text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border",
              marketType === 'STOCKS' 
                ? 'bg-blue-500/10 text-blue-400 border-blue-500/25'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/25'
            )}>
              {marketType === 'STOCKS' ? '🇮🇳 Indian Stock (Groww)' : '₿ Crypto (Binance)'}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-gray-500 font-mono">
              <Clock size={10} />
              {marketType === 'STOCKS' ? 'Live NSE' : '24/7 Live'}
            </span>
          </div>
          <h2 className="text-2xl font-black text-white flex items-baseline gap-2">
            {symbol}
            <span className="text-sm font-medium text-gray-400 truncate max-w-[200px] sm:max-w-xs">{label}</span>
          </h2>
        </div>

        {/* Polling & Refresh status */}
        <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-2xl px-4 py-2 self-stretch sm:self-auto justify-between sm:justify-start">
          <button
            onClick={() => setIsPolling(!isPolling)}
            className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <span className={cn(
              "w-1.5 h-1.5 rounded-full transition-colors",
              isPolling ? "bg-green-500 animate-pulse" : "bg-zinc-600"
            )} />
            {isPolling ? 'Auto Update' : 'Paused'}
          </button>
          <div className="w-[1px] h-3 bg-white/10" />
          <button
            onClick={() => fetchPrice(false)}
            disabled={loading}
            className={cn(
              "text-gray-400 hover:text-white transition-all cursor-pointer",
              loading && "animate-spin text-indigo-400"
            )}
            title="Force refresh"
          >
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      {/* Main Price display section */}
      <div className="mb-8 relative z-10">
        {loading && !data ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="animate-spin text-indigo-500" size={32} />
            <span className="text-xs text-gray-500 uppercase tracking-widest">Fetching live quote...</span>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 text-center">
            <p className="text-xs font-semibold text-red-400">{error}</p>
            <button
              onClick={() => fetchPrice(true)}
              className="mt-2 text-[10px] font-bold text-white uppercase tracking-wider underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : data ? (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              {/* Dynamic Flash highlights price shifts */}
              <div className={cn(
                "inline-flex items-baseline font-black tracking-tight text-5xl sm:text-6xl text-white py-1 px-3 rounded-2xl transition-all duration-300",
                priceFlash === 'up' && 'bg-emerald-500/20 text-emerald-400 scale-[1.02]',
                priceFlash === 'down' && 'bg-red-500/20 text-red-400 scale-[1.02]'
              )}>
                <span className="text-3xl sm:text-4xl font-normal text-gray-400 mr-1.5">{currencySymbol}</span>
                {data.price.toLocaleString(marketType === 'STOCKS' ? 'en-IN' : 'en-US', {
                  minimumFractionDigits: marketType === 'STOCKS' ? 2 : 2,
                  maximumFractionDigits: marketType === 'STOCKS' ? 2 : 4,
                })}
              </div>

              {/* Change indicator */}
              <div className="flex items-center gap-2 mt-2 px-3">
                <span className={cn(
                  "flex items-center gap-1 text-sm font-bold rounded-lg px-2.5 py-1 border",
                  isPositive 
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                    : "bg-red-500/10 text-red-400 border-red-500/20"
                )}>
                  {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {isPositive ? '+' : ''}{data.changePercent.toFixed(2)}%
                </span>
                <span className={cn("text-xs font-medium", isPositive ? "text-emerald-500" : "text-red-500")}>
                  {isPositive ? '+' : ''}{data.change.toLocaleString(marketType === 'STOCKS' ? 'en-IN' : 'en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: marketType === 'STOCKS' ? 2 : 4
                  })} today
                </span>
              </div>
            </div>

            {/* Quick mini range slider */}
            <div className="flex-1 max-w-sm bg-white/5 border border-white/5 rounded-2xl p-4">
              <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase mb-2">
                <span>Day Low</span>
                <span>Day's Range</span>
                <span>Day High</span>
              </div>
              <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden relative mb-2">
                <div 
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    isPositive ? "bg-emerald-500" : "bg-red-500"
                  )}
                  style={{ width: `${getRangeProgress()}%` }}
                />
                {/* Marker for current position */}
                <div 
                  className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white border border-black/40 rounded-full shadow transition-all duration-500"
                  style={{ left: `calc(${getRangeProgress()}% - 6px)` }}
                />
              </div>
              <div className="flex justify-between font-mono text-[11px] text-gray-400 font-bold">
                <span>{currencySymbol}{data.low}</span>
                <span>{currencySymbol}{data.high}</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Grid of details */}
      {data && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-white/10 relative z-10">
          <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
            <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-gray-500 mb-1">
              <Activity size={10} className="text-gray-400" />
              Open Price
            </div>
            <div className="text-sm sm:text-base font-black font-mono text-white">
              {currencySymbol}{data.open}
            </div>
          </div>

          <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
            <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-gray-500 mb-1">
              <TrendingUp size={10} className="text-emerald-400" />
              24h High
            </div>
            <div className="text-sm sm:text-base font-black font-mono text-emerald-400">
              {currencySymbol}{data.high}
            </div>
          </div>

          <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
            <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-gray-500 mb-1">
              <TrendingDown size={10} className="text-red-400" />
              24h Low
            </div>
            <div className="text-sm sm:text-base font-black font-mono text-red-400">
              {currencySymbol}{data.low}
            </div>
          </div>

          <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
            <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-gray-500 mb-1">
              <BarChart3 size={10} className="text-indigo-400" />
              Volume
            </div>
            <div className="text-sm sm:text-base font-black font-mono text-white truncate" title={data.volume.toLocaleString()}>
              {data.volume > 10000000 
                ? `${(data.volume / 10000000).toFixed(2)}Cr` 
                : data.volume > 100000 
                  ? `${(data.volume / 100000).toFixed(2)}L`
                  : data.volume.toLocaleString()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
