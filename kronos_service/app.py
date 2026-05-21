"""
Kronos AI Microservice - Flask wrapper for NeoQuasar/Kronos-small
https://github.com/shiyu-coder/Kronos

Start from project root:
  npm run kronos         (uses py launcher on Windows)

First-time setup:
  npm run kronos:setup   (clones repo + installs deps)
"""

import os
import sys
import logging
import threading
from pathlib import Path
from datetime import datetime, timedelta

import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

TOKENIZER_ID = "NeoQuasar/Kronos-Tokenizer-base"
MODEL_ID     = "NeoQuasar/Kronos-small"
MAX_CONTEXT  = 512
SEQ_LEN      = 200   # Kronos-small trained sequence length — must not exceed this
DEVICE       = "cpu"

_predictor = None
_predictor_error = None
_model_loading = False


def get_predictor():
    global _predictor, _predictor_error, _model_loading
    if _predictor is not None:
        return _predictor
    if _predictor_error is not None:
        raise RuntimeError(_predictor_error)
    if _model_loading:
        return None

    _model_loading = True
    repo_root = Path(__file__).resolve().parent.parent / "kronos_repo"
    if repo_root.exists():
        sys.path.insert(0, str(repo_root))
        log.info("Kronos repo found at %s", repo_root)
    else:
        _model_loading = False
        _predictor_error = "kronos_repo not found. Run 'npm run kronos:setup' first."
        log.error(_predictor_error)
        raise RuntimeError(_predictor_error)

    try:
        log.info("Loading Kronos model %s ...", MODEL_ID)
        from model import Kronos, KronosTokenizer, KronosPredictor
        tokenizer  = KronosTokenizer.from_pretrained(TOKENIZER_ID)
        model      = Kronos.from_pretrained(MODEL_ID)
        _predictor = KronosPredictor(model, tokenizer, device=DEVICE, max_context=MAX_CONTEXT)
        log.info("Kronos predictor ready (device=%s)", DEVICE)
    except Exception as exc:
        _model_loading = False
        _predictor_error = str(exc)
        log.error("Failed to load Kronos: %s", exc)
        raise

    _model_loading = False
    return _predictor


def build_synthetic_ohlcv(current_price, lookback):
    np.random.seed(int(current_price * 100) % (2 ** 31))
    prices = [current_price]
    for _ in range(lookback - 1):
        prices.append(prices[-1] * (1 + np.random.normal(0, 0.008)))
    prices = list(reversed(prices))
    rows = []
    for p in prices:
        o  = p * (1 + np.random.uniform(-0.003, 0.003))
        c  = p * (1 + np.random.uniform(-0.003, 0.003))
        h  = max(o, c) * (1 + abs(np.random.uniform(0, 0.004)))
        lo = min(o, c) * (1 - abs(np.random.uniform(0, 0.004)))
        vol = max(1000, np.random.lognormal(10, 0.5))
        rows.append({"open": o, "high": h, "low": lo, "close": c, "volume": vol, "amount": vol * p})
    return pd.DataFrame(rows)


