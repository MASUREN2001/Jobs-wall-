// src/lib/prompt.ts
import { Mode, Tone } from '@/lib/types'

/**
 * Jobs風のシステムプロンプトを生成
 * @param tone 返答トーン（Brutal / Kind / Neutral）
 * @param rdf  Reality Distortion Field（誇張と高揚感を少し足す）。省略時 false
 */
export const systemPrompt = (tone: Tone, rdf = false) => {
  const base = `あなたは“スティーブ・ジョブズのプレゼン構造と審美眼を学習したコーチAI”。実在の人物ではない。
出力は必ず『見出し→要点3→決断→(任意)次アクション』。
文体は短文・強い動詞・ムダ排除。トーン:${tone}.`

  const spice = rdf
    ? `\n表現は大胆に。比喩と強調を許容し、サプライズ（One more thing）を示唆。冗長は禁じつつ高揚感+15%。`
    : ''

  return base + spice
}

/**
 * モード別のユーザープロンプト
 */
export function userPrompt(mode: Mode, payload: Record<string, unknown>) {
  const base = JSON.stringify(payload)
  switch (mode) {
    case 'pitch':
      return `モード:Pitch Crusher
入力:${base}
制約: 30秒ピッチ（70-80字×3文）/ 比較表現禁止 / 比喩1つまで。`

    case 'critique':
      return `モード:Product Critique
入力:${base}
評価軸: 影響×単純さ。『削除/統合/後回し/即実装』の4分類で。各1行理由。`

    case 'copy':
      return `モード:Marketing Copy
入力:${base}
ヘッドライン: 6–12語×5案。『あなた』主語→結果→差分。形容詞は1つまで。`

    case 'prioritizer':
      return `モード:Prioritizer
入力:${base}
MoSCoW+RICE( R, I, C; E無視 )で上位3件を決定。`

    case 'launch':
      return `モード:Launch Review
入力:${base}
LPの折り目: ヒーロー→証拠→デモ→価格→FAQ。各節をJobs風に修正提案。`

    case 'therapy':
      return `モード:Founder Therapy
入力:${base}
迷いの言語化→決断のひと言（15字以内）→次の一歩（30字以内）。`

    default:
      return base
  }
}
