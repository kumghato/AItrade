'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line, YAxis } from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, RefreshCw, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VolumeAnalysisResult } from '@/app/api/volume-analysis/route';

// Approximate base prices for realistic volume chart scaling
const STOCK_BASE_PRICES: Record<string, number> = {
  NIFTY50: 24350, MIDCAP: 12800, SMALLCAP: 9500, BANKNIFTY: 52000,
  SUZLON: 42.15, IREDA: 195.5, RVNL: 312.6, IRFC: 185.2, NBCC: 88.4,
  HUDCO: 175.8, NHPC: 81.2, SJVN: 95.3, RPOWER: 28.5, ZOMATO: 218.4,
  NYKAA: 165.3, PAYTM: 615.3, POLICYBZR: 1620, YESBANK: 19.85,
  HFCL: 82.4, IRCON: 195.7, GRANULES: 490.2, MASTEK: 2350, RATEGAIN: 680.5,
};

// Generate volume bar chart data anchored to AI analysis result
function generateVolumeChart(buyPct: number, count = 20, basePrice: number) {
  const bars = [];
  let price = basePrice;
  const buyDominance = buyPct / 100;

  for (let i = count; i >= 0; i--) {
    const total = 80000 + Math.random() * 250000;
    // Bias toward buy or sell based on AI analysis
    const actualBuyPct = buyDominance * 0.6 + (0.3 + Math.random() * 0.5) * 0.4;
    const delta = total * (actualBuyPct - 0.5) * 2;
    const priceDir = buyDominance > 0.5 ? 0.003 : -0.003;
    price += (Math.random() - 0.48 + priceDir) * (basePrice * 0.003);
    const d = new Date(Date.now() - i * 60 * 1000);
    bars.push({
      time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      volume: Math.floor(total),
      delta: Math.floor(delta),
      price: parseFloat(price.toFixed(2)),
    });
  }
  return bars;
}

const STATE_STYLES: Record<string, { color: string; bgColor: string; borderColor: string }> = {
  TRENDING_UP:   { color: 'text-green-400',  bgColor: 'bg-green-500/10',  borderColor: 'border-green-500/30'  },
  ACCUMULATION:  { color: 'text-blue-400',   bgColor: 'bg-blue-500/10',   borderColor: 'border-blue-500/30'   },
  DISTRIBUTION:  { color: 'text-orange-400', bgColor: 'bg-orange-500/10', borderColor: 'border-orange-500/30' },
  TRENDING_DOWN: { color: 'text-red-400',    bgColor: 'bg-red-500/10',    borderColor: 'border-red-500/30'    },
  CONSOLIDATION: { color: 'text-yellow-400', bgColor: 'bg-yellow-500/10', borderColor: 'border-yellow-500/30' },
};

interface Props {
  symbol: string;
  label?: string;
  sector?: string;
  // Passed from DashboardView so we can use computed market params
  rsi?: number;
  priceChange?: number;
  macdSignal?: number;
}

