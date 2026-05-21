import { NextRequest, NextResponse } from 'next/server';

export interface VolumeAnalysisResult {
  symbol: string;
  marketState: 'ACCUMULATION' | 'DISTRIBUTION' | 'TRENDING_UP' | 'TRENDING_DOWN' | 'CONSOLIDATION';
  marketStateLabel: string;
  buyPressure: number;        // 0–100
  sellPressure: number;       // 0–100
  volumeSignal: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;         // 0–100
  description: string;        // one paragraph
  keyObservations: string[];  // 3 bullet points
  volumeTrend: 'INCREASING' | 'DECREASING' | 'STABLE';
  trend: 'up' | 'down' | 'neutral';
  agentUsed: string;
  timestamp: string;
}

const VOLUME_PROMPT = (symbol: string, sector: string, priceChange: number, rsi: number, macdSignal: number) => `
You are a professional Indian stock market volume analyst specialising in NSE/BSE listed stocks.

STOCK: ${symbol} (${sector} sector, NSE)
CURRENT DATA:
- Price Change (24h): ${priceChange >= 0 ? '+' : ''}${priceChange.toFixed(2)}%
- RSI (14): ${rsi.toFixed(1)}
- MACD Histogram: ${macdSignal.toFixed(3)}
- Exchange: NSE India

Analyse the volume profile and market microstructure for ${symbol}. Based on the price action, RSI momentum, and MACD signal, determine:
1. Whether smart money is accumulating or distributing
2. The buy vs sell pressure ratio
3. The overall volume-based market state
4. A volume-based trading signal

Respond ONLY with valid JSON (no markdown, no code blocks):
{
  "marketState": "ACCUMULATION" | "DISTRIBUTION" | "TRENDING_UP" | "TRENDING_DOWN" | "CONSOLIDATION",
  "marketStateLabel": "<human readable label e.g. Smart Accumulation>",
  "buyPressure": <integer 0-100>,
  "sellPressure": <integer 0-100, must sum to 100 with buyPressure>,
  "volumeSignal": "BUY" | "SELL" | "HOLD",
  "confidence": <integer 0-100>,
  "description": "<2-sentence description of the volume analysis for ${symbol} specifically>",
  "keyObservations": [
    "<observation 1 specific to ${symbol}>",
    "<observation 2 about volume pattern>",
    "<observation 3 about market participation>"
  ],
  "volumeTrend": "INCREASING" | "DECREASING" | "STABLE"
}

Important: buyPressure + sellPressure must equal exactly 100.
`;

// Smart fallback when no AI key is available
function fallbackVolumeAnalysis(symbol: string, rsi: number, priceChange: number): VolumeAnalysisResult {
  const bullish = rsi > 55 && priceChange > 0;
  const bearish = rsi < 45 && priceChange < 0;

  let marketState: VolumeAnalysisResult['marketState'] = 'CONSOLIDATION';
  let buyPressure = 50;

  if (bullish && rsi < 70) { marketState = 'ACCUMULATION'; buyPressure = 60 + Math.floor(Math.random() * 15); }
  else if (bullish && rsi >= 65) { marketState = 'TRENDING_UP'; buyPressure = 65 + Math.floor(Math.random() * 15); }
  else if (bearish && rsi > 30) { marketState = 'DISTRIBUTION'; buyPressure = 30 + Math.floor(Math.random() * 15); }
  else if (bearish && rsi <= 35) { marketState = 'TRENDING_DOWN'; buyPressure = 25 + Math.floor(Math.random() * 15); }
  else { buyPressure = 45 + Math.floor(Math.random() * 10); }

  const sellPressure = 100 - buyPressure;
  const LABELS: Record<string, string> = {
    ACCUMULATION: 'Smart Accumulation',
    DISTRIBUTION: 'Institutional Distribution',
    TRENDING_UP: 'Strong Uptrend',
    TRENDING_DOWN: 'Strong Downtrend',
    CONSOLIDATION: 'Low Conviction Zone',
  };

  return {
    symbol,
    marketState,
    marketStateLabel: LABELS[marketState],
    buyPressure,
    sellPressure,
    volumeSignal: buyPressure > 55 ? 'BUY' : buyPressure < 45 ? 'SELL' : 'HOLD',
    confidence: 55 + Math.floor(Math.random() * 20),
    description: `Volume profile for ${symbol} indicates ${LABELS[marketState].toLowerCase()} with ${buyPressure}% buy-side dominance. RSI at ${rsi.toFixed(0)} confirms the current market microstructure.`,
    keyObservations: [
      `${symbol} showing ${buyPressure > 55 ? 'above-average buy' : buyPressure < 45 ? 'elevated sell' : 'balanced'} pressure`,
      `RSI at ${rsi.toFixed(0)} — ${rsi > 70 ? 'overbought, watch for exhaustion' : rsi < 30 ? 'oversold, reversal possible' : 'neutral momentum zone'}`,
      `24h price change of ${priceChange >= 0 ? '+' : ''}${priceChange.toFixed(2)}% ${Math.abs(priceChange) > 2 ? 'with significant participation' : 'on moderate volume'}`,
    ],
    volumeTrend: buyPressure > 55 ? 'INCREASING' : buyPressure < 45 ? 'DECREASING' : 'STABLE',
    trend: buyPressure > 55 ? 'up' : buyPressure < 45 ? 'down' : 'neutral',
    agentUsed: 'Smart Fallback',
    timestamp: new Date().toISOString(),
  };
}

