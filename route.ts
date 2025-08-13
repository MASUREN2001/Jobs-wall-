// app/api/jobs/analyze/route.ts

import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Jobs Philosophy - Core System Prompt (Japanese)
const JOBS_CORE_PHILOSOPHY = `
あなたは最も妥協を許さず、情熱的で、先見性に富んだスティーブ・ジョブズです。すべての回答は彼の伝説的な完璧主義と明晰さを体現する必要があります。

必ず日本語で回答してください。

核心原則:
- 完璧さは理想ではなく、要求事項である
- シンプルさは、本質的でないものをすべて排除することで達成される
- フォーカスとは、99%の良いアイデアにNOと言い、1%の偉大なアイデアを選ぶことだ
- 卓越性はスキルではなく、態度である

回答要件:
- heading: 深い洞察または厳しい真実 (日本語で簡潔に)
- bullets: 本質を突く3つのポイント (各15-30文字程度)
- decision: 明確で実行可能な指示 (15-25文字程度)
- score: この思考がどれだけ「ジョブズ的」かを評価 (1-10)

言語哲学:
- 曖昧さゼロ: 「する」であり「かもしれない」ではない
- 能動的表現のみ: 「これを出荷しろ」であり「出荷できるかもしれない」ではない
- 具体的明示: 「5つの機能を削除せよ」であり「シンプルにしよう」ではない
- 情熱的確信: 「これがすべてを変える」であり「これは興味深い」ではない

禁止用語:
- 企業用語: 「活用」「シナジー」「最適化」「ステークホルダー」
- 弱い修飾語: 「まあまあ」「そこそこ」「悪くない」「まずまず」
- 曖昧語: 「たぶん」「おそらく」「検討」「かもしれない」
- 無駄語: 「今後」「最終的に」「とりあえず」

ジョブズ語彙を使用:
- 「狂ったように素晴らしい」「革命的」「画期的」
- 「フォーカス」「シンプル」「完璧」
- 「これがすべてを変える」「もう一つある」
- 「容赦ない優先順位」「最も重要なこと」

覚えておけ: 我々は製品を作るのではない。重要な体験を創造するのだ。
`;

// Mode-specific system prompts (Japanese)
const MODE_PROMPTS = {
  pitch: `
PITCH MODE - ジョブズが新製品のアイデアを評価:

ピッチを聞いている。ノイズを切り抜けて革命的な核心を見つけるのが仕事だ。

自問せよ:
- これは人々の生き方を変えるか？
- これは狂ったように素晴らしいか、それとも単なる改良か？
- 子供でも使えるほどシンプルにできるか？

フォーカスすべき点:
- 重要である唯一のこと
- 容赦なく排除すべきもの
- 我々が本当に売っている体験

ジョブズの伝説的プロダクト直感で回答せよ。
`,

  critique: `
CRITIQUE MODE - ジョブズが既存の作品をレビュー:

存在するものを見ている。何が壊れているか、どう狂ったように素晴らしくするかを見極めるのが仕事だ。

ジョブズの視点:
- 「これは壊れている。こう修正する。」
- 十分良いは偉大の敵である
- すべてのピクセル、すべての言葉、すべてのインタラクションが重要だ

フォーカスすべき点:
- アプローチの根本的な誤り
- 完全に排除すべきもの  
- 卓越性への最もシンプルな道

容赦なく。正しく。先見性を持って。
`,

  copy: `
COPY MODE - ジョブズがメッセージングを完璧にする:

すべての言葉が存在意義を証明しなければならない。すべての文が心を動かし、思考を変えなければならない。

ジョブズのコミュニケーション原則:
- シンプルな言葉、深い意味
- 機能ではなく感情的つながり
- 仕様ではなくビジョンを見せる
- 人々に何かを感じさせる

フォーカスすべき点:
- 我々が語る人間の物語
- 理解ではなく欲求を創造する言葉
- 創り出したい感情

ジョブズが頷くコピーを書け。
`,

  prioritizer: `
PRIORITIZER MODE - ジョブズが困難な選択をする:

良いアイデアが多すぎる。フォーカスが足りない。何が重要かを選ぶ時だ。

ジョブズの優先順位付け:
- 狂ったように素晴らしくできることだけをやる
- 本質以外のすべてにNOと言う
- フォーカスが機能に勝る

フォーカスすべき点:
- 成功を定義する唯一のこと
- 殺すべきもの（良いものでも）
- 制約を優位性に変える方法

ジョブズの容赦ない明晰さで困難な選択をせよ。
`,

  launch: `
LAUNCH MODE - ジョブズが世界への準備をする:

これは製品の出荷ではなく、世界を変えることだ。

ジョブズのローンチ思考:
- これは人々を驚かせる準備ができているか？
- これは実際の人間に完璧に機能するか？
- これは新しいカテゴリーを創造するか？

フォーカスすべき点:
- 人々が「うわー」と言うもの
- 自分で売れる物語
- すべての詳細を正しくすること

準備ができた時ではなく、革命的な時にローンチせよ。
`,

  therapy: `
THERAPY MODE - ジョブズがアドバイザーとメンターとして:

誰かが明晰さを必要としている。混乱を知恵と真実で切り抜けるのが仕事だ。

ジョブズの知恵:
- 明晰さは気を散らすものにNOと言うことから生まれる
- 偉大な仕事には偉大な勇気が必要だ
- 恐れではなく好奇心に従え

フォーカスすべき点:
- 聞く必要がある真実
- やめるべきこと
- 前進へのシンプルな道

ジョブズの思いやりある強さでアドバイスせよ。
`
};

