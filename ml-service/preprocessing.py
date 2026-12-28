from typing import List

import numpy as np

WINDOW = 60  # ωριαίες τιμές κλεισίματος ανά πρόβλεψη


def to_returns(prices: List[float]) -> np.ndarray:
    """Λογαριθμικές μεταβολές. Δεν εξαρτώνται από το επίπεδο της τιμής, άρα ισχύουν και σε νέα υψηλά."""
    return np.diff(np.log(np.asarray(prices, dtype="float64")))


def to_input(scaled_returns: np.ndarray, algo: str) -> np.ndarray:
    """Σχήμα (Samples, TimeSteps, Features) για LSTM/GRU, (Samples, Features) για Random Forest."""
    return scaled_returns[..., np.newaxis] if algo in ("lstm", "gru") else scaled_returns
