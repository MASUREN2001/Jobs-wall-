import fs from 'fs/promises'
import path from 'path'
import OpenAI from 'openai'

const DATA_DIR = path.join(process.cwd(), 'data')
const INDEX_PATH = path.join(DATA_DIR, 'index.json')

export interface DocChunk { id: string; title: string; text: string; embedding: number[] }

export async function searchRAG(query: string, topK = 4) {
  try {
    const raw = await fs.readFile(INDEX_PATH, 'utf-8')
    const index: DocChunk[] = JSON.parse(raw)
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY!, baseURL: process.env.OPENAI_BASE_URL })
    const emb = await client.embeddings.create({ model: process.env.MODEL_EMBED || 'text-embedding-3-small', input: query })
    const q = emb.data[0].embedding
    const scored = index.map(d => ({ d, s: cosineSim(q, d.embedding) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, topK)
      .map(({ d }) => d)
    return scored
  } catch { return [] }
}

function cosineSim(a: number[], b: number[]) {
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) { dot += a[i]*b[i]; na += a[i]*a[i]; nb += b[i]*b[i] }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-9)
}
