"""Λήψη ιστορικού από τη Binance για την εκπαίδευση. Τίποτα δεν γράφεται στον δίσκο."""
import json
import os
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np

HOUR_MS = 3_600_000
CHUNK = 1000  # το μέγιστο ανά αίτημα
# Η λίστα νομισμάτων ορίζεται στο backend/src/main/resources/application.yaml
SYMBOLS_URL = os.environ.get("SYMBOLS_URL", "http://backend:8080/api/v1/market/symbols")


def configured_symbols() -> list:
    with urllib.request.urlopen(SYMBOLS_URL, timeout=30) as response:
        return json.load(response)


def _download_chunk(symbol: str, start: int, end: int) -> list:
    url = (f"https://api.binance.com/api/v3/klines?symbol={symbol}&interval=1h&limit={CHUNK}"
           f"&startTime={start}&endTime={min(start + CHUNK * HOUR_MS, end) - 1}")
    for attempt in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as response:
                return json.load(response)
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2 ** (attempt + 1))


def download_candles(symbols: list, days: int, threads: int = 8) -> dict:
    """Ωριαία κεριά που έχουν κλείσει: {σύμβολο: πίνακας με στήλες time (δευτερόλεπτα), open, high, low, close, quoteVolume}."""
    end = int(time.time() * 1000) // HOUR_MS * HOUR_MS
    jobs = [(s, start) for s in symbols for start in range(end - days * 24 * HOUR_MS, end, CHUNK * HOUR_MS)]
    rows = {s: [] for s in symbols}
    with ThreadPoolExecutor(threads) as pool:
        for (symbol, _), chunk in zip(jobs, pool.map(lambda job: _download_chunk(*job, end), jobs)):
            rows[symbol] += [(r[0] // 1000, *(float(r[i]) for i in (1, 2, 3, 4, 7))) for r in chunk]
    return {s: np.array(r) for s, r in rows.items() if r}
