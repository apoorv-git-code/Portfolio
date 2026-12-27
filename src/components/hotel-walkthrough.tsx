import { CalendarDays, ChevronDown } from "lucide-react"
import { useState } from "react"

export function HotelWalkthrough() {
  const [arrival, setArrival] = useState(3)
  const checkout = 3
  const overlaps = arrival < checkout

  return (
    <details className="group col-span-full min-w-0 rounded-2xl border border-white/15 bg-[#0e121c]">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-5 py-3 font-semibold text-[#ffbe75] hover:text-white [&::-webkit-details-marker]:hidden">
        <CalendarDays size={18} aria-hidden className="shrink-0" />
        Try a booking without signing in
        <ChevronDown size={20} aria-hidden className="ml-auto shrink-0 group-open:rotate-180" />
      </summary>
      <div className="grid gap-5 px-5 pt-2 pb-5 md:grid-cols-2 md:gap-8">
        <div>
          <h4 className="text-lg font-semibold text-white">When can the next guest check in?</h4>
          <p className="mt-1 text-sm">Local example only. No reservation is sent to HotelOS.</p>
          <p>A guest checks in on day 1 and leaves on day 3. Try a one-night stay in the same room.</p>
          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-semibold text-white">Choose the next arrival</legend>
            <div className="flex flex-wrap gap-3">
              {[2, 3].map(day => (
                <label key={day} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-white/25 px-4 text-white has-checked:border-[#ffb454] has-checked:bg-[#332518]">
                  <input type="radio" name="hotel-arrival" checked={arrival === day}
                    className="accent-[#ffb454]" onChange={() => setArrival(day)} />
                  Day {day}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="self-center">
          <ol aria-label="Room occupancy by night" className="grid grid-cols-3 gap-2 text-center text-sm">
            {[1, 2, 3].map(night => {
              const occupied = night < checkout
              const selected = night === arrival
              const status = selected ? (occupied ? "Overlap" : "New stay") : (occupied ? "Booked" : "Free")
              const color = selected
                ? occupied ? "bg-[#402521] text-[#ffbca4]" : "bg-[#103830] text-[#80ffdf]"
                : "bg-[#1b2332] text-[#d6deed]"
              return (
                <li key={night} className={`rounded-lg py-3 ${color}`}>
                  Night {night}
                  <strong className="mt-1 block">{status}</strong>
                </li>
              )
            })}
          </ol>
          <p role="status" aria-atomic="true" className="result mt-5">
            {overlaps
              ? "Blocked. Both stays include night 2. A unique MongoDB index prevents two bookings for the same hotel, room and night."
              : "Available. The first guest checks out on day 3, so the next guest can arrive that day and book night 3."}
          </p>
        </div>
      </div>
    </details>
  )
}
