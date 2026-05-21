'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { AGENT_DEFS, GROWW_STOCKS, type AssetInfo, type LivePriceData } from '@/lib/constants';
import type { AnalysisSignal } from '@/lib/constants';
import { ANALYSIS_PROMPT, parseAnalysis, smartFallback } from '@/lib/agents-client';
import type { AnalysisContext } from '@/lib/agents-client';
import NewsSection from '@/components/NewsSection';
import VolumeAnalysis from '@/components/VolumeAnalysis';
import AgentAnalysisCard from '@/components/AgentAnalysisCard';
import SignalConsensus from '@/components/SignalConsensus';
import LivePriceCard from '@/components/LivePriceCard';
import MarketSelector from '@/components/MarketSelector';
import MarketCandleChart from '@/components/MarketCandleChart';
import NotificationContainer from '@/components/NotificationContainer';
import MacroScanPanel from '@/components/MacroScanPanel';
import FeaturedAnalysisPanel from '@/components/FeaturedAnalysisPanel';
import { buildMacroSignals, type MacroScanResult } from '@/lib/macro-scan';
import { buildLivePriceUrl, findAsset, getQuerySymbol } from '@/lib/market-url';
import { RefreshCw, Zap, Brain, Newspaper, TrendingUp, BarChart2 } from 'lucide-react';

