'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { RefreshCw, Activity, ShieldAlert } from 'lucide-react';
import type { AnalysisSignal } from '@/lib/constants';
import { buildMarketCandlesUrl } from '@/lib/market-url';
import {
  buildPredictionCandles,
  pickPredictionSignal,
  type ChartCandle,
} from '@/lib/prediction-candles';

type Timeframe = '15m' | '30m' | '1hr' | '4hr';

type Candle = ChartCandle;

interface Signal {
  timeframe: Timeframe;
  direction: 'LONG' | 'SHORT' | 'NEUTRAL';
  strength: number;
  reason: string;
  entryZone: { low: number; high: number };
}

// Fallback generator in case of network errors
function generateCandles(count: number, basePrice: number, volatility: number): Candle[] {
  const candles: Candle[] = [];
  let price = basePrice;
  let ema9 = price;
  let ema21 = price;
  const k9 = 2 / (9 + 1);
  const k21 = 2 / (21 + 1);

  for (let i = 0; i < count; i++) {
    const move = (Math.random() - 0.48) * volatility;
    const open = price;
    const close = price + move;
    const high = Math.max(open, close) + Math.random() * volatility * 0.4;
    const low = Math.min(open, close) - Math.random() * volatility * 0.4;
    const volume = 50000 + Math.random() * 100000;
    ema9 = close * k9 + ema9 * (1 - k9);
    ema21 = close * k21 + ema21 * (1 - k21);
    price = close;
    candles.push({
      time: `${i}`,
      open: parseFloat(open.toFixed(4)),
      close: parseFloat(close.toFixed(4)),
      high: parseFloat(high.toFixed(4)),
      low: parseFloat(low.toFixed(4)),
      volume: Math.floor(volume),
      ema9: parseFloat(ema9.toFixed(4)),
      ema21: parseFloat(ema21.toFixed(4)),
    });
  }
  return candles;
}

function calculateEMAs(rawCandles: any[]): Candle[] {
  if (!rawCandles || rawCandles.length === 0) return [];
  
  let ema9 = parseFloat(rawCandles[0].close);
  let ema21 = parseFloat(rawCandles[0].close);
  const k9 = 2 / (9 + 1);
  const k21 = 2 / (21 + 1);

  return rawCandles.map((c, i) => {
    const open = parseFloat(c.open);
    const close = parseFloat(c.close);
    const high = parseFloat(c.high);
    const low = parseFloat(c.low);
    const volume = c.volume ? parseInt(c.volume) : 100000;

    if (i === 0) {
      ema9 = close;
      ema21 = close;
    } else {
      ema9 = close * k9 + ema9 * (1 - k9);
      ema21 = close * k21 + ema21 * (1 - k21);
    }

    return {
      time: c.time,
      open,
      close,
      high,
      low,
      volume,
      ema9: parseFloat(ema9.toFixed(4)),
      ema21: parseFloat(ema21.toFixed(4)),
    };
  });
}

