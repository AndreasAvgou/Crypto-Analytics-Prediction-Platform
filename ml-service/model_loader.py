import json
from pathlib import Path

MODELS_DIR = Path("models")


def model_path(symbol: str, algo: str) -> Path:
    return MODELS_DIR / f"{symbol}_{algo}{'.pkl' if algo == 'rf' else '.keras'}"


def info_path(symbol: str, algo: str) -> Path:
    return MODELS_DIR / f"{symbol}_{algo}.json"


class ModelLoader:
    _cache = {}

    @classmethod
    def get_model(cls, symbol: str, algo: str):
        """Επιστρέφει (μοντέλο, στοιχεία εκπαίδευσης). Ξαναφορτώνει αν έγινε νέα εκπαίδευση."""
        info_file = info_path(symbol, algo)
        version = info_file.stat().st_mtime_ns
        cached = cls._cache.get((symbol, algo))
        if cached is None or cached[0] != version:
            info = json.loads(info_file.read_text(encoding="utf-8"))
            path = model_path(symbol, algo)
            if algo == "rf":
                import joblib
                model = joblib.load(path)
            else:
                import tensorflow as tf
                model = tf.keras.models.load_model(path)
            cached = cls._cache[(symbol, algo)] = (version, model, info)
        return cached[1], cached[2]
