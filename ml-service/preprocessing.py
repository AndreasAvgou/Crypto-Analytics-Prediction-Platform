import numpy as np
from sklearn.preprocessing import MinMaxScaler
import joblib

def scale_data(prices: List[float], symbol: str):
    """Κανονικοποίηση δεδομένων με χρήση του αποθηκευμένου Scaler."""
    data = np.array(prices).reshape(-1, 1)
    # Φορτώνουμε τον scaler που δημιουργήθηκε κατά το training
    scaler = joblib.load(f"models/{symbol}_scaler.pkl")
    return scaler.transform(data), scaler

def prepare_sequence(scaled_data, window_size=60):
    """Μετατροπή σε 3D σχήμα για Deep Learning (Samples, TimeSteps, Features)."""
    return scaled_data.reshape(1, window_size, 1)