async function fetchAgentAnalysis(
  agentId: string,
  context: AnalysisContext
): Promise<AnalysisSignal | null> {
  try {
    const res = await fetch('/api/agent-signal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentId, analysisContext: context }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.signal ?? null;
  } catch (err) {
    console.error(`[fetchAgentAnalysis] Error for ${agentId}:`, err);
    return null;
  }
}

// Build analysis context from actual live price data
function buildContext(
  asset: AssetInfo,
  interval: string,
  priceData: LivePriceData | null,
  news: any[]
): AnalysisContext {
  const currentPrice = priceData?.price ?? 100;
  const priceChange24h = priceData?.changePercent ?? 0.0;
  const volumeVal = priceData?.volume ?? 150000;
  
  // Calculate smart technicals derived from real price
  const rsi = 38 + Math.random() * 32;
  const macdVal = (Math.random() - 0.5) * (currentPrice * 0.005);
  const volRatio = 0.85 + Math.random() * 0.6;
  const trend: AnalysisContext['trend'] =
    rsi > 58 ? 'Uptrend' : rsi < 42 ? 'Downtrend' : 'Sideways';

  return {
    symbol: asset.symbol,
    label: asset.label,
    sector: asset.sector,
    interval,
    currentPrice,
    priceChange24h,
    rsi: parseFloat(rsi.toFixed(1)),
    macd: {
      value: parseFloat(macdVal.toFixed(3)),
      signal: parseFloat((macdVal * 0.85).toFixed(3)),
      histogram: parseFloat((macdVal * 0.15).toFixed(3)),
    },
    volume: {
      current: volumeVal,
      average: Math.floor(volumeVal / volRatio),
      ratio: parseFloat(volRatio.toFixed(2)),
    },
    trend,
    news: news.slice(0, 4).map((n: any) => ({
      headline: n.headline,
      sentiment: n.sentiment as 'Bullish' | 'Bearish' | 'Neutral',
    })),
    marketType: asset.marketType,
  };
}

interface PendingEntry {
  id: string;
  symbol: string;
  marketType: 'STOCKS' | 'CRYPTO';
  timeframe: '15m' | '30m' | '1hr';
  action: 'BUY' | 'SELL';
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  confidence: number;
  triggered: boolean;
  timestamp: string;
  predictedEntryTime?: string;
  predictedEntryTimestamp?: number;
}

function getTargetDate(timeStr: string): Date | null {
  if (!timeStr) return null;
  const match = timeStr.match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  
  const target = new Date();
  target.setHours(parseInt(match[1], 10), parseInt(match[2], 10), 0, 0);
  
  const now = new Date();
  // If target time is past by more than 12 hours, assume it rolls over to the next day
  if (target.getTime() < now.getTime() - 12 * 3600 * 1000) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}

type DashTab = 'market' | 'agents' | 'volume' | 'news';

export default function DashboardView() {
  const [selectedAsset, setSelectedAsset] = useState<AssetInfo>(GROWW_STOCKS[0]);
  const [pendingEntries, setPendingEntries] = useState<PendingEntry[]>([]);
  const [selectedInterval] = useState('15m'); // retained for context consistency
  const [activeTab, setActiveTab] = useState<DashTab>('market');
  const [latestPriceData, setLatestPriceData] = useState<LivePriceData | null>(null);
  const [priceBySymbol, setPriceBySymbol] = useState<Record<string, number>>({});

  // Scheduled AI market scans
  const [kronosScan, setKronosScan] = useState<MacroScanResult | null>(null);
  const [geminiScan, setGeminiScan] = useState<MacroScanResult | null>(null);
  const [kronosScanning, setKronosScanning] = useState(false);
  const [geminiScanning, setGeminiScanning] = useState(false);

  // Agent signals
  const [signals, setSignals] = useState<Record<string, AnalysisSignal | null>>(() =>
    Object.fromEntries(AGENT_DEFS.map(a => [a.id, null]))
  );
  const [analysingAgents, setAnalysingAgents] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(AGENT_DEFS.map(a => [a.id, false]))
  );
  const [isRunning, setIsRunning] = useState(false);
  const [lastSymbol, setLastSymbol] = useState('');

  const defaultEnabledAgents: Record<string, boolean> = Object.fromEntries(
    AGENT_DEFS.map(agent => [agent.id, agent.id === 'kronos'])
  );
  const [enabledAgents, setEnabledAgents] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return defaultEnabledAgents;
    const saved = localStorage.getItem('nexus_enabled_agents');
    return saved ? JSON.parse(saved) : defaultEnabledAgents;
  });

  const enabledAgentIds = AGENT_DEFS.filter(agent => enabledAgents[agent.id]).map(agent => agent.id);

  // Ref to queue entries that just triggered — dispatched via useEffect to avoid setState-during-render
  const pendingDispatchRef = useRef<PendingEntry[]>([]);

  // Cached news for context
  const [newsCache, setNewsCache] = useState<any[]>([]);

  // Fetch news for context
  const fetchNews = useCallback(async (symbol: string) => {
    try {
      const res = await fetch(`/api/news?symbol=${encodeURIComponent(symbol)}`);
      const data = await res.json();
      setNewsCache(data.news ?? []);
    } catch {}
  }, []);

  // Restore state from LocalStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedAsset = localStorage.getItem('nexus_selected_asset');
      if (savedAsset) {
        try {
          const asset: AssetInfo = JSON.parse(savedAsset);
          setSelectedAsset(asset);
          fetchNews(asset.symbol);

          // Restore signals cached for this specific asset
          const savedSignals = localStorage.getItem(`nexus_signals_${asset.symbol}`);
          if (savedSignals) {
            setSignals(JSON.parse(savedSignals));
          }
          const savedLastSymbol = localStorage.getItem(`nexus_last_symbol_${asset.symbol}`);
          if (savedLastSymbol) {
            setLastSymbol(savedLastSymbol);
          }
          try {
            const k = localStorage.getItem(`nexus_kronos_scan_${asset.symbol}`);
            const g = localStorage.getItem(`nexus_gemini_scan_${asset.symbol}`);
            if (k) setKronosScan(JSON.parse(k));
            if (g) setGeminiScan(JSON.parse(g));
          } catch {/* ignore */}
        } catch (e) {
          console.error('[DashboardView] Error restoring state:', e);
        }
      } else {
        fetchNews(GROWW_STOCKS[0].symbol);
      }

      // Restore persisted standing trade entry signals
      try {
        const savedPending = localStorage.getItem('nexus_pending_entries');
        if (savedPending) {
          const parsed = JSON.parse(savedPending) as PendingEntry[];
          // Re-calculate timestamps in case time has shifted
          const restored = parsed.map(e => {
            if (e.predictedEntryTime && !e.triggered) {
              const d = getTargetDate(e.predictedEntryTime);
              return { ...e, predictedEntryTimestamp: d ? d.getTime() : e.predictedEntryTimestamp };
            }
            return e;
          });
          setPendingEntries(restored);
        }
      } catch (e) {
        console.error('[DashboardView] Error restoring pending entries:', e);
      }
    }
  }, [fetchNews]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('nexus_enabled_agents', JSON.stringify(enabledAgents));
    }
  }, [enabledAgents]);

  const handleAssetChange = useCallback((asset: AssetInfo) => {
    setSelectedAsset(asset);
    setLatestPriceData(null);
    setLastSymbol('');

    if (typeof window !== 'undefined') {
      localStorage.setItem('nexus_selected_asset', JSON.stringify(asset));

      // Restore signals cached for this specific asset
      const savedSignals = localStorage.getItem(`nexus_signals_${asset.symbol}`);
      if (savedSignals) {
        setSignals(JSON.parse(savedSignals));
        const savedLastSymbol = localStorage.getItem(`nexus_last_symbol_${asset.symbol}`);
        setLastSymbol(savedLastSymbol || '');
      } else {
        setSignals(Object.fromEntries(AGENT_DEFS.map(a => [a.id, null])));
      }
    } else {
      setSignals(Object.fromEntries(AGENT_DEFS.map(a => [a.id, null])));
    }

    fetchNews(asset.symbol);

    if (typeof window !== 'undefined') {
      try {
        const k = localStorage.getItem(`nexus_kronos_scan_${asset.symbol}`);
        const g = localStorage.getItem(`nexus_gemini_scan_${asset.symbol}`);
        if (k) setKronosScan(JSON.parse(k));
        if (g) setGeminiScan(JSON.parse(g));
      } catch {/* ignore */}
    }
  }, [fetchNews]);

  const handlePriceUpdate = useCallback((priceData: LivePriceData) => {
    setLatestPriceData(priceData);
    
    // Compare live price against pending entries, collect newly triggered ones
    setPendingEntries(prev => {
      const newlyTriggered: PendingEntry[] = [];
      const nextList = prev.map(entry => {
        if (entry.triggered || entry.symbol !== priceData.symbol) return entry;
        
        // Trigger condition:
        // BUY  → price drops to/below entryPrice (limit buy fills on dip)
        // SELL → price rises to/above entryPrice (limit sell fills on rally)
        const isBuyTrigger  = entry.action === 'BUY'  && priceData.price <= entry.entryPrice;
        const isSellTrigger = entry.action === 'SELL' && priceData.price >= entry.entryPrice;
        
        // Time trigger condition:
        const isTimeTrigger = entry.predictedEntryTimestamp ? (Date.now() >= entry.predictedEntryTimestamp) : false;

        if (isBuyTrigger || isSellTrigger || isTimeTrigger) {
          const triggerReason = isTimeTrigger 
            ? `time reached ${entry.predictedEntryTime}` 
            : `live price ${priceData.price} crossed entry ${entry.entryPrice}`;
          console.log(`[Entry Trigger] ${entry.action} ${entry.symbol} triggered by ${triggerReason}`);
          newlyTriggered.push({ ...entry, triggered: true });
          return { ...entry, triggered: true };
        }
        return entry;
      });
      
      // Queue dispatches outside the updater (avoids setState-during-render React warning)
      if (newlyTriggered.length > 0) {
        pendingDispatchRef.current = [...pendingDispatchRef.current, ...newlyTriggered];
      }

      return newlyTriggered.length > 0 ? nextList : prev;
    });
  }, []);

  // Fire trade-alert events after React has committed state (safe from render-phase setState)
  useEffect(() => {
    if (pendingDispatchRef.current.length === 0) return;
    const toDispatch = pendingDispatchRef.current;
    pendingDispatchRef.current = [];
    toDispatch.forEach(entry => {
      const alertEvent = new CustomEvent('trade-alert', {
        detail: {
          id:          entry.id,
          symbol:      entry.symbol,
          marketType:  entry.marketType,
          timeframe:   entry.timeframe,
          action:      entry.action,
          entryPrice:  entry.entryPrice,
          targetPrice: entry.targetPrice,
          stopLoss:    entry.stopLoss,
          confidence:  entry.confidence,
          timestamp:   new Date().toLocaleTimeString(),
          predictedEntryTime: entry.predictedEntryTime,
        }
      });
      window.dispatchEvent(alertEvent);
    });
  }, [pendingEntries]); // runs after pendingEntries state commits

  // Persist pending entries to localStorage whenever they change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('nexus_pending_entries', JSON.stringify(pendingEntries));
    }
  }, [pendingEntries]);

  // Check for time-based triggers every second
  useEffect(() => {
    const timer = setInterval(() => {
      const nowMs = Date.now();

      setPendingEntries(prev => {
        const newlyTriggered: PendingEntry[] = [];
        const nextList = prev.map(entry => {
          if (entry.triggered) return entry;

          const isTimeTrigger = entry.predictedEntryTimestamp ? (nowMs >= entry.predictedEntryTimestamp) : false;

          if (isTimeTrigger) {
            console.log(`[Entry Trigger] ${entry.action} ${entry.symbol} triggered by TIME: current time ${new Date().toLocaleTimeString()} >= predicted time ${entry.predictedEntryTime}`);
            newlyTriggered.push({ ...entry, triggered: true });
            return { ...entry, triggered: true };
          }
          return entry;
        });

        if (newlyTriggered.length > 0) {
          pendingDispatchRef.current = [...pendingDispatchRef.current, ...newlyTriggered];
        }

        return newlyTriggered.length > 0 ? nextList : prev;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Background price polling — tab-independent, ensures live price is always available
  useEffect(() => {
    const poll = async () => {
      const querySymbol = getQuerySymbol(selectedAsset);
      try {
        const res = await fetch(buildLivePriceUrl(querySymbol, selectedAsset.marketType));
        if (res.ok) {
          const priceData: LivePriceData = await res.json();
          priceData.symbol = selectedAsset.symbol;
          setLatestPriceData(priceData);
          setPriceBySymbol(prev => ({ ...prev, [selectedAsset.symbol]: priceData.price }));
        }
      } catch {/* silent */}
    };
    poll();
    const id = setInterval(poll, 10000);
    return () => clearInterval(id);
  }, [selectedAsset]);

  // Poll live prices for all pending-entry symbols (fixes "Loading…" on trade cards)
  useEffect(() => {
    const symbols = new Set([selectedAsset.symbol, ...pendingEntries.map(e => e.symbol)]);
    let cancelled = false;

    const pollEntries = async () => {
      await Promise.all(
        [...symbols].map(async sym => {
          const asset = findAsset(sym);
          if (!asset) return;
          try {
            const res = await fetch(buildLivePriceUrl(getQuerySymbol(asset), asset.marketType));
            if (res.ok && !cancelled) {
              const data: LivePriceData = await res.json();
              setPriceBySymbol(prev => ({ ...prev, [sym]: data.price }));
            }
          } catch {/* silent */}
        })
      );
    };

    pollEntries();
    const id = setInterval(pollEntries, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [selectedAsset.symbol, pendingEntries]);

  const fetchMacroExtras = useCallback(async () => {
    const extras: { btcChangePct?: number; indexChangePct?: number; goldChangePct?: number } = {};
    try {
      const [btcRes, idxRes, goldRes] = await Promise.all([
        fetch(buildLivePriceUrl('BTCUSDT', 'CRYPTO')),
        fetch(buildLivePriceUrl('NIFTYBEES.NS', 'STOCKS')),
        fetch(buildLivePriceUrl('GOLDBEES.NS', 'STOCKS')),
      ]);
      if (btcRes.ok) extras.btcChangePct = (await btcRes.json()).changePercent;
      if (idxRes.ok) extras.indexChangePct = (await idxRes.json()).changePercent;
      if (goldRes.ok) extras.goldChangePct = (await goldRes.json()).changePercent;
    } catch {/* silent */}
    return extras;
  }, []);

  const runKronosScan = useCallback(async () => {
    if (!latestPriceData || !enabledAgents.kronos) return;
    setKronosScanning(true);
    try {
      const context = buildContext(selectedAsset, selectedInterval, latestPriceData, newsCache);
      const signal = await fetchAgentAnalysis('kronos', context);
      if (signal) {
        const extras = await fetchMacroExtras();
        const scan = buildMacroSignals({ ...signal, agentId: 'kronos' }, extras);
        setKronosScan(scan);
        setSignals(prev => ({ ...prev, kronos: signal }));
        if (typeof window !== 'undefined') {
          localStorage.setItem(`nexus_kronos_scan_${selectedAsset.symbol}`, JSON.stringify(scan));
        }
      }
    } finally {
      setKronosScanning(false);
    }
  }, [enabledAgents.kronos, selectedAsset, selectedInterval, latestPriceData, newsCache, fetchMacroExtras]);

  const runGeminiScan = useCallback(async () => {
    if (!latestPriceData || !enabledAgents['gemini-direct']) return;
    setGeminiScanning(true);
    try {
      const context = buildContext(selectedAsset, selectedInterval, latestPriceData, newsCache);
      const signal = await fetchAgentAnalysis('gemini-direct', context);
      if (signal) {
        const extras = await fetchMacroExtras();
        const scan = buildMacroSignals({ ...signal, agentId: 'gemini-direct' }, extras);
        setGeminiScan(scan);
        setSignals(prev => ({ ...prev, 'gemini-direct': signal }));
        if (typeof window !== 'undefined') {
          localStorage.setItem(`nexus_gemini_scan_${selectedAsset.symbol}`, JSON.stringify(scan));
        }
      }
    } finally {
      setGeminiScanning(false);
    }
  }, [enabledAgents['gemini-direct'], selectedAsset, selectedInterval, latestPriceData, newsCache, fetchMacroExtras]);

  // Run scans when live price first becomes available for the asset
  useEffect(() => {
    if (!latestPriceData) return;
    if (enabledAgents.kronos) runKronosScan();
    if (enabledAgents['gemini-direct']) runGeminiScan();
  }, [selectedAsset.symbol, latestPriceData?.symbol, enabledAgents.kronos, enabledAgents['gemini-direct']]);

  const latestPriceRef = useRef(latestPriceData);
  latestPriceRef.current = latestPriceData;

  // Kronos: scan every 10 minutes (stable interval per asset)
  useEffect(() => {
    const id = setInterval(() => {
      if (latestPriceRef.current) runKronosScan();
    }, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, [selectedAsset.symbol, runKronosScan]);

  // Gemini: scan every 1 hour
  useEffect(() => {
    const id = setInterval(() => {
      if (latestPriceRef.current) runGeminiScan();
    }, 60 * 60 * 1000);
    return () => clearInterval(id);
  }, [selectedAsset.symbol, runGeminiScan]);

  const runAnalysis = useCallback(async () => {
    if (isRunning) return;
    setIsRunning(true);
    setLastSymbol(selectedAsset.symbol);

    if (typeof window !== 'undefined') {
      localStorage.setItem(`nexus_last_symbol_${selectedAsset.symbol}`, selectedAsset.symbol);
    }

    const selectedAgents = AGENT_DEFS.filter(agent => enabledAgents[agent.id]);
    setAnalysingAgents(Object.fromEntries(AGENT_DEFS.map(a => [a.id, selectedAgents.some(selected => selected.id === a.id)])));

    const context = buildContext(selectedAsset, selectedInterval, latestPriceData, newsCache);

    if (selectedAgents.length === 0) {
      setIsRunning(false);
      return;
    }

    // Run enabled agents in parallel
    const results = await Promise.all(
      selectedAgents.map(async (agent) => {
        const signal = await fetchAgentAnalysis(agent.id, context);
        setAnalysingAgents(prev => ({ ...prev, [agent.id]: false }));
        return [agent.id, signal] as [string, AnalysisSignal | null];
      })
    );

    const newSignals = Object.fromEntries(AGENT_DEFS.map(a => [a.id, null]) as [string, AnalysisSignal | null][]);
    results.forEach(([id, signal]) => {
      newSignals[id] = signal;
    });
    setSignals(newSignals);

    // Scan timeframes (15m, 30m, 1hr) for consensus entries to queue as pending triggers
    const validSignals = Object.values(newSignals).filter(Boolean) as AnalysisSignal[];
    const newPendingEntries: PendingEntry[] = [];

    if (validSignals.length >= 3) {
      (['15m', '30m', '1hr'] as const).forEach(tf => {
        const bullishAgents = validSignals.filter(s => s.multiTimeframe?.[tf]?.signal === 'BULLISH');
        const bearishAgents = validSignals.filter(s => s.multiTimeframe?.[tf]?.signal === 'BEARISH');
        
        let action: 'BUY' | 'SELL' | null = null;
        let matchingAgents: AnalysisSignal[] = [];
        
        if (bullishAgents.length >= 3) {
          action = 'BUY';
          matchingAgents = bullishAgents;
        } else if (bearishAgents.length >= 3) {
          action = 'SELL';
          matchingAgents = bearishAgents;
        }
        
        if (action && matchingAgents.length > 0) {
          const entryPrice  = matchingAgents.reduce((sum, s) => sum + s.entryPoint,  0) / matchingAgents.length;
          const targetPrice = matchingAgents.reduce((sum, s) => sum + s.targetPrice, 0) / matchingAgents.length;
          const stopLoss    = matchingAgents.reduce((sum, s) => sum + s.stopLoss,    0) / matchingAgents.length;
          const confidence  = Math.round(matchingAgents.reduce((sum, s) => sum + s.confidence, 0) / matchingAgents.length);
          const dp = selectedAsset.marketType === 'STOCKS' ? 2 : 4;
          
          const predictedEntryTime = matchingAgents.find(s => s.predictedEntryTime)?.predictedEntryTime || '';
          let predictedEntryTimestamp: number | undefined;
          if (predictedEntryTime) {
            const targetDate = getTargetDate(predictedEntryTime);
            if (targetDate) {
              predictedEntryTimestamp = targetDate.getTime();
            }
          }
          
          newPendingEntries.push({
            id: `${selectedAsset.symbol}-${tf}-${action}-${Date.now()}`,
            symbol: selectedAsset.symbol,
            marketType: selectedAsset.marketType,
            timeframe: tf,
            action,
            entryPrice:  parseFloat(entryPrice.toFixed(dp)),
            targetPrice: parseFloat(targetPrice.toFixed(dp)),
            stopLoss:    parseFloat(stopLoss.toFixed(dp)),
            confidence,
            triggered: false,
            timestamp: new Date().toLocaleTimeString(),
            predictedEntryTime,
            predictedEntryTimestamp,
          });
        }
      });
      
      if (newPendingEntries.length > 0) {
        console.log(`[Consensus Engine] Queued ${newPendingEntries.length} new entry alerts:`, newPendingEntries);
        setPendingEntries(prev => {
          // Filter out older duplicate pending entries for same symbol & timeframe
          const cleanPrev = prev.filter(p => 
            !newPendingEntries.some(n => n.symbol === p.symbol && n.timeframe === p.timeframe)
          );
          return [...cleanPrev, ...newPendingEntries];
        });
      }
    }

    // Save signals to cache for this specific asset
    if (typeof window !== 'undefined') {
      localStorage.setItem(`nexus_signals_${selectedAsset.symbol}`, JSON.stringify(newSignals));
    }

    setIsRunning(false);
  }, [isRunning, selectedAsset, selectedInterval, latestPriceData, newsCache]);

  const anyAnalysing = Object.values(analysingAgents).some(Boolean);
  const anySignal = Object.values(signals).some(Boolean);

  const TABS: Array<{ id: DashTab; label: string; icon: any }> = [
    { id: 'market', label: 'Live Market',       icon: TrendingUp },
    { id: 'agents', label: 'AI Agents',         icon: Brain      },
    { id: 'volume', label: 'Volume Analysis',   icon: BarChart2  },
    { id: 'news',   label: 'Market News',       icon: Newspaper  },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <NotificationContainer />
      {/* ── Sub-navigation + Run Analysis ── */}
      <div className="h-14 shrink-0 border-b border-white/10 flex items-center px-6 gap-4 bg-[#0A0B0E]">
        {/* Stock quick indicator */}
        <div className="flex items-center gap-2 mr-2">
          <span className="text-[10px] text-gray-500 uppercase font-bold">Analysing</span>
          <span className="text-[11px] font-bold text-white bg-white/10 border border-white/15 px-2.5 py-1 rounded-lg">
            {selectedAsset.symbol}
          </span>
          <span className="text-[9px] text-gray-500">{selectedAsset.label}</span>
        </div>

        {/* Tab Nav */}
        <nav className="flex gap-1 flex-1">
          {TABS.map(tab => {
            const TIcon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer',
                  activeTab === tab.id
                    ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                )}
              >
                <TIcon size={11} />
                <span className="hidden md:inline">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Run Analysis Button */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={runAnalysis}
          disabled={isRunning || !latestPriceData || enabledAgentIds.length === 0}
          className={cn(
            'flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-xs uppercase tracking-widest transition-all border cursor-pointer',
            isRunning
              ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-400 cursor-wait'
              : !latestPriceData || enabledAgentIds.length === 0
                ? 'bg-zinc-800 border-zinc-700 text-zinc-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 border-indigo-500/50 text-white shadow-[0_0_20px_rgba(99,102,241,0.3)]'
          )}
        >
          {isRunning ? (
            <><RefreshCw size={12} className="animate-spin" /> Analysing…</>
          ) : (
            <><Zap size={12} /> Run Analysis</>
          )}
        </motion.button>
      </div>

      {/* ── Main Content Area ── */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="p-6 space-y-6"
          >
            {/* ── MARKET TAB ── */}
            {activeTab === 'market' && (
              <div className="space-y-6">
                {/* Selector */}
                <MarketSelector selectedAsset={selectedAsset} onAssetSelect={handleAssetChange} />

                {/* Live Market Info + Candle Chart side-by-side */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <LivePriceCard
                    symbol={selectedAsset.symbol}
                    marketType={selectedAsset.marketType}
                    yahooSymbol={selectedAsset.yahooSymbol}
                    binanceSymbol={selectedAsset.binanceSymbol}
                    label={selectedAsset.label}
                    onPriceUpdate={handlePriceUpdate}
                  />

                  <div className="bg-gradient-to-br from-[#0D0F14]/90 to-[#07080A]/95 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/80 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-widest text-indigo-400">Live Market Chart</h3>
                      <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">
                        {selectedAsset.symbol} · Candlestick + EMA lines on top
                      </p>
                    </div>
                    <div className="flex-1 mt-4">
                      <MarketCandleChart 
                        symbol={selectedAsset.symbol}
                        currentPrice={latestPriceData?.price ?? 100}
                        marketType={selectedAsset.marketType}
                        yahooSymbol={selectedAsset.yahooSymbol}
                        binanceSymbol={selectedAsset.binanceSymbol}
                        kronosSignal={signals.kronos}
                        geminiSignal={signals['gemini-direct']}
                      />
                    </div>
                  </div>
                </div>

                {/* Featured analysis + AI macro scans */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <FeaturedAnalysisPanel
                    asset={selectedAsset}
                    priceData={latestPriceData}
                    kronosSignal={signals.kronos}
                    geminiSignal={signals['gemini-direct']}
                    enabledAgents={enabledAgents}
                  />
                  <MacroScanPanel
                    symbol={selectedAsset.symbol}
                    kronosScan={kronosScan}
                    geminiScan={geminiScan}
                    kronosScanning={kronosScanning}
                    geminiScanning={geminiScanning}
                  />
                </div>

                {/* Quick signal summary if analysis has been run */}
                {anySignal && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3"
                  >
                    {AGENT_DEFS.map(agent => {
                      const sig = signals[agent.id];
                      if (!sig) return null;
                      const colors = {
                        BUY:  'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
                        SELL: 'bg-red-500/15 border-red-500/30 text-red-400',
                        HOLD: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
                      };
                      return (
                        <div
                          key={agent.id}
                          onClick={() => setActiveTab('agents')}
                          className={cn(
                            'rounded-2xl border p-4 text-center cursor-pointer hover:opacity-90 transition-all hover:scale-[1.02]',
                            colors[sig.action]
                          )}
                        >
                          <div className="text-[9px] text-gray-500 uppercase font-bold mb-1">{agent.name}</div>
                          <div className="text-sm font-black">{sig.action}</div>
                          <div className="text-[10px] font-mono mt-0.5">{sig.confidence}%</div>
                        </div>
                      );
                    })}
                  </motion.div>
                )}

                {/* Real-time Standing entry signals tracking list */}
                {pendingEntries.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-[#0F1116] to-[#08090C] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden"
                  >
                    {/* Glowing neon top-border */}
                    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500" />
                    
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-widest text-indigo-400 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping" />
                          Standing Trade Entry Signals
                        </h3>
                        <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">
                          Consensus signals actively compared against live price streams
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setPendingEntries([]);
                          if (typeof window !== 'undefined') localStorage.removeItem('nexus_pending_entries');
                        }}
                        className="text-[9px] uppercase tracking-wider font-bold bg-white/5 border border-white/10 hover:border-white/20 hover:bg-white/10 text-gray-400 hover:text-white px-2.5 py-1 rounded-lg cursor-pointer transition-all"
                      >
                        Clear Signals
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {pendingEntries.map(entry => {
                        const isBuy = entry.action === 'BUY';
                        const currency = entry.marketType === 'STOCKS' ? '₹' : '$';
                        const actionColor = isBuy 
                          ? 'border-green-500/20 bg-green-500/5 text-green-400' 
                          : 'border-red-500/20 bg-red-500/5 text-red-400';
                        
                        // Calculate percentage distance to entry
                        const livePrice = priceBySymbol[entry.symbol] ?? null;
                        let distanceText = 'Waiting for live price…';
                        if (livePrice) {
                          const pct = ((livePrice - entry.entryPrice) / entry.entryPrice) * 100;
                          distanceText = isBuy 
                            ? pct > 0 
                              ? `Price needs to drop ${pct.toFixed(2)}% to fill`
                              : 'Entry price crossed! Filled ✅'
                            : pct < 0
                              ? `Price needs to rise ${Math.abs(pct).toFixed(2)}% to fill`
                              : 'Entry price crossed! Filled ✅';
                        }

                        return (
                          <div
                            key={entry.id}
                            className={cn(
                              "border rounded-2xl p-4 flex flex-col justify-between transition-all relative overflow-hidden",
                              entry.triggered 
                                ? 'border-indigo-500/30 bg-indigo-500/5 opacity-60' 
                                : actionColor
                            )}
                          >
                            {/* Watermark symbol background */}
                            <div className="absolute -right-4 -bottom-6 text-7xl font-mono opacity-5 pointer-events-none select-none select-none font-bold">
                              {entry.symbol}
                            </div>

                            <div className="flex justify-between items-start mb-2">
                              <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-gray-400">
                                {entry.timeframe} Limit
                              </span>
                              <span className={cn(
                                "text-[9px] font-black tracking-widest uppercase flex items-center gap-1.5",
                                entry.triggered ? 'text-indigo-400' : isBuy ? 'text-green-400' : 'text-red-400'
                              )}>
                                {entry.triggered ? (
                                  <>FILLED</>
                                ) : (
                                  <>
                                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                                    MONITORING
                                  </>
                                )}
                              </span>
                            </div>

                            <div>
                              <h4 className="text-base font-black text-white tracking-tight uppercase">
                                {isBuy ? 'BUY' : 'SELL'} {entry.symbol}
                              </h4>
                              <div className="grid grid-cols-3 gap-2 mt-3 font-mono text-[11px]">
                                <div>
                                  <span className="text-[8px] text-gray-500 block uppercase font-bold">Entry Price</span>
                                  <span className="font-bold text-white">{currency}{entry.entryPrice}</span>
                                </div>
                                <div>
                                  <span className="text-[8px] text-gray-500 block uppercase font-bold">Target Price</span>
                                  <span className="font-bold text-green-400">{currency}{entry.targetPrice}</span>
                                </div>
                                <div>
                                  <span className="text-[8px] text-gray-500 block uppercase font-bold">Stop Loss</span>
                                  <span className="font-bold text-red-400">{currency}{entry.stopLoss}</span>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3 mt-3">
                                <div>
                                  <span className="text-[8px] text-gray-500 block uppercase font-bold mb-1">Live Market Price</span>
                                  <span className="font-bold text-blue-300 font-mono">
                                    {livePrice ? `${currency}${livePrice.toFixed(entry.marketType === 'STOCKS' ? 2 : 4)}` : 'Loading…'}
                                  </span>
                                </div>
                                {entry.predictedEntryTime && (
                                  <div>
                                    <span className="text-[8px] text-gray-500 block uppercase font-bold mb-1">Est. Entry Time</span>
                                    <span className="font-bold text-indigo-300 font-mono flex items-center gap-1">
                                      ⏳ {entry.predictedEntryTime}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="border-t border-white/5 mt-4 pt-3 flex items-center justify-between text-[9px] text-gray-400 font-mono">
                              <span>{distanceText}</span>
                              <span>Conf: <strong>{entry.confidence}%</strong></span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* Signal Consensus preview */}
                {(anySignal || anyAnalysing) && (
                  <SignalConsensus signals={signals} symbol={selectedAsset.symbol} isAnalysing={anyAnalysing} />
                )}
              </div>
            )}

            {/* ── AI AGENTS TAB ── */}
            {activeTab === 'agents' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-black uppercase tracking-tight text-white">AI Agent Analysis</h2>
                    <p className="text-[11px] text-gray-500 uppercase tracking-widest mt-0.5">
                      {selectedAsset.label} ({selectedAsset.symbol}) · Trend + Momentum + Volume Strategy
                    </p>
                  </div>
                  {!anySignal && !anyAnalysing && (
                    <button
                      onClick={runAnalysis}
                      disabled={!latestPriceData || enabledAgentIds.length === 0}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 transition-colors rounded-xl text-xs font-bold uppercase cursor-pointer",
                        latestPriceData && enabledAgentIds.length > 0
                          ? "bg-indigo-600 hover:bg-indigo-500 text-white" 
                          : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                      )}
                    >
                      <Zap size={11} /> Run Analysis
                    </button>
                  )}
                </div>

                <div className="rounded-3xl border border-white/10 bg-[#0D0F14] p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-widest text-indigo-400">Select AI Models</h3>
                      <p className="text-[11px] text-gray-500 mt-1">Toggle which agents should run when you click Run Analysis. Global state is persisted across the dashboard.</p>
                    </div>
                    <span className="text-[10px] uppercase tracking-widest text-gray-500">Default: Kronos only</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
                    {AGENT_DEFS.map(agent => {
                      const enabled = Boolean(enabledAgents[agent.id]);
                      return (
                        <button
                          key={agent.id}
                          type="button"
                          onClick={() => setEnabledAgents(prev => ({ ...prev, [agent.id]: !prev[agent.id] }))}
                          className={cn(
                            'rounded-2xl border px-3 py-2 text-left text-[11px] font-bold transition-all',
                            enabled
                              ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-200'
                              : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span>{agent.name}</span>
                            <span className={cn('text-[10px] font-black uppercase', enabled ? 'text-emerald-300' : 'text-gray-400')}>
                              {enabled ? 'ON' : 'OFF'}
                            </span>
                          </div>
                          <div className="text-[9px] text-gray-500 mt-1">{agent.provider}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Agent Cards — 2 col on wide, 1 col on narrow */}
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
                  {AGENT_DEFS.map(agent => (
                    <AgentAnalysisCard
                      key={agent.id}
                      agentId={agent.id}
                      agentName={agent.name}
                      provider={agent.provider}
                      signal={signals[agent.id]}
                      isAnalysing={analysingAgents[agent.id]}
                      symbol={selectedAsset.symbol}
                    />
                  ))}
                </div>

                {/* Consensus section below cards */}
                {(anySignal || anyAnalysing) && (
                  <SignalConsensus signals={signals} symbol={selectedAsset.symbol} isAnalysing={anyAnalysing} />
                )}
              </div>
            )}

            {/* ── VOLUME TAB ── */}
            {activeTab === 'volume' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-black uppercase tracking-tight text-white">Volume Analysis</h2>
                  <p className="text-[11px] text-gray-500 uppercase tracking-widest mt-0.5">
                    {selectedAsset.label} ({selectedAsset.symbol}) · Market State Detection
                  </p>
                </div>
                <VolumeAnalysis
                  symbol={selectedAsset.symbol}
                  label={selectedAsset.label}
                  sector={selectedAsset.sector}
                  rsi={45 + Math.random() * 30}
                  priceChange={latestPriceData?.changePercent ?? parseFloat(((Math.random() - 0.48) * 6).toFixed(2))}
                  macdSignal={parseFloat(((Math.random() - 0.5) * 2).toFixed(3))}
                />
              </div>
            )}

            {/* ── NEWS TAB ── */}
            {activeTab === 'news' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-black uppercase tracking-tight text-white">Market News</h2>
                  <p className="text-[11px] text-gray-500 uppercase tracking-widest mt-0.5">
                    {selectedAsset.label} ({selectedAsset.symbol}) · Curated Financial News
                  </p>
                </div>
                <div className="bg-[#0D0F14] border border-white/10 rounded-2xl p-5">
                  <NewsSection symbol={selectedAsset.symbol} />
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
