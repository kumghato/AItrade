'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import type { MacroScanResult } from '@/lib/macro-scan';
import { Activity, Sparkles, RefreshCw } from 'lucide-react';

interface Props {
  kronosScan: MacroScanResult | null;
  geminiScan: MacroScanResult | null;
  kronosScanning: boolean;
  geminiScanning: boolean;
  symbol: string;
}

function ScanColumn({
  title,
  scan,
  scanning,
  accent,
  intervalLabel,
}: {
  title: string;
  scan: MacroScanResult | null;
  scanning: boolean;
  accent: 'teal' | 'sky';
  intervalLabel: string;
}) {
  const accentCls =
    accent === 'teal'
      ? 'text-teal-400 border-teal-500/30 bg-teal-500/10'
      : 'text-sky-400 border-sky-500/30 bg-sky-500/10';

  return (
    <div className="flex flex-col gap-4 min-h-0">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
            {accent === 'teal' ? <Activity size={14} className="text-teal-400" /> : <Sparkles size={14} className="text-sky-400" />}
            {title}
          </h3>
          <p className="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">
            Auto-scan every {intervalLabel}
          </p>
        </div>
        {scan && (
          <span
            className={cn(
              'text-[9px] font-black uppercase px-2 py-0.5 rounded-full border',
              scan.overallSentiment === 'BULLISH'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                : scan.overallSentiment === 'BEARISH'
                  ? 'bg-red-500/10 text-red-400 border-red-500/25'
                  : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25'
            )}
          >
            {scan.overallSentiment}
          </span>
        )}
      </div>

      {scanning && !scan && (
        <div className="flex items-center gap-2 py-8 justify-center text-gray-500">
          <RefreshCw size={14} className="animate-spin" />
          <span className="text-[10px] uppercase tracking-widest">Scanning market…</span>
        </div>
      )}

      {scan && (
        <>
          <p className="text-[9px] text-gray-500 font-mono">Last update: {scan.lastUpdate}</p>
          <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[420px] pr-1">
            {scan.signals.map(item => (
              <div
                key={item.id}
                className="rounded-xl border border-white/8 bg-white/[0.03] p-3 hover:bg-white/[0.05] transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-gray-500">{item.title}</span>
                  <span
                    className={cn(
                      'text-[8px] font-black uppercase px-1.5 py-0.5 rounded border shrink-0',
                      item.sentiment === 'BULLISH'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : item.sentiment === 'BEARISH'
                          ? 'bg-red-500/10 text-red-400 border-red-500/20'
                          : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                    )}
                  >
                    {item.sentiment}
                  </span>
                </div>
                <div className="text-lg font-black font-mono text-white">{item.value}</div>
                <p className="text-[10px] text-gray-500 mt-1 leading-snug">{item.description}</p>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-gray-400 leading-relaxed border-t border-white/5 pt-3 line-clamp-3">{scan.summary}</p>
        </>
      )}

      {!scanning && !scan && (
        <p className="text-[10px] text-gray-600 py-6 text-center uppercase tracking-wider">Waiting for first scan…</p>
      )}
    </div>
  );
}

export default function MacroScanPanel({
  kronosScan,
  geminiScan,
  kronosScanning,
  geminiScanning,
  symbol,
}: Props) {
  return (
    <div className="bg-gradient-to-br from-[#0F1116] to-[#08090C] border border-white/10 rounded-3xl p-6 shadow-xl">
      <div className="mb-5">
        <h2 className="text-base font-black uppercase tracking-widest text-indigo-400">AI Market Scans</h2>
        <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">
          {symbol} · Kronos (10 min) · Gemini (1 hr)
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <ScanColumn
          title="Kronos Scan"
          scan={kronosScan}
          scanning={kronosScanning}
          accent="teal"
          intervalLabel="10 min"
        />
        <ScanColumn
          title="Gemini Scan"
          scan={geminiScan}
          scanning={geminiScanning}
          accent="sky"
          intervalLabel="1 hour"
        />
      </div>
    </div>
  );
}
