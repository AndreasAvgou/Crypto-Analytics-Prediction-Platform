"""Εκπαίδευση της πρόβλεψης διακύμανσης, για όλα τα νομίσματα μαζί. Παίρνει περίπου 2 λεπτά.

    docker compose exec ml-service python train_volatility.py
"""
import argparse
import json
from datetime import datetime, timezone

import numpy as np
from sklearn.linear_model import Ridge

from market_data import configured_symbols, download_candles
from model_loader import MODELS_DIR
from volatility import EPS, HISTORY, HORIZON, MODEL_FILE, WINDOWS, features, hourly_variance, predict_log

BTC = "BTCUSDT"
TARGET = 0.80       # πόσο συχνά θέλουμε να μένει η τιμή μέσα στα όρια
TEST_DAYS = 180     # τα πιο πρόσφατα, μόνο για δοκιμή
BAND_DAYS = 120     # ακριβώς πριν, για το πλάτος των ορίων
DAY = 86400


def samples(candles: np.ndarray, btc: np.ndarray):
    """(ώρα, χαρακτηριστικά, στόχος, μέγιστη απομάκρυνση) για κάθε ώρα που έχει γνωστό επόμενο 24ωρο."""
    positions, x = features(candles, btc)
    known = positions + HORIZON <= len(candles)
    i, x = positions[known], x[known]
    total = np.concatenate([[0.0], np.cumsum(hourly_variance(candles))])
    ahead = lambda column: np.lib.stride_tricks.sliding_window_view(candles[:, column], HORIZON)
    price = candles[i - 1, 4]
    up = np.log(ahead(2).max(axis=1)[i] / price)
    down = np.log(price / ahead(3).min(axis=1)[i])
    return candles[i - 1, 0] + 3600, x, 0.5 * np.log(total[i + HORIZON] - total[i] + EPS), np.maximum(up, down)


def fit(x: np.ndarray, y: np.ndarray) -> dict:
    model = Ridge(alpha=1.0).fit(x, y)
    return {"coefficients": model.coef_.tolist(), "intercept": float(model.intercept_)}


def rmse(error: np.ndarray) -> float:
    return float(np.sqrt(np.mean(error ** 2)))


def train(candles: dict) -> dict:
    data = {s: samples(c, candles[BTC]) for s, c in candles.items() if len(c) >= HISTORY + HORIZON}
    coin = np.concatenate([np.full(len(d[0]), s) for s, d in data.items()])
    time, x, y, reach = (np.concatenate([d[k] for d in data.values()]) for k in range(4))

    # Χρονολογικά: εκπαίδευση, μετά πλάτος ορίων, μετά δοκιμή. Τα 24ωρα δεν επικαλύπτουν το επόμενο κομμάτι.
    test_start = time.max() - TEST_DAYS * DAY
    band_start = test_start - BAND_DAYS * DAY
    old = time < band_start - DAY
    middle = (time >= band_start) & (time < test_start - DAY)
    test = time >= test_start

    trial = fit(x[old], y[old])
    predicted = predict_log(trial, x)
    ratio = reach / np.exp(predicted)
    trial_band = float(np.quantile(ratio[middle], TARGET))
    inside = ratio <= trial_band

    # Απλοί κανόνες για σύγκριση: «όσο το τελευταίο 24ωρο», «όσο η εβδομάδα», «όσο ο μήνας» και ο μέσος τους
    rules = {f"{w}h": x[:, k] for k, w in enumerate(WINDOWS) if w in (24, 168, 720)}
    rules["blend"] = np.mean(list(rules.values()), axis=0)
    rule_errors = {name: rmse(y[test] - (r + np.mean(y[old] - r[old]))[test]) for name, r in rules.items()}
    error = rmse(y[test] - predicted[test])

    # Οι ίδιοι κανόνες ορίων, αλλά με σταθερό πλάτος ανά νόμισμα: δείχνει τι κερδίζουμε προσαρμόζοντάς τα
    calm, wild = np.zeros_like(test), np.zeros_like(test)
    fixed = np.zeros_like(test)
    for s in data:
        own = (coin == s) & test
        if own.any() and ((coin == s) & middle).any():
            cut = np.quantile(predicted[own], [1 / 3, 2 / 3])
            calm |= own & (predicted <= cut[0])
            wild |= own & (predicted >= cut[1])
            fixed |= own & (reach <= np.quantile(reach[(coin == s) & middle], TARGET))

    metrics = {
        "coverage": float(inside[test].mean()),
        "coverage_calm": float(inside[calm].mean()),
        "coverage_wild": float(inside[wild].mean()),
        "error": error,
        "baseline_error": min(rule_errors.values()),
        "test_days": TEST_DAYS,
    }
    print("Σφάλμα (log):", round(error, 4), {k: round(v, 4) for k, v in rule_errors.items()})
    print("Μέσα στα όρια:", {k: round(v, 3) for k, v in metrics.items() if k.startswith("coverage")})
    print("Με σταθερά όρια: ήρεμες", round(fixed[calm].mean(), 3), "έντονες", round(fixed[wild].mean(), 3))

    # Το τελικό μοντέλο βλέπει όλα τα δεδομένα. Το πλάτος βγαίνει από περιόδους που το δοκιμαστικό δεν είχε δει.
    final = fit(x, y)
    recent = time >= time.max() - 365 * DAY
    levels = np.exp(predict_log(final, x))
    coins = {}
    for s in data:
        own, own_test = (coin == s) & recent, (coin == s) & test
        coins[s] = {
            "levels": np.quantile(levels[own], np.linspace(0, 1, 21)).tolist(),
            "coverage": float(inside[own_test].mean()) if own_test.sum() >= 90 * 24 else None,
        }
    spread = {s: round(c["coverage"], 2) for s, c in sorted(coins.items(), key=lambda p: p[1]["coverage"] or 0) if c["coverage"]}
    print("Ανά νόμισμα:", spread)
    return {**final, "band": float(np.quantile(ratio[middle | test], TARGET)), "metrics": metrics, "coins": coins,
            # Το δοκιμαστικό μοντέλο, για τον έλεγχο παλιών προβλέψεων σε ημέρες που δεν είχε δει
            "trial": {**trial, "band": trial_band, "unseen_from": int(test_start)},
            "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds")}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--days", type=int, default=1095)
    args = parser.parse_args()
    symbols = configured_symbols()
    candles = download_candles(sorted({BTC, *symbols}), args.days)
    print(len(candles), "νομίσματα", flush=True)
    model = train(candles)
    MODELS_DIR.mkdir(exist_ok=True)
    MODEL_FILE.write_text(json.dumps(model), encoding="utf-8")


if __name__ == "__main__":
    main()
