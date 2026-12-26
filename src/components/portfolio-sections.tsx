import { ArrowUpRight } from "lucide-react"
import { lazy, Suspense, useState } from "react"
import { RESUME } from "@/lib/site-links"
import { ReservationStudy } from "./reservation-study"

const HalftoneReveal = lazy(() => import("./HalftoneReveal"))
const artwork = "https://images.unsplash.com/photo-1693250707557-a846a014b321?q=80&w=1400&auto=format&fit=crop"

const github = "https://github.com/apoorv-git-code"
const projects = [
  {
    title: "Reservation API",
    repo: "reservation-api",
    stack: "Django REST Framework · PostgreSQL · Docker",
    body: "Two workers can book the same room if they check availability at the same time. I locked the room row inside a database transaction and added idempotency keys so retries replay the original booking.",
    result: "In a test with 10 simultaneous requests for one room, exactly one booking succeeded. Removing the row lock let 3–4 bookings through.",
  },
  {
    title: "Quanta CareTrace",
    repo: "Quanta-CareTrace",
    stack: "Backend · Team of 4 · Python · SQLite",
    body: "A draft prescription can conflict with a patient’s lab results. I built backend checks that flag unsafe drafts and restrict approval to clinicians.",
    result: "In the synthetic follow-up case, the system blocked a Lisinopril draft when the patient’s potassium exceeded the guideline threshold.",
  },
  {
    title: "Hotel & Amenity Management",
    repo: "Hotel-and-Amenity-management-system",
    live: "https://hotel-web-production-07b72ea2.up.railway.app/",
    stack: "Team of 2 · Python · Streamlit · MongoDB",
    body: "Hotel staff need to manage rooms, amenities and bookings together. We built a Streamlit app backed by MongoDB and used Python locks to protect reservations.",
    result: "The locks prevent competing threads in one process from booking the same room twice.",
  },
  {
    title: "Terminal Air Hockey",
    repo: "Air-Hockey-Project-in-C-",
    stack: "C · POSIX threads",
    body: "Waiting for keyboard input can freeze a terminal game. I split input, game logic and rendering across three threads and protected shared state with a mutex.",
    result: "The physics loop runs about 15 times per second, even while the game waits for input.",
  },
]

const skills = {
  Languages: "Python, C",
  Frameworks: "Django REST Framework, Streamlit, OpenCV, YOLOv8, NumPy",
  Databases: "PostgreSQL, MongoDB (PyMongo, Atlas), SQLite",
  Tools: "Git, GitHub, Docker, Linux Shell",
  Concepts: "Concurrency and synchronization (threads, mutexes, database row locks), REST API design, idempotency, OOP, DSA",
}

export function ProjectsSection() {
  return <section id="projects" className="content-section">
    <h2>Selected projects</h2>
    {projects.map(p => <article key={p.repo}>
      <div>
        <h3>{p.title}</h3>
        <p className="detail">{p.stack}</p>
        <a href={github + "/" + p.repo} aria-label={`View ${p.title} on GitHub`}>
          View on GitHub <ArrowUpRight size={16} aria-hidden />
        </a>
        {p.live && <div>
          <a href={p.live}>Open HotelOS · Sign-in required <ArrowUpRight size={16} aria-hidden /></a>
          <details className="mt-2">
            <summary className="cursor-pointer py-2 text-slate-200">Preview sign-in screen</summary>
            <img src="/hotel-login.png" width="1280" height="800" loading="lazy"
              className="rounded-lg" alt="HotelOS login form with an option to create an account" />
          </details>
        </div>}
      </div>
      <div>
        <p>{p.body}</p>
        <p className="result">{p.result}</p>
      </div>
      {p.repo === "reservation-api" && <ReservationStudy />}
    </article>)}
  </section>
}

export function AboutSection() {
  return <section id="about" className="content-section split">
    <div>
      <h2>About</h2>
      <img src="/Profile.jpg" alt="Apoorv Mishra" loading="lazy" />
      <p>I’m a B.Tech CSE (AI/ML) student at UPES in Dehradun. My backend projects explore how to keep data consistent when requests arrive together.</p>
    </div>
    <div>
      <h2>Skills</h2>
      <dl>{Object.entries(skills).map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </div>
  </section>
}

export function ExperienceSection() {
  return <section id="experience" className="content-section">
    <h2>Experience</h2>
    <article>
      <div>
        <h3>CodeAlpha · AI Intern</h3>
        <p className="detail">Jun–Jul 2026 · Remote</p>
        <a href={github + "/codealpha_tasks"}>Internship projects <ArrowUpRight size={16} aria-hidden /></a>
      </div>
      <div>
        <p>I built a live object detection dashboard with Python, OpenCV, YOLOv8 and ByteTrack. It displays current and cumulative unique object counts and records the tracked video as MP4.</p>
        <p>I also built a translation tool using <code>deep_translator</code>.</p>
      </div>
    </article>
    <article>
      <div>
        <h3>UPES ACM Student Chapter</h3>
        <p className="detail">Technical Core Member · Aug 2026–Present</p>
      </div>
      <p>I contribute to software projects, help organize technical events and mentor peers in C and data structures.</p>
    </article>
    <div className="split">
      <div>
        <h2>Education</h2>
        <h3>University of Petroleum and Energy Studies</h3>
        <p>B.Tech CSE (AI/ML) · Expected May 2029</p>
        <p>CGPA 8.1/10</p>
        <p>Coursework includes Data Structures &amp; Algorithms, OOP, DBMS, Operating Systems and Systems Programming.</p>
      </div>
      <div>
        <h2>Achievements</h2>
        <h3>Top 40 finalist</h3>
        <p>IIT Delhi INNOV8 4.0</p>
        <h3 className="mt-6">231 LeetCode problems solved</h3>
        <p>Including dynamic programming, trees and graphs.</p>
      </div>
    </div>
  </section>
}

function ContactArtwork() {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading")
  if (status === "failed") return null

  return (
    <div
      aria-hidden="true"
      className="mt-10 overflow-hidden rounded-2xl bg-[#0b0b0c]"
      style={{ width: "100%", height: "600px", position: "relative" }}
    >
      {/* Defer WebGL until the photo loads. Keep the photo underneath for browsers without WebGL. */}
      <img
        src={artwork}
        alt=""
        loading="lazy"
        crossOrigin="anonymous"
        className="absolute inset-0 h-full w-full object-cover grayscale"
        onLoad={() => setStatus("ready")}
        onError={() => setStatus("failed")}
      />
      {status === "ready" && (
        <Suspense fallback={null}>
          <HalftoneReveal
            src={artwork}
            mode="mono"
            shape="dot"
            cellSize={6}
            angle={45}
            inkColor="#f4f1ea"
            paperColor="#0b0b0c"
            revealRadius={160}
          />
        </Suspense>
      )}
    </div>
  )
}

export function ContactSection() {
  return <section id="contact" className="content-section">
    <h2>Contact</h2>
    <div className="flex flex-wrap items-center gap-6">
      <a className="primary" href="mailto:apoorvmishra2007@gmail.com">apoorvmishra2007@gmail.com</a>
      <a href={RESUME.href}>{RESUME.label}</a>
      <a href={github}>GitHub</a>
      <a href="https://linkedin.com/in/apoorv-mishra07">LinkedIn</a>
    </div>
    <ContactArtwork />
  </section>
}

export function SiteFooter() {
  return <footer className="relative py-10 text-center text-sm text-slate-400">
    Built by Apoorv Mishra · {new Date().getFullYear()}
  </footer>
}
