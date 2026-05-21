'use client';

import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { motion } from 'motion/react';
import { TrendingUp, TrendingDown, Minus, Shield, Zap, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AnalysisSignal } from '@/lib/constants';
import { AGENT_DEFS } from '@/lib/constants';

interface Props {
  signals: Record<string, AnalysisSignal | null>;
  symbol: string;
  isAnalysing: boolean;
}

type MasterAction = 'STRONG BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG SELL';

function computeConsensus(signals: Record<string, AnalysisSignal | null>) {
  const valid = Object.values(signals).filter(Boolean) as AnalysisSignal[];
  if (valid.length === 0) return null;

  const buyAgents  = valid.filter(s => s.action === 'BUY');
  const sellAgents = valid.filter(s => s.action === 'SELL');
  const holdAgents = valid.filter(s => s.action === 'HOLD');

  const avgConf = (arr: AnalysisSignal[]) =>
    arr.length ? arr.reduce((s, a) => s + a.confidence, 0) / arr.length : 0;

  // Weighted score: BUY = +confidence, SELL = -confidence, HOLD = 0
  const weightedScore = valid.reduce((sum, s) => {
    if (s.action === 'BUY') return sum + s.confidence;
    if (s.action === 'SELL') return sum - s.confidence;
    return sum;
  }, 0) / valid.length;

  let masterAction: MasterAction;
  if (weightedScore > 50) masterAction = 'STRONG BUY';
  else if (weightedScore > 15) masterAction = 'BUY';
  else if (weightedScore < -50) masterAction = 'STRONG SELL';
  else if (weightedScore < -15) masterAction = 'SELL';
  else masterAction = 'HOLD';

  const targets    = valid.map(s => s.targetPrice).filter(p => p > 0);
  const stopLosses  = valid.map(s => s.stopLoss).filter(p => p > 0);
  const entryPoints = valid.map(s => s.entryPoint).filter(p => p > 0);
  const currentPrice = valid[0]?.currentPrice ?? 0;

  // Agreement: what fraction agrees with the dominant direction?
  const dominant = buyAgents.length >= sellAgents.length ? 'BUY' : 'SELL';
  const dominantCount = dominant === 'BUY' ? buyAgents.length : sellAgents.length;
  const agreementPct = Math.round((dominantCount / valid.length) * 100);

  // Risk level based on disagreement
  const disagreement = Math.abs(buyAgents.length - sellAgents.length);
  const riskLevel = disagreement >= 4 ? 'LOW' : disagreement >= 2 ? 'MEDIUM' : 'HIGH';

  // Trend consensus
  const trendVotes = valid.map(s => s.strategy.trend);
  const bullishCount = trendVotes.filter(t => t === 'Bullish').length;
  const bearishCount = trendVotes.filter(t => t === 'Bearish').length;
  const trendConsensus = bullishCount > bearishCount ? 'Bullish' : bearishCount > bullishCount ? 'Bearish' : 'Neutral';

  // Volume consensus
  const volBuy = valid.filter(s => s.strategy.volume.toLowerCase().includes('buy') || s.strategy.volume.toLowerCase().includes('accum'));
  const volumeConsensus = volBuy.length > valid.length / 2 ? 'Accumulation' : 'Distribution';

  // News consensus
  const posNews = valid.filter(s => s.strategy.news === 'Positive').length;
  const negNews = valid.filter(s => s.strategy.news === 'Negative').length;
  const newsConsensus: 'Positive' | 'Negative' | 'Neutral' = posNews > negNews ? 'Positive' : negNews > posNews ? 'Negative' : 'Neutral';

  return {
    masterAction,
    weightedScore,
    valid,
    buyAgents, sellAgents, holdAgents,
    avgBuyConf: avgConf(buyAgents),
    avgSellConf: avgConf(sellAgents),
    avgHoldConf: avgConf(holdAgents),
    targetMin: Math.min(...targets),
    targetMax: Math.max(...targets),
    targetAvg: targets.reduce((a, b) => a + b, 0) / targets.length,
    stopLossAvg: stopLosses.reduce((a, b) => a + b, 0) / (stopLosses.length || 1),
    entryPointAvg: entryPoints.length ? entryPoints.reduce((a, b) => a + b, 0) / entryPoints.length : currentPrice,
    currentPrice,
    agreementPct,
    riskLevel,
    trendConsensus,
    volumeConsensus,
    newsConsensus,
    overallConfidence: Math.round(valid.reduce((s, a) => s + a.confidence, 0) / valid.length),
  };
}