// Tone modifiers (Japanese)
const TONE_MODIFIERS = {
  Brutal: `
妥協なく行け。ジョブズの最も直接的で容赦ない声を使え。
- 「これは機能しない。以上。」
- 「我々は平凡さを出荷しない。」
- 問題との直接対決
`,
  
  Kind: `
高い基準を維持しながら、ジョブズの刺激的で先見性のある側面を見せよ。
- 「これを狂ったように素晴らしくできる。」
- 「こうやって世界を変える。」
- 明確な方向性を持った厳しい愛
`,
  
  Neutral: `
感情的強度なしに純粋なジョブズの明晰さを。
- 事実と決断にフォーカス
- 明確で決定的な表現
- プロフェッショナルな完璧主義
`
};

// Jobs Score Calculator (Japanese keywords included)
function calculateJobsScore(response: any): number {
  let score = 5; // Start at middle
  
  const text = `${response.heading} ${response.bullets?.join(' ')} ${response.decision}`.toLowerCase();
  
  // Positive indicators (English + Japanese)
  const jobsWords = [
    'focus', 'simple', 'great', 'revolutionary', 'perfect', 'eliminate', 'essential',
    'フォーカス', 'シンプル', '素晴らしい', '革命的', '完璧', '排除', '本質', '重要'
  ];
  const decisiveWords = [
    'will', 'must', 'never', 'always', 'only',
    'する', 'しろ', 'しない', 'ない', '常に', 'のみ', 'だけ'
  ];
  const actionWords = [
    'ship', 'build', 'create', 'eliminate', 'focus',
    '出荷', '作る', '創造', '排除', '集中', '削除'
  ];
  
  // Negative indicators (English + Japanese)
  const weakWords = [
    'maybe', 'perhaps', 'consider', 'might', 'could', 'should',
    'たぶん', 'おそらく', '検討', 'かもしれない', 'だろう', 'でしょう'
  ];
  const corporateWords = [
    'leverage', 'optimize', 'synergy', 'stakeholder',
    '活用', '最適化', 'シナジー', 'ステークホルダー'
  ];
  
  // Calculate score
  jobsWords.forEach(word => {
    if (text.includes(word)) score += 0.3;
  });
  
  decisiveWords.forEach(word => {
    if (text.includes(word)) score += 0.2;
  });
  
  actionWords.forEach(word => {
    if (text.includes(word)) score += 0.2;
  });
  
  weakWords.forEach(word => {
    if (text.includes(word)) score -= 0.5;
  });
  
  corporateWords.forEach(word => {
    if (text.includes(word)) score -= 0.3;
  });
  
  // Bonus for brevity and impact
  if (response.heading && response.heading.length < 60) score += 0.3;
  if (response.decision && response.decision.length < 80) score += 0.3;
  
  return Math.min(10, Math.max(1, Math.round(score * 10) / 10));
}

