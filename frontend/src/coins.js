// Σύμβολο: [όνομα, χρώμα]. Χωρίς χρώμα, η οθόνη του νομίσματος έχει ουδέτερη κεφαλίδα.
const COINS = {
  BTC: ['Bitcoin', '#f7931a'], ETH: ['Ethereum', '#8098f0'], BNB: ['BNB', '#f0b90b'], XRP: ['XRP'], SOL: ['Solana', '#3cc8ab'],
  TRX: ['TRON', '#c4342b'], HYPE: ['Hyperliquid', '#50d2c1'], ZEC: ['Zcash', '#ecb244'], DOGE: ['Dogecoin', '#d9b45a'],
  LINK: ['Chainlink', '#2e61de'], ADA: ['Cardano', '#246dd3'], XLM: ['Stellar'], BCH: ['Bitcoin Cash', '#58be92'],
  LTC: ['Litecoin', '#345d9d'], NEAR: ['NEAR Protocol', '#00d688'], UNI: ['Uniswap', '#ff4f97'], AVAX: ['Avalanche', '#e84142'],
  SUI: ['Sui', '#4ba2ff'], GRAM: ['Gram (πρώην Toncoin)', '#0098ea'], TAO: ['Bittensor'], HBAR: ['Hedera'],
  SHIB: ['Shiba Inu', '#f0a23a'], ENA: ['Ethena'], PEPE: ['Pepe', '#4f9843'], PUMP: ['Pump.fun', '#5fcb88'], AAVE: ['Aave', '#9391f7'],
  QNT: ['Quant'], JST: ['JUST', '#b41514'], ASTER: ['Aster'], SKY: ['Sky'], MORPHO: ['Morpho', '#1f68f0'], ALGO: ['Algorand'],
  WLD: ['Worldcoin'], DOT: ['Polkadot', '#e6007a'], ICP: ['Internet Computer', '#46abe3'], ETC: ['Ethereum Classic', '#1fbf5c'],
  ONDO: ['Ondo'], ARB: ['Arbitrum', '#2d5b8c'], NIGHT: ['Midnight'], JUP: ['Jupiter', '#1fbfe0'], POL: ['Polygon', '#7f3fd6'],
  RENDER: ['Render', '#d01f1f'], INJ: ['Injective', '#4d3dff'], ATOM: ['Cosmos', '#a3a9d0'], CAKE: ['PancakeSwap', '#7a4a1e'],
  ZRO: ['LayerZero'], STRK: ['Starknet', '#2c2c80'], DASH: ['Dash', '#008de4'], FIL: ['Filecoin', '#0090ff'], VET: ['VeChain', '#2b6fb5'],
}
const NEUTRAL = '#2b2e34'

export const ticker = (symbol) => symbol.replace(/USDT$/, '')
export const coinName = (symbol) => COINS[ticker(symbol)]?.[0] ?? ticker(symbol)

function luminance([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

// Φόντο στο χρώμα του νομίσματος, λίγο πιο βαθύ στο σκούρο θέμα, και μαύρα ή άσπρα γράμματα: όποια διαβάζονται καλύτερα
export function coinBand(symbol, theme) {
  const hex = COINS[ticker(symbol)]?.[1] ?? NEUTRAL
  const depth = theme === 'dark' && hex !== NEUTRAL ? 0.85 : 1
  const rgb = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * depth))
  const light = luminance(rgb)
  const whiteWins = 1.05 / (light + 0.05) > (light + 0.05) / 0.05
  return { background: `rgb(${rgb})`, color: whiteWins ? '#ffffff' : '#000000', '--chip': whiteWins ? 'rgb(0 0 0 / 0.2)' : 'rgb(255 255 255 / 0.3)' }
}
