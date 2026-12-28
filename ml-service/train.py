"""Εκπαίδευση LSTM, GRU και Random Forest σε ωριαίες τιμές της Binance.

    docker compose exec ml-service python train.py --symbols ETHUSDT SOLUSDT
"""
import argparse
import json
import os
import time
import urllib.request
from datetime import datetime, timezone

import joblib
import numpy as np
import tensorflow as tf
from sklearn.ensemble import RandomForestRegressor

from model_loader import MODELS_DIR, info_path, model_path
from preprocessing import WINDOW, to_input, to_returns

HOUR_MS = 3_600_000
MIN_HOURS = 365 * 24
# Η λίστα νομισμάτων ορίζεται στο backend/src/main/resources/application.yaml
SYMBOLS_URL = os.environ.get("SYMBOLS_URL", "http://backend:8080/api/v1/market/symbols")


def download_closes(symbol: str, days: int) -> np.ndarray:
    now = int(time.time() * 1000)
    start, closes = now - days * 24 * HOUR_MS, []
    while True:
        url = f"https://api.binance.com/api/v3/klines?symbol={symbol}&interval=1h&limit=1000&startTime={start}"
        with urllib.request.urlopen(url, timeout=60) as response:
            rows = json.load(response)
        closes += [float(r[4]) for r in rows if r[6] < now]  # χωρίς την ώρα που δεν έχει κλείσει
        if len(rows) < 1000:
            return np.array(closes)
        start = rows[-1][0] + HOUR_MS


def configured_symbols() -> list:
    with urllib.request.urlopen(SYMBOLS_URL, timeout=30) as response:
        return json.load(response)


def build_network(algo: str) -> tf.keras.Model:
    layer = {"lstm": tf.keras.layers.LSTM, "gru": tf.keras.layers.GRU}[algo]
    model = tf.keras.Sequential([
        tf.keras.Input((WINDOW - 1, 1)), layer(32), tf.keras.layers.Dropout(0.2), tf.keras.layers.Dense(1)])
    model.compile(optimizer="adam", loss="mse")
    return model


def fit(algo: str, x_train, y_train, x_val, y_val):
    if algo == "rf":
        model = RandomForestRegressor(200, min_samples_leaf=50, max_features=0.3, n_jobs=-1, random_state=42)
        return model.fit(x_train, y_train)
    model = build_network(algo)
    stop = tf.keras.callbacks.EarlyStopping(patience=4, restore_best_weights=True)
    model.fit(to_input(x_train, algo), y_train, validation_data=(to_input(x_val, algo), y_val),
              epochs=30, batch_size=256, callbacks=[stop], verbose=2)
    return model


def evaluate(predicted_return, actual_return, last_price) -> dict:
    """Μετρικές σε δολάρια, δίπλα στην απλή πρόβλεψη «η τιμή μένει ίδια»."""
    actual = last_price * np.exp(actual_return)
    predicted = last_price * np.exp(predicted_return)
    rmse = lambda error: float(np.sqrt(np.mean(error ** 2)))
    moved = actual_return != 0
    residual = np.sum((actual_return - predicted_return) ** 2)
    total = np.sum((actual_return - actual_return.mean()) ** 2)
    return {
        "rmse": rmse(actual - predicted),
        "baseline_rmse": rmse(actual - last_price),
        "r2_returns": float(1 - residual / total),
        "direction_accuracy": float(np.mean(np.sign(predicted_return[moved]) == np.sign(actual_return[moved]))),
        "up_share": float(np.mean(actual_return[moved] > 0)),
        "test_hours": float(len(actual_return)),
    }


def train_symbol(symbol: str, days: int, algos: list):
    tf.keras.utils.set_random_seed(42)
    closes = download_closes(symbol, days)
    if len(closes) < MIN_HOURS:
        print(f"{symbol}: παραλείπεται, μόνο {len(closes) // 24} ημέρες ιστορικού", flush=True)
        return
    returns = to_returns(closes)
    print(f"{symbol}: {len(closes)} ωριαίες τιμές", flush=True)

    # Κάθε δείγμα: WINDOW τιμές (WINDOW-1 μεταβολές) και στόχος η επόμενη μεταβολή
    windows = np.lib.stride_tricks.sliding_window_view(returns, WINDOW)
    last_price = closes[WINDOW - 1:-1]

    # Χρονολογικός χωρισμός 70/15/15: η δοκιμή γίνεται πάντα σε νεότερα δεδομένα
    train_end, val_end = int(len(windows) * 0.70), int(len(windows) * 0.85)
    scale = float(returns[:train_end + WINDOW - 1].std())
    x, y = windows[:, :-1] / scale, windows[:, -1] / scale

    MODELS_DIR.mkdir(exist_ok=True)
    for algo in algos:
        model = fit(algo, x[:train_end], y[:train_end], x[train_end:val_end], y[train_end:val_end])
        x_test = to_input(x[val_end:], algo)
        raw = model.predict(x_test) if algo == "rf" else model.predict(x_test, verbose=0)
        metrics = evaluate(np.ravel(raw) * scale, y[val_end:] * scale, last_price[val_end:])

        path = model_path(symbol, algo)
        joblib.dump(model, path, compress=3) if algo == "rf" else model.save(path)
        # Γράφεται τελευταίο: η αλλαγή του ενημερώνει την υπηρεσία ότι υπάρχει νέο μοντέλο
        info_path(symbol, algo).write_text(json.dumps({
            "interval": "1h", "scale": scale, "metrics": metrics,
            "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}, indent=2), encoding="utf-8")
        print(symbol, algo, json.dumps(metrics), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--symbols", nargs="+", help="προεπιλογή: όλα του application.yaml")
    parser.add_argument("--days", type=int, default=1095)
    parser.add_argument("--algos", nargs="+", default=["rf", "lstm", "gru"], choices=["rf", "lstm", "gru"])
    args = parser.parse_args()
    for symbol in args.symbols or configured_symbols():
        train_symbol(symbol, args.days, args.algos)


if __name__ == "__main__":
    main()