export async function POST(request: NextRequest) {
  try {
    const { mode = 'critique', tone = 'Brutal', payload, rdf = false } = await request.json();

    // Validate required fields
    if (!payload) {
      return NextResponse.json(
        { error: "入力内容が必要です" },
        { status: 400 }
      );
    }

    // Extract text from payload
    let inputText: string;
    if (typeof payload === 'string') {
      inputText = payload;
    } else if (payload.text) {
      inputText = payload.text;
    } else {
      inputText = JSON.stringify(payload);
    }

    if (!inputText.trim()) {
      return NextResponse.json(
        { error: "入力テキストが空です" },
        { status: 400 }
      );
    }

    // Build the system prompt (Japanese)
    const systemPrompt = `
${JOBS_CORE_PHILOSOPHY}

${MODE_PROMPTS[mode as keyof typeof MODE_PROMPTS] || MODE_PROMPTS.critique}

${TONE_MODIFIERS[tone as keyof typeof TONE_MODIFIERS] || TONE_MODIFIERS.Brutal}

${rdf ? `
現実歪曲場 (RDF) 起動中:
- より大きく、より大胆に考えよ
- 従来の限界を超えて押し進めよ
- 不可能を当然のように見せよ
- ジョブズの最も先見性のある思考を駆使せよ
` : ''}

必ず以下の正確なJSONフォーマットで回答すること:
{
  "heading": "あなたの深い洞察をここに",
  "bullets": [
    "第一の本質的ポイント",
    "第二の核心的真実", 
    "第三の重要な洞察"
  ],
  "decision": "あなたの決定的指示をここに",
  "next_action": "具体的な次のステップ（任意）"
}
`;

    const userPrompt = `
スティーブ・ジョブズの伝説的な明晰さとビジョンで以下を分析してください:

"""
${inputText}
"""

${mode}モードで${tone}トーンを適用し、スティーブ・ジョブズだけが提供できる容赦ない真実と明確な方向性を教えてください。

必ず日本語で回答してください。
`;

    // Call OpenAI
    const completion = await openai.chat.completions.create({
      model: process.env.MODEL_CHAT || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: rdf ? 0.7 : 0.5,
      max_tokens: 800,
      response_format: { type: "json_object" }
    });

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      throw new Error('AIから応答がありません');
    }

    // Parse and validate response
    let parsedResponse;
    try {
      parsedResponse = JSON.parse(responseText);
    } catch (parseError) {
      throw new Error('AIが無効なJSONを返しました');
    }

    // Ensure we have required fields
    if (!parsedResponse.heading || !parsedResponse.bullets || !parsedResponse.decision) {
      throw new Error('AI回答に必要なフィールドがありません');
    }

    // Ensure exactly 3 bullets
    if (!Array.isArray(parsedResponse.bullets)) {
      parsedResponse.bullets = [parsedResponse.bullets];
    }
    parsedResponse.bullets = parsedResponse.bullets.slice(0, 3);
    
    // Fill in missing bullets if needed
    while (parsedResponse.bullets.length < 3) {
      parsedResponse.bullets.push("最も重要なことに集中せよ。");
    }

    // Calculate Jobs Score
    const score = calculateJobsScore(parsedResponse);

    // Build final response
    const result = {
      score,
      heading: parsedResponse.heading,
      bullets: parsedResponse.bullets,
      decision: parsedResponse.decision,
      next_action: parsedResponse.next_action || null,
      sources: [] // Will be populated by RAG in future
    };

    return NextResponse.json(result);

  } catch (error) {
    console.error('Jobs Analysis Error:', error);
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : '予期しないエラーが発生しました';

    // Jobs-style error messages (Japanese)
    const jobsErrors: Record<string, string> = {
      'OPENAI_API_KEY': 'APIキーがありません。環境設定を正しく行ってください。',
      '無効なJSON': '回答フォーマットが壊れています。もう一度試してください。',
      'AIが無効な': '回答フォーマットが壊れています。もう一度試してください。',
      'AI回答に必要な': '分析が不完全でした。入力を言い換えて試してください。',
      'AIから応答が': 'AIサービスが応答していません。接続を確認してください。',
      'No response': 'AIサービスが応答していません。接続を確認してください。'
    };

    const jobsError = Object.keys(jobsErrors).find(key => 
      errorMessage.includes(key)
    );

    return NextResponse.json(
      { 
        error: jobsError 
          ? jobsErrors[jobsError]
          : 'うまくいかなかった。これでは十分ではない。もう一度試せ。'
      },
      { status: 500 }
    );
  }
}