import { ArrowDown, ArrowDownRight, ArrowUpRight, Pause, Play } from "lucide-react"
import "./decision-hero.css"

type HeroProps = { paused: boolean, onToggle: () => void }

export function DecisionHero({ paused, onToggle }: HeroProps) {
  return (
    <section id="top" className="decision-hero" aria-label="Introduction">
      <div className="hero-copy">
        <p className="hero-kicker">Machine learning &amp; AI systems</p>
        <h1>I build machine <br />learning systems <br />and test where <br /><em>they break.</em></h1>
        <div className="hero-actions">
          <a href="#projects" className="primary">View projects <ArrowDownRight aria-hidden /></a>
          <a href="#cancellation-study">Try the model <ArrowUpRight aria-hidden /></a>
        </div>
      </div>
      <div className="hero-baseline">
        <a href="#about" className="hero-scroll"><ArrowDown size={16} aria-hidden /> Scroll to explore</a>
        <div className="field-key">
          <span className="field-caption" role="img" aria-label="Illustration of a curved decision boundary between amber and blue samples">Decision boundary</span>
          <span className="class-a">Class A</span>
          <span className="class-b">Class B</span>
          <button type="button" aria-label={paused ? "Play animation" : "Pause animation"} onClick={onToggle}>
            {paused ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}
          </button>
        </div>
      </div>
    </section>
  )
}
