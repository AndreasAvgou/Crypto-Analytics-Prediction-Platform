import numpy as np

from model_loader import ModelLoader
from preprocessing import WINDOW, to_input, to_returns


def perform_inference(symbol: str, algo: str, prices: list):
    """Προβλέπει το επόμενο ωριαίο κλείσιμο. Επιστρέφει (τιμή, μετρικές δοκιμής)."""
    model, info = ModelLoader.get_model(symbol, algo)
    window = prices[-WINDOW:]
    x = to_input(to_returns(window)[np.newaxis, :] / info["scale"], algo)
    raw = model.predict(x) if algo == "rf" else model.predict(x, verbose=0)
    predicted_return = float(np.ravel(raw)[0]) * info["scale"]
    return window[-1] * float(np.exp(predicted_return)), info["metrics"]
