import fs from 'fs/promises'
import path from 'path'
import OpenAI from 'openai'

/**
 * 簡易インデクサ: data/corpus/*.md を分割して data/index.json を作成
 */
async function main() {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY!, baseURL: process.env.OPENAI_BASE_URL })
  const dataDir = path.join(process.cwd(), 'data')
  const corpusDir = path.join(dataDir, 'corpus')
  const files = await fs.readdir(corpusDir)
  const chunks: { id: string; title: string; text: string }[] = []
  for (const f of files) {
    if (!f.endsWith('.md')) continue
    const title = f.replace(/\.md$/, '')
    const full = await fs.readFile(path.join(corpusDir, f), 'utf-8')
    for (const [i, piece] of splitIntoChunks(full, 800, 150).entries()) {
      chunks.push({ id: `${title}-${i}`, title, text: piece })
    }
  }
  const embeddings = await client.embeddings.create({
    model: process.env.MODEL_EMBED || 'text-embedding-3-small',
    input: chunks.map(c => c.text)
  })
  const index = chunks.map((c, i) => ({ ...c, embedding: embeddings.data[i].embedding }))
  await fs.mkdir(dataDir, { recursive: true })
  await fs.writeFile(path.join(dataDir, 'index.json'), JSON.stringify(index))
  console.log(`Indexed ${index.length} chunks.`)
}

function splitIntoChunks(text: string, size: number, overlap: number) {
  const out: string[] = []
  let i = 0
  while (i < text.length) {
    out.push(text.slice(i, i + size))
    i += size - overlap
  }
  return out
}

main().catch(e => { console.error(e); process.exit(1) })