export default function VolumeAnalysis({ symbol, label, sector, rsi = 52, priceChange = 0, macdSignal = 0 }: Props) {
  const [analysis, setAnalysis] = useState<VolumeAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [chartBars, setChartBars] = useState<any[]>([]);
  const [priceHistory, setPriceHistory] = useState<any[]>([]);

  const fetchAnalysis = useCallback(async (sym: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/volume-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: sym,
          sector: sector ?? 'Unknown',
          priceChange,
          rsi,
          macdSignal,
        }),
      });
      const data = await res.json();
      if (data.result) {
        setAnalysis(data.result);
        const basePrice = STOCK_BASE_PRICES[sym] ?? 500;
        const bars = generateVolumeChart(data.result.buyPressure, 20, basePrice);
        setChartBars(bars);
        // Generate price history line
        const ph = bars.map((b, i) => ({ t: i, price: b.price }));
        setPriceHistory(ph);
      }
    } catch (err) {
      console.error('Volume analysis fetch failed:', err);
    } finally {
      setLoading(false);
    }
  }, [sector, priceChange, rsi, macdSignal]);

  // Fetch when symbol changes
  useEffect(() => {
    fetchAnalysis(symbol);
  }, [symbol, fetchAnalysis]);

  // Auto-refresh every 90 seconds
  useEffect(() => {
    const iv = setInterval(() => fetchAnalysis(symbol), 90000);
    return () => clearInterval(iv);
  }, [symbol, fetchAnalysis]);

  const stateStyle = analysis ? (STATE_STYLES[analysis.marketState] ?? STATE_STYLES.CONSOLIDATION) : STATE_STYLES.CONSOLIDATION;
  const latestVol = chartBars[chartBars.length - 1]?.volume ?? 0;
  const totalVol = chartBars.slice(-8).reduce((s, b) => s + b.volume, 0);

  return (
    <div className="bg-[#0D0F14] border border-white/10 rounded-2xl p-5 space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest">Volume Analysis</h3>
          <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5 flex items-center gap-1.5">
            <Brain size={9} className="text-indigo-400" />
            {analysis ? analysis.agentUsed : 'AI-Powered'} · {symbol}{label ? ` · ${label}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchAnalysis(symbol)}
            disabled={loading}
            className="p-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={11} className={cn('text-gray-400', loading && 'animate-spin')} />
          </button>
          {analysis && (
            <AnimatePresence mode="wait">
              <motion.div
                key={analysis.marketState}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={cn(
                  'px-3 py-1.5 rounded-xl border text-xs font-black uppercase tracking-widest',
                  stateStyle.color, stateStyle.bgColor, stateStyle.borderColor
                )}
              >
                {analysis.marketStateLabel}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Loading skeleton */}
      {loading && !analysis && (
        <div className="space-y-3 animate-pulse">
          <div className="h-12 bg-white/5 rounded-xl" />
          <div className="h-28 bg-white/5 rounded-xl" />
          <div className="h-10 bg-white/5 rounded-xl" />
        </div>
      )}

      {/* AI Analysis Content */}
      {analysis && (
        <motion.div
          key={analysis.timestamp}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Volume Signal Badge */}
          <div className={cn(
            'p-3 rounded-xl border text-[11px] flex items-start gap-2',
            stateStyle.bgColor, stateStyle.borderColor, stateStyle.color
          )}>
            {analysis.trend === 'up'      && <TrendingUp size={14} className="flex-shrink-0 mt-0.5" />}
            {analysis.trend === 'down'    && <TrendingDown size={14} className="flex-shrink-0 mt-0.5" />}
            {analysis.trend === 'neutral' && <Minus size={14} className="flex-shrink-0 mt-0.5" />}
            <span className="leading-relaxed">{analysis.description}</span>
          </div>

          {/* Volume Signal + Confidence */}
          <div className="grid grid-cols-3 gap-3">
            <div className={cn('rounded-xl border p-3 text-center',
              analysis.volumeSignal === 'BUY'  ? 'bg-green-500/15 border-green-500/30' :
              analysis.volumeSignal === 'SELL' ? 'bg-red-500/15 border-red-500/30' :
                                                  'bg-yellow-500/15 border-yellow-500/30'
            )}>
              <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Volume Signal</div>
              <div className={cn('text-lg font-black',
                analysis.volumeSignal === 'BUY'  ? 'text-green-400' :
                analysis.volumeSignal === 'SELL' ? 'text-red-400' : 'text-yellow-400'
              )}>
                {analysis.volumeSignal}
              </div>
            </div>
            <div className="bg-black/30 rounded-xl border border-white/5 p-3 text-center">
              <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Confidence</div>
              <div className="text-lg font-black text-indigo-400">{analysis.confidence}%</div>
            </div>
            <div className="bg-black/30 rounded-xl border border-white/5 p-3 text-center">
              <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Vol Trend</div>
              <div className={cn('text-sm font-black uppercase',
                analysis.volumeTrend === 'INCREASING' ? 'text-green-400' :
                analysis.volumeTrend === 'DECREASING' ? 'text-red-400' : 'text-yellow-400'
              )}>
                {analysis.volumeTrend === 'INCREASING' ? '▲' : analysis.volumeTrend === 'DECREASING' ? '▼' : '●'}{' '}
                {analysis.volumeTrend}
              </div>
            </div>
          </div>

          {/* Buy / Sell Pressure Bar */}
          <div>
            <div className="flex justify-between text-[10px] text-gray-500 uppercase font-bold mb-1.5">
              <span>Buy Pressure</span>
              <span>Sell Pressure</span>
            </div>
            <div className="flex h-2.5 rounded-full overflow-hidden gap-px">
              <motion.div
                className="bg-green-500 rounded-l-full"
                animate={{ width: `${analysis.buyPressure}%` }}
                transition={{ duration: 0.9 }}
              />
              <motion.div
                className="bg-red-500 rounded-r-full"
                animate={{ width: `${analysis.sellPressure}%` }}
                transition={{ duration: 0.9 }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono mt-1">
              <span className="text-green-400">{analysis.buyPressure}% Buy</span>
              <span className="text-red-400">{analysis.sellPressure}% Sell</span>
            </div>
          </div>

          {/* Volume Delta Chart (AI-calibrated) */}
          <div className="bg-black/20 rounded-xl p-3 border border-white/5">
            <div className="text-[9px] text-gray-500 uppercase font-bold mb-2">Volume Delta · {symbol}</div>
            <div className="h-28">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartBars} margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barSize={7}>
                  <XAxis dataKey="time" hide />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0D0F14', border: '1px solid rgba(255,255,255,0.1)', fontSize: '10px', color: '#E4E6EB', borderRadius: '8px' }}
                    formatter={(v: any) => [Number(v).toLocaleString('en-IN'), 'Volume Delta']}
                  />
                  <Bar dataKey="delta" radius={[2, 2, 0, 0]}>
                    {chartBars.map((b, i) => (
                      <Cell key={i} fill={b.delta > 0 ? 'rgba(34,197,94,0.75)' : 'rgba(239,68,68,0.75)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Price Line (from volume analysis period) */}
          <div className="bg-black/20 rounded-xl p-3 border border-white/5">
            <div className="text-[9px] text-gray-500 uppercase font-bold mb-2">Price Action · {symbol}</div>
            <div className="h-20">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={priceHistory} margin={{ top: 2, right: 4, left: 4, bottom: 2 }}>
                  <XAxis dataKey="t" hide />
                  <YAxis domain={['auto', 'auto']} hide />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0D0F14', border: '1px solid rgba(255,255,255,0.1)', fontSize: '10px', color: '#E4E6EB', borderRadius: '8px' }}
                    formatter={(v: any) => [`₹${Number(v).toFixed(2)}`, 'Price']}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke={analysis.trend === 'up' ? '#22c55e' : analysis.trend === 'down' ? '#ef4444' : '#6366f1'}
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Key Observations */}
          {analysis.keyObservations.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[9px] text-gray-500 uppercase font-bold tracking-widest">AI Key Observations</div>
              {analysis.keyObservations.map((obs, i) => (
                <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-white/5 border border-white/5">
                  <span className={cn('text-[11px] font-black mt-0.5 flex-shrink-0', stateStyle.color)}>
                    {i === 0 ? '①' : i === 1 ? '②' : '③'}
                  </span>
                  <span className="text-[11px] text-gray-300 leading-relaxed">{obs}</span>
                </div>
              ))}
            </div>
          )}

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/10">
            <div className="text-center">
              <div className="text-[9px] uppercase text-gray-500 font-bold mb-1">Current Vol</div>
              <div className="text-xs font-mono font-bold text-white">{latestVol.toLocaleString('en-IN')}</div>
            </div>
            <div className="text-center border-x border-white/10">
              <div className="text-[9px] uppercase text-gray-500 font-bold mb-1">8-Bar Total</div>
              <div className="text-xs font-mono font-bold text-white">{totalVol.toLocaleString('en-IN')}</div>
            </div>
            <div className="text-center">
              <div className="text-[9px] uppercase text-gray-500 font-bold mb-1">State</div>
              <div className={cn('text-xs font-black uppercase', stateStyle.color)}>
                {analysis.trend === 'up' ? '▲' : analysis.trend === 'down' ? '▼' : '●'} {analysis.marketState.split('_')[0]}
              </div>
            </div>
          </div>

          {/* Powered by badge */}
          <div className="flex items-center justify-between text-[9px] text-gray-600">
            <span className="flex items-center gap-1">
              <Brain size={9} className="text-indigo-500" />
              Powered by {analysis.agentUsed}
            </span>
            <span>{new Date(analysis.timestamp).toLocaleTimeString('en-IN')}</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