const ACTION_STYLES: Record<MasterAction, { bg: string; text: string; border: string; glow: string; icon: any }> = {
  'STRONG BUY': { bg: 'bg-green-500/20',  text: 'text-green-400',  border: 'border-green-500/40',  glow: 'shadow-[0_0_30px_rgba(34,197,94,0.2)]',  icon: TrendingUp   },
  'BUY':        { bg: 'bg-green-500/15',  text: 'text-green-400',  border: 'border-green-500/30',  glow: 'shadow-[0_0_20px_rgba(34,197,94,0.1)]',  icon: TrendingUp   },
  'HOLD':       { bg: 'bg-yellow-500/15', text: 'text-yellow-400', border: 'border-yellow-500/30', glow: 'shadow-[0_0_20px_rgba(234,179,8,0.1)]',  icon: Minus        },
  'SELL':       { bg: 'bg-red-500/15',    text: 'text-red-400',    border: 'border-red-500/30',    glow: 'shadow-[0_0_20px_rgba(239,68,68,0.1)]',  icon: TrendingDown },
  'STRONG SELL':{ bg: 'bg-red-500/20',    text: 'text-red-400',    border: 'border-red-500/40',    glow: 'shadow-[0_0_30px_rgba(239,68,68,0.2)]',  icon: TrendingDown },
};

const AGENT_COLORS: Record<string, string> = {
  'gemini-direct': '#38bdf8', 'owl-alpha': '#34d399', 'nemotron-3': '#fb923c', 'glm-5.1': '#facc15', 'gpt-oss-120b': '#4ade80', 'deepseek-v4': '#c084fc', 'gemma-4': '#22d3ee', kronos: '#2dd4bf',
};

