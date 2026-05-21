'use client';

import React, { useMemo } from 'react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine, Area
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, Zap, Shield, Target, Cpu, TrendingUp, TrendingDown, Minus, Loader2, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AnalysisSignal } from '@/lib/constants';

const AGENT_ICONS: Record<string, any> = {
  'gemini-direct': Zap,
  'owl-alpha': Brain,
  'nemotron-3': Cpu,
  'glm-5.1': Target,
  'gpt-oss-120b': Brain,
  'deepseek-v4': Zap,
  'gemma-4': Cpu,
  'kronos': Activity,
};

const AGENT_GRADIENT: Record<string, { from: string; to: string; text: string; border: string; glow: string }> = {
  'gemini-direct': { from: 'from-sky-600/20', to: 'to-blue-600/5', text: 'text-sky-400', border: 'border-sky-500/30', glow: 'shadow-sky-500/20' },
  'owl-alpha': { from: 'from-emerald-600/20', to: 'to-green-600/5', text: 'text-emerald-400', border: 'border-emerald-500/30', glow: 'shadow-emerald-500/20' },
  'nemotron-3': { from: 'from-orange-600/20', to: 'to-amber-600/5', text: 'text-orange-400', border: 'border-orange-500/30', glow: 'shadow-orange-500/20' },
  'glm-5.1': { from: 'from-yellow-600/20', to: 'to-amber-600/5', text: 'text-yellow-400', border: 'border-yellow-500/30', glow: 'shadow-yellow-500/20' },
  'gpt-oss-120b': { from: 'from-green-600/20', to: 'to-emerald-600/5', text: 'text-green-400', border: 'border-green-500/30', glow: 'shadow-green-500/20' },
  'deepseek-v4': { from: 'from-purple-600/20', to: 'to-violet-600/5', text: 'text-purple-400', border: 'border-purple-500/30', glow: 'shadow-purple-500/20' },
  'gemma-4': { from: 'from-cyan-600/20', to: 'to-blue-600/5', text: 'text-cyan-400', border: 'border-cyan-500/30', glow: 'shadow-cyan-500/20' },
  'kronos': { from: 'from-teal-600/20', to: 'to-cyan-600/5', text: 'text-teal-400', border: 'border-teal-500/30', glow: 'shadow-teal-500/20' },
};

// Fallback gradient for unknown agents
const DEFAULT_GRADIENT = { from: 'from-indigo-600/20', to: 'to-blue-600/5', text: 'text-indigo-400', border: 'border-indigo-500/30', glow: 'shadow-indigo-500/20' };

// Generate a mini price chart dataset for the prediction visualization
function generateMiniChart(currentPrice: number, targetPrice: number, signal: AnalysisSignal) {
  const bars = [];
  const isBuy = signal.action === 'BUY';
  const isSell = signal.action === 'SELL';
  let price = currentPrice * (isBuy ? 0.972 : isSell ? 1.028 : 0.988);

  for (let i = 0; i < 10; i++) {
    const trend = isBuy ? 0.003 : isSell ? -0.003 : 0.001;
    const noise = (Math.random() - 0.48) * 0.008;
    price = price * (1 + trend + noise);
    const open = price;
    const high = price * (1 + Math.random() * 0.006);
    const low = price * (1 - Math.random() * 0.006);
    const close = price * (1 + (Math.random() - 0.48) * 0.004);
    const bullish = close >= open;
    bars.push({
      t: i,
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      line: parseFloat(close.toFixed(2)),
      bullish,
    });
  }
  // Add prediction point
  bars.push({
    t: 10,
    open: targetPrice,
    high: targetPrice * 1.004,
    low: targetPrice * 0.996,
    close: targetPrice,
    line: targetPrice,
    bullish: targetPrice >= currentPrice,
    isPrediction: true,
  } as any);
  return bars;
}

const CustomCandleBar = (props: any) => {
  const { x, y, width, height, payload } = props;
  if (!payload) return null;
  const { open, close, high, low, bullish, isPrediction } = payload;
  const fill = isPrediction ? 'rgba(99,102,241,0.9)' : bullish ? 'rgba(34,197,94,0.8)' : 'rgba(239,68,68,0.8)';
  const stroke = isPrediction ? '#6366f1' : bullish ? '#22c55e' : '#ef4444';

  // Recharts bar gives us x, y, width, height based on data values
  // We'll draw a simple rect
  const barW = Math.max(3, width * 0.6);
  const barX = x + (width - barW) / 2;
  const candleH = Math.max(2, Math.abs(height));
  const candleY = height < 0 ? y + height : y;

  return (
    <g>
      <rect x={barX} y={candleY} width={barW} height={candleH} fill={fill} rx={1} />
      {isPrediction && (
        <circle cx={x + width / 2} cy={candleY + candleH / 2} r={4} fill="#6366f1" stroke="#a5b4fc" strokeWidth={1.5} />
      )}
    </g>
  );
};