function analyzeSignal(candles: Candle[], tf: Timeframe): Signal {
  if (candles.length < 5) {
    return { timeframe: tf, direction: 'NEUTRAL', strength: 50, reason: 'Insufficient data', entryZone: { low: 0, high: 0 } };
  }

  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2];

  const closes = candles.slice(-14).map(c => c.close);
  const gains = closes.map((c, i) => i === 0 ? 0 : Math.max(0, c - closes[i - 1]));
  const losses = closes.map((c, i) => i === 0 ? 0 : Math.max(0, closes[i - 1] - c));
  const avgGain = gains.reduce((a, b) => a + b, 0) / 14;
  const avgLoss = losses.reduce((a, b) => a + b, 0) / 14;
  const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  const rsi = 100 - 100 / (1 + rs);

  const emaCross = last.ema9 > last.ema21 && prev.ema9 <= prev.ema21 ? 'bullish_cross' :
    last.ema9 < last.ema21 && prev.ema9 >= prev.ema21 ? 'bearish_cross' : 'none';

  const bullishCandle = last.close > last.open;
  const bodyPct = Math.abs(last.close - last.open) / (last.high - last.low + 0.001);

  let direction: 'LONG' | 'SHORT' | 'NEUTRAL' = 'NEUTRAL';
  let strength = 50;
  let reason = '';

  if (rsi < 38 || emaCross === 'bullish_cross' || (bullishCandle && bodyPct > 0.5 && last.ema9 > last.ema21)) {
    direction = 'LONG';
    strength = rsi < 38 ? 82 : emaCross === 'bullish_cross' ? 76 : 65;
    reason = rsi < 38 ? 'RSI oversold support' : emaCross === 'bullish_cross' ? 'EMA 9/21 golden crossover' : 'Bullish momentum above EMAs';
  } else if (rsi > 62 || emaCross === 'bearish_cross' || (!bullishCandle && bodyPct > 0.5 && last.ema9 < last.ema21)) {
    direction = 'SHORT';
    strength = rsi > 62 ? 80 : emaCross === 'bearish_cross' ? 74 : 62;
    reason = rsi > 62 ? 'RSI overbought pressure' : emaCross === 'bearish_cross' ? 'EMA 9/21 death crossover' : 'Bearish momentum below EMAs';
  } else {
    direction = 'NEUTRAL';
    strength = 45 + Math.floor(Math.random() * 15);
    reason = 'Sideways consolidation range';
  }

  const entryZone = direction === 'LONG'
    ? { low: parseFloat(last.low.toFixed(4)), high: parseFloat(last.ema9.toFixed(4)) }
    : direction === 'SHORT'
    ? { low: parseFloat(last.ema9.toFixed(4)), high: parseFloat(last.high.toFixed(4)) }
    : { low: parseFloat(last.low.toFixed(4)), high: parseFloat(last.high.toFixed(4)) };

  return { timeframe: tf, direction, strength: Math.round(strength), reason, entryZone };
}

const TIMEFRAME_CONFIG: Record<Timeframe, { count: number; volatilityMultiplier: number; label: string; color: string }> = {
  '15m': { count: 30, volatilityMultiplier: 0.003, label: '15 Min', color: '#3b82f6' },
  '30m': { count: 30, volatilityMultiplier: 0.005, label: '30 Min', color: '#8b5cf6' },
  '1hr': { count: 30, volatilityMultiplier: 0.008, label: '1 Hour',  color: '#f59e0b' },
  '4hr': { count: 30, volatilityMultiplier: 0.015, label: '4 Hour',  color: '#10b981' },
};

interface CandleChartProps {
  candles: Candle[];
  width: number;
  height: number;
}

