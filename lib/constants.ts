// Shared constants - safe to import in both client and server
// NO Node.js-only imports here

export type MarketType = 'STOCKS' | 'CRYPTO';

export interface AssetInfo {
  symbol: string;
  label: string;
  sector: string;
  marketType: MarketType;
  yahooSymbol?: string;   // e.g. "RELIANCE.NS"
  binanceSymbol?: string; // e.g. "BTCUSDT"
  tvSymbol?: string;      // legacy TradingView symbol
}

// ── Groww-listed Indian Stocks (NSE) ─────────────────────────────────────────
export const GROWW_STOCKS: AssetInfo[] = [
  // Large Cap - Index & Blue Chips
  { symbol: 'RELIANCE', label: 'Reliance Industries', sector: 'Energy', marketType: 'STOCKS', yahooSymbol: 'RELIANCE.NS' },
  { symbol: 'TCS', label: 'Tata Consultancy', sector: 'IT', marketType: 'STOCKS', yahooSymbol: 'TCS.NS' },
  { symbol: 'HDFCBANK', label: 'HDFC Bank', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'HDFCBANK.NS' },
  { symbol: 'INFY', label: 'Infosys', sector: 'IT', marketType: 'STOCKS', yahooSymbol: 'INFY.NS' },
  { symbol: 'ICICIBANK', label: 'ICICI Bank', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'ICICIBANK.NS' },
  { symbol: 'HINDUNILVR', label: 'Hindustan Unilever', sector: 'FMCG', marketType: 'STOCKS', yahooSymbol: 'HINDUNILVR.NS' },
  { symbol: 'ITC', label: 'ITC Ltd', sector: 'FMCG', marketType: 'STOCKS', yahooSymbol: 'ITC.NS' },
  { symbol: 'SBIN', label: 'State Bank of India', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'SBIN.NS' },
  { symbol: 'BHARTIARTL', label: 'Bharti Airtel', sector: 'Telecom', marketType: 'STOCKS', yahooSymbol: 'BHARTIARTL.NS' },
  { symbol: 'KOTAKBANK', label: 'Kotak Mahindra Bank', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'KOTAKBANK.NS' },
  { symbol: 'LT', label: 'Larsen & Toubro', sector: 'Infra', marketType: 'STOCKS', yahooSymbol: 'LT.NS' },
  { symbol: 'AXISBANK', label: 'Axis Bank', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'AXISBANK.NS' },
  { symbol: 'WIPRO', label: 'Wipro', sector: 'IT', marketType: 'STOCKS', yahooSymbol: 'WIPRO.NS' },
  { symbol: 'HCLTECH', label: 'HCL Technologies', sector: 'IT', marketType: 'STOCKS', yahooSymbol: 'HCLTECH.NS' },
  { symbol: 'SUNPHARMA', label: 'Sun Pharma', sector: 'Pharma', marketType: 'STOCKS', yahooSymbol: 'SUNPHARMA.NS' },
  { symbol: 'TATAMOTORS', label: 'Tata Motors', sector: 'Auto', marketType: 'STOCKS', yahooSymbol: 'TATAMOTORS.NS' },
  { symbol: 'MARUTI', label: 'Maruti Suzuki', sector: 'Auto', marketType: 'STOCKS', yahooSymbol: 'MARUTI.NS' },
  { symbol: 'BAJFINANCE', label: 'Bajaj Finance', sector: 'Finance', marketType: 'STOCKS', yahooSymbol: 'BAJFINANCE.NS' },
  { symbol: 'TITAN', label: 'Titan Company', sector: 'Consumer', marketType: 'STOCKS', yahooSymbol: 'TITAN.NS' },
  { symbol: 'ASIANPAINT', label: 'Asian Paints', sector: 'Consumer', marketType: 'STOCKS', yahooSymbol: 'ASIANPAINT.NS' },
  { symbol: 'ULTRACEMCO', label: 'UltraTech Cement', sector: 'Cement', marketType: 'STOCKS', yahooSymbol: 'ULTRACEMCO.NS' },
  { symbol: 'NTPC', label: 'NTPC Ltd', sector: 'Power', marketType: 'STOCKS', yahooSymbol: 'NTPC.NS' },
  { symbol: 'POWERGRID', label: 'Power Grid Corp', sector: 'Power', marketType: 'STOCKS', yahooSymbol: 'POWERGRID.NS' },
  { symbol: 'TATASTEEL', label: 'Tata Steel', sector: 'Metals', marketType: 'STOCKS', yahooSymbol: 'TATASTEEL.NS' },
  { symbol: 'ONGC', label: 'ONGC', sector: 'Energy', marketType: 'STOCKS', yahooSymbol: 'ONGC.NS' },
  { symbol: 'COALINDIA', label: 'Coal India', sector: 'Mining', marketType: 'STOCKS', yahooSymbol: 'COALINDIA.NS' },
  { symbol: 'ADANIENT', label: 'Adani Enterprises', sector: 'Conglomerate', marketType: 'STOCKS', yahooSymbol: 'ADANIENT.NS' },
  { symbol: 'ADANIPORTS', label: 'Adani Ports', sector: 'Infra', marketType: 'STOCKS', yahooSymbol: 'ADANIPORTS.NS' },
  { symbol: 'JSWSTEEL', label: 'JSW Steel', sector: 'Metals', marketType: 'STOCKS', yahooSymbol: 'JSWSTEEL.NS' },
  { symbol: 'TECHM', label: 'Tech Mahindra', sector: 'IT', marketType: 'STOCKS', yahooSymbol: 'TECHM.NS' },
  { symbol: 'DRREDDY', label: "Dr. Reddy's Labs", sector: 'Pharma', marketType: 'STOCKS', yahooSymbol: 'DRREDDY.NS' },
  { symbol: 'CIPLA', label: 'Cipla', sector: 'Pharma', marketType: 'STOCKS', yahooSymbol: 'CIPLA.NS' },
  { symbol: 'DIVISLAB', label: "Divi's Laboratories", sector: 'Pharma', marketType: 'STOCKS', yahooSymbol: 'DIVISLAB.NS' },
  { symbol: 'EICHERMOT', label: 'Eicher Motors', sector: 'Auto', marketType: 'STOCKS', yahooSymbol: 'EICHERMOT.NS' },
  { symbol: 'M_M', label: 'Mahindra & Mahindra', sector: 'Auto', marketType: 'STOCKS', yahooSymbol: 'M&M.NS' },
  { symbol: 'BAJAJFINSV', label: 'Bajaj Finserv', sector: 'Finance', marketType: 'STOCKS', yahooSymbol: 'BAJAJFINSV.NS' },
  { symbol: 'NESTLEIND', label: 'Nestle India', sector: 'FMCG', marketType: 'STOCKS', yahooSymbol: 'NESTLEIND.NS' },
  { symbol: 'BRITANNIA', label: 'Britannia', sector: 'FMCG', marketType: 'STOCKS', yahooSymbol: 'BRITANNIA.NS' },
  { symbol: 'GRASIM', label: 'Grasim Industries', sector: 'Cement', marketType: 'STOCKS', yahooSymbol: 'GRASIM.NS' },
  { symbol: 'INDUSINDBK', label: 'IndusInd Bank', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'INDUSINDBK.NS' },
  // Mid & Small Cap - Popular on Groww
  { symbol: 'SUZLON', label: 'Suzlon Energy', sector: 'Energy', marketType: 'STOCKS', yahooSymbol: 'SUZLON.NS' },
  { symbol: 'IREDA', label: 'IREDA', sector: 'Finance', marketType: 'STOCKS', yahooSymbol: 'IREDA.NS' },
  { symbol: 'RVNL', label: 'RVNL', sector: 'Infra', marketType: 'STOCKS', yahooSymbol: 'RVNL.NS' },
  { symbol: 'IRFC', label: 'IRFC', sector: 'Finance', marketType: 'STOCKS', yahooSymbol: 'IRFC.NS' },
  { symbol: 'NBCC', label: 'NBCC', sector: 'Infra', marketType: 'STOCKS', yahooSymbol: 'NBCC.NS' },
  { symbol: 'HUDCO', label: 'HUDCO', sector: 'Finance', marketType: 'STOCKS', yahooSymbol: 'HUDCO.NS' },
  { symbol: 'NHPC', label: 'NHPC', sector: 'Power', marketType: 'STOCKS', yahooSymbol: 'NHPC.NS' },
  { symbol: 'SJVN', label: 'SJVN', sector: 'Power', marketType: 'STOCKS', yahooSymbol: 'SJVN.NS' },
  { symbol: 'RPOWER', label: 'Reliance Power', sector: 'Power', marketType: 'STOCKS', yahooSymbol: 'RPOWER.NS' },
  { symbol: 'ZOMATO', label: 'Zomato', sector: 'Consumer', marketType: 'STOCKS', yahooSymbol: 'ZOMATO.NS' },
  { symbol: 'NYKAA', label: 'Nykaa', sector: 'Consumer', marketType: 'STOCKS', yahooSymbol: 'NYKAA.NS' },
  { symbol: 'PAYTM', label: 'Paytm', sector: 'Fintech', marketType: 'STOCKS', yahooSymbol: 'PAYTM.NS' },
  { symbol: 'POLICYBZR', label: 'PolicyBazaar', sector: 'Fintech', marketType: 'STOCKS', yahooSymbol: 'POLICYBZR.NS' },
  { symbol: 'YESBANK', label: 'Yes Bank', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'YESBANK.NS' },
  { symbol: 'HFCL', label: 'HFCL', sector: 'Telecom', marketType: 'STOCKS', yahooSymbol: 'HFCL.NS' },
  { symbol: 'IRCON', label: 'IRCON', sector: 'Infra', marketType: 'STOCKS', yahooSymbol: 'IRCON.NS' },
  { symbol: 'GRANULES', label: 'Granules India', sector: 'Pharma', marketType: 'STOCKS', yahooSymbol: 'GRANULES.NS' },
  { symbol: 'MASTEK', label: 'Mastek', sector: 'IT', marketType: 'STOCKS', yahooSymbol: 'MASTEK.NS' },
  { symbol: 'RATEGAIN', label: 'RateGain', sector: 'IT', marketType: 'STOCKS', yahooSymbol: 'RATEGAIN.NS' },
  { symbol: 'TATAPOWER', label: 'Tata Power', sector: 'Power', marketType: 'STOCKS', yahooSymbol: 'TATAPOWER.NS' },
  { symbol: 'ADANIGREEN', label: 'Adani Green Energy', sector: 'Energy', marketType: 'STOCKS', yahooSymbol: 'ADANIGREEN.NS' },
  { symbol: 'VEDL', label: 'Vedanta', sector: 'Metals', marketType: 'STOCKS', yahooSymbol: 'VEDL.NS' },
  { symbol: 'TRENT', label: 'Trent', sector: 'Consumer', marketType: 'STOCKS', yahooSymbol: 'TRENT.NS' },
  { symbol: 'JIOFIN', label: 'Jio Financial', sector: 'Finance', marketType: 'STOCKS', yahooSymbol: 'JIOFIN.NS' },
  { symbol: 'HAL', label: 'Hindustan Aeronautics', sector: 'Defence', marketType: 'STOCKS', yahooSymbol: 'HAL.NS' },
  { symbol: 'BEL', label: 'Bharat Electronics', sector: 'Defence', marketType: 'STOCKS', yahooSymbol: 'BEL.NS' },
  { symbol: 'BHEL', label: 'BHEL', sector: 'Power', marketType: 'STOCKS', yahooSymbol: 'BHEL.NS' },
  { symbol: 'PNB', label: 'Punjab National Bank', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'PNB.NS' },
  { symbol: 'CANBK', label: 'Canara Bank', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'CANBK.NS' },
  { symbol: 'BANKBARODA', label: 'Bank of Baroda', sector: 'Banking', marketType: 'STOCKS', yahooSymbol: 'BANKBARODA.NS' },
  { symbol: 'IOC', label: 'Indian Oil Corp', sector: 'Energy', marketType: 'STOCKS', yahooSymbol: 'IOC.NS' },
  { symbol: 'BPCL', label: 'BPCL', sector: 'Energy', marketType: 'STOCKS', yahooSymbol: 'BPCL.NS' },
  { symbol: 'HINDPETRO', label: 'Hindustan Petroleum', sector: 'Energy', marketType: 'STOCKS', yahooSymbol: 'HINDPETRO.NS' },
  { symbol: 'SAIL', label: 'SAIL', sector: 'Metals', marketType: 'STOCKS', yahooSymbol: 'SAIL.NS' },
  { symbol: 'HINDALCO', label: 'Hindalco', sector: 'Metals', marketType: 'STOCKS', yahooSymbol: 'HINDALCO.NS' },
  { symbol: 'IDEA', label: 'Vodafone Idea', sector: 'Telecom', marketType: 'STOCKS', yahooSymbol: 'IDEA.NS' },
  { symbol: 'DELHIVERY', label: 'Delhivery', sector: 'Logistics', marketType: 'STOCKS', yahooSymbol: 'DELHIVERY.NS' },
  { symbol: 'NAUKRI', label: 'Info Edge (Naukri)', sector: 'IT', marketType: 'STOCKS', yahooSymbol: 'NAUKRI.NS' },
  { symbol: 'DIXON', label: 'Dixon Technologies', sector: 'Electronics', marketType: 'STOCKS', yahooSymbol: 'DIXON.NS' },
  { symbol: 'RECLTD', label: 'REC Ltd', sector: 'Finance', marketType: 'STOCKS', yahooSymbol: 'RECLTD.NS' },
  { symbol: 'PFC', label: 'Power Finance Corp', sector: 'Finance', marketType: 'STOCKS', yahooSymbol: 'PFC.NS' },
  // Mutual Funds & ETFs
  { symbol: 'TATSLV', label: 'Tata Silver ETF', sector: 'Precious Metals', marketType: 'STOCKS', yahooSymbol: 'TATSILV.NS' },
  { symbol: 'TATAGOLD', label: 'Tata Gold ETF', sector: 'Precious Metals', marketType: 'STOCKS', yahooSymbol: 'TATAGOLD.NS' },
  { symbol: 'NIFTYBEES', label: 'Nippon Nifty 50 ETF', sector: 'Index Fund', marketType: 'STOCKS', yahooSymbol: 'NIFTYBEES.NS' },
  { symbol: 'GOLDBEES', label: 'Nippon Gold ETF', sector: 'Precious Metals', marketType: 'STOCKS', yahooSymbol: 'GOLDBEES.NS' },
  { symbol: 'MON100', label: 'Motilal Nasdaq 100 ETF', sector: 'Index Fund', marketType: 'STOCKS', yahooSymbol: 'MON100.NS' },
];

