import { useId, useState } from "react"
import { RotateCcw } from "lucide-react"
import { predict, weekendLimits, type Booking } from "../lib/cancellation"
import { threshold } from "../../ml/results.json"
import "./cancellation-demo.css"

const initialBooking: Booking = {
  cityHotel: 1, leadDays: 30, nights: 3, adults: 2, weekendNights: 1, repeatedGuest: 0,
}

type SliderProps = {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

function Slider({ label, value, min, max, onChange }: SliderProps) {
  if (min === max) {
    return (
      <div className="score-control">
        <span>{label}</span>
        <b>{value}</b>
        <span className="score-fixed">Fixed by stay length</span>
      </div>
    )
  }
  return (
    <label className="score-control">
      <span>{label}</span>
      <b aria-hidden="true">{value}</b>
      <input type="range" min={min} max={max} value={value}
        onChange={event => onChange(event.target.valueAsNumber)} />
    </label>
  )
}

export function CancellationDemo() {
  const heading = useId()
  const [booking, setBooking] = useState(initialBooking)
  const score = predict(booking)
  const flagged = score >= threshold
  const apiQuery = new URLSearchParams(Object.entries(booking).map(([key, value]) => [key, String(value)]))

  function update(changes: Partial<Booking>) {
    setBooking(previous => {
      const next = { ...previous, ...changes }
      const { min, max } = weekendLimits(next.nights)
      next.weekendNights = Math.max(min, Math.min(next.weekendNights, max))
      return next
    })
  }

  return (
    <section className="booking-demo cancellation-demo" aria-labelledby={heading}>
      <div className="demo-heading">
        <h4 id={heading}>Would the model flag this booking?</h4>
        <button type="button" onClick={() => setBooking(initialBooking)}>
          <RotateCcw size={15} aria-hidden /> Reset
        </button>
      </div>
      <p>The model runs in your browser. Compare booking lead times or adjust any input to see the score change.</p>
      <div className="demo-actions">
        <button type="button" aria-pressed={booking.leadDays === 0} onClick={() => update({ leadDays: 0 })}>
          Same-day arrival
        </button>
        <button type="button" aria-pressed={booking.leadDays === 180} onClick={() => update({ leadDays: 180 })}>
          Book 180 days ahead
        </button>
      </div>
      <div className="score-layout">
        <div className="score-readout" data-flagged={flagged}>
          <output aria-live="polite" aria-atomic="true">
            Raw model score
            <strong>{score.toFixed(3)}</strong>
            <span>{flagged ? "Flagged for cancellation risk" : "Below the risk threshold"}</span>
          </output>
          <div className="score-track" aria-hidden="true">
            <span style={{ width: `${score * 100}%` }} />
            <i style={{ left: `${threshold * 100}%` }} />
          </div>
          <div className="score-scale">
            <span>0</span><span>Threshold ≈ {threshold.toFixed(3)}</span><span>1</span>
          </div>
          <p>Higher scores indicate greater cancellation risk. The score is uncalibrated.</p>
          <a href={`https://portfolio-apoorv-mishra.vercel.app/api/predict?${apiQuery}`} target="_blank" rel="noreferrer">
            Check this score via API ↗
          </a>
        </div>
        <div className="score-inputs">
          <label className="score-control">
            Hotel type
            <select value={booking.cityHotel} onChange={event => update({ cityHotel: Number(event.target.value) })}>
              <option value={1}>City</option>
              <option value={0}>Resort</option>
            </select>
          </label>
          <label className="score-control">
            Guest history
            <select value={booking.repeatedGuest} onChange={event => update({ repeatedGuest: Number(event.target.value) })}>
              <option value={0}>First visit</option>
              <option value={1}>Returning</option>
            </select>
          </label>
          <Slider label="Days before arrival" min={0} max={365} value={booking.leadDays}
            onChange={leadDays => update({ leadDays })} />
          <Slider label="Adults" min={1} max={4} value={booking.adults}
            onChange={adults => update({ adults })} />
          <Slider label="Total nights" min={1} max={14} value={booking.nights}
            onChange={nights => update({ nights })} />
          <Slider label="Weekend nights" {...weekendLimits(booking.nights)} value={booking.weekendNights}
            onChange={weekendNights => update({ weekendNights })} />
        </div>
      </div>
    </section>
  )
}
