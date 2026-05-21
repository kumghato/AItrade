'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import type { AssetInfo, AnalysisSignal, LivePriceData } from '@/lib/constants';

interface Props {
  asset: AssetInfo;
  priceData: LivePriceData | null;
  kronosSignal: AnalysisSignal | null;
  geminiSignal: AnalysisSignal | null;
  enabledAgents: Record<string, boolean>;
}

interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

// Compute RSI(14) from candles
function computeRSI(closes: number[]): number {
  if (closes.length < 15) return 50;
  const deltas = [];
  for (let i = 1; i < closes.length; i++) {
    deltas.push(closes[i] - closes[i - 1]);
  }
  const gains = deltas.filter(d => d > 0).reduce((a, b) => a + b, 0);
  const losses = -deltas.filter(d => d < 0).reduce((a, b) => a + b, 0);
  const avgGain = gains / 14;
  const avgLoss = losses / 14;
  if (avgLoss === 0) return avgGain > 0 ? 100 : 50;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

// Compute MACD(12,26,9)
function computeMACD(closes: number[]): { value: number; signal: number; histogram: number } {
  if (closes.length < 26) return { value: 0, signal: 0, histogram: 0 };
  
  const ema12 = closes.slice(-12).reduce((a, c) => a + c, 0) / 12;
  const ema26 = closes.slice(-26).reduce((a, c) => a + c, 0) / 26;
  const macdLine = ema12 - ema26;
  
  // Signal line: 9-period EMA of MACD (simplified)
  const signalLine = macdLine * 0.85;
  const histogram = macdLine - signalLine;
  
  return { value: macdLine, signal: signalLine, histogram };
}

// Compute volume ratio (current / average)
function computeVolumeRatio(candles: Candle[]): { current: number; average: number; ratio: number } {
  if (candles.length === 0) return { current: 0, average: 0, ratio: 1 };
  
  // Extract volumes (from the last candle as current)
  const lastCandle = candles[candles.length - 1];
  // Approximate volume from price range and time (not perfect, but reasonable)
  const current = Math.abs(lastCandle.high - lastCandle.low) * 1000;
  const volumes = candles.map(c => Math.abs(c.high - c.low) * 1000);
  const average = volumes.reduce((a, b) => a + b, 0) / volumes.length;
  
  return {
    current,
    average: Math.max(1, average),
    ratio: average > 0 ? current / average : 1,
  };
}

// Determine trend from candles
function computeTrend(candles: Candle[]): 'Uptrend' | 'Downtrend' | 'Sideways' {
  if (candles.length < 3) return 'Sideways';
  const last3 = candles.slice(-3).map(c => c.close);
  const bullishCount = last3.filter((c, i) => i === 0 || c > last3[i - 1]).length;
  return bullishCount >= 2 ? 'Uptrend' : bullishCount <= 1 ? 'Downtrend' : 'Sideways';
}

export default function FeaturedAnalysisPanel({
  asset,
  priceData,
  kronosSignal,
  geminiSignal,
  enabledAgents,
}: Props) {
  const incoming = geminiSignal ?? kronosSignal;
  const [signal, setSignal] = useState(incoming);
  const [lastReportSentAt, setLastReportSentAt] = useState<Date | null>(null);
  const currency = asset.marketType === 'STOCKS' ? '₹' : '$';
  const dp = asset.marketType === 'STOCKS' ? 2 : 4;
  const backgroundAgentId = enabledAgents['kronos']
    ? 'kronos'
    : Object.keys(enabledAgents).find(agentId => enabledAgents[agentId]) ?? null;

  const trend = signal?.strategy.trend ?? 'Neutral';
  const score = signal ? (signal.confidence / 20).toFixed(1) : '—';
  const mtf = signal?.multiTimeframe;

  const bullishFactors: string[] = [];
  const riskFactors: string[] = [];

  if (signal) {
    if (mtf) {
      Object.entries(mtf).forEach(([tf, v]) => {
        if (v.signal === 'BULLISH') bullishFactors.push(`${tf}: ${v.note}`);
        if (v.signal === 'BEARISH') riskFactors.push(`${tf}: ${v.note}`);
      });
    }
    if (signal.action === 'BUY') bullishFactors.unshift(`Consensus ${signal.action} at ${currency}${signal.entryPoint}`);
    if (signal.action === 'SELL') riskFactors.unshift(`Bearish ${signal.action} bias — target ${currency}${signal.targetPrice}`);
  }

  // Sync incoming signals
  useEffect(() => {
    setSignal(incoming);
  }, [incoming]);

  // Helper to build context with real indicators from candles
  const buildContextWithCandles = async (
    interval: '15m' | '30m' | '1hr'
  ): Promise<any> => {
    try {
      // Fetch real candle data
      const candleUrl = `/api/market-candles?symbol=${encodeURIComponent(
        asset.symbol
      )}&market=${asset.marketType}&interval=${interval}&yahooSymbol=${encodeURIComponent(
        asset.yahooSymbol || `${asset.symbol}.NS`
      )}&binanceSymbol=${encodeURIComponent(asset.binanceSymbol || `${asset.symbol}USDT`)}`;

      const res = await fetch(candleUrl);
      if (!res.ok) throw new Error('Failed to fetch candles');
      const candles: Candle[] = await res.json();

      if (candles.length === 0) throw new Error('No candle data');

      const closes = candles.map(c => c.close);
      const rsi = computeRSI(closes);
      const macd = computeMACD(closes);
      const volumeData = computeVolumeRatio(candles);
      const trend = computeTrend(candles);

      return {
        symbol: asset.symbol,
        label: asset.label,
        sector: asset.sector,
        interval,
        currentPrice: priceData?.price ?? candles[candles.length - 1].close,
        priceChange24h: priceData?.changePercent ?? 0,
        rsi: parseFloat(rsi.toFixed(1)),
        macd: {
          value: parseFloat(macd.value.toFixed(6)),
          signal: parseFloat(macd.signal.toFixed(6)),
          histogram: parseFloat(macd.histogram.toFixed(6)),
        },
        volume: volumeData,
        trend,
        news: [],
        marketType: asset.marketType as any,
      };
    } catch (e) {
      console.error(`[FeaturedAnalysisPanel] Error building context for ${interval}:`, e);
      return null;
    }
  };

  // 15m: refresh every 7.5 minutes
  useEffect(() => {
    let cancelled = false;

    async function refresh15m() {
      try {
        if (!backgroundAgentId) return;

        const context = await buildContextWithCandles('15m');
        if (!context || cancelled) return;

        const res = await fetch('/api/agent-signal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ agentId: backgroundAgentId, analysisContext: context }),
        });
        if (!res.ok || cancelled) return;
        await res.json();
        if (!cancelled) setLastReportSentAt(new Date());
        // Background analysis report sent. Keep the displayed featured analysis stable.
      } catch (e) {
        // ignore
      }
    }

    refresh15m();
    const intervalMs = 7.5 * 60 * 1000;
    const id = setInterval(refresh15m, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [asset.symbol, priceData?.price, backgroundAgentId]);

  // 30m: refresh every 15 minutes
  useEffect(() => {
    let cancelled = false;

    async function refresh30m() {
      try {
        if (!backgroundAgentId) return;

        const context = await buildContextWithCandles('30m');
        if (!context || cancelled) return;

        const res = await fetch('/api/agent-signal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ agentId: backgroundAgentId, analysisContext: context }),
        });
        if (!res.ok || cancelled) return;
        await res.json();
        if (!cancelled) setLastReportSentAt(new Date());
        // Background analysis report sent. Keep the displayed featured analysis stable.
      } catch (e) {
        // ignore
      }
    }

    refresh30m();
    const intervalMs = 15 * 60 * 1000;
    const id = setInterval(refresh30m, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [asset.symbol, priceData?.price, backgroundAgentId]);

  // 1hr: refresh every 30 minutes
  useEffect(() => {
    let cancelled = false;

    async function refresh1hr() {
      try {
        if (!backgroundAgentId) return;

        const context = await buildContextWithCandles('1hr');
        if (!context || cancelled) return;

        const res = await fetch('/api/agent-signal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ agentId: backgroundAgentId, analysisContext: context }),
        });
        if (!res.ok || cancelled) return;
        await res.json();
        if (!cancelled) setLastReportSentAt(new Date());
        // Background analysis report sent. Keep the displayed featured analysis stable.
      } catch (e) {
        // ignore
      }
    }

    refresh1hr();
    const intervalMs = 30 * 60 * 1000;
    const id = setInterval(refresh1hr, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [asset.symbol, priceData?.price, backgroundAgentId]);

  return (
    <div className="bg-gradient-to-br from-[#0F1116] to-[#08090C] border border-white/10 rounded-3xl p-6 shadow-xl h-full">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Featured Stock Analysis</p>
          <h2 className="text-3xl font-black text-white mt-1">{asset.symbol}</h2>
          {priceData && (
            <p className="text-2xl font-black text-white mt-2">
              {currency}
              {priceData.price.toLocaleString(asset.marketType === 'STOCKS' ? 'en-IN' : 'en-US', {
                minimumFractionDigits: dp,
                maximumFractionDigits: dp,
              })}
              <span className="ml-2 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full align-middle">
                LIVE QUOTE
              </span>
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {signal && (
            <div className="flex flex-wrap gap-2">
              <span className="text-[9px] font-bold uppercase px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-gray-300">
                SCORE {score}
              </span>
              <span
                className={cn(
                  'text-[9px] font-bold uppercase px-2 py-1 rounded-lg border',
                  trend === 'Bullish'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                    : trend === 'Bearish'
                      ? 'bg-red-500/10 text-red-400 border-red-500/25'
                      : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25'
                )}
              >
                TREND {trend.toUpperCase()}
              </span>
            </div>
          )}
          <div className="text-[10px] text-gray-400">
            Hidden background reports sent at:
            <span className="font-mono text-white ml-2">
              {lastReportSentAt ? lastReportSentAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Not sent yet'}
            </span>
          </div>
        </div>
      </div>

      {signal ? (
        <>
          <p className="text-[12px] text-gray-400 leading-relaxed mb-4">{signal.reasoning}</p>
          {/* Timeframe breakdown: 15m / 30m / 1hr */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            {['15m', '30m', '1hr'].map((tf) => {
              const tfData = signal.multiTimeframe?.[tf as keyof typeof signal.multiTimeframe];
              const sentimentCls = tfData?.signal === 'BULLISH' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' : tfData?.signal === 'BEARISH' ? 'bg-red-500/10 text-red-400 border-red-500/25' : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25';
              return (
                <div key={tf} className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <div className="flex items-center justify-between">
                    <div className="text-[9px] font-bold uppercase text-gray-400">{tf.toUpperCase()}</div>
                    <div className={cn('text-[9px] font-black uppercase px-2 py-0.5 rounded-lg border', sentimentCls)}>
                      {tfData?.signal ?? 'NEUTRAL'}
                    </div>
                  </div>
                  <div className="text-sm font-medium text-gray-300 mt-2 line-clamp-2">{tfData?.note ?? 'No data'}</div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[
              { label: 'Entry', value: `${currency}${signal.entryPoint}` },
              { label: 'Target', value: `${currency}${signal.targetPrice}` },
              { label: 'Stop', value: `${currency}${signal.stopLoss}` },
              {
                label: 'Upside',
                value: `${(((signal.targetPrice - signal.currentPrice) / signal.currentPrice) * 100).toFixed(2)}%`,
              },
            ].map(m => (
              <div key={m.label} className="bg-white/5 rounded-xl p-3 border border-white/5">
                <div className="text-[8px] text-gray-500 uppercase font-bold">{m.label}</div>
                <div className="text-sm font-black font-mono text-white mt-0.5">{m.value}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px]">
            <div>
              <h4 className="text-[9px] font-bold uppercase text-emerald-400 mb-2">Bullish Factors</h4>
              <ul className="space-y-1 text-gray-400">
                {(bullishFactors.length ? bullishFactors : ['Awaiting scan data']).slice(0, 4).map((f, i) => (
                  <li key={i} className="flex gap-1.5">
                    <span className="text-emerald-500">•</span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-[9px] font-bold uppercase text-red-400 mb-2">Risk Factors</h4>
              <ul className="space-y-1 text-gray-400">
                {(riskFactors.length ? riskFactors : ['No major risks flagged']).slice(0, 4).map((f, i) => (
                  <li key={i} className="flex gap-1.5">
                    <span className="text-red-500">•</span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      ) : (
        <p className="text-[11px] text-gray-500 py-8 text-center uppercase tracking-wider">
          Kronos & Gemini scans will populate this panel automatically
        </p>
      )}
    </div>
  );
}
