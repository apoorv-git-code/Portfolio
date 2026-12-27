// @ts-check
import model from "../../ml/model.json" with { type: "json" }

/** @typedef {{cityHotel:number, leadDays:number, nights:number, adults:number, weekendNights:number, repeatedGuest:number}} Booking */

/** @param {number} nights */
export function weekendLimits(nights) {
  const complete = 2 * Math.floor(nights / 7)
  return {
    min: complete + Math.max(0, nights % 7 - 5),
    max: complete + Math.min(nights % 7, 2),
  }
}

/** @param {Booking} booking */
export function predict(booking) {
  const { cityHotel, leadDays, nights, adults, weekendNights, repeatedGuest } = booking
  // Column order and leaf weights are defined by ml/train.py.
  const features = [cityHotel, leadDays, nights, adults, weekendNights, repeatedGuest]
  let total = model.bias
  for (const tree of model.trees) {
    let node = tree[0]
    while (node[0] !== -1) {
      const [feature, threshold, left, right] = node
      node = tree[features[feature] <= threshold ? left : right]
    }
    total += node[4]
  }
  return 1 / (1 + Math.exp(-total))
}
