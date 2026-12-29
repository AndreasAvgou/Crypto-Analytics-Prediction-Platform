"""Πόσο έντονα αναμένεται να κινηθεί ένα νόμισμα το επόμενο 24ωρο, όχι προς ποια κατεύθυνση.

Ένα γραμμικό μοντέλο, κοινό για όλα τα νομίσματα (τύπου HAR): η διακύμανση των επόμενων 24 ωρών από τη
διακύμανση των τελευταίων ωρών, ημερών και του μήνα, του ίδιου του νομίσματος και του Bitcoin.
"""
import json

import numpy as np

from model_loader import MODELS_DIR

HORIZON = 24
WINDOWS = [6, 24, 72, 168, 720]  # ώρες
HISTORY = WINDOWS[-1]
MODEL_FILE = MODELS_DIR / "volatility.json"
EPS = 1e-8  # ώρες χωρίς καμία συναλλαγή


def hourly_variance(candles: np.ndarray) -> np.ndarray:
    """Garman-Klass: χρησιμοποιεί και το εύρος της ώρας, οπότε έχει λιγότερο θόρυβο από το κλείσιμο μόνο του."""
    o, h, l, c = candles[:, 1:5].T
    return np.maximum(0.5 * np.log(h / l) ** 2 - (2 * np.log(2) - 1) * np.log(c / o) ** 2, 0)


def _cumulative(values: np.ndarray) -> np.ndarray:
    return np.concatenate([[0.0], np.cumsum(values)])


def past_volatility(candles: np.ndarray) -> np.ndarray:
    """Λογάριθμος της διακύμανσης ανά 24ωρο για κάθε παράθυρο. Μία γραμμή για κάθε ώρα από την HISTORY και μετά."""
    total = _cumulative(hourly_variance(candles))
    i = np.arange(HISTORY, len(candles) + 1)
    return np.stack([0.5 * np.log((total[i] - total[i - w]) / w * 24 + EPS) for w in WINDOWS], axis=1)


def weekend_share(next_hour: np.ndarray) -> np.ndarray:
    """Μέρος του επόμενου 24ώρου που πέφτει Σάββατο ή Κυριακή (UTC), όταν η αγορά είναι συνήθως πιο ήρεμη."""
    hour = next_hour // 3600
    day, part = (hour // 24 + 4) % 7, (hour % 24) / 24  # 0 = Κυριακή
    return np.select([day == 5, day == 6, day == 0], [part, 1.0, 1 - part], 0.0)


def features(candles: np.ndarray, btc: np.ndarray):
    """Επιστρέφει (θέσεις, πίνακας). Θέση i: έχουν κλείσει i κεριά και προβλέπονται τα επόμενα HORIZON."""
    volume = _cumulative(candles[:, 5])
    i = np.arange(HISTORY, len(candles) + 1)
    activity = np.log((volume[i] - volume[i - 24] + 1) / ((volume[i] - volume[i - HISTORY]) / (HISTORY / 24) + 1))
    next_hour = candles[i - 1, 0] + 3600

    # Το Bitcoin της ίδιας ώρας. Γραμμές χωρίς αντίστοιχη ώρα αφαιρούνται.
    btc_hour = btc[HISTORY - 1:, 0] + 3600
    at = np.searchsorted(btc_hour, next_hour).clip(max=len(btc_hour) - 1)
    found = btc_hour[at] == next_hour
    x = np.column_stack([past_volatility(candles), past_volatility(btc)[at], activity, weekend_share(next_hour)])
    return i[found], x[found]


def predict_log(model: dict, x: np.ndarray) -> np.ndarray:
    return x @ np.array(model["coefficients"]) + model["intercept"]


_cache = (None, None)


def load_model() -> dict:
    """Ξαναφορτώνει αν έγινε νέα εκπαίδευση."""
    global _cache
    version = MODEL_FILE.stat().st_mtime_ns
    if _cache[0] != version:
        _cache = (version, json.loads(MODEL_FILE.read_text(encoding="utf-8")))
    return _cache[1]


def forecast(symbol: str, candles: np.ndarray, btc: np.ndarray) -> dict:
    model = load_model()
    positions, x = features(candles, btc)
    if not len(positions) or positions[-1] != len(candles):
        raise ValueError(f"Χρειάζονται {HISTORY} ωριαία κεριά, και του Bitcoin για τις ίδιες ώρες")
    volatility = float(np.exp(predict_log(model, x[-1:])[0]))
    price, start = float(candles[-1, 4]), int(candles[-1, 0]) + 3600
    move = volatility * model["band"]
    coin = model["coins"].get(symbol)
    return {
        "symbol": symbol,
        "price": price,
        "low": price * float(np.exp(-move)),
        "high": price * float(np.exp(move)),
        "start": start,
        "end": start + HORIZON * 3600,
        # Θέση από 0 έως 1 ανάμεσα στις προβλέψεις για το ίδιο νόμισμα, έως ένα έτος πίσω
        "level": float(np.interp(volatility, coin["levels"], np.linspace(0, 1, len(coin["levels"])))) if coin else None,
        # None όταν το νόμισμα έχει λίγο ιστορικό. Το συνολικό ποσοστό είναι στα metrics.
        "coverage": coin["coverage"] if coin else None,
        "metrics": model["metrics"],
    }


def past_forecasts(candles: np.ndarray, btc: np.ndarray, days: int) -> list:
    """Τα όρια που θα έδινε το δοκιμαστικό μοντέλο στην αρχή κάθε ημέρας (UTC), και πού έφτασε τελικά η τιμή."""
    trial = load_model()["trial"]
    positions, x = features(candles, btc)
    if not len(positions):
        return []
    start = candles[positions - 1, 0] + 3600
    keep = (start % 86400 == 0) & (start >= trial["unseen_from"]) & (positions + HORIZON <= len(candles))
    positions, x, start = positions[keep][-days:], x[keep][-days:], start[keep][-days:]
    result = []
    for i, move, time in zip(positions, np.exp(predict_log(trial, x)) * trial["band"], start):
        price, day = float(candles[i - 1, 4]), candles[i:i + HORIZON]
        low, high = price * float(np.exp(-move)), price * float(np.exp(move))
        reached_low, reached_high = float(day[:, 3].min()), float(day[:, 2].max())
        result.append({"time": int(time), "price": price, "low": low, "high": high, "reachedLow": reached_low,
                       "reachedHigh": reached_high, "inside": low <= reached_low and reached_high <= high})
    return result
