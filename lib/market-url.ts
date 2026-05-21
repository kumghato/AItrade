import type { AssetInfo, MarketType } from './constants';
import { BINANCE_CRYPTOS, GROWW_STOCKS } from './constants';

export function getQuerySymbol(asset: Pick<AssetInfo, 'symbol' | 'marketType' | 'yahooSymbol' | 'binanceSymbol'>): string {
  if (asset.marketType === 'STOCKS') {
    return asset.yahooSymbol || `${asset.symbol}.NS`;
  }
  return asset.binanceSymbol || `${asset.symbol}USDT`;
}

export function findAsset(symbol: string): AssetInfo | undefined {
  return GROWW_STOCKS.find(a => a.symbol === symbol) ?? BINANCE_CRYPTOS.find(a => a.symbol === symbol);
}

export function buildLivePriceUrl(querySymbol: string, market: MarketType): string {
  return `/api/live-price?symbol=${encodeURIComponent(querySymbol)}&market=${encodeURIComponent(market)}`;
}

export function buildMarketCandlesUrl(params: {
  symbol: string;
  market: MarketType;
  interval: string;
  yahooSymbol?: string;
  binanceSymbol?: string;
}): string {
  const q = new URLSearchParams({
    symbol: params.symbol,
    market: params.market,
    interval: params.interval,
    yahooSymbol: params.yahooSymbol || `${params.symbol}.NS`,
    binanceSymbol: params.binanceSymbol || `${params.symbol}USDT`,
  });
  return `/api/market-candles?${q.toString()}`;
}
