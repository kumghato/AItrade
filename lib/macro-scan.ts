import type { AnalysisSignal } from './constants';

export interface MacroSignalItem {
  id: string;
  title: string;
  value: string;
  description: string;
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
}

export interface MacroScanResult {
  agentId: 'kronos' | 'gemini-direct';
  agentName: string;
  symbol: string;
  overallSentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  lastUpdate: string;
  signals: MacroSignalItem[];
  summary: string;
}

function sentimentFromAction(action: string): 'BULLISH' | 'BEARISH' | 'NEUTRAL' {
  if (action === 'BUY') return 'BULLISH';
  if (action === 'SELL') return 'BEARISH';
  return 'NEUTRAL';
}

function pctToTarget(current: number, target: number): string {
  if (!current) return '—';
  const pct = ((target - current) / current) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
}

export function buildMacroSignals(
  signal: AnalysisSignal,
  extras?: {
    btcChangePct?: number;
    indexChangePct?: number;
    goldChangePct?: number;
  }
): MacroScanResult {
  const mtf = signal.multiTimeframe;
  const bullishCount = ['15m', '30m', '1hr', '4hr'].filter(
    tf => mtf[tf as keyof typeof mtf]?.signal === 'BULLISH'
  ).length;
  const bearishCount = ['15m', '30m', '1hr', '4hr'].filter(
    tf => mtf[tf as keyof typeof mtf]?.signal === 'BEARISH'
  ).length;

  const overallSentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL' =
    bullishCount >= 3 ? 'BULLISH' : bearishCount >= 3 ? 'BEARISH' : sentimentFromAction(signal.action);

  const items: MacroSignalItem[] = [
    {
      id: 'asset-trend',
      title: `${signal.symbol} TREND`,
      value: signal.strategy.trend.toUpperCase(),
      description: `${signal.symbol} primary trend is ${signal.strategy.trend.toLowerCase()} on the 1hr–4hr structure.`,
      sentiment: signal.strategy.trend === 'Bullish' ? 'BULLISH' : signal.strategy.trend === 'Bearish' ? 'BEARISH' : 'NEUTRAL',
    },
    {
      id: 'mtf-bias',
      title: 'MULTI-TF BIAS',
      value: `${bullishCount}/4 BULL`,
      description:
        bullishCount >= 3
          ? 'Multiple timeframes align bullish — momentum confluence.'
          : bearishCount >= 3
            ? 'Multiple timeframes align bearish — risk-off bias.'
            : 'Timeframes are mixed — wait for clearer alignment.',
      sentiment: overallSentiment,
    },
    {
      id: 'target-upside',
      title: 'TARGET UPSIDE',
      value: pctToTarget(signal.currentPrice, signal.targetPrice),
      description: `Model target ${signal.targetPrice} vs current ${signal.currentPrice}.`,
      sentiment:
        signal.targetPrice > signal.currentPrice
          ? 'BULLISH'
          : signal.targetPrice < signal.currentPrice
            ? 'BEARISH'
            : 'NEUTRAL',
    },
    {
      id: 'volume',
      title: 'VOLUME FLOW',
      value: signal.strategy.volume.split(' ')[0] ?? 'MODERATE',
      description: signal.strategy.volume,
      sentiment:
        signal.strategy.volume.toLowerCase().includes('buy') ||
        signal.strategy.volume.toLowerCase().includes('accum')
          ? 'BULLISH'
          : signal.strategy.volume.toLowerCase().includes('sell') ||
              signal.strategy.volume.toLowerCase().includes('distrib')
            ? 'BEARISH'
            : 'NEUTRAL',
    },
    {
      id: 'news-tone',
      title: 'NEWS TONE',
      value: signal.strategy.news.toUpperCase(),
      description:
        signal.strategy.news === 'Positive'
          ? 'Headlines lean constructive for this asset.'
          : signal.strategy.news === 'Negative'
            ? 'Headlines add caution — watch for downside catalysts.'
            : 'News flow is balanced — no strong directional catalyst.',
      sentiment:
        signal.strategy.news === 'Positive'
          ? 'BULLISH'
          : signal.strategy.news === 'Negative'
            ? 'BEARISH'
            : 'NEUTRAL',
    },
  ];

  if (extras?.btcChangePct !== undefined) {
    items.push({
      id: 'btc-trend',
      title: 'BTC TREND',
      value: `${extras.btcChangePct >= 0 ? '+' : ''}${extras.btcChangePct.toFixed(2)}%`,
      description:
        extras.btcChangePct > 1
          ? 'Crypto risk-on — supports high-beta assets.'
          : extras.btcChangePct < -1
            ? 'Crypto weakness — risk-off for growth assets.'
            : 'BTC momentum is mixed.',
      sentiment: extras.btcChangePct > 0.5 ? 'BULLISH' : extras.btcChangePct < -0.5 ? 'BEARISH' : 'NEUTRAL',
    });
  }

  if (extras?.indexChangePct !== undefined) {
    items.push({
      id: 'index-trend',
      title: 'NIFTY ETF',
      value: `${extras.indexChangePct >= 0 ? '+' : ''}${extras.indexChangePct.toFixed(2)}%`,
      description:
        extras.indexChangePct > 0
          ? 'Indian index ETFs are trending higher.'
          : extras.indexChangePct < 0
            ? 'Index ETFs are under pressure.'
            : 'Index moves are flat.',
      sentiment: extras.indexChangePct > 0.3 ? 'BULLISH' : extras.indexChangePct < -0.3 ? 'BEARISH' : 'NEUTRAL',
    });
  }

  if (extras?.goldChangePct !== undefined) {
    items.push({
      id: 'safe-haven',
      title: 'SAFE-HAVEN PRESSURE',
      value: `${extras.goldChangePct >= 0 ? '+' : ''}${extras.goldChangePct.toFixed(2)}%`,
      description:
        extras.goldChangePct > 0.5
          ? 'Gold demand rising — defensive rotation possible.'
          : extras.goldChangePct < -0.5
            ? 'Safe-haven demand is subdued.'
            : 'Precious metals are stable.',
      sentiment: extras.goldChangePct > 0.5 ? 'BEARISH' : extras.goldChangePct < -0.5 ? 'BULLISH' : 'NEUTRAL',
    });
  }

  const agentName = signal.agentId === 'kronos' ? 'Kronos' : 'Gemini';
  return {
    agentId: signal.agentId === 'kronos' ? 'kronos' : 'gemini-direct',
    agentName,
    symbol: signal.symbol,
    overallSentiment,
    lastUpdate: new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
    signals: items,
    summary: signal.reasoning,
  };
}
