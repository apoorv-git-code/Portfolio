import { useRef, useState } from "react"
import { ArrowRight, ArrowUpRight, ChevronDown, Database, Layers, LockKeyhole, Play, RotateCcw, Server } from "lucide-react"
import "./reservation-study.css"

const repo = "https://github.com/apoorv-git-code/reservation-api"
const tests = repo + "/blob/26bb5beaa92e0e593e87cb9b20cf00365e534338/reservation-api/bookings/tests.py"

function Architecture() {
  return <figure>
    <figcaption>How a booking reaches PostgreSQL</figcaption>
    <ol className="route">
      <li><Layers aria-hidden /><strong>Clients</strong><code>POST /api/bookings/</code></li>
      <li><ArrowRight aria-hidden /><Server aria-hidden /><strong>Django REST Framework</strong>Start a transaction</li>
      <li><ArrowRight aria-hidden /><Database aria-hidden /><strong>PostgreSQL</strong><code>SELECT … FOR UPDATE</code></li>
    </ol>
    <p>Each worker locks the room row before checking for overlapping dates. The first worker saves the booking and commits. The next worker then sees the overlap and returns <code>409 Conflict</code>. Requests for other rooms can proceed independently.</p>
  </figure>
}

// Model a possible interleaving, without timers or network calls. In the
// unlocked example several workers read the empty room before any write.
function simulate(batchSize: number) {
  const bookings: number[] = []
  const requests = Array.from({ length: 10 }, (_, i) => i + 1)
  for (let i = 0; i < requests.length; i += batchSize) {
    const readers = requests.slice(i, i + batchSize)
    if (!bookings.length) bookings.push(...readers)
  }
  return requests.map(id => ({ id, booked: bookings.includes(id) }))
}

function BookingDemo() {
  const [locked, setLocked] = useState(true)
  const [readers, setReaders] = useState(3)
  const result = useRef<HTMLDivElement>(null)
  const [ran, setRan] = useState(false)
  const [retry, setRetry] = useState<"same" | "changed" | null>(null)
  const responses = ran ? simulate(locked ? 1 : readers) : []
  const count = responses.filter(r => r.booked).length
  function reset() {
    setRan(false)
    setRetry(null)
  }

  return <section className="booking-demo" aria-label="Booking simulation">
    <div className="demo-heading">
      <h4>Can two guests book the same room?</h4>
      <button onClick={reset} disabled={!ran}><RotateCcw size={15} aria-hidden />Reset</button>
    </div>
    <p>Browser simulation · No live API calls. Ten guests request room 101 for January 10–12, 2027, each with a different key.</p>
    <div className="demo-actions">
      <fieldset>
        <legend className="sr-only">Room row lock</legend>
        {[true, false].map(option => <label key={String(option)}>
          <input type="radio" name="lock" checked={option === locked}
            onChange={() => { setLocked(option); reset() }} />
          {option ? "With lock" : "Without lock"}
        </label>)}
      </fieldset>
      {!locked && <label>Reads before first write
        <select value={readers} onChange={event => { setReaders(Number(event.target.value)); reset() }}>
          <option>3</option>
          <option>4</option>
        </select>
      </label>}
      <button className="run" onClick={() => {
        setRan(true)
        setRetry(null)
        result.current?.focus({ preventScroll: true })
      }} disabled={ran}>
        <Play size={15} aria-hidden />Run 10 requests
      </button>
    </div>
    <ol className="requests" aria-label="Individual request outcomes">
      {Array.from({ length: 10 }, (_, i) => {
        const outcome = responses[i]
        return <li key={i} className={outcome ? outcome.booked ? "booked" : "conflict" : ""}>
          <span>#{i + 1}</span>
          <strong>{!outcome ? "Ready" : outcome.booked ? "Booked" : "409"}</strong>
        </li>
      })}
    </ol>
    <div role="status" ref={result} tabIndex={-1}>
      {!ran ? <p>{locked ? "Workers check availability one at a time for this room." : `In this example, ${readers} workers read the room as available before any of them writes.`}</p> :
        <p><strong>{count} {count === 1 ? "booking" : "bookings"} · {10 - count} conflicts. </strong>
          {locked ? "The other nine requests saw the confirmed stay." : `${count - 1} extra bookings slipped through. The exact count depends on timing.`}</p>}
    </div>
    {ran && locked && <div className="retry">
      <h4>What if the first guest loses the response?</h4>
      <p>Reuse the first request’s <code>Idempotency-Key</code> with the original dates or change the checkout date.</p>
      <div className="demo-actions">
        <button aria-pressed={retry === "same"} onClick={() => setRetry("same")}>Retry unchanged</button>
        <button aria-pressed={retry === "changed"} onClick={() => setRetry("changed")}>Change checkout to Jan 13</button>
      </div>
      <div role="status">
        {retry === "same" && "200 · The same key and body return the original booking. One booking remains."}
        {retry === "changed" && "422 · The same key cannot be reused for a different stay. The original booking remains."}
      </div>
    </div>}
  </section>
}

export function ReservationStudy() {
  return <details className="study" id="reservation-study">
    <summary><LockKeyhole size={18} aria-hidden />Reservation API · Concurrency demo<ChevronDown aria-hidden size={20} /></summary>
    <div className="study-body">
      <h4>Why I moved the lock into the database</h4>
      <p>In my earlier hotel app, a Python lock protected threads in one process. Two separate workers could still check the same room before either saved a booking. I needed a lock both workers would respect.</p>
      <Architecture />
      <BookingDemo />
      <h4>How I verified the fix</h4>
      <p>The PostgreSQL test sends 10 parallel requests and asserts that exactly one succeeds. Removing the lock produced 3–4 bookings in the documented experiment. SQLite skips this test because it lacks row locks.</p>
      <div className="evidence">
        <a href={tests + "#L78"}>Concurrency test <ArrowUpRight aria-hidden size={15}/></a>
        <a href={tests + "#L60-L77"}>Retry tests <ArrowUpRight aria-hidden size={15}/></a>
        <a href="https://github.com/apoorv-git-code/Portfolio/actions/workflows/ci.yml">PostgreSQL test runs <ArrowUpRight aria-hidden size={15}/></a>
        <a href={repo + "#run-it"}>Run with Docker <ArrowUpRight aria-hidden size={15}/></a>
      </div>
    </div>
  </details>
}
