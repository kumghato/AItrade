'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, BellRing, X, TrendingUp, TrendingDown, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TradeAlert {
  id: string;
  symbol: string;
  marketType: 'STOCKS' | 'CRYPTO';
  timeframe: string;
  action: 'BUY' | 'SELL';
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  confidence: number;
  timestamp: string;
  predictedEntryTime?: string;
}

export default function NotificationContainer() {
  const [toasts, setToasts] = useState<TradeAlert[]>([]);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission);
    }

    const handleAlert = (e: Event) => {
      const alert = (e as CustomEvent).detail as TradeAlert;
      setToasts(prev => [alert, ...prev].slice(0, 5)); // Limit to last 5 alerts
      triggerNativeNotification(alert);
    };

    window.addEventListener('trade-alert', handleAlert);
    return () => window.removeEventListener('trade-alert', handleAlert);
  }, []);

  const requestPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const res = await Notification.requestPermission();
      setPermission(res);
    }
  };

  const triggerNativeNotification = (alert: TradeAlert) => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const currency = alert.marketType === 'STOCKS' ? '₹' : '$';
      const actionSymbol = alert.action === 'BUY' ? '▲ BUY' : '▼ SELL';
      const title = `🚨 NexusAI: ${alert.symbol} (${alert.timeframe}) — ${actionSymbol}`;
      const body = [
        `📍 Entry: ${currency}${alert.entryPrice.toFixed(2)}`,
        `🎯 Target: ${currency}${alert.targetPrice.toFixed(2)}`,
        `🛑 Stop Loss: ${currency}${alert.stopLoss.toFixed(2)}`,
        alert.predictedEntryTime ? `⏳ Est. Time: ${alert.predictedEntryTime}` : '',
        `📊 Confidence: ${alert.confidence}%`,
      ].filter(Boolean).join('  |  ');

      new Notification(title, {
        body,
        icon: '/favicon.ico',
        tag: alert.id,
      });
    }
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <>
      {/* ── Native Permission Header Bar (Only shows if permission is default/denied) ── */}
      {permission !== 'granted' && (
        <div className="bg-[#0A0B0E] border-b border-yellow-500/20 px-6 py-2 flex items-center justify-between text-xs text-yellow-300/80 animate-fade-in shrink-0">
          <div className="flex items-center gap-2">
            <BellRing size={13} className="text-yellow-400 animate-bounce" />
            <span>Enable browser push notifications to receive real-time BUY/SELL entry alerts for 15m, 30m, and 1hr timeframes.</span>
          </div>
          <button
            onClick={requestPermission}
            className="px-3 py-1 bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/30 hover:border-yellow-500/50 rounded-lg text-[10px] font-bold uppercase tracking-wider text-yellow-400 cursor-pointer transition-all"
          >
            Enable Alerts
          </button>
        </div>
      )}

      {/* ── Floating In-App Toast List ── */}
      <div className="fixed top-20 right-6 z-50 flex flex-col gap-3 w-80 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast, index) => {

            const isBuy = toast.action === 'BUY';
            const currency = toast.marketType === 'STOCKS' ? '₹' : '$';
            const actionCls = isBuy
              ? 'bg-green-500/10 border-green-500/30 text-green-300 shadow-[0_0_20px_rgba(34,197,94,0.15)]'
              : 'bg-red-500/10 border-red-500/30 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.15)]';
            const ActionIcon = isBuy ? TrendingUp : TrendingDown;

            return (
              <motion.div
                key={`${toast.id || toast.symbol}-${toast.action}-${index}`}
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 100, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                className={cn(
                  'pointer-events-auto rounded-2xl border p-4 flex gap-3 backdrop-blur-md transition-all',
                  actionCls
                )}
              >
                {/* Action Icon Badge */}
                <div className={cn(
                  'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border',
                  isBuy ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'
                )}>
                  <ActionIcon size={18} className={isBuy ? 'text-green-400' : 'text-red-400'} />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-400 font-mono">{toast.timestamp}</span>
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-gray-300">
                      {toast.timeframe}
                    </span>
                  </div>
                  <h4 className="text-sm font-black uppercase text-white tracking-tight mt-0.5">
                    {isBuy ? 'BUY' : 'SELL'} {toast.symbol}
                  </h4>
                  <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-white/5 text-[11px] font-mono">
                    <div>
                      <span className="text-[9px] text-gray-500 block uppercase font-bold">Entry</span>
                      <span className="font-bold text-white">{currency}{toast.entryPrice.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-500 block uppercase font-bold">Target</span>
                      <span className="font-bold text-green-400">{currency}{toast.targetPrice.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-500 block uppercase font-bold">Stop Loss</span>
                      <span className="font-bold text-red-400">{currency}{toast.stopLoss.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="text-[9px] text-gray-400 mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Shield size={10} className="text-indigo-400" />
                      <span>Confidence: <strong>{toast.confidence}%</strong></span>
                    </div>
                    {toast.predictedEntryTime && (
                      <span className="text-[9px] text-indigo-300 font-bold bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                        ⏳ Est. Entry: {toast.predictedEntryTime}
                      </span>
                    )}
                  </div>
                </div>

                {/* Close Button */}
                <button
                  onClick={() => removeToast(toast.id)}
                  className="shrink-0 text-gray-500 hover:text-white transition-colors cursor-pointer self-start p-0.5 hover:bg-white/5 rounded-md"
                >
                  <X size={14} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </>
  );
}
