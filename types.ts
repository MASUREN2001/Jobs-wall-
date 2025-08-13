export type Mode = 'pitch' | 'critique' | 'copy' | 'prioritizer' | 'launch' | 'therapy'
export type Tone = 'Brutal' | 'Kind' | 'Neutral'

export interface AnalyzeInput {
  mode: Mode
  tone: Tone
  payload: Record<string, unknown>
  rdf?: boolean
}

export interface AnalyzeResult {
  score: number
  heading: string
  bullets: string[]
  decision: string
  next_action?: string
  sources?: { id: string; title: string }[]
}