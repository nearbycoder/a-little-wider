// Only the backing pixels change. Canvas coordinates, touch targets, the
// DOM text and the fixed 120 Hz simulation keep their original units.
const maxPixels = 2750000
const floor = 690000
export class Resolution {
  constructor() {
    this.limit = maxPixels
    this.clear()
  }
  clear() {
    this.seconds = 0
    this.count = 0
    this.fast = 0
  }
  ratio(width, height, density) {
    return Math.min(density || 1, 2.25, Math.sqrt(this.limit / (width * height)))
  }
  sample(seconds, pixels) {
    if (!seconds || seconds > 0.18) return false
    this.seconds += seconds
    this.count++
    if (this.seconds < 1.15 || this.count < 12) return false
    const average = this.seconds / this.count
    this.seconds = this.count = 0
    const before = this.limit
    if (average > 1 / 31 && pixels > floor) {
      // Start from actual canvas area. A DPR cap alone can't help a laptop
      // drawing a large frame in software at native 1:1 density.
      this.limit = Math.max(floor, Math.min(before, pixels) * (average > 1 / 22 ? 0.54 : 0.76))
      this.fast = 0
    } else if (average < 1 / 53 && before < maxPixels) {
      // Several consecutive good windows before restoring detail. A single
      // stall while decoding art shouldn't affect the rest of the trip.
      if (++this.fast >= 5) {
        this.limit = Math.min(maxPixels, before * 1.23)
        this.fast = 0
      }
    } else this.fast = 0
    return this.limit !== before
  }
}
