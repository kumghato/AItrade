import type { AnalysisSignal } from './constants';

export interface ChartCandle {
  time: string;
  open: number;
  close: number;
  high: number;
  low: number;
  volume: number;
  ema9: number;
  ema21: number;
  isPrediction?: boolean;
}

type Timeframe = '15m' | '30m' | '1hr' | '4hr';

const TF_STEPS: Record<Timeframe, number> = {
  '15m': 8,
  '30m': 6,
  '1hr': 5,
  '4hr': 4,
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Build forward-looking candles from agent entry / target / stop levels. */
export function buildPredictionCandles(
  historical: ChartCandle[],
  signal: AnalysisSignal | null | undefined,
  timeframe: Timeframe
): ChartCandle[] {
  if (!signal || historical.length === 0) return [];

  const last = historical[historical.length - 1];
  const steps = TF_STEPS[timeframe];
  const mtfSig = signal.multiTimeframe[timeframe]?.signal;
  const isBullish = mtfSig === 'BULLISH' || (mtfSig === 'NEUTRAL' && signal.action === 'BUY');
  const isBearish = mtfSig === 'BEARISH' || (mtfSig === 'NEUTRAL' && signal.action === 'SELL');

  if (!isBullish && !isBearish) return [];

  const start = last.close;
  const entry = signal.entryPoint;
  const target = signal.targetPrice;
  const stop = signal.stopLoss;

  // Path: current → entry (early bars) → target (later bars), bounded by support/resistance
  const path: number[] = [];
  const entryBars = Math.max(1, Math.floor(steps * 0.35));
  const targetBars = steps - entryBars;

  for (let i = 1; i <= entryBars; i++) {
    path.push(lerp(start, entry, i / entryBars));
  }
  for (let i = 1; i <= targetBars; i++) {
    path.push(lerp(entry, target, i / targetBars));
  }

  const volBase = last.volume || 100000;
  let ema9 = last.ema9;
  let ema21 = last.ema21;
  const k9 = 2 / 10;
  const k21 = 2 / 22;

  const predicted: ChartCandle[] = path.map((close, i) => {
    const prevClose = i === 0 ? start : path[i - 1];
    const open = prevClose;
    const wick = Math.abs(close - open) * 0.35 + Math.abs(target - entry) * 0.02;
    const high = Math.max(open, close) + wick;
    const low = Math.min(open, close) - wick;
    ema9 = close * k9 + ema9 * (1 - k9);
    ema21 = close * k21 + ema21 * (1 - k21);

    const clampedLow = Math.max(low, Math.min(stop, signal.keyLevels.support) * 0.995);
    const clampedHigh = Math.min(high, Math.max(target, signal.keyLevels.resistance) * 1.005);

    return {
      time: `pred-${i}`,
      open: parseFloat(open.toFixed(4)),
      close: parseFloat(close.toFixed(4)),
      high: parseFloat(clampedHigh.toFixed(4)),
      low: parseFloat(clampedLow.toFixed(4)),
      volume: Math.floor(volBase * (0.7 + Math.random() * 0.5)),
      ema9: parseFloat(ema9.toFixed(4)),
      ema21: parseFloat(ema21.toFixed(4)),
      isPrediction: true,
    };
  });

  return predicted;
}

export function pickPredictionSignal(
  kronos: AnalysisSignal | null | undefined,
  gemini: AnalysisSignal | null | undefined
): AnalysisSignal | null {
  if (kronos && kronos.action !== 'HOLD') return kronos;
  if (gemini && gemini.action !== 'HOLD') return gemini;
  return kronos ?? gemini ?? null;
}
