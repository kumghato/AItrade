'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { Brain, Shield, Key, ChevronDown, ChevronUp, CheckCircle2, AlertCircle, Info, RefreshCw, Activity, Copy, CheckCheck, Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AGENT_DEFS } from '@/lib/constants';

function Section({ title, icon: Icon, children, defaultOpen = true, accent = 'blue' }: {
  title: string; icon: any; children: React.ReactNode; defaultOpen?: boolean; accent?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const accentCls = accent === 'indigo' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-blue-500/10 text-blue-400';
  return (
    <div className="bg-[#0D0F14] border border-white/10 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className={cn('p-2 rounded-lg', accentCls)}><Icon size={16} /></div>
          <span className="text-sm font-bold uppercase tracking-widest">{title}</span>
        </div>
        {open ? <ChevronUp size={14} className="text-gray-500" /> : <ChevronDown size={14} className="text-gray-500" />}
      </button>
      {open && <div className="px-5 pb-5">{children}</div>}
    </div>
  );
}

const AGENT_COLORS: Record<string, string> = {
  yellow:  'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
  emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  orange:  'text-orange-400 bg-orange-500/10 border-orange-500/30',
  purple:  'text-purple-400 bg-purple-500/10 border-purple-500/30',
  blue:    'text-blue-400 bg-blue-500/10 border-blue-500/30',
  teal:    'text-teal-400 bg-teal-500/10 border-teal-500/30',
};

const AGENT_DOCS: Record<string, string> = {
  'gemini-direct': 'https://aistudio.google.com/apikey',
  'owl-alpha': 'https://openrouter.ai/keys',
  'nemotron-3': 'https://openrouter.ai/keys',
  'glm-5.1': 'https://openrouter.ai/keys',
  'gpt-oss-120b': 'https://openrouter.ai/keys',
  'deepseek-v4': 'https://openrouter.ai/keys',
  'gemma-4': 'https://openrouter.ai/keys',
  'kronos':   'https://github.com/shiyu-coder/Kronos',
};

export default function SettingsView() {
  const [agentStatus, setAgentStatus] = useState<Record<string, { isSet: boolean; preview: string | null }>>({});
  const [statusLoading, setStatusLoading] = useState(true);
  const [kronosOnline, setKronosOnline] = useState<boolean | null>(null);
  const [kronosChecking, setKronosChecking] = useState(false);
  const [copied, setCopied]  = useState<string | null>(null);

  const copyCmd = (text: string, key: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const checkKronos = useCallback(async () => {
    setKronosChecking(true);
    try {
      const r = await fetch('/api/kronos/health');
      const data = await r.json();
      setKronosOnline(data.online === true);
    } catch {
      setKronosOnline(false);
    } finally {
      setKronosChecking(false);
    }
  }, []);

  const fetchStatus = async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/agent-status');
      const data = await res.json();
      setAgentStatus(data.status ?? {});
    } catch {}
    finally { setStatusLoading(false); }
  };

  useEffect(() => { fetchStatus(); checkKronos(); }, [checkKronos]);

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Page header */}
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Settings</h2>
              <p className="text-gray-500 text-xs font-mono uppercase tracking-widest mt-1">
                API Configuration · Signal-Only Platform
              </p>
            </div>
            <button
              onClick={fetchStatus}
              disabled={statusLoading}
              className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-[10px] font-bold text-gray-400 uppercase cursor-pointer transition-colors disabled:opacity-50"
            >
              <RefreshCw size={11} className={cn(statusLoading && 'animate-spin')} />
              Refresh
            </button>
          </div>
        </div>

        {/* No-broker notice */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-start gap-3"
        >
          <Shield size={18} className="text-green-400 mt-0.5 flex-shrink-0" />
          <div>
            <div className="text-sm font-bold text-green-400 mb-1">Signal-Only Mode Active</div>
            <p className="text-[12px] text-green-300/70 leading-relaxed">
              NexusAI does not connect to any broker. No trades are executed automatically.
              All AI agents analyse the selected TradingView chart and produce BUY/SELL/HOLD signals only.
              Your capital is always in your hands.
            </p>
          </div>
        </motion.div>

        {/* AI Agent API Keys */}
        <Section title="AI Agent API Keys" icon={Key} accent="indigo">
          <div className="mb-4 p-3 rounded-xl bg-blue-500/5 border border-blue-500/15">
            <div className="flex items-center gap-2 mb-1">
              <Info size={12} className="text-blue-400" />
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest">Setup Instructions</span>
            </div>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Add your API keys to the <code className="text-blue-400 bg-blue-400/10 px-1 rounded">.env</code> file
              in the project root. Each AI agent falls back to a smart simulated analysis when its key is not set.
            </p>
          </div>

          <div className="space-y-3">
            {AGENT_DEFS.map(agent => {
              const cls = AGENT_COLORS[agent.color] ?? AGENT_COLORS.blue;
              const docsUrl = AGENT_DOCS[agent.id];
              const status = agentStatus[agent.id];
              const isSet = status?.isSet ?? false;
              const preview = status?.preview ?? null;
              return (
                <div key={agent.id} className={cn(
                  'rounded-xl border p-4 flex items-center justify-between transition-all',
                  cls.split(' ').slice(1).join(' '),
                  isSet ? 'ring-1 ring-green-500/20' : ''
                )}>
                  <div className="flex items-center gap-3">
                    <div className={cn('text-xs font-black uppercase', cls.split(' ')[0])}>
                      {agent.provider}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{agent.name}</div>
                      {isSet && preview ? (
                        <code className="text-[10px] text-green-400 font-mono">{preview}</code>
                      ) : (
                        <code className="text-[10px] text-gray-500 font-mono">{agent.envKey}=your_key_here</code>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {statusLoading ? (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[9px] text-gray-500 font-bold uppercase">
                        <RefreshCw size={9} className="animate-spin" /> Checking
                      </div>
                    ) : isSet ? (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-green-500/15 border border-green-500/30 text-[9px] text-green-400 font-bold uppercase">
                        <CheckCircle2 size={9} /> Active
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-[9px] text-yellow-400 font-bold uppercase">
                        <AlertCircle size={9} /> Not Set
                      </div>
                    )}
                    {!isSet && (
                      <a
                        href={docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-blue-400 hover:text-blue-300 transition-colors underline cursor-pointer"
                      >
                        Get Key →
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 p-3 rounded-xl bg-black/30 border border-white/5">
            <div className="text-[10px] text-gray-500 uppercase font-bold mb-2">Example .env file</div>
            <pre className="text-[11px] text-green-400 font-mono leading-relaxed">
{`GEMINI_API_KEY=AIza...
KRONOS_SERVICE_URL=http://localhost:5050
OPENROUTER_API_KEY=sk-or-v1-...`}
            </pre>
          </div>
        </Section>

        {/* ── Kronos K-Line Service ─────────────────────────────────── */}
        <Section title="Kronos K-Line Model Setup" icon={Activity} accent="indigo">
          <div className="space-y-4">

            {/* Status card */}
            <div className={cn(
              'rounded-xl border p-4 flex items-center justify-between',
              kronosOnline === true  ? 'bg-teal-500/10 border-teal-500/30' :
              kronosOnline === false ? 'bg-red-500/10 border-red-500/20' :
                                      'bg-white/5 border-white/10'
            )}>
              <div className="flex items-center gap-3">
                <Activity size={16} className={cn(
                  kronosOnline === true  ? 'text-teal-400' :
                  kronosOnline === false ? 'text-red-400'  : 'text-gray-500'
                )} />
                <div>
                  <div className="text-sm font-bold text-white">Kronos Microservice</div>
                  <div className="text-[10px] text-gray-500 font-mono">http://localhost:5050</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {kronosChecking ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[9px] text-gray-400 font-bold uppercase">
                    <RefreshCw size={9} className="animate-spin" /> Checking
                  </div>
                ) : kronosOnline === true ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/15 border border-teal-500/30 text-[9px] text-teal-400 font-bold uppercase">
                    <CheckCircle2 size={9} /> Online
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-[9px] text-red-400 font-bold uppercase">
                    <AlertCircle size={9} /> Offline
                  </div>
                )}
                <button
                  onClick={checkKronos}
                  disabled={kronosChecking}
                  className="flex items-center gap-1 px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-[9px] font-bold text-gray-400 uppercase cursor-pointer transition-colors disabled:opacity-50"
                >
                  <RefreshCw size={9} className={cn(kronosChecking && 'animate-spin')} /> Check
                </button>
              </div>
            </div>

            {/* What is Kronos */}
            <div className="p-3 rounded-xl bg-teal-500/5 border border-teal-500/15">
              <div className="flex items-center gap-2 mb-1.5">
                <Info size={11} className="text-teal-400" />
                <span className="text-[10px] text-teal-400 font-bold uppercase tracking-widest">What is Kronos?</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                Kronos (<a href="https://github.com/shiyu-coder/Kronos" target="_blank" rel="noopener noreferrer" className="text-teal-400 underline cursor-pointer">github.com/shiyu-coder/Kronos</a>) is a decoder-only Transformer foundation model pre-trained on OHLCV K-line data from 45+ global exchanges. Accepted at <strong className="text-white">AAAI 2026</strong>. Unlike LLM-based agents, Kronos directly analyses raw candlestick sequences to forecast the next 24 candles.
              </p>
            </div>

            {/* How to run */}
            <div className="space-y-2.5">
              <div className="text-[10px] text-gray-500 uppercase font-bold flex items-center gap-2">
                <Terminal size={11} /> How to Start the Service
              </div>

              {/* Step 1 */}
              <div className="rounded-xl border border-white/10 overflow-hidden">
                <div className="bg-white/5 px-3 py-1.5 text-[9px] text-gray-500 uppercase font-bold tracking-widest">Step 1 — First-Time Setup (clones repo + installs deps)</div>
                <div className="relative group">
                  <pre className="text-[11px] text-green-400 font-mono px-4 py-3 bg-black/40 overflow-x-auto">npm run kronos:setup</pre>
                  <button
                    onClick={() => copyCmd('npm run kronos:setup', 'setup')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 bg-white/10 hover:bg-white/20 rounded-lg cursor-pointer"
                  >
                    {copied === 'setup' ? <CheckCheck size={12} className="text-green-400" /> : <Copy size={12} className="text-gray-400" />}
                  </button>
                </div>
              </div>

              {/* Step 2 */}
              <div className="rounded-xl border border-white/10 overflow-hidden">
                <div className="bg-white/5 px-3 py-1.5 text-[9px] text-gray-500 uppercase font-bold tracking-widest">Step 2 — Start the service (open a new terminal)</div>
                <div className="relative group">
                  <pre className="text-[11px] text-green-400 font-mono px-4 py-3 bg-black/40 overflow-x-auto">npm run kronos</pre>
                  <button
                    onClick={() => copyCmd('npm run kronos', 'start')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 bg-white/10 hover:bg-white/20 rounded-lg cursor-pointer"
                  >
                    {copied === 'start' ? <CheckCheck size={12} className="text-green-400" /> : <Copy size={12} className="text-gray-400" />}
                  </button>
                </div>
              </div>

              <p className="text-[10px] text-gray-600 italic">Keep this terminal open while using NexusAI. The service downloads Kronos-small (~700MB) from HuggingFace on first run.</p>
            </div>

            {/* What happens offline */}
            <div className="p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle size={11} className="text-yellow-400" />
                <span className="text-[10px] text-yellow-400 font-bold uppercase tracking-widest">Offline Mode</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                When the service is offline, Kronos automatically uses a <strong className="text-white">smart estimate</strong> based on trend + RSI — so the platform keeps working. The card will show <code className="text-yellow-400 bg-yellow-400/10 px-1 rounded text-[10px]">OHLCV Model (Service Offline)</code> in the Volume field.
              </p>
            </div>
          </div>
        </Section>

        {/* Analysis strategy */}
        <Section title="Analysis Strategy" icon={Brain}>
          <div className="grid grid-cols-1 gap-3">
            {[
              {
                title: 'Trend Analysis',
                desc: 'Primary price direction identified from the selected TradingView chart. Each agent assesses whether the stock is in an uptrend, downtrend, or sideways pattern.',
                color: 'text-green-400 border-green-500/20 bg-green-500/5',
              },
              {
                title: 'Momentum (RSI + MACD)',
                desc: 'RSI (14-period) identifies overbought (>70) and oversold (<30) conditions. MACD crossovers confirm momentum shifts. These prevent chasing exhausted moves.',
                color: 'text-blue-400 border-blue-500/20 bg-blue-500/5',
              },
              {
                title: 'Volume Strategy',
                desc: 'Buy/sell delta ratio determines accumulation vs distribution. High volume on price moves confirms breakouts; low volume signals potential false moves.',
                color: 'text-purple-400 border-purple-500/20 bg-purple-500/5',
              },
              {
                title: 'News Sentiment',
                desc: 'Recent news headlines for the selected stock are classified as Bullish, Bearish, or Neutral and factored into each agent\'s final recommendation.',
                color: 'text-yellow-400 border-yellow-500/20 bg-yellow-500/5',
              },
            ].map(s => (
              <div key={s.title} className={cn('rounded-xl border p-4', s.color.split(' ').slice(1).join(' '))}>
                <div className={cn('text-[10px] font-black uppercase tracking-widest mb-1.5', s.color.split(' ')[0])}>{s.title}</div>
                <p className="text-[11px] text-gray-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Consensus methodology */}
        <Section title="Signal Consensus Methodology" icon={CheckCircle2} defaultOpen={false}>
          <div className="space-y-3 text-[12px] text-gray-400 leading-relaxed">
            <p>The Signal Consensus panel aggregates all 6 agent signals using a <strong className="text-white">confidence-weighted scoring</strong> system:</p>
            <ul className="space-y-2 ml-3">
              <li>• Each BUY signal adds its confidence score to the aggregate</li>
              <li>• Each SELL signal subtracts its confidence score</li>
              <li>• HOLD signals contribute 0 to the net score</li>
              <li>• The net score determines: STRONG BUY (&gt;50) · BUY (&gt;15) · HOLD · SELL (&lt;-15) · STRONG SELL (&lt;-50)</li>
            </ul>
            <p>Higher <strong className="text-white">agent agreement</strong> generally correlates with higher signal accuracy. A 5/5 unanimous signal carries more weight than a 3/5 split decision.</p>
            <div className="p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20 text-[11px] text-yellow-300/80">
              <strong>Disclaimer:</strong> These signals are for educational and informational purposes only. They do not constitute financial advice. Always conduct your own research before making investment decisions.
            </div>
          </div>
        </Section>

      </div>
    </div>
  );
}