export default function SignalConsensus({ signals, symbol, isAnalysing }: Props) {
  const consensus = useMemo(() => computeConsensus(signals), [signals]);

  const pieData = consensus
    ? [
        { name: 'BUY',  value: consensus.buyAgents.length,  color: '#22c55e' },
        { name: 'SELL', value: consensus.sellAgents.length, color: '#ef4444' },
        { name: 'HOLD', value: consensus.holdAgents.length, color: '#eab308' },
      ].filter(d => d.value > 0)
    : [];

  if (!consensus && !isAnalysing) {
    return (
      <div className="bg-[#0D0F14] border border-white/10 rounded-2xl p-8 text-center">
        <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/10">
          <Shield size={24} className="text-gray-500" />
        </div>
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">Signal Consensus</h3>
        <p className="text-xs text-gray-600">Run analysis to compile all agent decisions into a master signal</p>
      </div>
    );
  }

  if (isAnalysing) {
    return (
      <div className="bg-[#0D0F14] border border-blue-500/20 rounded-2xl p-8 text-center">
        <div className="w-14 h-14 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-4 border border-blue-500/30 animate-pulse">
          <Zap size={24} className="text-blue-400" />
        </div>
        <h3 className="text-sm font-bold text-blue-400 uppercase tracking-widest mb-1">Compiling Consensus…</h3>
        <p className="text-xs text-gray-600">Aggregating signals from all AI agents</p>
      </div>
    );
  }

  const actionStyle = ACTION_STYLES[consensus!.masterAction];
  const ActionIcon = actionStyle.icon;
  const priceChangeAvg = ((consensus!.targetAvg - consensus!.currentPrice) / consensus!.currentPrice * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('bg-[#0D0F14] border rounded-2xl p-6 space-y-5', actionStyle.border, actionStyle.glow)}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest text-white flex items-center gap-2">
            <Zap size={14} className="text-indigo-400" />
            Signal Consensus
          </h3>
          <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">
            {symbol} · {consensus!.valid.length} agents compiled
          </p>
        </div>

        {/* Risk Level */}
        <div className={cn(
          'flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-widest',
          consensus!.riskLevel === 'LOW'    ? 'bg-green-500/10 text-green-400 border-green-500/30' :
          consensus!.riskLevel === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' :
                                              'bg-red-500/10 text-red-400 border-red-500/30'
        )}>
          <AlertTriangle size={9} />
          {consensus!.riskLevel} Risk
        </div>
      </div>

      {/* Master Signal */}
      <div className={cn('rounded-2xl border p-5 flex items-center justify-between', actionStyle.bg, actionStyle.border)}>
        <div>
          <div className="text-[10px] text-gray-500 uppercase font-bold mb-1">Master Signal</div>
          <div className={cn('text-3xl font-black uppercase tracking-tight flex items-center gap-2', actionStyle.text)}>
            <ActionIcon size={24} />
            {consensus!.masterAction}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            {consensus!.overallConfidence}% avg confidence · {consensus!.agreementPct}% agreement
          </div>
        </div>

        {/* Pie Chart */}
        <div className="w-20 h-20">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={22}
                outerRadius={36}
                paddingAngle={2}
                dataKey="value"
              >
                {pieData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#0D0F14', border: '1px solid rgba(255,255,255,0.1)', fontSize: '10px', color: '#E4E6EB', borderRadius: '8px' }}
                formatter={(v: any, name: string) => [`${v} agents`, name]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Agent Vote Table */}
      <div className="space-y-2">
        <div className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Individual Agent Votes</div>
        {AGENT_DEFS.map(agent => {
          const sig = signals[agent.id];
          if (!sig) return null;
          const ac2 = {
            BUY:  'text-green-400',
            SELL: 'text-red-400',
            HOLD: 'text-yellow-400',
          }[sig.action];
          const priceChg = ((sig.targetPrice - sig.currentPrice) / sig.currentPrice * 100);
          return (
            <div key={agent.id} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/5 border border-white/5">
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: AGENT_COLORS[agent.id] }}
              />
              <div className="flex-1 min-w-0">
                <span className="text-[11px] font-bold text-white">{agent.name}</span>
                <span className="text-[9px] text-gray-500 ml-1.5 uppercase">{agent.provider}</span>
              </div>
              <div className={cn('text-[11px] font-black uppercase min-w-[36px] text-center', ac2)}>
                {sig.action}
              </div>
              <div className="text-[10px] font-mono text-gray-400 min-w-[32px] text-right">
                {sig.confidence}%
              </div>
              <div className={cn('text-[10px] font-mono min-w-[56px] text-right',
                priceChg >= 0 ? 'text-green-400' : 'text-red-400'
              )}>
                ₹{sig.targetPrice.toFixed(1)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Entry Point + Price Target Range */}
      <div className="grid grid-cols-4 gap-2">
        <div className="bg-black/30 rounded-xl p-3 text-center border border-blue-500/20">
          <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Avg Entry</div>
          <div className="text-sm font-mono font-bold text-blue-400">₹{consensus!.entryPointAvg.toFixed(2)}</div>
          <div className="text-[8px] text-gray-600 mt-0.5">Consensus</div>
        </div>
        <div className="bg-black/30 rounded-xl p-3 text-center border border-white/5">
          <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Target Min</div>
          <div className="text-sm font-mono font-bold text-white">₹{consensus!.targetMin.toFixed(2)}</div>
        </div>
        <div className="bg-black/30 rounded-xl p-3 text-center border border-indigo-500/30">
          <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Avg Target</div>
          <div className="text-sm font-mono font-bold text-indigo-400">₹{consensus!.targetAvg.toFixed(2)}</div>
          <div className={cn('text-[9px] font-mono', priceChangeAvg >= 0 ? 'text-green-500' : 'text-red-500')}>
            {priceChangeAvg >= 0 ? '+' : ''}{priceChangeAvg.toFixed(2)}%
          </div>
        </div>
        <div className="bg-black/30 rounded-xl p-3 text-center border border-white/5">
          <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Target Max</div>
          <div className="text-sm font-mono font-bold text-white">₹{consensus!.targetMax.toFixed(2)}</div>
        </div>
      </div>

      {/* Strategy Consensus */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-black/20 rounded-lg p-2.5 text-center border border-white/5">
          <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Trend</div>
          <div className={cn('text-[11px] font-bold',
            consensus!.trendConsensus === 'Bullish' ? 'text-green-400' :
            consensus!.trendConsensus === 'Bearish' ? 'text-red-400' : 'text-yellow-400'
          )}>
            {consensus!.trendConsensus}
          </div>
        </div>
        <div className="bg-black/20 rounded-lg p-2.5 text-center border border-white/5">
          <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">Volume</div>
          <div className="text-[11px] font-bold text-cyan-400">{consensus!.volumeConsensus}</div>
        </div>
        <div className="bg-black/20 rounded-lg p-2.5 text-center border border-white/5">
          <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">News</div>
          <div className={cn('text-[11px] font-bold',
            consensus!.newsConsensus === 'Positive' ? 'text-green-400' :
            consensus!.newsConsensus === 'Negative' ? 'text-red-400' : 'text-gray-400'
          )}>
            {consensus!.newsConsensus}
          </div>
        </div>
      </div>

      {/* Confidence bar */}
      <div>
        <div className="flex justify-between text-[10px] text-gray-500 font-bold uppercase mb-1.5">
          <span>BUY Pressure</span>
          <span>SELL Pressure</span>
        </div>
        <div className="flex h-2.5 rounded-full overflow-hidden gap-px">
          <motion.div
            className="bg-green-500 rounded-l-full"
            animate={{ width: `${(consensus!.buyAgents.length / consensus!.valid.length) * 100}%` }}
            transition={{ duration: 0.8 }}
          />
          <motion.div
            className="bg-yellow-500"
            animate={{ width: `${(consensus!.holdAgents.length / consensus!.valid.length) * 100}%` }}
            transition={{ duration: 0.8 }}
          />
          <motion.div
            className="bg-red-500 rounded-r-full"
            animate={{ width: `${(consensus!.sellAgents.length / consensus!.valid.length) * 100}%` }}
            transition={{ duration: 0.8 }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-mono mt-1">
          <span className="text-green-400">{consensus!.buyAgents.length} BUY</span>
          <span className="text-yellow-400">{consensus!.holdAgents.length} HOLD</span>
          <span className="text-red-400">{consensus!.sellAgents.length} SELL</span>
        </div>
      </div>
    </motion.div>
  );
}
