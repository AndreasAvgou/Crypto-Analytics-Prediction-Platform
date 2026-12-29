import { customSeriesDefaultOptions } from 'lightweight-charts'

// Γεμάτη ζώνη ανάμεσα σε low και high. Η βιβλιοθήκη δεν έχει έτοιμη τέτοια σειρά.
export class BandSeries {
  #data = null
  #options = null

  renderer() {
    return { draw: (target, priceToY) => target.useBitmapCoordinateSpace((scope) => this.#draw(scope, priceToY)) }
  }

  #draw({ context, horizontalPixelRatio, verticalPixelRatio }, priceToY) {
    const range = this.#data?.visibleRange
    if (!range) return
    const bars = this.#data.bars.slice(range.from, range.to)
    const edge = (key) => bars.map((b) => [b.x * horizontalPixelRatio, priceToY(b.originalData[key]) * verticalPixelRatio])
    context.beginPath()
    for (const [x, y] of [...edge('high'), ...edge('low').reverse()]) context.lineTo(x, y)
    context.closePath()
    context.fillStyle = this.#options.color
    context.fill()
  }

  update(data, options) {
    this.#data = data
    this.#options = options
  }

  priceValueBuilder(point) { return [point.low, point.high, point.mid] }
  isWhitespace(point) { return point.low === undefined }
  defaultOptions() { return { ...customSeriesDefaultOptions } }
}
