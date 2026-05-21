import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const symbol = searchParams.get('symbol');
    const market = searchParams.get('market') as 'STOCKS' | 'CRYPTO';
    const interval = searchParams.get('interval') || '15m';
    const yahooSymbol = searchParams.get('yahooSymbol') || `${symbol}.NS`;
    const binanceSymbol = searchParams.get('binanceSymbol') || `${symbol}USDT`;

    if (!symbol || !market) {
      return NextResponse.json(
        { error: 'symbol and market are required' },
        { status: 400 }
      );
    }

    if (market === 'STOCKS') {
      // Map timeframe intervals to Yahoo Finance compatibility
      let yahooInterval = '15m';
      let range = '5d';
      
      if (interval === '30m') {
        yahooInterval = '30m';
        range = '5d';
      } else if (interval === '1hr') {
        yahooInterval = '1h';
        range = '15d';
      } else if (interval === '4hr') {
        yahooInterval = '1h'; // Downsample 1h to simulate 4h or just return 1h
        range = '30d';
      }

      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=${yahooInterval}&range=${range}`;
      
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        next: { revalidate: 15 } // cache for 15 seconds
      });

      if (!res.ok) {
        throw new Error(`Yahoo Finance returned status ${res.status}`);
      }

      const data = await res.json();
      const result = data?.chart?.result?.[0];

      if (!result || !result.timestamp) {
        return NextResponse.json({ error: 'Candle data not found' }, { status: 404 });
      }

      const timestamps = result.timestamp;
      const quote = result.indicators?.quote?.[0] || {};
      
      const opens = quote.open || [];
      const highs = quote.high || [];
      const lows = quote.low || [];
      const closes = quote.close || [];

      // Map to Candle objects, filtering out null/empty values
      const candles = timestamps.map((ts: number, i: number) => {
        const o = parseFloat(opens[i]);
        const h = parseFloat(highs[i]);
        const l = parseFloat(lows[i]);
        const c = parseFloat(closes[i]);
        
        if (isNaN(o) || isNaN(h) || isNaN(l) || isNaN(c)) return null;

        const date = new Date(ts * 1000);
        const time = date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

        return { time, open: o, high: h, low: l, close: c };
      }).filter(Boolean);

      // Return last 30 candles
      return NextResponse.json(candles.slice(-30));
    } else {
      let binanceInterval = '15m';
      if (interval === '30m') binanceInterval = '30m';
      else if (interval === '1hr') binanceInterval = '1h';
      else if (interval === '4hr') binanceInterval = '4h';

      // Query Binance KLines API
      const url = `https://api.binance.com/api/v3/klines?symbol=${binanceSymbol}&interval=${binanceInterval}&limit=30`;
      const res = await fetch(url, {
        next: { revalidate: 10 }
      });

      if (!res.ok) {
        throw new Error(`Binance returned status ${res.status}`);
      }

      const data = await res.json();
      
      const candles = data.map((item: any) => {
        const date = new Date(item[0]);
        const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        
        return {
          time,
          open: parseFloat(item[1]),
          high: parseFloat(item[2]),
          low: parseFloat(item[3]),
          close: parseFloat(item[4])
        };
      });

      return NextResponse.json(candles);
    }
  } catch (error: any) {
    console.error('[market-candles-api] Error:', error.message);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
