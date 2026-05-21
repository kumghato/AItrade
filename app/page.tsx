'use client';

import React, { useState } from 'react';
import DashboardView from '@/components/views/DashboardView';
import SettingsView from '@/components/views/SettingsView';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { AGENT_DEFS } from '@/lib/constants';
import { Activity, Brain, Settings, TrendingUp, Shield } from 'lucide-react';

type NavView = 'dashboard' | 'agents-info' | 'signals' | 'settings';

const NAV_ITEMS: Array<{ id: NavView; label: string; icon: any; badge?: string }> = [
  { id: 'dashboard',   label: 'Dashboard',      icon: Activity    },
  { id: 'agents-info', label: 'AI Agents',       icon: Brain       },
  { id: 'signals',     label: 'How It Works',    icon: TrendingUp  },
  { id: 'settings',    label: 'Settings',        icon: Settings    },
];

// Info page for the AI agents
function AgentsInfoView() {
  return (
    <div className="flex-1 p-8 overflow-y-auto">
      <div className="max-w-4xl mx-auto space-y-8">
        <header>
          <h2 className="text-2xl font-black uppercase tracking-tighter text-white">AI Analysis Agents</h2>
          <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">
            {AGENT_DEFS.length} Independent AI Models · Multi-Market Auto-Polling · No Broker Connections Needed
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {AGENT_DEFS.map(agent => {
            const COLORS: Record<string, string> = {
              yellow: 'from-yellow-600/20 to-amber-600/5 border-yellow-500/30 text-yellow-400',
              emerald: 'from-emerald-600/20 to-green-600/5 border-emerald-500/30 text-emerald-400',
              orange: 'from-orange-600/20 to-amber-600/5 border-orange-500/30 text-orange-400',
              purple: 'from-purple-600/20 to-violet-600/5 border-purple-500/30 text-purple-400',
              blue: 'from-blue-600/20 to-cyan-600/5 border-blue-500/30 text-blue-400',
              teal: 'from-teal-600/20 to-cyan-600/5 border-teal-500/30 text-teal-400',
            };
            const cls = COLORS[agent.color] ?? COLORS.blue;
            return (
              <div key={agent.id} className={cn('rounded-2xl border bg-gradient-to-br p-5', cls.split(' ').slice(0,3).join(' '))}>
                <div className={cn('text-xs font-black uppercase tracking-widest mb-1', cls.split(' ')[3])}>
                  {agent.name}
                </div>
                <div className="text-[10px] text-gray-500 uppercase tracking-wider mb-3">{agent.provider}</div>
                <div className="space-y-1.5">
                  {(agent.id === 'kronos'
                    ? ['K-Line (OHLCV) Sequence Forecast', 'Autoregressive Transformer (24-candle)', 'Multi-Timeframe Synthesis', 'NeoQuasar/Kronos-small (HuggingFace)']
                    : ['Trend Analysis', 'Momentum (RSI + MACD)', 'Volume Strategy', 'News Sentiment']
                  ).map(cap => (
                    <div key={cap} className="flex items-center gap-2 text-[11px] text-gray-400">
                      <span className={cn('w-1 h-1 rounded-full', cls.split(' ')[3].replace('text-', 'bg-'))} />
                      {cap}
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t border-white/10">
                  <div className="text-[9px] text-gray-600 uppercase font-bold">API Key Requirement</div>
                  <div className="text-[10px] text-gray-500 font-mono mt-0.5">{agent.envKey}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Strategy explanation */}
        <div className="bg-[#0D0F14] border border-white/10 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-widest text-indigo-400">Multi-Asset Analysis Strategy</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Trend', desc: 'Identify primary trend structure dynamically using EMA alignment and price-action history.', color: 'text-green-400' },
              { label: 'Momentum', desc: 'Analyze momentum using standard RSI (14) and MACD crossovers to locate dynamic entry points.', color: 'text-blue-400' },
              { label: 'Volume Strategy', desc: 'Factor in real-time volume parameters to distinguish healthy accumulation from heavy distribution.', color: 'text-purple-400' },
            ].map(s => (
              <div key={s.label} className="bg-black/30 rounded-xl p-4">
                <div className={cn('text-xs font-black uppercase mb-2', s.color)}>{s.label}</div>
                <p className="text-[11px] text-gray-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function HowItWorksView() {
  return (
    <div className="flex-1 p-8 overflow-y-auto">
      <div className="max-w-3xl mx-auto space-y-8">
        <header>
          <h2 className="text-2xl font-black uppercase tracking-tighter text-white">How It Works</h2>
          <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">Multi-Asset Signal Engine · Dynamic Feeds · No Broker Integration Required</p>
        </header>

        <div className="space-y-4">
          {[
            { step: '01', title: 'Choose Asset Class', desc: 'Select between Groww-listed Indian Stocks and Binance Cryptocurrencies via the top navigation toggle.', color: 'text-blue-400 border-blue-500/30 bg-blue-500/10' },
            { step: '02', title: 'Auto-Poll Live Quotes', desc: 'The Live Price Card automatically fetches the latest quote updates from public proxy gateways every 5 seconds.', color: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10' },
            { step: '03', title: 'Trigger Neural Orchestration', desc: 'Clicking "Run Analysis" instantly feeds the real-time asset context to all independent AI models simultaneously.', color: 'text-purple-400 border-purple-500/30 bg-purple-500/10' },
            { step: '04', title: 'Synthesize Recommendations', desc: 'The Signal Consensus panel weights and aggregates each agent response to formulate a robust consensus direction.', color: 'text-green-400 border-green-500/30 bg-green-500/10' },
          ].map(item => (
            <div key={item.step} className={cn('rounded-2xl border p-5 flex gap-4', item.color)}>
              <div className="text-2xl font-black opacity-60">{item.step}</div>
              <div>
                <div className="text-sm font-bold text-white mb-1">{item.title}</div>
                <p className="text-[12px] text-gray-400 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-[#0D0F14] border border-white/10 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Shield size={14} className="text-green-400" />
            <span className="text-xs font-bold uppercase tracking-widest text-green-400">Strictly Signal-Only Platform</span>
          </div>
          <p className="text-[12px] text-gray-400 leading-relaxed font-medium">
            NexusAI is an educational signal and intelligence system. It does not store passwords, establish broker connections, or handle your funds. You execute any trades manually on your preferred broker (Groww, Binance, Zerodha, etc.) using our generated signals as institutional grade analysis.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [activeView, setActiveView] = useState<NavView>('dashboard');

  return (
    <div className="w-full h-full bg-[#0A0B0E] text-[#E4E6EB] font-sans flex flex-col overflow-hidden">
      {/* ── Header ── */}
      <header className="h-14 border-b border-white/10 flex shrink-0 items-center justify-between px-8 bg-[#0D0F14]">
        <div className="flex items-center gap-8">
          {/* Logo */}
          <h1 className="text-xl font-black tracking-tighter text-white">
            NEXUS<span className="text-indigo-500">AI</span>
          </h1>

          {/* Nav */}
          <nav className="flex gap-1">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-widest transition-all cursor-pointer',
                    activeView === item.id
                      ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                      : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                  )}
                >
                  <Icon size={12} />
                  <span className="hidden lg:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-4">
          {/* Signal mode badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-lg">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-bold text-green-400 uppercase tracking-widest">Multi-Market Mode (NSE & Binance)</span>
          </div>

          {/* Agent count */}
          <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-bold uppercase">
            <Brain size={11} className="text-indigo-400" />
            <span className="text-indigo-400">{AGENT_DEFS.length}</span> Agents Ready
          </div>

          {/* Avatar */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 border border-white/20" />
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 flex overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.15 }}
            className="flex-1 flex flex-col min-h-0"
          >
            {activeView === 'dashboard'   && <DashboardView />}
            {activeView === 'agents-info' && <AgentsInfoView />}
            {activeView === 'signals'     && <HowItWorksView />}
            {activeView === 'settings'    && <SettingsView />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Footer ── */}
      <footer className="h-8 shrink-0 bg-[#0D0F14] border-t border-white/10 flex items-center px-8 justify-between text-[9px] text-gray-600 uppercase font-bold tracking-widest">
        <div className="flex gap-6">
          <span className="flex items-center gap-1.5 text-green-600">
            <span className="w-1 h-1 rounded-full bg-green-600" />
            NSE Live Ticker
          </span>
          <span className="flex items-center gap-1.5 text-amber-500">
            <span className="w-1 h-1 rounded-full bg-amber-500" />
            Binance Live Spot
          </span>
          <span className="flex items-center gap-1.5">
            <Shield size={8} className="text-gray-600" />
            No Broker Connected
          </span>
        </div>
        <div className="flex gap-4">
          <span>NexusAI · Signal Analysis Platform</span>
          <span>{AGENT_DEFS.length} AI Agents</span>
          <span>Global Stock & Crypto Universe</span>
        </div>
      </footer>
    </div>
  );
}
