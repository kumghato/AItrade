'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Newspaper, TrendingUp, TrendingDown, Minus, ExternalLink } from 'lucide-react';

interface Props {
  symbol?: string;
}

export default function NewsSection({ symbol }: Props) {
  const [news, setNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchNews() {
      try {
        const url = symbol ? `/api/news?symbol=${encodeURIComponent(symbol)}` : '/api/news';
        const res = await fetch(url);
        const data = await res.json();
        setNews(data.news || []);
      } catch (err) {
        console.error('Failed to fetch news', err);
      } finally {
        setLoading(false);
      }
    }
    setLoading(true);
    fetchNews();
    // Auto-update news feeds every 30 seconds for real-time coverage
    const interval = setInterval(fetchNews, 30000);
    return () => clearInterval(interval);
  }, [symbol]);

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-16 bg-white/5 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <AnimatePresence mode="popLayout">
        {news.map((item) => (
          <motion.a
            key={item.id}
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="block p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/10 transition-all cursor-pointer group relative overflow-hidden"
          >
            {/* Hover highlight bar */}
            <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />

            <div className="flex justify-between items-start mb-1.5">
              <span className="text-[10px] font-bold uppercase text-indigo-400 flex items-center gap-1">
                <Newspaper size={9} /> {item.source}
              </span>
              <span className="text-[9px] text-gray-500 flex items-center gap-1">
                {item.time}
                <ExternalLink size={8} className="opacity-0 group-hover:opacity-100 transition-opacity" />
              </span>
            </div>
            
            <h5 className="text-[11px] font-bold text-gray-200 group-hover:text-white leading-snug mb-2 transition-colors">
              {item.headline}
            </h5>
            
            <div className="flex justify-between items-center">
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-gray-400 uppercase font-bold">
                {item.category}
              </span>
              
              <div className="flex items-center gap-1 bg-black/20 px-2 py-0.5 rounded-lg">
                {item.sentiment === 'Bullish' && <TrendingUp size={10} className="text-emerald-400 animate-pulse" />}
                {item.sentiment === 'Bearish' && <TrendingDown size={10} className="text-red-400 animate-pulse" />}
                {item.sentiment === 'Neutral' && <Minus size={10} className="text-zinc-500" />}
                <span className={`text-[9px] font-bold uppercase ${
                  item.sentiment === 'Bullish' ? 'text-emerald-400' :
                  item.sentiment === 'Bearish' ? 'text-red-400' : 'text-zinc-500'
                }`}>
                  {item.sentiment}
                </span>
              </div>
            </div>
          </motion.a>
        ))}
      </AnimatePresence>
      {news.length === 0 && (
        <div className="text-center py-6 text-xs text-gray-500 uppercase tracking-widest">
          No active news feeds found.
        </div>
      )}
    </div>
  );
}
