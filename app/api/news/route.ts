import { NextRequest, NextResponse } from 'next/server';

// Graceful fallback news pool in case of external API issues
const FALLBACK_POOL: Array<{ id: number; symbol: string; source: string; headline: string; category: string; sentiment: 'Bullish' | 'Bearish' | 'Neutral'; time: string; link: string }> = [
  { id: 991, symbol: 'SUZLON', source: 'Economic Times', headline: 'Suzlon Energy secures new wind energy order; management targets 25% annual revenue boost', category: 'Earnings', sentiment: 'Bullish', time: '1h ago', link: '#' },
  { id: 992, symbol: 'IREDA', source: 'Financial Express', headline: 'IREDA reports strong Q4 metrics with green loan portfolio exceeding milestone metrics', category: 'Earnings', sentiment: 'Bullish', time: '2h ago', link: '#' },
  { id: 993, symbol: 'ZOMATO', source: 'Business Today', headline: 'Zomato Blinkit vertical reports robust delivery growth as quick commerce volumes double', category: 'Corporate', sentiment: 'Bullish', time: '3h ago', link: '#' },
  { id: 994, symbol: 'YESBANK', source: 'Mint', headline: 'Yes Bank asset quality stabilizes as retail loan book records steady expansion', category: 'Market Action', sentiment: 'Neutral', time: '4h ago', link: '#' },
  { id: 995, symbol: 'BTC', source: 'CoinDesk', headline: 'Bitcoin holds key support level as institutional spot inflows maintain active momentum', category: 'Crypto News', sentiment: 'Bullish', time: '30m ago', link: '#' },
  { id: 996, symbol: 'ETH', source: 'Cointelegraph', headline: 'Ethereum network transaction fees decline while smart contract activity hits 6-month high', category: 'DeFi', sentiment: 'Bullish', time: '1h ago', link: '#' },
  { id: 997, symbol: 'SOL', source: 'Blockworks', headline: 'Solana decentralized exchanges see surge in active wallets; developer count scales', category: 'DeFi', sentiment: 'Bullish', time: '2h ago', link: '#' },
];

function analyzeSentiment(title: string): 'Bullish' | 'Bearish' | 'Neutral' {
  const t = title.toLowerCase();
  const bullishWords = ['bull', 'buy', 'surge', 'jump', 'gain', 'profit', 'rise', 'upside', 'target', 'growth', 'record', 'bags', 'wins', 'outperform', 'highest', 'positive', 'breakout'];
  const bearishWords = ['bear', 'sell', 'fall', 'drop', 'loss', 'down', 'slump', 'plunge', 'warn', 'underperform', 'investigate', 'probe', 'cut', 'drop', 'negative', 'decline'];

  let bullishHits = 0;
  let bearishHits = 0;

  bullishWords.forEach(w => { if (t.includes(w)) bullishHits++; });
  bearishWords.forEach(w => { if (t.includes(w)) bearishHits++; });

  if (bullishHits > bearishHits) return 'Bullish';
  if (bearishHits > bullishHits) return 'Bearish';
  return 'Neutral';
}

function getCategory(title: string, symbol: string): string {
  const t = title.toLowerCase();
  const isCrypto = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'SHIB', 'AVAX', 'LINK', 'DOT', 'NEAR', 'BNB'].some(c => symbol.includes(c));

  if (isCrypto) {
    if (t.includes('regulation') || t.includes('sec') || t.includes('etf') || t.includes('legal')) return 'Regulation';
    if (t.includes('hack') || t.includes('exploit') || t.includes('scam') || t.includes('security')) return 'Security';
    if (t.includes('defi') || t.includes('dex') || t.includes('yield') || t.includes('staking')) return 'DeFi';
    if (t.includes('meme') || t.includes('pepe') || t.includes('doge') || t.includes('shib')) return 'Meme';
    return 'Crypto News';
  } else {
    if (t.includes('order') || t.includes('contract') || t.includes('deal') || t.includes('win')) return 'Contracts';
    if (t.includes('result') || t.includes('q4') || t.includes('q3') || t.includes('earnings') || t.includes('profit') || t.includes('loss')) return 'Earnings';
    if (t.includes('broker') || t.includes('target') || t.includes('recommend') || t.includes('guidance')) return 'Analyst View';
    if (t.includes('stock') || t.includes('shares') || t.includes('price') || t.includes('rally') || t.includes('fall')) return 'Market Action';
    return 'Corporate';
  }
}

function parseRelativeTime(dateStr: string): string {
  try {
    const pub = new Date(dateStr);
    const diffMs = Date.now() - pub.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${Math.max(1, diffMins)}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  } catch {
    return 'Recently';
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const symbol = searchParams.get('symbol')?.toUpperCase() ?? '';

    if (!symbol) {
      return NextResponse.json({ news: FALLBACK_POOL.slice(0, 5) });
    }

    // Determine optimized query term for search
    const isCrypto = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'SHIB', 'AVAX', 'LINK', 'DOT', 'NEAR', 'BNB', 'USDT'].some(c => symbol.includes(c));
    const searchQuery = isCrypto ? `${symbol} crypto` : `${symbol} stock price`;

    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(searchQuery)}&hl=en-IN&gl=IN&ceid=IN:en`;
    
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      next: { revalidate: 30 } // Cache results for 30 seconds
    });

    if (!res.ok) {
      throw new Error(`Google News RSS returned status ${res.status}`);
    }

    const xml = await res.text();
    const items = [];
    const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/g) || [];

    for (let i = 0; i < itemMatches.length && items.length < 8; i++) {
      const itemXml = itemMatches[i];
      const titleMatch = itemXml.match(/<title>([\s\S]*?)<\/title>/);
      const linkMatch = itemXml.match(/<link>([\s\S]*?)<\/link>/);
      const pubDateMatch = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      const sourceMatch = itemXml.match(/<source[^>]*>([\s\S]*?)<\/source>/);

      let headline = titleMatch ? titleMatch[1] : '';
      const link = linkMatch ? linkMatch[1] : '#';
      const pubDate = pubDateMatch ? pubDateMatch[1] : '';
      const source = sourceMatch ? sourceMatch[1] : 'Financial News';

      if (!headline) continue;

      // Clean HTML entities and title/source markers
      headline = headline
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");

      if (headline.includes(' - ')) {
        const parts = headline.split(' - ');
        headline = parts.slice(0, parts.length - 1).join(' - ');
      }

      const sentiment = analyzeSentiment(headline);
      const category = getCategory(headline, symbol);
      const time = parseRelativeTime(pubDate);

      items.push({
        id: 1000 + i,
        symbol,
        source,
        headline,
        category,
        sentiment,
        time,
        link
      });
    }

    if (items.length === 0) {
      // Fallback if no specific search results parsed
      const filteredFallback = FALLBACK_POOL.filter(n => n.symbol === symbol || symbol.includes(n.symbol));
      return NextResponse.json({ news: filteredFallback.length > 0 ? filteredFallback : FALLBACK_POOL.slice(0, 5) });
    }

    return NextResponse.json({ news: items });
  } catch (error: any) {
    console.error('[news-api] Error:', error.message);
    return NextResponse.json({ news: FALLBACK_POOL.slice(0, 5) });
  }
}
