<div align="center">
  
  <img width="596" height="300" alt="minara-ai-launches-prediction-copilot-bitcoin-1296x700" src="https://github.com/user-attachments/assets/f8152d57-877b-4a13-8306-9bfa28c6e9e0" />



# Crypto Analytics & Prediction Platform
  
</div>

An end-to-end microservices-based platform designed for high-frequency cryptocurrency data ingestion, exploratory data analysis (EDA), and machine learning-driven price forecasting. Built with a modern tech stack focusing on scalability, security, and academic rigor.

# Tech Stack

* **Backend:** Java 25, Spring Boot 4.

* **Machine Learning:** Python 3.13, FastAPI, TensorFlow (LSTM/GRU), Scikit-learn (Random Forest).

* **Frontend:** React, Lightweight Charts (TradingView), Tailwind CSS.

# Running

Requires Docker Desktop. On Windows, double-click `start-app.cmd`; it starts Docker if needed and opens the app. `stop-app.cmd` stops it.

On any system:

```
docker compose up -d --build
```

The app is at http://localhost:8012. All ports listen on this computer only, and there is no login. Prices come straight from the Binance public API; the app does not store them.

Two more public sources are used, without an account, and are kept only in memory: the fear and greed index from [Alternative.me](https://alternative.me/crypto/fear-and-greed-index/), which must be credited next to the data, and Greek headlines from the Google News feed, whose terms allow **personal, non-commercial use only**. Remove the news before you publish the app or offer it to others.

Trained models are not in the repository. After the first start, train them once (for all 50 coins this can take an hour or more; add `--symbols BTCUSDT ETHUSDT` to train only some). Price history is downloaded from Binance and is not saved. Coins with less than a year of history are skipped:

```
docker compose exec ml-service python train.py
```

The volatility forecast has its own model, shared by all coins, and trains in about two minutes:

```
docker compose exec ml-service python train_volatility.py
```

# Coins and models

The coins are listed in `app.symbols` in `backend/src/main/resources/application.yaml`. After adding one, rebuild and train its models:

```
docker compose up -d --build
docker compose exec ml-service python train.py --symbols LTCUSDT
```

The models predict the next hourly close from the previous 60. Each is tested on the most recent 15% of its data and compared with predicting no change. None of them meaningfully beats that baseline, so do not use them for trading.

The volatility forecast estimates how far a price may move over the next 24 hours, not in which direction. On the most recent 180 days, held out from training, prices stayed inside its limits for the whole 24 hours about 80% of the time, which is the target. Its error was 14% lower than assuming the next day repeats the last one, and 7% lower than an average of the last day, week and month.

# Credits

Coin logos come from [web3icons](https://github.com/0xa3k5/web3icons) (MIT) and are trademarks of their projects. Coins without a logo show their first letter; to add one, put `SYMBOL.svg` in `frontend/src/logos`. The typeface is [Commissioner](https://github.com/kosbarts/Commissioner) (OFL).