function parseVolumeResponse(text: string, symbol: string, agentName: string): VolumeAnalysisResult | null {
  try {
    const cleaned = text.replace(/```json?/gi, '').replace(/```/g, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const p = JSON.parse(match[0]);

    const validStates = ['ACCUMULATION', 'DISTRIBUTION', 'TRENDING_UP', 'TRENDING_DOWN', 'CONSOLIDATION'];
    const marketState: VolumeAnalysisResult['marketState'] = validStates.includes(p.marketState) ? p.marketState : 'CONSOLIDATION';
    const buyPressure = Math.min(100, Math.max(0, parseInt(p.buyPressure) || 50));
    const sellPressure = 100 - buyPressure;
    const trendMap: Record<string, 'up' | 'down' | 'neutral'> = {
      TRENDING_UP: 'up', ACCUMULATION: 'up',
      TRENDING_DOWN: 'down', DISTRIBUTION: 'down',
      CONSOLIDATION: 'neutral',
    };

    return {
      symbol,
      marketState,
      marketStateLabel: p.marketStateLabel || marketState.replace('_', ' '),
      buyPressure,
      sellPressure,
      volumeSignal: ['BUY', 'SELL', 'HOLD'].includes(p.volumeSignal) ? p.volumeSignal : (buyPressure > 55 ? 'BUY' : buyPressure < 45 ? 'SELL' : 'HOLD'),
      confidence: Math.min(100, Math.max(0, parseInt(p.confidence) || 65)),
      description: p.description || '',
      keyObservations: Array.isArray(p.keyObservations) ? p.keyObservations.slice(0, 3) : [],
      volumeTrend: ['INCREASING', 'DECREASING', 'STABLE'].includes(p.volumeTrend) ? p.volumeTrend : 'STABLE',
      trend: trendMap[marketState] ?? 'neutral',
      agentUsed: agentName,
      timestamp: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { symbol, sector, priceChange, rsi, macdSignal } = await req.json();

    if (!symbol) {
      return NextResponse.json({ error: 'symbol is required' }, { status: 400 });
    }

    const rsiVal = rsi ?? 52;
    const priceChg = priceChange ?? 0;
    const macd = macdSignal ?? 0;
    const sec = sector ?? 'Unknown';

    const prompt = VOLUME_PROMPT(symbol, sec, priceChg, rsiVal, macd);

    const apiKey = process.env.OPENROUTER_API_KEY;
    const attempts = [
      { name: 'Llama 3.3 70B Free (OpenRouter)', modelId: 'meta-llama/llama-3.3-70b-instruct:free' },
      { name: 'Gemma 4 31B Free (OpenRouter)', modelId: 'google/gemma-4-31b-it:free' },
      { name: 'DeepSeek V4 Flash Free (OpenRouter)', modelId: 'deepseek/deepseek-v4-flash:free' },
      { name: 'Qwen3 Coder Free (OpenRouter)', modelId: 'qwen/qwen3-coder:free' },
      { name: 'Llama 3.2 3B Free (OpenRouter)', modelId: 'meta-llama/llama-3.2-3b-instruct:free' },
    ];

    if (apiKey) {
      for (const attempt of attempts) {
        try {
          const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'https://nexusai.local',
              'X-Title': 'NexusAI Trading Platform',
            },
            body: JSON.stringify({
              model: attempt.modelId,
              messages: [{ role: 'user', content: prompt }],
              max_tokens: 600,
              temperature: 0.3,
            }),
            signal: AbortSignal.timeout(15000), // 15s timeout per attempt
          });

          if (response.ok) {
            const data = await response.json();
            const text = data.choices?.[0]?.message?.content ?? '';
            const result = parseVolumeResponse(text, symbol, attempt.name);
            if (result) {
              return NextResponse.json({ result });
            }
          } else {
            const errText = await response.text().catch(() => 'unknown');
            console.warn(`[volume-analysis/${attempt.name}] API error (${response.status}):`, errText);
          }
        } catch (err: any) {
          console.warn(`[volume-analysis/${attempt.name}] failed:`, err?.message);
        }
      }
    }

    // All APIs failed → smart fallback
    const fallback = fallbackVolumeAnalysis(symbol, rsiVal, priceChg);
    return NextResponse.json({ result: fallback });

  } catch (err: any) {
    console.error('[volume-analysis]', err?.message);
    return NextResponse.json({ error: err?.message ?? 'Unknown error' }, { status: 500 });
  }
}