// ── Binance-listed Cryptocurrencies ──────────────────────────────────────────
export const BINANCE_CRYPTOS: AssetInfo[] = [
  // Layer 1
  { symbol: 'BTC', label: 'Bitcoin', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'BTCUSDT' },
  { symbol: 'ETH', label: 'Ethereum', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'ETHUSDT' },
  { symbol: 'SOL', label: 'Solana', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'SOLUSDT' },
  { symbol: 'BNB', label: 'BNB', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'BNBUSDT' },
  { symbol: 'ADA', label: 'Cardano', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'ADAUSDT' },
  { symbol: 'AVAX', label: 'Avalanche', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'AVAXUSDT' },
  { symbol: 'DOT', label: 'Polkadot', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'DOTUSDT' },
  { symbol: 'NEAR', label: 'NEAR Protocol', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'NEARUSDT' },
  { symbol: 'SUI', label: 'Sui', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'SUIUSDT' },
  { symbol: 'APT', label: 'Aptos', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'APTUSDT' },
  { symbol: 'ATOM', label: 'Cosmos', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'ATOMUSDT' },
  { symbol: 'FTM', label: 'Fantom', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'FTMUSDT' },
  { symbol: 'ICP', label: 'Internet Computer', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'ICPUSDT' },
  { symbol: 'SEI', label: 'Sei', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'SEIUSDT' },
  { symbol: 'TIA', label: 'Celestia', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'TIAUSDT' },
  // Layer 2 & Scaling
  { symbol: 'MATIC', label: 'Polygon', sector: 'Layer 2', marketType: 'CRYPTO', binanceSymbol: 'MATICUSDT' },
  { symbol: 'OP', label: 'Optimism', sector: 'Layer 2', marketType: 'CRYPTO', binanceSymbol: 'OPUSDT' },
  { symbol: 'ARB', label: 'Arbitrum', sector: 'Layer 2', marketType: 'CRYPTO', binanceSymbol: 'ARBUSDT' },
  { symbol: 'IMX', label: 'Immutable X', sector: 'Layer 2', marketType: 'CRYPTO', binanceSymbol: 'IMXUSDT' },
  // DeFi
  { symbol: 'LINK', label: 'Chainlink', sector: 'DeFi', marketType: 'CRYPTO', binanceSymbol: 'LINKUSDT' },
  { symbol: 'UNI', label: 'Uniswap', sector: 'DeFi', marketType: 'CRYPTO', binanceSymbol: 'UNIUSDT' },
  { symbol: 'AAVE', label: 'Aave', sector: 'DeFi', marketType: 'CRYPTO', binanceSymbol: 'AAVEUSDT' },
  { symbol: 'MKR', label: 'Maker', sector: 'DeFi', marketType: 'CRYPTO', binanceSymbol: 'MKRUSDT' },
  { symbol: 'CRV', label: 'Curve DAO', sector: 'DeFi', marketType: 'CRYPTO', binanceSymbol: 'CRVUSDT' },
  { symbol: 'SNX', label: 'Synthetix', sector: 'DeFi', marketType: 'CRYPTO', binanceSymbol: 'SNXUSDT' },
  { symbol: 'PENDLE', label: 'Pendle', sector: 'DeFi', marketType: 'CRYPTO', binanceSymbol: 'PENDLEUSDT' },
  { symbol: 'JUPITER', label: 'Jupiter', sector: 'DeFi', marketType: 'CRYPTO', binanceSymbol: 'JUPUSDT' },
  // Meme
  { symbol: 'DOGE', label: 'Dogecoin', sector: 'Meme', marketType: 'CRYPTO', binanceSymbol: 'DOGEUSDT' },
  { symbol: 'SHIB', label: 'Shiba Inu', sector: 'Meme', marketType: 'CRYPTO', binanceSymbol: 'SHIBUSDT' },
  { symbol: 'PEPE', label: 'Pepe', sector: 'Meme', marketType: 'CRYPTO', binanceSymbol: 'PEPEUSDT' },
  { symbol: 'BONK', label: 'Bonk', sector: 'Meme', marketType: 'CRYPTO', binanceSymbol: 'BONKUSDT' },
  { symbol: 'FLOKI', label: 'Floki', sector: 'Meme', marketType: 'CRYPTO', binanceSymbol: 'FLOKIUSDT' },
  { symbol: 'WIF', label: 'dogwifhat', sector: 'Meme', marketType: 'CRYPTO', binanceSymbol: 'WIFUSDT' },
  // Gaming & Metaverse
  { symbol: 'AXS', label: 'Axie Infinity', sector: 'Gaming', marketType: 'CRYPTO', binanceSymbol: 'AXSUSDT' },
  { symbol: 'SAND', label: 'The Sandbox', sector: 'Gaming', marketType: 'CRYPTO', binanceSymbol: 'SANDUSDT' },
  { symbol: 'MANA', label: 'Decentraland', sector: 'Gaming', marketType: 'CRYPTO', binanceSymbol: 'MANAUSDT' },
  { symbol: 'GALA', label: 'Gala', sector: 'Gaming', marketType: 'CRYPTO', binanceSymbol: 'GALAUSDT' },
  // AI & Data
  { symbol: 'FET', label: 'Fetch.ai', sector: 'AI', marketType: 'CRYPTO', binanceSymbol: 'FETUSDT' },
  { symbol: 'RENDER', label: 'Render', sector: 'AI', marketType: 'CRYPTO', binanceSymbol: 'RENDERUSDT' },
  { symbol: 'GRT', label: 'The Graph', sector: 'AI', marketType: 'CRYPTO', binanceSymbol: 'GRTUSDT' },
  { symbol: 'THETA', label: 'Theta Network', sector: 'AI', marketType: 'CRYPTO', binanceSymbol: 'THETAUSDT' },
  // Payments & Utility
  { symbol: 'XRP', label: 'Ripple', sector: 'Payments', marketType: 'CRYPTO', binanceSymbol: 'XRPUSDT' },
  { symbol: 'XLM', label: 'Stellar', sector: 'Payments', marketType: 'CRYPTO', binanceSymbol: 'XLMUSDT' },
  { symbol: 'LTC', label: 'Litecoin', sector: 'Payments', marketType: 'CRYPTO', binanceSymbol: 'LTCUSDT' },
  { symbol: 'FIL', label: 'Filecoin', sector: 'Storage', marketType: 'CRYPTO', binanceSymbol: 'FILUSDT' },
  { symbol: 'ALGO', label: 'Algorand', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'ALGOUSDT' },
  { symbol: 'VET', label: 'VeChain', sector: 'Supply Chain', marketType: 'CRYPTO', binanceSymbol: 'VETUSDT' },
  { symbol: 'INJ', label: 'Injective', sector: 'DeFi', marketType: 'CRYPTO', binanceSymbol: 'INJUSDT' },
  { symbol: 'TRX', label: 'TRON', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'TRXUSDT' },
  { symbol: 'TON', label: 'Toncoin', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'TONUSDT' },
  { symbol: 'HBAR', label: 'Hedera', sector: 'Layer 1', marketType: 'CRYPTO', binanceSymbol: 'HBARUSDT' },
];

