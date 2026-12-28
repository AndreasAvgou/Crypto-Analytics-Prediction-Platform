const NAMES = {
  BTC: 'Bitcoin', ETH: 'Ethereum', XRP: 'XRP', SOL: 'Solana', TRX: 'TRON', HYPE: 'Hyperliquid', ZEC: 'Zcash',
  DOGE: 'Dogecoin', LINK: 'Chainlink', ADA: 'Cardano', XLM: 'Stellar', BCH: 'Bitcoin Cash', LTC: 'Litecoin',
  NEAR: 'NEAR Protocol', UNI: 'Uniswap', AVAX: 'Avalanche', SUI: 'Sui', GRAM: 'Gram (πρώην Toncoin)', TAO: 'Bittensor',
  HBAR: 'Hedera', SHIB: 'Shiba Inu', ENA: 'Ethena', PEPE: 'Pepe', PUMP: 'Pump.fun', AAVE: 'Aave', QNT: 'Quant',
  JST: 'JUST', ASTER: 'Aster', SKY: 'Sky', MORPHO: 'Morpho', ALGO: 'Algorand', WLD: 'Worldcoin', DOT: 'Polkadot',
  ICP: 'Internet Computer', ETC: 'Ethereum Classic', ONDO: 'Ondo', ARB: 'Arbitrum', NIGHT: 'Midnight', JUP: 'Jupiter',
  POL: 'Polygon', RENDER: 'Render', INJ: 'Injective', ATOM: 'Cosmos', CAKE: 'PancakeSwap', ZRO: 'LayerZero',
  STRK: 'Starknet', DASH: 'Dash', FIL: 'Filecoin', VET: 'VeChain',
}

export const ticker = (symbol) => symbol.replace(/USDT$/, '')
export const coinName = (symbol) => NAMES[ticker(symbol)] ?? ticker(symbol)