interface Props {
  agentId: string;
  agentName: string;
  provider: string;
  signal: AnalysisSignal | null;
  isAnalysing: boolean;
  symbol: string;
}

export default function AgentAnalysisCard({ agentId, agentName, provider, signal, isAnalysing, symbol }: Props) {
  const colors = AGENT_GRADIENT[agentId] ?? DEFAULT_GRADIENT;
  const Icon = AGENT_ICONS[agentId] ?? Brain;
  const isPuterAgent = provider.startsWith('Puter');
  const currency = signal?.marketType === 'CRYPTO' ? '$' : '₹';

  const miniData = useMemo(() => {
    if (!signal) return [];
    return generateMiniChart(signal.currentPrice, signal.targetPrice, signal);
  }, [signal]);

  const actionConfig = {
    BUY: { label: 'BUY', icon: TrendingUp, cls: 'bg-green-500/20 text-green-400 border-green-500/40', dot: 'bg-green-400' },
    SELL: { label: 'SELL', icon: TrendingDown, cls: 'bg-red-500/20 text-red-400 border-red-500/40', dot: 'bg-red-400' },
    HOLD: { label: 'HOLD', icon: Minus, cls: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40', dot: 'bg-yellow-400' },
  };

  const ac = signal ? actionConfig[signal.action] : null;
  const SignalIcon = ac?.icon ?? Minus;
  const priceChange = signal ? ((signal.targetPrice - signal.currentPrice) / signal.currentPrice * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'rounded-2xl border bg-gradient-to-br p-5 flex flex-col gap-4 transition-all duration-300',
        colors.from, colors.to, colors.border,
        signal ? `shadow-lg ${colors.glow}` : 'opacity-80'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn('p-2 rounded-xl bg-white/5 border', colors.border)}>
            <Icon size={18} className={colors.text} />
          </div>
          <div>
            <div className="text-sm font-bold text-white">{agentName}</div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className="text-[10px] text-gray-500 uppercase tracking-widest">{provider}</div>
              {isPuterAgent && (
                <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/25 text-indigo-400 uppercase tracking-wider">Free</span>
              )}
            </div>
          </div>
        </div>

        {/* Status / Signal Badge */}
        {isAnalysing ? (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[10px] font-bold uppercase tracking-widest">
            <Loader2 size={10} className="animate-spin" />
            Analysing
          </div>
        ) : signal ? (
          <div className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-black uppercase tracking-widest', ac?.cls)}>
            <span className={cn('w-1.5 h-1.5 rounded-full', ac?.dot)} />
            <SignalIcon size={11} />
            {signal.action}
            <span className="text-xs ml-1">{signal.confidence}%</span>
          </div>
        ) : (
          <div className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-gray-500 text-[10px] font-bold uppercase tracking-widest">
            IDLE
          </div>
        )}
      </div>

      {/* Signal Content */}
      <AnimatePresence>
        {signal && !isAnalysing && (
          <motion.div
            key={signal.timestamp}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col gap-4"
          >
            {/* Price targets + Entry Point */}
            <div className="grid grid-cols-4 gap-2">
              <div className="bg-black/30 rounded-xl p-3 text-center">
                <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Current</div>
                <div className="text-sm font-mono font-bold text-white">{currency}{signal.currentPrice.toFixed(signal.marketType === 'CRYPTO' ? 4 : 2)}</div>
              </div>
              <div className={cn('bg-black/30 rounded-xl p-3 text-center border', signal.action === 'BUY' ? 'border-blue-500/40' : signal.action === 'SELL' ? 'border-orange-500/40' : 'border-white/10')}>
                <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Entry</div>
                <div className={cn('text-sm font-mono font-bold', signal.action === 'BUY' ? 'text-blue-400' : signal.action === 'SELL' ? 'text-orange-400' : 'text-gray-300')}>
                  {currency}{signal.entryPoint.toFixed(signal.marketType === 'CRYPTO' ? 4 : 2)}
                </div>
                <div className="text-[8px] text-gray-600 mt-0.5">Recommended</div>
              </div>
              <div className={cn('bg-black/30 rounded-xl p-3 text-center border', signal.action === 'BUY' ? 'border-green-500/30' : signal.action === 'SELL' ? 'border-red-500/30' : 'border-yellow-500/30')}>
                <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Target</div>
                <div className={cn('text-sm font-mono font-bold', signal.action === 'BUY' ? 'text-green-400' : signal.action === 'SELL' ? 'text-red-400' : 'text-yellow-400')}>
                  {currency}{signal.targetPrice.toFixed(signal.marketType === 'CRYPTO' ? 4 : 2)}
                </div>
                <div className={cn('text-[9px] font-mono', priceChange >= 0 ? 'text-green-500' : 'text-red-500')}>
                  {priceChange >= 0 ? '+' : ''}{priceChange.toFixed(2)}%
                </div>
              </div>
              <div className="bg-black/30 rounded-xl p-3 text-center">
                <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Stop Loss</div>
                <div className="text-sm font-mono font-bold text-red-400">{currency}{signal.stopLoss.toFixed(signal.marketType === 'CRYPTO' ? 4 : 2)}</div>
              </div>
            </div>

            {/* Mini Prediction Chart — Candlestick + Line */}
            <div className="bg-black/30 rounded-xl p-3">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[9px] text-gray-500 uppercase font-bold">Price Action + Prediction</span>
                <span className="text-[9px] text-indigo-400 font-bold">◆ Predicted target</span>
              </div>
              <div className="h-24">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={miniData} margin={{ top: 2, right: 4, left: 4, bottom: 2 }}>
                    <XAxis dataKey="t" hide />
                    <YAxis
                      domain={['auto', 'auto']}
                      hide
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0D0F14', border: '1px solid rgba(255,255,255,0.1)', fontSize: '10px', color: '#E4E6EB', borderRadius: '8px' }}
                      formatter={(v: any, name: string) => [
                        name === 'line' ? `₹${Number(v).toFixed(2)}` : '',
                        name === 'line' ? (miniData.find((d: any) => d.line === v as any)?.isPrediction ? 'Predicted' : 'Price') : '',
                      ]}
                      labelFormatter={() => ''}
                    />
                    {/* Candle-style bars */}
                    <Bar dataKey="close" shape={<CustomCandleBar />} barSize={8} />
                    {/* Line overlay */}
                    <Line
                      type="monotone"
                      dataKey="line"
                      stroke="rgba(99,102,241,0.7)"
                      strokeWidth={1.5}
                      dot={(props: any) => {
                        if (props.payload?.isPrediction) {
                          return <circle key="pred" cx={props.cx} cy={props.cy} r={5} fill="#6366f1" stroke="#a5b4fc" strokeWidth={2} />;
                        }
                        return <g key={props.index} />;
                      }}
                      strokeDasharray="4 2"
                    />
                    <ReferenceLine y={signal.currentPrice} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
                    <ReferenceLine y={signal.stopLoss} stroke="rgba(239,68,68,0.3)" strokeDasharray="3 3" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Strategy Breakdown */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-black/30 rounded-lg p-2.5">
                <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Trend</div>
                <div className={cn('text-[11px] font-bold',
                  signal.strategy.trend === 'Bullish' ? 'text-green-400' :
                    signal.strategy.trend === 'Bearish' ? 'text-red-400' : 'text-yellow-400'
                )}>
                  {signal.strategy.trend === 'Bullish' ? '▲' : signal.strategy.trend === 'Bearish' ? '▼' : '●'} {signal.strategy.trend}
                </div>
              </div>
              <div className="bg-black/30 rounded-lg p-2.5">
                <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Momentum</div>
                <div className="text-[11px] font-bold text-blue-400 truncate">{signal.strategy.momentum}</div>
              </div>
              <div className="bg-black/30 rounded-lg p-2.5">
                <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Volume</div>
                <div className="text-[11px] font-bold text-cyan-400 truncate">{signal.strategy.volume}</div>
              </div>
              <div className="bg-black/30 rounded-lg p-2.5">
                <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">News</div>
                <div className={cn('text-[11px] font-bold',
                  signal.strategy.news === 'Positive' ? 'text-green-400' :
                    signal.strategy.news === 'Negative' ? 'text-red-400' : 'text-gray-400'
                )}>
                  {signal.strategy.news === 'Positive' ? '↑' : signal.strategy.news === 'Negative' ? '↓' : '~'} {signal.strategy.news}
                </div>
              </div>
            </div>

            {/* Key Levels */}
            <div className="flex gap-2 text-[10px] font-mono">
              <div className="flex-1 bg-green-500/10 border border-green-500/20 rounded-lg px-2.5 py-1.5">
                <span className="text-gray-500 text-[9px] block uppercase font-bold">Support</span>
                <span className="text-green-400 font-bold">{currency}{signal.keyLevels.support.toFixed(signal.marketType === 'CRYPTO' ? 4 : 2)}</span>
              </div>
              <div className="flex-1 bg-red-500/10 border border-red-500/20 rounded-lg px-2.5 py-1.5">
                <span className="text-gray-500 text-[9px] block uppercase font-bold">Resistance</span>
                <span className="text-red-400 font-bold">{currency}{signal.keyLevels.resistance.toFixed(signal.marketType === 'CRYPTO' ? 4 : 2)}</span>
              </div>
              <div className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
                <span className="text-gray-500 text-[9px] block uppercase font-bold">Horizon</span>
                <span className="text-gray-300 font-bold">{signal.timeframe}</span>
              </div>
            </div>

            {/* Multi-Timeframe Analysis */}
            <div className="bg-black/20 rounded-xl p-3 border border-white/5">
              <div className="text-[9px] text-gray-500 uppercase font-bold mb-2 flex items-center gap-1">
                <svg width="9" height="9" viewBox="0 0 9 9" fill="none"><rect x="0" y="0" width="4" height="4" rx="1" fill="currentColor" className="text-gray-500" /><rect x="5" y="0" width="4" height="4" rx="1" fill="currentColor" className="text-gray-500" /><rect x="0" y="5" width="4" height="4" rx="1" fill="currentColor" className="text-gray-500" /><rect x="5" y="5" width="4" height="4" rx="1" fill="currentColor" className="text-gray-500" /></svg>
                Multi-Timeframe (15m · 30m · 1hr · 4hr)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['15m', '30m', '1hr', '4hr'] as const).map(tf => {
                  const tfData = signal.multiTimeframe[tf];
                  if (!tfData) return null;
                  const sig = tfData.signal;
                  return (
                    <div key={tf} className={cn(
                      'rounded-lg px-2.5 py-2 border',
                      sig === 'BULLISH' ? 'bg-green-500/10 border-green-500/20' :
                        sig === 'BEARISH' ? 'bg-red-500/10 border-red-500/20' :
                          'bg-white/5 border-white/10'
                    )}>
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-[9px] text-gray-500 font-bold uppercase">{tf}</span>
                        <span className={cn('text-[9px] font-black uppercase',
                          sig === 'BULLISH' ? 'text-green-400' :
                            sig === 'BEARISH' ? 'text-red-400' : 'text-yellow-400'
                        )}>
                          {sig === 'BULLISH' ? '▲' : sig === 'BEARISH' ? '▼' : '●'} {sig}
                        </span>
                      </div>
                      <p className="text-[9px] text-gray-500 leading-tight">{tfData.note}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI Reasoning */}
            <div className="bg-black/20 rounded-xl p-3 border border-white/5">
              <div className="text-[9px] text-gray-500 uppercase font-bold mb-1.5 flex items-center gap-1">
                <Icon size={9} className={colors.text} /> AI Reasoning
              </div>
              <p className="text-[11px] text-gray-300 leading-relaxed">{signal.reasoning}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Idle state */}
      {!signal && !isAnalysing && (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className={cn('w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-3 border', colors.border)}>
            <Icon size={18} className="text-gray-500" />
          </div>
          <p className="text-[11px] text-gray-500 font-bold uppercase tracking-widest">Awaiting Analysis</p>
          <p className="text-[10px] text-gray-600 mt-1">Select a stock and click Run Analysis</p>
          {agentId === 'kronos' && (
            <div className="mt-3 px-3 py-1.5 rounded-lg bg-teal-500/10 border border-teal-500/20">
              <p className="text-[9px] text-teal-400 font-bold uppercase tracking-widest">K-Line Foundation Model</p>
              <p className="text-[9px] text-gray-600 mt-0.5">Requires Python microservice</p>
            </div>
          )}
        </div>
      )}

      {/* Analysing state */}
      {isAnalysing && (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className={cn('w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-3 border animate-pulse', colors.border)}>
            <Loader2 size={18} className={cn('animate-spin', colors.text)} />
          </div>
          <p className={cn('text-[11px] font-bold uppercase tracking-widest', colors.text)}>Analysing {symbol}…</p>
          <p className="text-[10px] text-gray-600 mt-1">Applying Trend · Momentum · Volume · News</p>
        </div>
      )}
    </motion.div>
  );
}