// Legacy compat
export const INDIAN_STOCKS = GROWW_STOCKS.map(s => ({
  symbol: s.symbol,
  tvSymbol: `NSE:${s.symbol}`,
  label: s.label,
  sector: s.sector,
}));

export const SMALL_MID_CAP_STOCKS = GROWW_STOCKS.map(s => s.symbol);

export const AGENT_DEFS = [
  // Direct API agents (own keys — not OpenRouter)
  { id: 'gemini-direct', name: 'Gemini 2.0 Flash', provider: 'Google DeepMind', envKey: 'GEMINI_API_KEY', color: 'sky' },
  // OpenRouter Agents
  { id: 'owl-alpha', name: 'Owl Alpha', provider: 'OpenRouter', envKey: 'OPENROUTER_API_KEY', color: 'emerald' },
  { id: 'nemotron-3', name: 'Nemotron 3 Super (free)', provider: 'OpenRouter · NVIDIA', envKey: 'OPENROUTER_API_KEY', color: 'orange' },
  { id: 'glm-5.1', name: 'GLM 5.1', provider: 'OpenRouter · Z.ai', envKey: 'OPENROUTER_API_KEY', color: 'yellow' },
  { id: 'gpt-oss-120b', name: 'gpt-oss-120b (free)', provider: 'OpenRouter · OpenAI', envKey: 'OPENROUTER_API_KEY', color: 'green' },
  { id: 'deepseek-v4', name: 'DeepSeek V4 Flash (free)', provider: 'OpenRouter · DeepSeek', envKey: 'OPENROUTER_API_KEY', color: 'purple' },
  { id: 'gemma-4', name: 'Gemma 4 31B (free)', provider: 'OpenRouter · Google', envKey: 'OPENROUTER_API_KEY', color: 'cyan' },
  // Kronos foundation model (unchanged)
  { id: 'kronos', name: 'Kronos-Small', provider: 'NeoQuasar', envKey: 'KRONOS_SERVICE_URL', color: 'teal' },
] as const;

