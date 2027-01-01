import { ArrowUpRight } from "lucide-react"
import { RESUME } from "@/lib/site-links"
import { ReservationStudy } from "./reservation-study"
import { RebornStudy } from "./reborn-study"
import { CareTraceStudy } from "./caretrace-study"
import { HotelWalkthrough } from "./hotel-walkthrough"
import { CancellationProject } from "./cancellation-project"
import ScrollStack, { ScrollStackItem } from "./ScrollStack"
import ReflectiveCard from "./ReflectiveCard"
import { FlipCard } from "./ui/flip-card"

const github = "https://github.com/apoorv-git-code"
const projects = [
  {
    title: "Reborn",
    repo: "Reborn",
    stack: "Ensemble ranking · IIT Delhi INNOV8 4.0 · Top 40 finalist",
    body: "Which candidates should make a shortlist of 150? I compared three ensemble ranking methods and wrote decision logic for an autonomous agent in the final.",
    result: "The best ranking had 100 hits in the top 150. Generating a list of 500 candidates took about 110 seconds.",
    study: RebornStudy,
  },
  {
    title: "Quanta CareTrace",
    repo: "Quanta-CareTrace",
    stack: "Backend · Team of 4 · SQLite · Gemini / Ollama",
    body: "A language model can miss a conflict or flag one that isn’t there. I built backend checks for prescription drafts, added clinician-only approval and made 20,000 synthetic patient records searchable.",
    result: "On 16 synthetic drafts, Llama alone missed 2 revisions and raised 4 false alerts. Adding backend checks reduced those counts to 1 and 2. Rules alone made the fewest errors.",
    study: CareTraceStudy,
  },
  {
    title: "Reservation API",
    repo: "reservation-api",
    stack: "Django REST Framework · PostgreSQL · Docker",
    body: "Two workers can book the same room if they check availability at the same time. I locked the room row inside a database transaction and added idempotency keys so retries replay the original booking.",
    result: "In a test with 10 simultaneous requests for one room, exactly one booking succeeded. Removing the row lock let 3–4 bookings through.",
    study: ReservationStudy,
  },
  {
    title: "Hotel & Amenity Management",
    repo: "Hotel-and-Amenity-management-system",
    live: "https://hotel-web-production-07b72ea2.up.railway.app/",
    stack: "Team of 2 · Python · Streamlit · MongoDB",
    body: "We built HotelOS to manage rooms, amenities and bookings together. A unique MongoDB index prevents two reservations from claiming the same room on the same night.",
    result: "The demo covers 8 hotels and 29 rooms. A guest can check in on the previous guest’s checkout day.",
    study: HotelWalkthrough,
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
    <span className="chapter">02 / Projects</span>
    <h2>Selected work</h2>
    <div className="study-links">
      <a href="#cancellation-study">Try the cancellation model ↗</a>
      <a href="#reborn-study">Reborn · 100 relevant candidates in the top 150 ↗</a>
    </div>
    <ScrollStack className="projects-stack" useWindowScroll smoothScroll={false}
      itemDistance={64} itemStackDistance={20} stackPosition={100} itemScale={0.035}
      baseScale={0.88} dimAmount={0.16} holdDistance={180}>
    <ScrollStackItem itemClassName="project-stack-card featured">
      <CancellationProject />
    </ScrollStackItem>
    {projects.map(p => <ScrollStackItem key={p.repo} itemClassName="project-stack-card">
      <article>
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
      {p.study && <p.study />}
      </article>
    </ScrollStackItem>)}
    </ScrollStack>
  </section>
}

export function AboutSection() {
  return <section id="about" className="content-section">
    <div className="story-intro">
      <span className="chapter">01 / About me</span>
      <h2>What happens when a model <em>gets it wrong?</em></h2>
      <p>I’m Apoorv, a computer science student at UPES in Dehradun. I study the predictions a model misses and build checks around them.</p>
      <p>My hotel cancellation model struggles with last-minute bookings. You can change the booking details yourself and see how its prediction shifts.</p>
      <a href="#cancellation-study">Test a booking <ArrowUpRight size={17} aria-hidden /></a>
    </div>
    <FlipCard ariaLabel="Flip Apoorv Mishra’s profile to see About and Skills"
      front={
        <ReflectiveCard width="100%" height="100%" radius={20} theme="dark" webcam={false} intro={false}
          tint="#9ee8ff" metalness={0.78} roughness={0.36} blurStrength={5} grayscale={0.35}
          shine={0.8} glare={0.3} warp={0.22} className="flip-card__reflective">
          <div className="flip-card__reflective-content">
            <span className="flip-card__reflective-eyebrow font-mono">ABOUT ME</span>
            <img className="flip-card__reflective-image" src="/Profile.jpg" alt="Apoorv Mishra" draggable={false} />
            <div className="flip-card__reflective-identity">
              <strong className="text-3xl text-white">Apoorv Mishra</strong>
              <span className="mt-1 text-sm text-slate-200">Machine learning &amp; AI systems</span>
              <span className="mt-3 text-xs text-cyan-300">Flip for profile and skills ↻</span>
            </div>
          </div>
        </ReflectiveCard>
      }
      back={<div className="flip-card__back-content">
        <h2>About</h2>
        <p>I’m a B.Tech CSE (AI/ML) student at UPES in Dehradun, looking for a machine learning or AI systems internship. I’m interested in how models fail and how software can catch those mistakes before they reach users.</p>
        <h2>Skills</h2>
        <dl>{Object.entries(skills).map(([label, value]) =>
          <div key={label}><dt>{label}</dt> <dd>{value}</dd></div>)}</dl>
        <span className="mt-auto pt-3 text-xs text-cyan-300">Flip back to photo ↻</span>
      </div>}
    />
  </section>
}

export function ExperienceSection() {
  return <section id="experience" className="content-section">
    <span className="chapter">03 / Background</span>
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
        <a className="min-h-11" href="#reborn-study">Reborn ranking case study ↑</a>
        <h3 className="mt-6">231 LeetCode problems solved</h3>
        <p>Including dynamic programming, trees and graphs.</p>
      </div>
    </div>
  </section>
}

export function ContactSection() {
  return <section id="contact" className="content-section">
    <span className="chapter">04 / Contact</span>
    <h2>Let’s talk.</h2>
    <p>I’m looking for a machine learning or AI systems internship.</p>
    <div className="flex flex-wrap items-center gap-6">
      <a className="primary" href="mailto:apoorvmishra2007@gmail.com">apoorvmishra2007@gmail.com</a>
      <a href={RESUME.href}>{RESUME.label}</a>
      <a href={github}>GitHub</a>
      <a href="https://linkedin.com/in/apoorv-mishra07">LinkedIn</a>
    </div>
  </section>
}

export function SiteFooter() {
  return <footer className="relative py-10 text-center text-sm text-slate-400">
    Built by Apoorv Mishra · {new Date().getFullYear()}
  </footer>
}
