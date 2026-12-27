// @ts-check
import results from "../ml/results.json" with { type: "json" }
import { predict, weekendLimits } from "../src/lib/cancellation.js"

const ranges = {
  cityHotel: [0, 1], leadDays: [0, 365], nights: [1, 14],
  adults: [1, 4], weekendNights: [0, 4], repeatedGuest: [0, 1],
}

export default {
  /** @param {Request} request */
  async fetch(request) {
    if (request.method !== "GET") {
      return Response.json({ error: "Use GET" }, { status: 405, headers: { Allow: "GET" } })
    }
    const params = new URL(request.url).searchParams
    if (!params.size) {
      return Response.json({
        description: "Historical hotel cancellation classifier. Scores are uncalibrated.",
        integerRanges: ranges,
        example: "/api/predict?cityHotel=1&leadDays=90&nights=3&adults=2&weekendNights=1&repeatedGuest=0",
      })
    }
    if (params.size !== Object.keys(ranges).length) {
      return Response.json({ error: "Supply exactly the six fields listed at /api/predict." }, { status: 400 })
    }
    const booking = /** @type {import("../src/lib/cancellation.js").Booking} */ (
      Object.fromEntries(Array.from(params, ([key, value]) => [key, Number(value)]))
    )
    for (const [key, [min, max]] of Object.entries(ranges)) {
      const raw = params.get(key)
      if (!raw || !/^\d+$/.test(raw) || Number(raw) < min || Number(raw) > max) {
        return Response.json({ error: `${key} must be an integer from ${min} to ${max}.` }, { status: 400 })
      }
    }
    const { min, max } = weekendLimits(booking.nights)
    if (booking.weekendNights < min || booking.weekendNights > max) {
      return Response.json({ error: `For this stay, weekendNights must be ${min}–${max}.` }, { status: 400 })
    }
    const score = predict(booking)
    const threshold = results.threshold
    return Response.json({ model: "hotel-gb-v1", score, threshold, flagged: score >= threshold })
  },
}
