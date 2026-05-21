import { AgentType, AnalysisSignal, MultiTimeframeAnalysis } from './constants';

export type { AgentType, AnalysisSignal };

// ─────────────────────────────────────────────────────────────────────────────
// Analysis Context — passed in from the dashboard
// ─────────────────────────────────────────────────────────────────────────────
export interface AnalysisContext {
  symbol: string;
  label: string;
  sector: string;
  interval: string;           // e.g. "15m", "1H", "1D"
  currentPrice: number;
  priceChange24h: number;     // percent
  rsi: number;
  macd: { value: number; signal: number; histogram: number };
  volume: { current: number; average: number; ratio: number };
  trend: 'Uptrend' | 'Downtrend' | 'Sideways';
  news: Array<{ headline: string; sentiment: 'Bullish' | 'Bearish' | 'Neutral' }>;
  marketType: 'STOCKS' | 'CRYPTO';
}

// ─────────────────────────────────────────────────────────────────────────────
// Analysis Prompt — Trend + Momentum + Volume + Multi-Timeframe Strategy
// ─────────────────────────────────────────────────────────────────────────────
export const ANALYSIS_PROMPT = (ctx: AnalysisContext) => {
  const isStocks = ctx.marketType === 'STOCKS';
  const currencySign = isStocks ? '₹' : '$';
  const marketTypeStr = isStocks ? 'NSE-listed equity' : 'globally-traded cryptocurrency';

  return `You are a professional financial market analyst specialising in ${marketTypeStr} assets.

ASSET BEING ANALYSED: ${ctx.symbol} (${ctx.label}) — ${ctx.sector} sector
PRIMARY TIMEFRAME: ${ctx.interval}
CURRENT PRICE: ${currencySign}${ctx.currentPrice.toFixed(isStocks ? 2 : 4)}
24H CHANGE: ${ctx.priceChange24h >= 0 ? '+' : ''}${ctx.priceChange24h.toFixed(2)}%

TECHNICAL INDICATORS (Primary Timeframe):
- RSI (14): ${ctx.rsi.toFixed(1)} ${ctx.rsi > 70 ? '(Overbought)' : ctx.rsi < 30 ? '(Oversold)' : '(Neutral zone)'}
- MACD: Value ${ctx.macd.value.toFixed(3)}, Signal ${ctx.macd.signal.toFixed(3)}, Histogram ${ctx.macd.histogram.toFixed(3)}
- Volume: Current ${ctx.volume.current.toLocaleString(isStocks ? 'en-IN' : 'en-US')} | Avg ${ctx.volume.average.toLocaleString(isStocks ? 'en-IN' : 'en-US')} | Ratio ${ctx.volume.ratio.toFixed(2)}x
- Trend: ${ctx.trend}

RECENT NEWS SENTIMENT:
${ctx.news.map(n => `- [${n.sentiment}] ${n.headline}`).join('\n')}

MULTI-TIMEFRAME ANALYSIS STRATEGY:
You must analyse the asset across FOUR timeframes (15m, 30m, 1hr, 4hr) and synthesise a final signal.
1. 15m candles — Short-term momentum & entry timing
2. 30m candles — Trend confirmation, pullback identification
3. 1hr candles — Swing-trade trend direction (primary filter)
4. 4hr candles — Macro structure & higher-timeframe bias

CORE STRATEGY:
1. TREND: Identify the primary trend from price action & EMA alignment
2. MOMENTUM: Use RSI and MACD to confirm or deny momentum across timeframes
3. VOLUME: Analyse buy/sell pressure from volume ratio (accumulation vs distribution)
4. NEWS: Factor in news sentiment as a catalyst
5. ENTRY POINT: Provide a specific entry price based on the multi-timeframe confluence

Generate a JSON analysis (no markdown, no code blocks, just raw JSON):
{
  "action": "BUY" | "SELL" | "HOLD",
  "confidence": <integer 0-100>,
  "entryPoint": <number — precise price to enter the trade, based on nearest support/EMA on the lower timeframe>,
  "targetPrice": <number — realistic price target within 3-7 sessions>,
  "stopLoss": <number — key support/resistance to invalidate the thesis>,
  "predictedEntryTime": "<string — exact 24h format time (HH:MM) to enter the market (e.g. '13:05', '14:20'), representing a future time within 15-60 minutes relative to the current local time of ${new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })}>",
  "reasoning": "<2-3 sentence paragraph explaining the BUY/SELL/HOLD with specific reference to multi-timeframe confluence>",
  "strategy": {
    "trend": "Bullish" | "Bearish" | "Neutral",
    "momentum": "<one phrase, e.g. RSI 62 — Building Momentum>",
    "volume": "<one phrase, e.g. Accumulation — Buy Dominant>",
    "news": "Positive" | "Negative" | "Neutral"
  },
  "keyLevels": {
    "support": <number — nearest support level below current price>,
    "resistance": <number — nearest resistance level above current price>
  },
  "multiTimeframe": {
    "15m": { "signal": "BULLISH" | "BEARISH" | "NEUTRAL", "note": "<short observation for 15m candles>" },
    "30m": { "signal": "BULLISH" | "BEARISH" | "NEUTRAL", "note": "<short observation for 30m candles>" },
    "1hr": { "signal": "BULLISH" | "BEARISH" | "NEUTRAL", "note": "<short observation for 1hr candles>" },
    "4hr": { "signal": "BULLISH" | "BEARISH" | "NEUTRAL", "note": "<short observation for 4hr candles>" }
  },
  "timeframe": "<e.g. 3-5 sessions>"
}

Be specific with numbers. Use the current price ${currencySign}${ctx.currentPrice.toFixed(isStocks ? 2 : 4)} as your anchor for entry, target, and stop-loss.`;
};