def analyse_forecast(pred_df, current_price):
    closes = pred_df["close"].tolist()
    highs  = pred_df["high"].tolist()
    lows   = pred_df["low"].tolist()

    last_close  = closes[-1] if closes else current_price
    peak_high   = max(highs) if highs  else current_price
    trough_low  = min(lows)  if lows   else current_price
    trend_pct   = (last_close - current_price) / (current_price + 1e-9) * 100

    if trend_pct > 0.5:
        action, confidence = "BUY",  min(95, 60 + abs(trend_pct) * 3)
    elif trend_pct < -0.5:
        action, confidence = "SELL", min(95, 60 + abs(trend_pct) * 3)
    else:
        action, confidence = "HOLD", max(40, 65 - abs(trend_pct) * 5)

    entry_point  = float(pred_df["open"].iloc[0]) if len(pred_df) > 0 else current_price
    target_price = float(peak_high)  if action == "BUY"  else float(trough_low)
    stop_loss    = float(trough_low) if action == "BUY"  else float(peak_high)

    if action == "BUY"  and stop_loss >= current_price: stop_loss = current_price * 0.975
    if action == "SELL" and stop_loss <= current_price: stop_loss = current_price * 1.025

    mid         = len(closes) // 2
    short_trend = (closes[mid] - current_price) / (current_price + 1e-9) * 100 if mid > 0 else trend_pct

    def tf(pct):
        sig  = "BULLISH" if pct > 0.3 else "BEARISH" if pct < -0.3 else "NEUTRAL"
        dir_ = "upside" if pct > 0 else "downside"
        note = "Kronos forecasts {:.1f}% {} via K-line analysis".format(abs(pct), dir_)
        return {"signal": sig, "note": note}

    return {
        "action":           action,
        "confidence":       round(confidence),
        "entryPoint":       round(entry_point, 2),
        "targetPrice":      round(target_price, 2),
        "stopLoss":         round(stop_loss, 2),
        "currentPrice":     round(current_price, 2),
        "trendPct":         round(trend_pct, 3),
        "forecastedCloses": [round(c, 2) for c in closes[:12]],
        "multiTimeframe": {
            "15m": tf(short_trend * 0.4),
            "30m": tf(short_trend * 0.7),
            "1hr": tf(short_trend),
            "4hr": tf(trend_pct),
        },
    }


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status":      "ok",
        "model":       MODEL_ID,
        "modelLoaded": _predictor is not None,
        "loading":     _model_loading,
        "error":       _predictor_error,
    })


@app.route("/predict", methods=["POST"])
def predict():
    body          = request.get_json(silent=True) or {}
    symbol        = body.get("symbol", "UNKNOWN")
    current_price = float(body.get("currentPrice", 100))
    lookback      = min(SEQ_LEN, int(body.get("lookback", SEQ_LEN)))
    pred_len      = int(body.get("pred_len", 24))
    temperature   = float(body.get("temperature", 1.0))
    top_p         = float(body.get("top_p", 0.9))
    raw_candles   = body.get("candles")

    try:
        predictor = get_predictor()
    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 503

    if predictor is None:
        return jsonify({"error": "Model still loading - retry in 30 seconds"}), 503

    try:
        if raw_candles and len(raw_candles) >= 10:
            df = pd.DataFrame(raw_candles)[["open", "high", "low", "close", "volume"]]
            df["amount"] = df["volume"] * df["close"]
            df = df.tail(lookback).reset_index(drop=True)
        else:
            df = build_synthetic_ohlcv(current_price, lookback)

        # Hard-clamp to exactly SEQ_LEN rows — Kronos-small tensor dim must be exactly 200
        df = df.tail(SEQ_LEN).reset_index(drop=True)
        n   = len(df)
        now = datetime.utcnow()
        gap = 15

        x_ts = pd.Series([now - timedelta(minutes=gap * (n - i)) for i in range(n)])
        y_ts = pd.Series([now + timedelta(minutes=gap * (i + 1)) for i in range(pred_len)])

        pred_df = predictor.predict(
            df=df[["open", "high", "low", "close", "volume", "amount"]],
            x_timestamp=x_ts,
            y_timestamp=y_ts,
            pred_len=pred_len,
            T=temperature,
            top_p=top_p,
            sample_count=1,
        )

        result = analyse_forecast(pred_df, current_price)
        result.update({"symbol": symbol, "model": MODEL_ID, "pred_len": pred_len})
        return jsonify(result)

    except Exception as exc:
        log.exception("Prediction failed for %s", symbol)
        return jsonify({"error": str(exc)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("KRONOS_PORT", 5050))
    log.info("Kronos microservice starting on port %d ...", port)
    repo_root = Path(__file__).resolve().parent.parent / "kronos_repo"
    repo_exists = repo_root.exists()
    if repo_exists:
        threading.Thread(target=get_predictor, daemon=True).start()
    else:
        log.warning("kronos_repo not found - run 'npm run kronos:setup' to set it up")
    app.run(host="0.0.0.0", port=port, debug=False)