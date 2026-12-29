import { customSeriesDefaultOptions } from 'lightweight-charts'

// Μία στήλη ανά ημέρα: φαρδιά για τα όρια, λεπτή για όσο κινήθηκε πραγματικά η τιμή
export class DayLimitsSeries {
  #data = null
  #options = null

  renderer() {
    return { draw: (target, priceToY) => target.useBitmapCoordinateSpace((scope) => this.#draw(scope, priceToY)) }
  }

  #draw({ context, horizontalPixelRatio, verticalPixelRatio }, priceToY) {
    const range = this.#data?.visibleRange
    if (!range) return
    const width = this.#data.barSpacing * horizontalPixelRatio
    const column = (x, share, high, low, color) => {
      const w = Math.max(1, width * share)
      const [top, bottom] = [high, low].map((v) => priceToY(v) * verticalPixelRatio)
      context.fillStyle = color
      context.fillRect(x - w / 2, top, w, Math.max(1, bottom - top))
    }
    const { limits, inside, outside } = this.#options
    for (const bar of this.#data.bars.slice(range.from, range.to)) {
      const x = bar.x * horizontalPixelRatio
      const day = bar.originalData
      column(x, 0.86, day.high, day.low, limits)
      column(x, day.inside ? 0.26 : 0.42, day.reachedHigh, day.reachedLow, day.inside ? inside : outside)
    }
  }

  update(data, options) {
    this.#data = data
    this.#options = options
  }

  priceValueBuilder(day) { return [Math.min(day.low, day.reachedLow), Math.max(day.high, day.reachedHigh), day.price] }
  isWhitespace(day) { return day.low === undefined }
  defaultOptions() { return { ...customSeriesDefaultOptions } }
}
