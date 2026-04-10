from preprocessing import scale_data, prepare_sequence
from model_loader import ModelLoader

def perform_inference(symbol: str, algo: str, prices: list):
    # 1. Κανονικοποίηση
    scaled_prices, scaler = scale_data(prices, symbol)
    
    # 2. Φόρτωση κατάλληλου μοντέλου
    model = ModelLoader.get_model(symbol, algo)
    
    # 3. Πρόβλεψη βάσει αλγορίθμου
    if algo in ['lstm', 'gru']:
        input_data = prepare_sequence(scaled_prices)
        raw_pred = model.predict(input_data)
    else:
        input_data = scaled_prices.reshape(1, -1)
        raw_pred = model.predict(input_data)
        
    # 4. Αντίστροφο Scaling για να πάρουμε την πραγματική τιμή
    final_pred = scaler.inverse_transform(raw_pred.reshape(-1, 1))
    return float(final_pred[0][0])