function SVGCandleChart({ candles, width, height }: CandleChartProps) {
  if (!candles.length || width === 0) return null;

  const padL = 6, padR = 6, padT = 12, padB = 12;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const allVals = candles.flatMap(c => [c.high, c.low, c.ema9, c.ema21]);
  const yMin = Math.min(...allVals);
  const yMax = Math.max(...allVals);
  const yRange = yMax - yMin || 1;

  const toY = (v: number) => padT + chartH - ((v - yMin) / yRange) * chartH;
  const candleW = Math.max(3, (chartW / candles.length) * 0.65);
  const toX = (i: number) => padL + (i + 0.5) * (chartW / candles.length);

  const liveCount = candles.findIndex(c => c.isPrediction);
  const dividerIdx = liveCount === -1 ? -1 : liveCount;
  const ema9Points = candles.map((c, i) => `${toX(i)},${toY(c.ema9)}`).join(' ');
  const ema21Points = candles.map((c, i) => `${toX(i)},${toY(c.ema21)}`).join(' ');

  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <line x1={padL} y1={toY(yMin + yRange * 0.25)} x2={width - padR} y2={toY(yMin + yRange * 0.25)} stroke="rgba(255,255,255,0.03)" strokeWidth={1} />
      <line x1={padL} y1={toY(yMin + yRange * 0.5)} x2={width - padR} y2={toY(yMin + yRange * 0.5)} stroke="rgba(255,255,255,0.05)" strokeWidth={1} strokeDasharray="2 2" />
      <line x1={padL} y1={toY(yMin + yRange * 0.75)} x2={width - padR} y2={toY(yMin + yRange * 0.75)} stroke="rgba(255,255,255,0.03)" strokeWidth={1} />

      {dividerIdx > 0 && (
        <line
          x1={toX(dividerIdx) - candleW}
          y1={padT}
          x2={toX(dividerIdx) - candleW}
          y2={height - padB}
          stroke="rgba(99,102,241,0.5)"
          strokeWidth={1}
          strokeDasharray="4 3"
        />
      )}

      {candles.map((c, i) => {
        const isGreen = c.close >= c.open;
        const isPred = c.isPrediction;
        const color = isPred
          ? isGreen ? '#818cf8' : '#a78bfa'
          : isGreen ? '#10b981' : '#ef4444';
        const x = toX(i);
        const bodyTop = toY(Math.max(c.open, c.close));
        const bodyBot = toY(Math.min(c.open, c.close));
        const bodyH = Math.max(1, bodyBot - bodyTop);
        const wickTop = toY(c.high);
        const wickBot = toY(c.low);
        return (
          <g key={i}>
            <line x1={x} y1={wickTop} x2={x} y2={wickBot} stroke={color} strokeWidth={1.2} opacity={isPred ? 0.75 : 1} />
            <rect
              x={x - candleW / 2}
              y={bodyTop}
              width={candleW}
              height={bodyH}
              fill={color}
              rx={1.5}
              opacity={isPred ? 0.55 : 0.85}
              stroke={isPred ? '#6366f1' : 'none'}
              strokeWidth={isPred ? 0.5 : 0}
              strokeDasharray={isPred ? '2 1' : undefined}
            />
          </g>
        );
      })}
      <polyline points={ema9Points} fill="none" stroke="#3b82f6" strokeWidth={1.5} />
      <polyline points={ema21Points} fill="none" stroke="#f59e0b" strokeWidth={1} strokeDasharray="3 3" />
    </svg>
  );
}

interface MarketCandleChartProps {
  symbol: string;
  currentPrice: number;
  marketType: 'STOCKS' | 'CRYPTO';
  yahooSymbol?: string;
  binanceSymbol?: string;
  kronosSignal?: AnalysisSignal | null;
  geminiSignal?: AnalysisSignal | null;
}

