// Χωρίζει ένα ορθογώνιο σε πλακίδια με εμβαδόν ανάλογο του value, όσο γίνεται πιο τετράγωνα (squarified treemap).
// Τα items έρχονται από το μεγαλύτερο στο μικρότερο.
export function squarify(items, width, height) {
  const total = items.reduce((sum, item) => sum + item.value, 0)
  if (!total || !width || !height) return []
  const queue = items.map((item) => ({ ...item, area: (item.value / total) * width * height }))
  const tiles = []
  let [x, y, w, h] = [0, 0, width, height]

  while (queue.length) {
    const side = Math.min(w, h)
    const row = []
    let sum = 0
    let worst = Infinity
    // Η σειρά μεγαλώνει όσο βελτιώνεται το χειρότερο σχήμα της
    while (queue.length) {
      const next = sum + queue[0].area
      const largest = row[0]?.area ?? queue[0].area
      const ratio = Math.max((side * side * largest) / (next * next), (next * next) / (side * side * queue[0].area))
      if (ratio > worst) break
      worst = ratio
      sum = next
      row.push(queue.shift())
    }
    const thickness = sum / side
    let offset = 0
    for (const { area, ...item } of row) {
      const length = area / thickness
      tiles.push(w >= h
        ? { ...item, x, y: y + offset, w: thickness, h: length }
        : { ...item, x: x + offset, y, w: length, h: thickness })
      offset += length
    }
    if (w >= h) { x += thickness; w -= thickness } else { y += thickness; h -= thickness }
  }
  return tiles
}
