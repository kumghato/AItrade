import { NextRequest, NextResponse } from 'next/server';
import type { LivePriceData } from '@/lib/constants';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const symbol = searchParams.get('symbol');
    const market = searchParams.get('market') as 'STOCKS' | 'CRYPTO';

    if (!symbol || !market) {
      return NextResponse.json(
        { error: 'symbol and market parameter are required' },
        { status: 400 }
      );
    }

    if (market === 'STOCKS') {
      // Fetch from Yahoo Finance using the public v8/finance/chart endpoint
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=2d`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        next: { revalidate: 5 } // cache for 5 seconds max
      });

      if (!res.ok) {
        throw new Error(`Yahoo Finance API returned status ${res.status}`);
      }

      const data = await res.json();
      const result = data?.chart?.result?.[0];

      if (!result) {
        return NextResponse.json({ error: 'Stock quote not found' }, { status: 404 });
      }

      const meta = result.meta;
      const quote = result.indicators?.quote?.[0] || {};
      
      const price = parseFloat((meta.regularMarketPrice ?? meta.chartPreviousClose ?? 0).toFixed(2));
      const prevClose = parseFloat((meta.chartPreviousClose ?? price).toFixed(2));
      
      const change = parseFloat((price - prevClose).toFixed(2));
      const changePercent = prevClose !== 0 ? parseFloat(((change / prevClose) * 100).toFixed(2)) : 0;

      // Extract high/low/open/volume (last element represents current session)
      const opens = quote.open || [];
      const highs = quote.high || [];
      const lows = quote.low || [];
      const volumes = quote.volume || [];

      const open = parseFloat((opens[opens.length - 1] ?? meta.chartPreviousClose ?? price).toFixed(2));
      const high = parseFloat((highs[highs.length - 1] ?? meta.regularMarketDayHigh ?? price).toFixed(2));
      const low = parseFloat((lows[lows.length - 1] ?? meta.regularMarketDayLow ?? price).toFixed(2));
      const volume = parseInt(volumes[volumes.length - 1] ?? meta.regularMarketVolume ?? 0);

      const priceData: LivePriceData = {
        symbol: symbol.replace('.NS', ''),
        price,
        change,
        changePercent,
        high,
        low,
        open,
        volume,
        marketType: 'STOCKS',
        timestamp: Date.now(),
      };

      return NextResponse.json(priceData);
    } else {
      // Fetch from Binance
      const url = `https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`;
      const res = await fetch(url, {
        next: { revalidate: 5 } // cache for 5 seconds max
      });

      if (!res.ok) {
        throw new Error(`Binance API returned status ${res.status}`);
      }

      const data = await res.json();

      const priceData: LivePriceData = {
        symbol: symbol.replace('USDT', ''),
        price: parseFloat(parseFloat(data.lastPrice ?? '0').toFixed(4)),
        change: parseFloat(parseFloat(data.priceChange ?? '0').toFixed(4)),
        changePercent: parseFloat(parseFloat(data.priceChangePercent ?? '0').toFixed(2)),
        high: parseFloat(parseFloat(data.highPrice ?? '0').toFixed(4)),
        low: parseFloat(parseFloat(data.lowPrice ?? '0').toFixed(4)),
        open: parseFloat(parseFloat(data.openPrice ?? '0').toFixed(4)),
        volume: parseFloat(parseFloat(data.volume ?? '0').toFixed(2)),
        marketType: 'CRYPTO',
        timestamp: Date.now(),
      };

      return NextResponse.json(priceData);
    }
  } catch (error: any) {
    console.error('[live-price-api] Error:', error.message);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
