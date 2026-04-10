import tensorflow as tf
import joblib

class ModelLoader:
    _cache = {}

    @classmethod
    def get_model(cls, symbol: str, algo: str):
        model_key = f"{symbol}_{algo}"
        if model_key not in cls._cache:
            path = f"models/{symbol}_{algo}"
            if algo in ['lstm', 'gru']:
                cls._cache[model_key] = tf.keras.models.load_model(f"{path}.h5")
            else:
                cls._cache[model_key] = joblib.load(f"{path}.pkl")
        return cls._cache[model_key]