export default function MarketCandleChart({
  symbol,
  currentPrice,
  marketType,
  yahooSymbol,
  binanceSymbol,
  kronosSignal,
  geminiSignal,
}: MarketCandleChartProps) {
  const [activeTimeframe, setActiveTimeframe] = useState<Timeframe>('15m');
  const [candles, setCandles] = useState<Candle[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const [chartSize, setChartSize] = useState({ width: 0, height: 180 });

  useEffect(() => {
    if (!containerRef.current) return;
    const obs = new ResizeObserver(entries => {
      const e = entries[0];
      if (e) setChartSize({ width: e.contentRect.width, height: 180 });
    });
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  const fetchCandles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = buildMarketCandlesUrl({
        symbol,
        market: marketType,
        interval: activeTimeframe,
        yahooSymbol,
        binanceSymbol,
      });

      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const data = await res.json();
      
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Empty or invalid candle data received');
      }

      // Compute EMAs on the real live candles
      const computedCandles = calculateEMAs(data);
      setCandles(computedCandles);

      // Recalculate signals for all timeframes in parallel
      const allSignals: Signal[] = [];
      const timeframes: Timeframe[] = ['15m', '30m', '1hr', '4hr'];
      
      for (const tf of timeframes) {
        let tfCandles = computedCandles;
        if (tf !== activeTimeframe) {
          try {
            const tfUrl = buildMarketCandlesUrl({
              symbol,
              market: marketType,
              interval: tf,
              yahooSymbol,
              binanceSymbol,
            });
            const tfRes = await fetch(tfUrl);
            if (tfRes.ok) {
              const tfData = await tfRes.json();
              if (Array.isArray(tfData) && tfData.length > 0) {
                tfCandles = calculateEMAs(tfData);
              }
            }
          } catch (e) {
            console.warn(`Failed to fetch ${tf} candles for signal compilation:`, e);
          }
        }
        allSignals.push(analyzeSignal(tfCandles, tf));
      }
      setSignals(allSignals);
    } catch (err: any) {
      console.error('[MarketCandleChart] Fetch failed, falling back to simulated data:', err.message);
      setError(err.message || 'Error fetching live candles');
      
      // Fallback: simulated candles using random walk anchored around latestPrice
      const cfg = TIMEFRAME_CONFIG[activeTimeframe];
      const volatility = currentPrice * cfg.volatilityMultiplier;
      const simulated = generateCandles(cfg.count, currentPrice, volatility);
      setCandles(simulated);

      const allSignals: Signal[] = [];
      (Object.keys(TIMEFRAME_CONFIG) as Timeframe[]).forEach(tf => {
        const tfCfg = TIMEFRAME_CONFIG[tf];
        const tfVolatility = currentPrice * tfCfg.volatilityMultiplier;
        const tfCandles = generateCandles(tfCfg.count, currentPrice, tfVolatility);
        allSignals.push(analyzeSignal(tfCandles, tf));
      });
      setSignals(allSignals);
    } finally {
      setLoading(false);
    }
  }, [symbol, marketType, activeTimeframe, currentPrice, yahooSymbol, binanceSymbol]);

  useEffect(() => {
    fetchCandles();
    const interval = setInterval(fetchCandles, 10000); // refresh every 10 seconds
    return () => clearInterval(interval);
  }, [fetchCandles]);

  const predictionSignal = useMemo(
    () => pickPredictionSignal(kronosSignal, geminiSignal),
    [kronosSignal, geminiSignal]
  );

  const displayCandles = useMemo(() => {
    const predicted = buildPredictionCandles(candles, predictionSignal, activeTimeframe);
    if (predicted.length === 0) return candles;
    return [...candles, ...predicted];
  }, [candles, predictionSignal, activeTimeframe]);

  const overallDirection = signals.length
    ? (signals.filter(s => s.direction === 'LONG').length > signals.filter(s => s.direction === 'SHORT').length ? 'LONG' : 'SHORT')
    : 'NEUTRAL';

  const compositeSignal = signals.find(s => s.direction === overallDirection);

  const isStocks = marketType === 'STOCKS';
  const formatPrice = (v: number) => {
    return (isStocks ? '₹' : '$') + v.toLocaleString(isStocks ? 'en-IN' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: isStocks ? 2 : 4,
    });
  };

  return (
    <div className="flex flex-col h-full gap-4 relative">
      {/* Timeframe tabs */}
      <div className="flex items-center justify-between z-10">
        <div className="flex gap-1 flex-wrap">
          {(Object.keys(TIMEFRAME_CONFIG) as Timeframe[]).map(tf => (
            <button
              key={tf}
              onClick={() => setActiveTimeframe(tf)}
              className={`px-3 py-1 rounded text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                activeTimeframe === tf
                  ? 'bg-blue-600 text-white'
                  : 'bg-white/5 border border-white/10 text-gray-400 hover:bg-white/10'
              }`}
            >
              {TIMEFRAME_CONFIG[tf].label}
            </button>
          ))}
        </div>
        <div className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border ${
          overallDirection === 'LONG' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
          overallDirection === 'SHORT' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
        }`}>
          Composite: {overallDirection}
        </div>
      </div>

      {/* SVG Candlestick Chart */}
      <div
        ref={containerRef}
        className="bg-[#0A0B0E] rounded-xl border border-white/5 overflow-hidden relative flex items-center justify-center"
        style={{ height: 180 }}
      >
        {/* Loader overlay */}
        {loading && (
          <div className="absolute inset-0 bg-[#0A0B0E]/70 backdrop-blur-[2px] flex items-center justify-center gap-2 z-10">
            <RefreshCw className="animate-spin text-blue-500" size={18} />
            <span className="text-[10px] text-gray-500 uppercase tracking-widest">Streaming actual market prices...</span>
          </div>
        )}

        {error && !loading && (
          <div className="absolute top-2 right-2 bg-yellow-500/10 border border-yellow-500/25 px-2.5 py-1 rounded-lg flex items-center gap-1.5 z-20">
            <ShieldAlert size={10} className="text-yellow-400 animate-pulse" />
            <span className="text-[8px] text-yellow-400/80 uppercase font-mono">Live feeds offline · Using backup pool</span>
          </div>
        )}

        {displayCandles.length > 0 ? (
          <SVGCandleChart candles={displayCandles} width={chartSize.width} height={chartSize.height} />
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Activity className="animate-pulse text-indigo-500" size={24} />
            <span className="text-[10px] text-gray-500 uppercase tracking-wider">Syncing live ticker...</span>
          </div>
        )}
      </div>

      {/* EMA Legend */}
      <div className="flex items-center gap-4 text-[9px] font-bold px-1 z-10">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-5 h-0.5 bg-blue-500 rounded" />
          <span className="text-blue-400 font-mono">EMA 9</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-5 border-t border-dashed border-amber-500" />
          <span className="text-amber-400 font-mono">EMA 21</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-500/70" />
          <span className="text-gray-400 font-mono">Bull</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-red-500/70" />
          <span className="text-gray-400 font-mono">Bear</span>
        </span>
        {predictionSignal && (
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-indigo-500/60 border border-indigo-400 border-dashed" />
            <span className="text-indigo-400 font-mono">AI Forecast</span>
          </span>
        )}
      </div>

      {/* Multi-timeframe Signal Grid */}
      <div className="grid grid-cols-4 gap-2 z-10">
        {signals.map(sig => (
          <div
            key={sig.timeframe}
            className={`p-2 rounded-lg border text-center transition-all ${
              sig.direction === 'LONG'
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : sig.direction === 'SHORT'
                ? 'bg-red-500/10 border-red-500/30'
                : 'bg-white/5 border-white/10'
            }`}
          >
            <div className="text-[9px] uppercase font-bold text-gray-500 mb-1">{TIMEFRAME_CONFIG[sig.timeframe].label}</div>
            <div className={`text-xs font-black uppercase ${
              sig.direction === 'LONG' ? 'text-emerald-400' :
              sig.direction === 'SHORT' ? 'text-red-400' : 'text-yellow-400'
            }`}>
              {sig.direction}
            </div>
            <div className="flex items-center justify-center gap-1 mt-1">
              <div className="flex-1 h-0.5 rounded bg-white/10">
                <div
                  className={`h-full rounded ${sig.direction === 'LONG' ? 'bg-emerald-500' : sig.direction === 'SHORT' ? 'bg-red-500' : 'bg-yellow-500'}`}
                  style={{ width: `${sig.strength}%` }}
                />
              </div>
              <span className="text-[9px] font-mono text-gray-400">{sig.strength}%</span>
            </div>
            <div className="text-[8px] text-gray-600 mt-1 leading-tight">{sig.reason}</div>
          </div>
        ))}
      </div>

      {/* Entry Point + Signal Box */}
      {signals.length > 0 && compositeSignal && (
        <div className={`p-3 rounded-xl border text-[11px] font-mono space-y-2 z-10 ${
          overallDirection === 'LONG'
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : overallDirection === 'SHORT'
            ? 'bg-red-500/10 border-red-500/30 text-red-300'
            : 'bg-white/5 border-white/10 text-gray-400'
        }`}>
          <span className="font-bold uppercase text-[10px] tracking-widest block">
            {overallDirection === 'LONG' ? '▲ ENTRY SIGNAL: LONG' :
             overallDirection === 'SHORT' ? '▼ ENTRY SIGNAL: SHORT' : '● HOLD — NO CLEAR EDGE'}
          </span>
          <p className="text-[10px] opacity-80">{compositeSignal.reason}</p>
          {overallDirection !== 'NEUTRAL' && (
            <div className="flex items-center gap-3 pt-1 border-t border-white/10">
              <div className="text-[9px] uppercase text-gray-500 font-bold">Entry Zone</div>
              <div className="text-[11px] font-mono font-bold">
                {formatPrice(compositeSignal.entryZone.low)}
                <span className="text-gray-500 mx-1">—</span>
                {formatPrice(compositeSignal.entryZone.high)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
