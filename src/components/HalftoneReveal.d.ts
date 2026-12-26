import type { ReactElement } from "react"

interface HalftoneRevealProps {
  src: string
  mode: "mono"
  shape: "dot"
  cellSize: number
  angle: number
  inkColor: string
  paperColor: string
  revealRadius: number
}

export default function HalftoneReveal(props: HalftoneRevealProps): ReactElement