export type AgentId = typeof AGENT_DEFS[number]['id'];
export type AgentType = AgentId;

export interface MultiTimeframeAnalysis {
  '15m': { signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL'; note: string };
  '30m': { signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL'; note: string };
  '1hr': { signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL'; note: string };
  '4hr': { signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL'; note: string };
}

export interface AnalysisSignal {
  agentId: string;
  symbol: string;
  marketType: 'STOCKS' | 'CRYPTO';
  action: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  targetPrice: number;
  stopLoss: number;
  entryPoint: number;
  currentPrice: number;
  reasoning: string;
  predictedEntryTime?: string; // Est. exact entry time (e.g. HH:MM)
  strategy: {
    trend: 'Bullish' | 'Bearish' | 'Neutral';
    momentum: string;
    volume: string;
    news: 'Positive' | 'Negative' | 'Neutral';
  };
  keyLevels: {
    support: number;
    resistance: number;
  };
  multiTimeframe: MultiTimeframeAnalysis;
  timeframe: string;
  timestamp: string;
}

// Backwards compat alias
export type TradeSignal = AnalysisSignal;

// Live price data shape (returned by /api/live-price)
export interface LivePriceData {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  open: number;
  volume: number;
  marketType: MarketType;
  timestamp: number;
}
