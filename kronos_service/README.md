# Kronos AI Microservice

This directory contains the Python Flask microservice that powers the **Kronos** AI agent in NexusAI.

## What is Kronos?

[Kronos](https://github.com/shiyu-coder/Kronos) is a family of open-source **foundation models for financial K-line (candlestick) data**, developed by NeoQuasar. It is a decoder-only Transformer pre-trained on data from 45+ global exchanges, treating OHLCV sequences as a "language" to forecast future price candles autoregressively.

- 🏆 Accepted at **AAAI 2026**
- 📄 [arXiv Paper](https://arxiv.org/abs/2508.02739)
- 🤗 Model: [`NeoQuasar/Kronos-small`](https://huggingface.co/NeoQuasar/Kronos-small)

## Quick Start

### Prerequisites
- Python 3.10+
- ~2GB disk space (for model weights)
- Internet access (first run only, to download models from HuggingFace)

### Setup & Run

```powershell
# Step 1: Clone the Kronos model repository
git clone https://github.com/shiyu-coder/Kronos ..\kronos_repo

# Step 2: Install Python dependencies
pip install -r requirements.txt

# Step 3: Start the microservice
$env:PYTHONPATH = "..\kronos_repo"
python app.py
```

Or use the convenience script:
```powershell
python setup_and_run.py
```

The service will start on **http://localhost:5050**. On first run, it downloads `NeoQuasar/Kronos-small` (~700MB) from HuggingFace.

## API Endpoints

### `GET /health`
Returns `{"status": "ok", "model": "NeoQuasar/Kronos-small"}` when the service is running.

### `POST /predict`
Runs a Kronos K-line forecast.

**Request Body:**
```json
{
  "symbol":       "NIFTY50",
  "currentPrice": 24350.0,
  "lookback":     200,
  "pred_len":     24,
  "temperature":  1.0,
  "top_p":        0.9,
  "candles": [
    { "open": 24300, "high": 24400, "low": 24250, "close": 24350, "volume": 150000 }
  ]
}
```

**Response:**
```json
{
  "action":     "BUY",
  "confidence": 72,
  "entryPoint":  24280.50,
  "targetPrice": 24620.00,
  "stopLoss":    24100.00,
  "trendPct":    1.23,
  "forecastedCloses": [24380, 24410, 24450, ...],
  "multiTimeframe": {
    "15m": { "signal": "BULLISH", "note": "..." },
    "30m": { "signal": "BULLISH", "note": "..." },
    "1hr": { "signal": "BULLISH", "note": "..." },
    "4hr": { "signal": "NEUTRAL", "note": "..." }
  }
}
```

## Architecture

```
Next.js (port 3001)
    │
    ├── /api/agent-signal  ──► lib/agents.ts ──► gemini/chatgpt/claude/grok/deepseek
    │
    └── lib/agents.ts ──► kronosAnalysis() ──► http://localhost:5050/predict
                                                        │
                                               kronos_service/app.py
                                                        │
                                               NeoQuasar/Kronos-small (HuggingFace)
```

## Fallback Behavior

When the Kronos microservice is **offline**, the agent automatically uses a smart fallback that simulates Kronos-style analysis using the same technical indicators as the other agents. The Kronos card in the UI will show `(fallback)` in this case.

## GPU Support

To use GPU acceleration, change `DEVICE = "cpu"` to `DEVICE = "cuda:0"` in `app.py` (requires CUDA-enabled PyTorch).