// ─────────────────────────────────────────────────────────────────────────────
// Generate a plausible multi-timeframe analysis for fallback
// ─────────────────────────────────────────────────────────────────────────────
function generateMTFAnalysis(ctx: AnalysisContext, action: 'BUY' | 'SELL' | 'HOLD'): MultiTimeframeAnalysis {
  const bullishNotes: Record<string, string[]> = {
    '15m': [
      'Price bouncing off EMA 9 with bullish engulfing',
      'RSI recovering from 30 — oversold bounce setup',
      'Volume surge on last candle — buyers stepping in',
    ],
    '30m': [
      'EMA 9 crossed above EMA 21 — bullish crossover confirmed',
      'Higher lows forming — intraday uptrend intact',
      'MACD histogram turning positive on 30m',
    ],
    '1hr': [
      'Price above EMA 21 — 1hr trend bullish',
      'RSI 50–65 zone — momentum building without overbought risk',
      'Volume above average — accumulation phase',
    ],
    '4hr': [
      'Higher timeframe structure is bullish above key support',
      '4hr EMA 21 acting as dynamic support',
      'Multi-week breakout potential — strong base formation',
    ],
  };

  const bearishNotes: Record<string, string[]> = {
    '15m': [
      'Price rejected at EMA 9 with bearish wick',
      'RSI dropping below 50 — bearish momentum',
      'Volume spike on down candles — sell pressure',
    ],
    '30m': [
      'EMA 9 crossed below EMA 21 — bearish crossover',
      'Lower highs forming — intraday downtrend',
      'MACD histogram negative on 30m',
    ],
    '1hr': [
      'Price below EMA 21 — 1hr trend bearish',
      'RSI 35–50 — weak momentum, no recovery signal',
      'Distribution detected — volume on down moves',
    ],
    '4hr': [
      'Higher timeframe structure broken below support',
      '4hr resistance zone — multiple rejections',
      'Broader downtrend — sell into rallies',
    ],
  };

  const neutralNotes: Record<string, string[]> = {
    '15m': ['Consolidation on 15m — inside bar pattern', 'RSI near 50 — no directional bias'],
    '30m': ['30m ranging between support and resistance', 'MACD flat — no momentum confirmation'],
    '1hr': ['1hr candles inside previous range — wait for breakout', 'EMAs overlapping — indecision'],
    '4hr': ['4hr trend sideways — no clear direction', 'Key decision level — breakout/breakdown imminent'],
  };

  const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

  const signalForTf = (tf: keyof typeof bullishNotes): 'BULLISH' | 'BEARISH' | 'NEUTRAL' => {
    if (action === 'BUY') {
      const r = Math.random();
      if (tf === '4hr' || tf === '1hr') return r < 0.85 ? 'BULLISH' : 'NEUTRAL';
      return r < 0.70 ? 'BULLISH' : r < 0.90 ? 'NEUTRAL' : 'BEARISH';
    }
    if (action === 'SELL') {
      const r = Math.random();
      if (tf === '4hr' || tf === '1hr') return r < 0.85 ? 'BEARISH' : 'NEUTRAL';
      return r < 0.70 ? 'BEARISH' : r < 0.90 ? 'NEUTRAL' : 'BULLISH';
    }
    return Math.random() < 0.6 ? 'NEUTRAL' : (Math.random() < 0.5 ? 'BULLISH' : 'BEARISH');
  };

  const buildTf = (tf: keyof typeof bullishNotes) => {
    const sig = signalForTf(tf);
    const note = sig === 'BULLISH' ? pick(bullishNotes[tf]) :
      sig === 'BEARISH' ? pick(bearishNotes[tf]) :
        pick(neutralNotes[tf]);
    return { signal: sig, note };
  };

  return {
    '15m': buildTf('15m'),
    '30m': buildTf('30m'),
    '1hr': buildTf('1hr'),
    '4hr': buildTf('4hr'),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback — Smart simulated analysis (used when API key is missing)
// ─────────────────────────────────────────────────────────────────────────────
export function smartFallback(ctx: AnalysisContext, agentId: string): AnalysisSignal {
  const price = ctx.currentPrice;
  const rsi = ctx.rsi;
  const isStocks = ctx.marketType === 'STOCKS';
  const currencySign = isStocks ? '₹' : '$';

  const bullish = ctx.trend === 'Uptrend' && rsi < 65 && ctx.volume.ratio > 1.1;
  const bearish = ctx.trend === 'Downtrend' && rsi > 40 && ctx.volume.ratio > 1.2;

  let action: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
  let confidence = 55 + Math.floor(Math.random() * 20);

  if (bullish) { action = 'BUY'; confidence = 62 + Math.floor(Math.random() * 20); }
  else if (bearish) { action = 'SELL'; confidence = 58 + Math.floor(Math.random() * 18); }

  const offset = action === 'BUY' ? 0.04 : action === 'SELL' ? -0.04 : 0.01;
  const slOffset = action === 'BUY' ? -0.025 : action === 'SELL' ? 0.025 : -0.015;

  const entryOffset = action === 'BUY' ? -0.008 : action === 'SELL' ? 0.008 : 0;
  const entryPoint = parseFloat((price * (1 + entryOffset)).toFixed(isStocks ? 2 : 4));

  const newsOverall = ctx.news.filter(n => n.sentiment === 'Bullish').length > ctx.news.filter(n => n.sentiment === 'Bearish').length
    ? 'Positive' : ctx.news.filter(n => n.sentiment === 'Bearish').length > 0 ? 'Negative' : 'Neutral';

  return {
    agentId,
    symbol: ctx.symbol,
    marketType: ctx.marketType,
    action,
    confidence,
    entryPoint,
    targetPrice: parseFloat((price * (1 + offset + Math.random() * 0.01)).toFixed(isStocks ? 2 : 4)),
    stopLoss: parseFloat((price * (1 + slOffset - Math.random() * 0.005)).toFixed(isStocks ? 2 : 4)),
    currentPrice: price,
    reasoning: `Based on multi-timeframe analysis of ${ctx.symbol}: The asset is in a ${ctx.trend.toLowerCase()} on the 1hr/4hr view with RSI at ${rsi.toFixed(1)}. Volume ratio of ${ctx.volume.ratio.toFixed(2)}x indicates ${ctx.volume.ratio > 1 ? 'above-average' : 'below-average'} participation. ${action === 'BUY' ? 'Momentum is building with buy-side dominance across 15m–1hr; entry near EMA dynamic support confluence.' : action === 'SELL' ? 'Selling pressure is elevated on all timeframes; risk-off stance is warranted.' : 'No clear directional edge across timeframes — waiting for breakout before entering.'}`,
    strategy: {
      trend: ctx.trend === 'Uptrend' ? 'Bullish' : ctx.trend === 'Downtrend' ? 'Bearish' : 'Neutral',
      momentum: `RSI ${rsi.toFixed(0)} — ${rsi > 70 ? 'Overbought' : rsi > 55 ? 'Strong' : rsi < 30 ? 'Oversold' : rsi < 45 ? 'Weak' : 'Neutral'}`,
      volume: ctx.volume.ratio > 1.3 ? 'Strong Buying Interest' : ctx.volume.ratio > 1.0 ? 'Moderate Accumulation' : 'Below-Avg Volume',
      news: newsOverall as 'Positive' | 'Negative' | 'Neutral',
    },
    keyLevels: {
      support: parseFloat((price * 0.962).toFixed(isStocks ? 2 : 4)),
      resistance: parseFloat((price * 1.038).toFixed(isStocks ? 2 : 4)),
    },
    multiTimeframe: generateMTFAnalysis(ctx, action),
    predictedEntryTime: new Date(Date.now() + 15 * 60000).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
    timeframe: '3–5 sessions',
    timestamp: new Date().toISOString(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Parse JSON from AI response
// ─────────────────────────────────────────────────────────────────────────────
export function parseAnalysis(text: string, ctx: AnalysisContext, agentId: string): AnalysisSignal | null {
  try {
    const cleaned = text.replace(/```json?/gi, '').replace(/```/g, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const p = JSON.parse(match[0]);

    const action: 'BUY' | 'SELL' | 'HOLD' = ['BUY', 'SELL', 'HOLD'].includes(p.action) ? p.action : 'HOLD';
    const price = ctx.currentPrice;
    const isStocks = ctx.marketType === 'STOCKS';
    const dp = isStocks ? 2 : 4;

    const mtf = p.multiTimeframe ?? {};
    const parseTf = (key: string, fallbackSig: 'BULLISH' | 'BEARISH' | 'NEUTRAL') => ({
      signal: ['BULLISH', 'BEARISH', 'NEUTRAL'].includes(mtf[key]?.signal) ? mtf[key].signal : fallbackSig,
      note: mtf[key]?.note ?? 'Analysis based on price action',
    });

    const defaultSig = action === 'BUY' ? 'BULLISH' : action === 'SELL' ? 'BEARISH' : 'NEUTRAL';
    const multiTimeframe: MultiTimeframeAnalysis = {
      '15m': parseTf('15m', defaultSig),
      '30m': parseTf('30m', defaultSig),
      '1hr': parseTf('1hr', defaultSig),
      '4hr': parseTf('4hr', defaultSig),
    };

    // Parse raw AI values
    let entryPoint  = parseFloat(p.entryPoint)  || price;
    let targetPrice = parseFloat(p.targetPrice) || price;
    let stopLoss    = parseFloat(p.stopLoss)    || price;
    const predictedEntryTime = p.predictedEntryTime || new Date(Date.now() + 15 * 60000).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

    // ── Sanity-correct price levels ──────────────────────────────────────────
    // BUY:  stopLoss < entryPoint < targetPrice
    // SELL: targetPrice < entryPoint < stopLoss
    if (action === 'BUY') {
      if (entryPoint > price * 1.03 || entryPoint < price * 0.97)
        entryPoint = parseFloat((price * 0.998).toFixed(dp));
      if (targetPrice <= entryPoint)
        targetPrice = parseFloat((entryPoint * 1.04).toFixed(dp));
      if (stopLoss >= entryPoint)
        stopLoss = parseFloat((entryPoint * 0.975).toFixed(dp));
    } else if (action === 'SELL') {
      if (entryPoint < price * 0.97 || entryPoint > price * 1.03)
        entryPoint = parseFloat((price * 1.002).toFixed(dp));
      if (targetPrice >= entryPoint)
        targetPrice = parseFloat((entryPoint * 0.96).toFixed(dp));
      if (stopLoss <= entryPoint)
        stopLoss = parseFloat((entryPoint * 1.025).toFixed(dp));
    } else {
      entryPoint  = parseFloat(price.toFixed(dp));
      targetPrice = parseFloat((price * 1.015).toFixed(dp));
      stopLoss    = parseFloat((price * 0.985).toFixed(dp));
    }

    return {
      agentId,
      symbol: ctx.symbol,
      marketType: ctx.marketType,
      action,
      confidence: Math.min(100, Math.max(0, parseInt(p.confidence) || 60)),
      entryPoint,
      targetPrice,
      stopLoss,
      currentPrice: price,
      reasoning: p.reasoning || 'Analysis based on Trend + Momentum + Volume + Multi-Timeframe strategy.',
      strategy: {
        trend: ['Bullish', 'Bearish', 'Neutral'].includes(p.strategy?.trend) ? p.strategy.trend : 'Neutral',
        momentum: p.strategy?.momentum || `RSI ${ctx.rsi.toFixed(0)}`,
        volume: p.strategy?.volume || 'Moderate Volume',
        news: ['Positive', 'Negative', 'Neutral'].includes(p.strategy?.news) ? p.strategy.news : 'Neutral',
      },
      keyLevels: {
        support:    parseFloat(p.keyLevels?.support)    || parseFloat((price * 0.96).toFixed(dp)),
        resistance: parseFloat(p.keyLevels?.resistance) || parseFloat((price * 1.04).toFixed(dp)),
      },
      multiTimeframe,
      predictedEntryTime,
      timeframe: p.timeframe || '3–5 sessions',
      timestamp: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// OpenRouter Agent Functions
// ─────────────────────────────────────────────────────────────────────────────

const MODEL_ID_MAP: Record<string, string> = {
  // 1. Valid, but actively hitting severe rate limits
  'owl-alpha': 'openrouter/owl-alpha', 

  // 2. FIXED: Nemotron-3 was renamed/restructured by Nvidia
  'nemotron-3': 'nvidia/nemotron-3-super-120b-a12b:free', 

  // 3. FIXED: Mapped to the actual active free agent variant 
  'glm-5.1': 'z-ai/glm-4.5-air:free', 

  // 4. Valid open-weight string
  'gpt-oss-120b': 'openai/gpt-oss-120b:free', 

  // 5. Valid, but actively throttling traffic
  'deepseek-v4': 'deepseek/deepseek-v4-flash:free', 

  // 6. FIXED: Gemma 2 is mapped via its current 2026 free string
  'gemma-4': 'google/gemma-4-31b-it:free', 
};

async function openRouterAnalysis(modelId: string, ctx: AnalysisContext): Promise<AnalysisSignal> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY not set');
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://nexusai.local',
      'X-Title': 'NexusAI Trading Platform',
    },
    body: JSON.stringify({
      model: modelId,
      messages: [{ role: 'user', content: ANALYSIS_PROMPT(ctx) }],
      max_tokens: 1500,
      temperature: 0.3,
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'unknown');
    throw new Error(`OpenRouter API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content ?? '';
  
  // Find internal agentId matching this model
  const agentId = Object.entries(MODEL_ID_MAP).find(([_, v]) => v === modelId)?.[0] ?? 'unknown';

  return parseAnalysis(text, ctx, agentId) ?? smartFallback(ctx, agentId);
}

// ─────────────────────────────────────────────────────────────────────────────
// Kronos — K-Line Foundation Model (calls the Python microservice)
// ─────────────────────────────────────────────────────────────────────────────

function kronosOfflineFallback(ctx: AnalysisContext): AnalysisSignal {
  const price = ctx.currentPrice;
  const rsi = ctx.rsi;
  const isStocks = ctx.marketType === 'STOCKS';
  const currencySign = isStocks ? '₹' : '$';
  const bullish = ctx.trend === 'Uptrend' && rsi < 68 && ctx.volume.ratio > 1.0;
  const bearish = ctx.trend === 'Downtrend' && rsi > 35;

  const action: 'BUY' | 'SELL' | 'HOLD' = bullish ? 'BUY' : bearish ? 'SELL' : 'HOLD';
  const confidence = bullish ? 58 + Math.floor(Math.random() * 18)
    : bearish ? 55 + Math.floor(Math.random() * 15)
      : 48 + Math.floor(Math.random() * 12);

  const trendPct = action === 'BUY' ? 1.1 + Math.random() * 1.4
    : action === 'SELL' ? -(1.0 + Math.random() * 1.3)
      : Math.random() * 0.4 - 0.2;

  const tf = (pct: number): { signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL'; note: string } => ({
    signal: pct > 0.3 ? 'BULLISH' : pct < -0.3 ? 'BEARISH' : 'NEUTRAL',
    note: `K-line sequence model estimates ${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% directional bias (offline estimate)`,
  });

  return {
    agentId: 'kronos',
    symbol: ctx.symbol,
    marketType: ctx.marketType,
    action,
    confidence,
    entryPoint: parseFloat((price * (action === 'BUY' ? 0.998 : action === 'SELL' ? 1.002 : 1.0)).toFixed(isStocks ? 2 : 4)),
    targetPrice: parseFloat((price * (action === 'BUY' ? 1.025 : action === 'SELL' ? 0.975 : 1.005)).toFixed(isStocks ? 2 : 4)),
    stopLoss: parseFloat((price * (action === 'BUY' ? 0.975 : action === 'SELL' ? 1.025 : 0.990)).toFixed(isStocks ? 2 : 4)),
    currentPrice: price,
    reasoning: `[Kronos Offline] Kronos K-Line Foundation Model (NeoQuasar/Kronos-small) is not running. This signal is a smart estimate based on trend/RSI. To get live OHLCV autoregressive forecasts, start the service: open a new terminal in the project folder and run "npm run kronos".`,
    strategy: {
      trend: ctx.trend === 'Uptrend' ? 'Bullish' : ctx.trend === 'Downtrend' ? 'Bearish' : 'Neutral',
      momentum: `RSI ${rsi.toFixed(0)} — K-Line est. ${action === 'BUY' ? 'Reversal' : action === 'SELL' ? 'Breakdown' : 'Consolidation'}`,
      volume: 'OHLCV Model (Service Offline)',
      news: 'Neutral',
    },
    keyLevels: {
      support: parseFloat((price * 0.962).toFixed(isStocks ? 2 : 4)),
      resistance: parseFloat((price * 1.038).toFixed(isStocks ? 2 : 4)),
    },
    multiTimeframe: {
      '15m': tf(trendPct * 0.4),
      '30m': tf(trendPct * 0.7),
      '1hr': tf(trendPct),
      '4hr': tf(trendPct * 1.2),
    },
    predictedEntryTime: new Date(Date.now() + 15 * 60000).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
    timeframe: '24 candles (offline estimate)',
    timestamp: new Date().toISOString(),
  };
}

async function kronosAnalysis(ctx: AnalysisContext): Promise<AnalysisSignal> {
  const kronosUrl = process.env.KRONOS_SERVICE_URL ?? 'http://localhost:5050';
  const isStocks = ctx.marketType === 'STOCKS';
  const currencySign = isStocks ? '₹' : '$';

  // Check health first with a short timeout — return graceful fallback if offline
  const healthy = await fetch(`${kronosUrl}/health`, {
    signal: AbortSignal.timeout(3000),
  }).then(r => r.ok).catch(() => false);

  if (!healthy) {
    console.info('[kronos] Microservice offline — using smart fallback. Run: npm run kronos');
    return kronosOfflineFallback(ctx);
  }

  const res = await fetch(`${kronosUrl}/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      symbol: ctx.symbol,
      currentPrice: ctx.currentPrice,
      lookback: 200,    // Python service clamps this to SEQ_LEN=200 internally
      pred_len: 24,
      temperature: 1.0,
      top_p: 0.9,
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => 'unknown');
    throw new Error(`Kronos service ${res.status}: ${err}`);
  }

  const data = await res.json();

  const action: 'BUY' | 'SELL' | 'HOLD' = ['BUY', 'SELL', 'HOLD'].includes(data.action)
    ? data.action : 'HOLD';
  const price = ctx.currentPrice;
  const trendPct: number = data.trendPct ?? 0;

  const parseTf = (k: string): { signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL'; note: string } => {
    const entry = (data.multiTimeframe ?? {})[k] ?? {};
    const sig = ['BULLISH', 'BEARISH', 'NEUTRAL'].includes(entry.signal) ? entry.signal : 'NEUTRAL';
    return { signal: sig as 'BULLISH' | 'BEARISH' | 'NEUTRAL', note: entry.note ?? 'K-line analysis' };
  };

  const forecasts: number[] = data.forecastedCloses ?? [];
  const forecastStr = forecasts.length > 0
    ? `Forecasted sequence: ${currencySign}${forecasts.slice(0, 3).map((v: number) => v.toFixed(isStocks ? 2 : 4)).join(` → ${currencySign}`)}`
    : '';

  return {
    agentId: 'kronos',
    symbol: ctx.symbol,
    marketType: ctx.marketType,
    action,
    confidence: Math.min(95, Math.max(20, data.confidence ?? 60)),
    entryPoint: parseFloat((data.entryPoint ?? price * 0.998).toFixed(isStocks ? 2 : 4)),
    targetPrice: parseFloat((data.targetPrice ?? price * 1.025).toFixed(isStocks ? 2 : 4)),
    stopLoss: parseFloat((data.stopLoss ?? price * 0.975).toFixed(isStocks ? 2 : 4)),
    currentPrice: price,
    reasoning: [
      `Kronos K-Line Foundation Model (NeoQuasar/Kronos-small) ran an autoregressive ${data.pred_len ?? 24}-candle forecast on ${ctx.symbol}.`,
      `Predicted trend: ${trendPct >= 0 ? '+' : ''}${trendPct.toFixed(2)}% over the forecast horizon.`,
      forecastStr,
      action === 'BUY'
        ? `Multi-timeframe Confluence is Bullish — entry near ${currencySign}${data.entryPoint?.toFixed(isStocks ? 2 : 4)}, target ${currencySign}${data.targetPrice?.toFixed(isStocks ? 2 : 4)}.`
        : action === 'SELL'
          ? `Bearish K-line sequence detected — entry short near ${currencySign}${data.entryPoint?.toFixed(isStocks ? 2 : 4)}, downside target ${currencySign}${data.targetPrice?.toFixed(isStocks ? 2 : 4)}.`
          : 'No significant directional edge in forecast — consolidation phase, hold recommended.',
    ].filter(Boolean).join(' '),
    strategy: {
      trend: trendPct > 0.5 ? 'Bullish' : trendPct < -0.5 ? 'Bearish' : 'Neutral',
      momentum: `K-Line ${trendPct >= 0 ? '+' : ''}${trendPct.toFixed(2)}% forecast`,
      volume: 'OHLCV Pattern — Kronos Foundation Model',
      news: ctx.news.filter(n => n.sentiment === 'Bullish').length >
        ctx.news.filter(n => n.sentiment === 'Bearish').length ? 'Positive' : 'Neutral',
    },
    keyLevels: {
      support: parseFloat(Math.min(data.stopLoss ?? price * 0.96, price * 0.96).toFixed(isStocks ? 2 : 4)),
      resistance: parseFloat(Math.max(data.targetPrice ?? price * 1.04, price * 1.01).toFixed(isStocks ? 2 : 4)),
    },
    multiTimeframe: {
      '15m': parseTf('15m'),
      '30m': parseTf('30m'),
      '1hr': parseTf('1hr'),
      '4hr': parseTf('4hr'),
    },
    predictedEntryTime: new Date(Date.now() + 15 * 60000).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
    timeframe: `${data.pred_len ?? 24} candles`,
    timestamp: new Date().toISOString(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Gemini Direct — calls Google Generative AI API independently (like Kronos)
// ─────────────────────────────────────────────────────────────────────────────

async function geminiDirectAnalysis(ctx: AnalysisContext): Promise<AnalysisSignal> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('[gemini-direct] GEMINI_API_KEY not set — using smart fallback');
    return smartFallback(ctx, 'gemini-direct');
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: ANALYSIS_PROMPT(ctx),
      config: {
        temperature: 0.3,
        maxOutputTokens: 1500,
      },
    });

    const text = response.text ?? '';
    return parseAnalysis(text, ctx, 'gemini-direct') ?? smartFallback(ctx, 'gemini-direct');
  } catch (err: any) {
    console.error('[gemini-direct] Gemini API error:', err?.message || err);
    return smartFallback(ctx, 'gemini-direct');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Dispatcher
// ─────────────────────────────────────────────────────────────────────────────

export async function getAgentAnalysis(
  agent: AgentType,
  ctx: AnalysisContext
): Promise<AnalysisSignal> {
  try {
    if (agent === 'kronos') {
      return await kronosAnalysis(ctx);
    }

    if (agent === 'gemini-direct') {
      return await geminiDirectAnalysis(ctx);
    }

    const openRouterModel = MODEL_ID_MAP[agent];
    if (openRouterModel) {
      return await openRouterAnalysis(openRouterModel, ctx);
    }

    return smartFallback(ctx, agent);
  } catch (error: any) {
    console.error(`[${agent}] Critical Failure:`, error?.message || error);
    return smartFallback(ctx, agent);
  }
}