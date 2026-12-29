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
export const ticker = (symbol) => symbol.replace(/USDT$/, '')
export const coinName = (symbol) => COINS[ticker(symbol)]?.[0] ?? ticker(symbol)

// Πώς γράφεται στους τίτλους ειδήσεων, όπου διαφέρει από το όνομα της εφαρμογής
const NEWS_NAMES = {
  ETH: ['Ethereum', 'Ether'], TRX: ['TRON', 'Tron'], NEAR: ['NEAR Protocol', 'Near Protocol'], GRAM: ['Toncoin', 'Gram'], PUMP: ['Pump.fun'],
}
export const newsNames = (symbol) => NEWS_NAMES[ticker(symbol)] ?? [coinName(symbol)]

function luminance([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

// Το χρώμα του νομίσματος, πιο ανοιχτό στο σκούρο θέμα ή πιο βαθύ στο φωτεινό όσο χρειάζεται για να ξεχωρίζει η γραμμή
export function coinAccent(symbol, theme) {
  const dark = theme === 'dark'
  let rgb = toRgb(COINS[ticker(symbol)]?.[1] ?? (dark ? '#c9ced8' : '#3b414d'))
  const contrast = () => {
    const [a, b] = [luminance(rgb), dark ? 0.004 : 1].sort((x, y) => y - x)
    return (a + 0.05) / (b + 0.05)
  }
  while (contrast() < (dark ? 5 : 3.2)) rgb = rgb.map((v) => Math.round(dark ? v + (255 - v) * 0.08 : v * 0.94))
  return `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
