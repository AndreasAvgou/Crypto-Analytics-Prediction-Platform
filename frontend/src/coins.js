const NAMES = {
  BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', BNB: 'BNB', XRP: 'XRP', ADA: 'Cardano', DOGE: 'Dogecoin',
}

export const ticker = (symbol) => symbol.replace(/USDT$/, '')
export const coinName = (symbol) => NAMES[ticker(symbol)] ?? ticker(symbol)
