'use client';

import { useState, useEffect, useRef } from 'react';

interface JobsAnalysis {
  score: number;
  heading: string;
  bullets: string[];
  decision: string;
  next_action?: string;
  sources?: Array<{ id: string; title: string }>;
}

export default function JobsWall() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<JobsAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  
  // 対話機能の状態
  const [isInConversation, setIsInConversation] = useState(false);
  const [conversation, setConversation] = useState<Array<{speaker: 'user' | 'jobs', message: string, timestamp: number}>>([]);
  const [conversationInput, setConversationInput] = useState('');
  const [isJobsThinking, setIsJobsThinking] = useState(false);
  
  // 診断機能の状態
  const [isInDiagnosis, setIsInDiagnosis] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [diagnosisAnswers, setDiagnosisAnswers] = useState<number[]>([]);
  const [diagnosisResult, setDiagnosisResult] = useState<any>(null);
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const conversationInputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus on mount
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  // Show result with animation
  useEffect(() => {
    if (result) {
      setTimeout(() => setShowResult(true), 100);
    } else {
      setShowResult(false);
    }
  }, [result]);

  // ジョブズ度に応じた名言集（英語＋日本語）
  const jobsQuotesByScore = {
    // 1-3点: 厳しい現実/改善が必要
    low: [
      {
        en: "This is shit. We need to make it insanely great.",
        ja: "これはひどい。狂ったように素晴らしくしなければならない。"
      },
      {
        en: "Focus is about saying no.",
        ja: "フォーカスとは、NOと言うことだ。"
      },
      {
        en: "Simplicity is the ultimate sophistication.",
        ja: "シンプルさこそ、究極の洗練である。"
      },
      {
        en: "We don't ship junk.",
        ja: "我々はガラクタを出荷しない。"
      },
      {
        en: "Good enough isn't good enough.",
        ja: "十分良いでは、十分ではない。"
      },
      {
        en: "That's not good enough. We need to do better.",
        ja: "それでは十分ではない。もっと良くする必要がある。"
      }
    ],
    
    // 4-6点: 建設的/改善への道筋
    medium: [
      {
        en: "Innovation distinguishes between a leader and a follower.",
        ja: "イノベーションが、リーダーとフォロワーを分ける。"
      },
      {
        en: "Design is not just what it looks like. Design is how it works.",
        ja: "デザインとは見た目だけではない。どう機能するかだ。"
      },
      {
        en: "Quality is more important than quantity.",
        ja: "量より質が重要だ。"
      },
      {
        en: "We're here to put a dent in the universe.",
        ja: "我々は宇宙に衝撃を与えるためにここにいる。"
      },
      {
        en: "Great products are a triumph of taste.",
        ja: "偉大な製品は、センスの勝利だ。"
      },
      {
        en: "The cure for Apple is not cost-cutting. The cure is to innovate our way out of the current predicament.",
        ja: "Appleの治療法はコスト削減ではない。現在の困難からイノベーションで抜け出すことだ。"
      }
    ],
    
    // 7-8点: 励まし/前向きな評価
    high: [
      {
        en: "Stay hungry, stay foolish.",
        ja: "ハングリーであれ、愚かであれ。"
      },
      {
        en: "Think different.",
        ja: "違うことを考えよう。"
      },
      {
        en: "Your work is going to fill a large part of your life, and the only way to be truly satisfied is to do what you believe is great work.",
        ja: "あなたの仕事は人生の大部分を占める。真に満足する唯一の方法は、素晴らしい仕事だと信じることをすることだ。"
      },
      {
        en: "The people who are crazy enough to think they can change the world are the ones who do.",
        ja: "世界を変えられると本気で思う人たちが、実際に世界を変えているのです。"
      },
      {
        en: "We don't get a chance to do that many things, and every one should be really excellent.",
        ja: "我々にはそんなに多くのことをする機会はない。だからこそ、すべてが本当に素晴らしくなければならない。"
      },
      {
        en: "Be a yardstick of quality. Some people aren't used to an environment where excellence is expected.",
        ja: "品質の基準となれ。卓越性が期待される環境に慣れていない人もいる。"
      }
    ],
    
    // 9-10点: 最高の称賛/インスピレーション
    excellent: [
      {
        en: "This is insanely great! This changes everything.",
        ja: "これは狂ったように素晴らしい！すべてを変える。"
      },
      {
        en: "One more thing...",
        ja: "もう一つ..."
      },
      {
        en: "We've always been shameless about stealing great ideas.",
        ja: "我々は常に、偉大なアイデアを盗むことを恥じてこなかった。"
      },
      {
        en: "I'm convinced that about half of what separates successful entrepreneurs from the non-successful ones is pure perseverance.",
        ja: "成功する起業家とそうでない起業家を分ける要因の半分は、純粋な忍耐力だと確信している。"
      },
      {
        en: "Being the richest man in the cemetery doesn't matter to me. Going to bed at night saying we've done something wonderful... that's what matters to me.",
        ja: "墓場で一番の金持ちになることは私には重要ではない。夜眠りにつくとき、素晴らしいことをしたと言えること...それが私にとって重要なのです。"
      },
      {
        en: "Sometimes when you innovate, you make mistakes. It is best to admit them quickly, and get on with improving your other innovations.",
        ja: "イノベーションを起こすとき、間違いを犯すことがある。それを素早く認めて、他のイノベーションの改善に取り組むのが最善だ。"
      },
      {
        en: "Innovation has nothing to do with how many R&D dollars you have. It's about the people you have, how you're led, and how much you get it.",
        ja: "イノベーションは研究開発費の額とは関係ない。どんな人材がいるか、どうリードされているか、どれだけ理解しているかだ。"
      }
    ]
  };

  // ジョブズ度に応じて適切な名言を選択する関数
  const getQuoteByScore = (score: number) => {
    let category: keyof typeof jobsQuotesByScore;
    
    if (score >= 9) {
      category = 'excellent';
    } else if (score >= 7) {
      category = 'high';
    } else if (score >= 4) {
      category = 'medium';
    } else {
      category = 'low';
    }
    
    const quotes = jobsQuotesByScore[category];
    return quotes[Math.floor(Math.random() * quotes.length)];
  };

  // 診断機能
  const diagnosisQuestions = [
    {
      question: "新しいアプリの機能を100個思いつきました。あなたなら？",
      options: [
        { text: "全部実装して豊富な機能をアピール", scores: { innovator: 1, decisive: 1 } },
        { text: "10個に絞って質の高い機能を作る", scores: { perfectionist: 1, focus: 1 } },
        { text: "3つに絞って完璧に作り込む", scores: { focus: 2, perfectionist: 1 } },
        { text: "1つだけ選んで究極にシンプルに", scores: { simplicity: 2, focus: 1 } }
      ]
    },
    {
      question: "部下が「まあまあ良い出来です」と報告してきました。",
      options: [
        { text: "「まあまあ」は禁止。完璧になるまでやり直し", scores: { perfectionist: 2, decisive: 1 } },
        { text: "具体的な改善点を詳細に指示する", scores: { perfectionist: 1, experience: 1 } },
        { text: "ユーザーにとってどうかを考えさせる", scores: { experience: 2, simplicity: 1 } },
        { text: "とりあえずリリースして反応を見る", scores: { decisive: 2, innovator: 1 } }
      ]
    },
    {
      question: "競合他社が画期的な新機能をリリースしました。",
      options: [
        { text: "同じ機能をより良く作って対抗", scores: { perfectionist: 2 } },
        { text: "全く違うアプローチで差別化", scores: { innovator: 2, focus: 1 } },
        { text: "競合のことは無視してユーザーに集中", scores: { experience: 2, focus: 1 } },
        { text: "そもそもその機能が必要か疑う", scores: { simplicity: 2, decisive: 1 } }
      ]
    },
    {
      question: "チームメンバーから「複雑すぎて分からない」と言われました。",
      options: [
        { text: "理解するまで何度でも説明する", scores: { perfectionist: 1, experience: 1 } },
        { text: "もっと簡単な方法を考え直す", scores: { simplicity: 2, experience: 1 } },
        { text: "本質的な部分だけに削ぎ落とす", scores: { simplicity: 1, focus: 2 } },
        { text: "分からない人は向いていない", scores: { decisive: 2, perfectionist: 1 } }
      ]
    },
    {
      question: "デザイナーが「この色の方が美しいです」と提案してきました。",
      options: [
        { text: "美しさよりも機能性を重視", scores: { simplicity: 1, experience: 1 } },
        { text: "なぜその色なのか理由を聞く", scores: { perfectionist: 1, decisive: 1 } },
        { text: "ユーザーがどう感じるかで判断", scores: { experience: 2, simplicity: 1 } },
        { text: "既存の統一感を保つことを優先", scores: { perfectionist: 2, focus: 1 } }
      ]
    },
    {
      question: "プロジェクトの締切が迫っていますが、まだ満足できません。",
      options: [
        { text: "完璧になるまで締切を延期", scores: { perfectionist: 2, decisive: 1 } },
        { text: "80%の完成度でリリース", scores: { decisive: 2, focus: 1 } },
        { text: "最も重要な機能だけに集中", scores: { focus: 2, simplicity: 1 } },
        { text: "ユーザーの反応を見て改善", scores: { experience: 2, innovator: 1 } }
      ]
    },
    {
      question: "技術チームが「技術的に実現困難」と言ってきました。",
      options: [
        { text: "方法を変えて必ず実現させる", scores: { decisive: 2, perfectionist: 1 } },
        { text: "別のアプローチを一緒に考える", scores: { innovator: 2, experience: 1 } },
        { text: "本当に必要な機能か再検討", scores: { simplicity: 2, focus: 1 } },
        { text: "技術的制約を受け入れて調整", scores: { experience: 1, decisive: 1 } }
      ]
    },
    {
      question: "マーケティングチームが「もっと機能を増やして差別化を」と要求してきました。",
      options: [
        { text: "機能ではなく体験で差別化", scores: { experience: 2, simplicity: 1 } },
        { text: "1つの機能を圧倒的に良くする", scores: { perfectionist: 2, focus: 1 } },
        { text: "マーケの意見は無視する", scores: { decisive: 2, focus: 1 } },
        { text: "革新的な新しいコンセプトを提案", scores: { innovator: 2, decisive: 1 } }
      ]
    },
    {
      question: "ユーザーテストで「使い方が分からない」という意見が多数出ました。",
      options: [
        { text: "チュートリアルを充実させる", scores: { perfectionist: 1, experience: 1 } },
        { text: "UIを根本的に見直す", scores: { simplicity: 2, experience: 1 } },
        { text: "説明不要な直感的デザインに変更", scores: { simplicity: 2, perfectionist: 1 } },
        { text: "ユーザーに慣れてもらう", scores: { decisive: 1, focus: 1 } }
      ]
    },
    {
      question: "最後の質問です。あなたにとって最も重要なことは？",
      options: [
        { text: "世界を変える革新的なプロダクト", scores: { innovator: 2, decisive: 1 } },
        { text: "ユーザーが愛する完璧な体験", scores: { experience: 2, perfectionist: 1 } },
        { text: "本質を突くシンプルな解決策", scores: { simplicity: 2, focus: 1 } },
        { text: "一点集中による圧倒的な品質", scores: { perfectionist: 2, focus: 2 } }
      ]
    }
  ];

  const startDiagnosis = () => {
    setIsInDiagnosis(true);
    setCurrentQuestion(0);
    setDiagnosisAnswers([]);
    setDiagnosisResult(null);
  };

  const answerQuestion = (optionIndex: number) => {
    const newAnswers = [...diagnosisAnswers, optionIndex];
    setDiagnosisAnswers(newAnswers);

    if (currentQuestion < diagnosisQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      // 診断完了 - 結果を計算
      calculateResult(newAnswers);
    }
  };

  const calculateResult = async (answers: number[]) => {
    setIsDiagnosing(true);

    // スコア計算
    const scores = {
      perfectionist: 0,
      innovator: 0,
      simplicity: 0,
      focus: 0,
      experience: 0,
      decisive: 0
    };

    answers.forEach((answerIndex, questionIndex) => {
      const question = diagnosisQuestions[questionIndex];
      const selectedOption = question.options[answerIndex];
      
      Object.entries(selectedOption.scores).forEach(([type, points]) => {
        scores[type as keyof typeof scores] += points;
      });
    });

    // 最高スコアのタイプを判定
    const maxScore = Math.max(...Object.values(scores));
    const primaryType = Object.entries(scores).find(([_, score]) => score === maxScore)?.[0];

    // レア結果判定
    const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0);
    const averageScore = totalScore / 6;
    const isRare = checkRareResult(scores, averageScore);

    const result = {
      primaryType,
      scores,
      totalScore,
      averageScore,
      isRare,
      rareType: isRare.type,
      percentage: Math.round((maxScore / totalScore) * 100)
    };

    // 2秒待ってからresult表示（演出）
    setTimeout(() => {
      setDiagnosisResult(result);
      setIsDiagnosing(false);
    }, 2000);
  };

  const checkRareResult = (scores: any, averageScore: number) => {
    const highScores = Object.values(scores).filter((score: any) => score >= averageScore * 1.3).length;
    const lowScores = Object.values(scores).filter((score: any) => score <= averageScore * 0.3).length;
    
    // 真のジョブズ（全カテゴリ高得点）
    if (highScores >= 5) {
      return { isRare: true, type: 'true_jobs', rarity: '1%' };
    }
    
    // 反ジョブズ（全カテゴリ低得点）
    if (lowScores >= 5) {
      return { isRare: true, type: 'anti_jobs', rarity: '2%' };
    }
    
    // バランス型ジョブズ（全カテゴリ均等）
    const variance = Object.values(scores).reduce((sum: number, score: any) => sum + Math.pow(score - averageScore, 2), 0) / 6;
    if (variance < 2) {
      return { isRare: true, type: 'balanced_jobs', rarity: '5%' };
    }
    
    // 極端ジョブズ（1つだけ異常に高い）
    const maxScore = Math.max(...Object.values(scores));
    if (maxScore >= averageScore * 2) {
      return { isRare: true, type: 'extreme_jobs', rarity: '8%' };
    }

    return { isRare: false, type: null, rarity: null };
  };

  const shareDiagnosis = (platform: string) => {
    if (!diagnosisResult) return;

    const typeNames = {
      perfectionist: '完璧主義者ジョブズ',
      innovator: '革新者ジョブズ', 
      simplicity: 'シンプル主義者ジョブズ',
      focus: 'フォーカス型ジョブズ',
      experience: '体験重視ジョブズ',
      decisive: '決断者ジョブズ'
    };

    const rareNames = {
      true_jobs: '真のジョブズ（超レア）',
      anti_jobs: '反ジョブズ（ネタ枠）',
      balanced_jobs: 'バランス型ジョブズ（レア）',
      extreme_jobs: '極端ジョブズ（レア）'
    };

    const resultText = diagnosisResult.isRare 
      ? `私は「${rareNames[diagnosisResult.rareType as keyof typeof rareNames]}」でした！（出現率${diagnosisResult.isRare.rarity}）`
      : `私は「${typeNames[diagnosisResult.primaryType as keyof typeof typeNames]}」でした！`;

    const shareText = `${resultText}\n\nあなたも診断してみて！\n#JobsWall #ジョブズ度診断`;
    const shareUrl = window.location.href;

    switch (platform) {
      case 'twitter':
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`, '_blank');
        break;
      case 'copy':
        navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        break;
    }
  };

  const endDiagnosis = () => {
    setIsInDiagnosis(false);
    setCurrentQuestion(0);
    setDiagnosisAnswers([]);
    setDiagnosisResult(null);
  };

  // 対話機能
  const startConversation = () => {
    setIsInConversation(true);
    setConversation([
      {
        speaker: 'jobs',
        message: 'その分析について、もう少し詳しく聞かせてくれ。一番の課題は何だと思う？',
        timestamp: Date.now()
      }
    ]);
  };

  const sendToJobs = async (userMessage: string) => {
    if (!userMessage.trim() || !result) return;

    // ユーザーメッセージを追加
    const newUserMessage = {
      speaker: 'user' as const,
      message: userMessage,
      timestamp: Date.now()
    };
    
    setConversation(prev => [...prev, newUserMessage]);
    setConversationInput('');
    setIsJobsThinking(true);

    try {
      // 会話履歴を構築
      const conversationContext = conversation
        .map(c => `${c.speaker === 'jobs' ? 'Jobs' : 'User'}: ${c.message}`)
        .join('\n');

      const response = await fetch('/api/jobs/conversation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          context: conversationContext,
          originalAnalysis: result,
          conversationLength: conversation.length
        }),
      });

      const data = await response.json();

      if (response.ok) {
        const jobsResponse = {
          speaker: 'jobs' as const,
          message: data.message,
          timestamp: Date.now()
        };
        setConversation(prev => [...prev, jobsResponse]);
      } else {
        throw new Error(data.error || 'ジョブズが応答できませんでした');
      }
    } catch (err) {
      const errorResponse = {
        speaker: 'jobs' as const,
        message: 'すまない、少し考えがまとまらない。もう一度言ってくれ。',
        timestamp: Date.now()
      };
      setConversation(prev => [...prev, errorResponse]);
    } finally {
      setIsJobsThinking(false);
    }
  };

  const endConversation = () => {
    setIsInConversation(false);
    setConversation([]);
    setConversationInput('');
  };

  const handleConversationKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      sendToJobs(conversationInput);
    }
  };

  // プレゼンテーション用のスライド生成
  const generateSlides = (result: JobsAnalysis) => {
    const quote = getQuoteByScore(result.score);
    
    return [
      // スライド 1: オープニング
      {
        type: 'opening',
        content: result.heading,
        subtitle: `ジョブズ度: ${result.score}/10`
      },
      // スライド 2-4: 要点
      ...result.bullets.map((bullet, index) => ({
        type: 'bullet',
        content: bullet,
        number: index + 1
      })),
      // スライド 5: 決断
      {
        type: 'decision',
        content: result.decision
      },
      // スライド 6: 名言
      {
        type: 'quote',
        content: quote.en,
        subtitle: quote.ja
      },
      // スライド 7: One more thing (次のアクション)
      ...(result.next_action ? [{
        type: 'onemorething',
        content: result.next_action
      }] : [])
    ];
  };

  // プレゼンモード開始
  const startPresentation = () => {
    setIsPresentationMode(true);
    setCurrentSlide(0);
    // フルスクリーン要求（オプション）
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(console.log);
    }
  };

  // プレゼンモード終了
  const exitPresentation = () => {
    setIsPresentationMode(false);
    setCurrentSlide(0);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(console.log);
    }
  };

  // 次のスライド
  const nextSlide = () => {
    if (!result) return;
    const slides = generateSlides(result);
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    }
  };

  // 前のスライド
  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  // キーボードイベント処理
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPresentationMode) {
        switch (e.key) {
          case 'ArrowRight':
          case ' ':
            e.preventDefault();
            nextSlide();
            break;
          case 'ArrowLeft':
            e.preventDefault();
            prevSlide();
            break;
          case 'Escape':
            e.preventDefault();
            exitPresentation();
            break;
        }
      }
    };

    // タッチジェスチャー対応
    let touchStartX = 0;
    let touchEndX = 0;

    const handleTouchStart = (e: TouchEvent) => {
      if (isPresentationMode) {
        touchStartX = e.changedTouches[0].screenX;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (isPresentationMode) {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
      }
    };

    const handleSwipe = () => {
      const swipeThreshold = 50;
      const difference = touchStartX - touchEndX;

      if (Math.abs(difference) > swipeThreshold) {
        if (difference > 0) {
          // 左スワイプ = 次のスライド
          nextSlide();
        } else {
          // 右スワイプ = 前のスライド
          prevSlide();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isPresentationMode, currentSlide, result]);

  const analyze = async () => {
    if (!input.trim()) return;
    
    setIsAnalyzing(true);
    setError(null);
    setResult(null);
    setShowResult(false);

    try {
      const response = await fetch('/api/jobs/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mode: 'critique', // Default to critique for Jobs-like intensity
          tone: 'Brutal',   // Always brutal - this is Jobs
          payload: typeof input === 'string' ? { text: input } : JSON.parse(input),
          rdf: true // Reality Distortion Field ON
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Analysis failed');
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      analyze();
    }
    
    if (e.key === 'Escape') {
      setInput('');
      setResult(null);
      setError(null);
    }
  };

  const clearAll = () => {
    setInput('');
    setResult(null);
    setError(null);
    setShowResult(false);
    setIsInConversation(false);
    setConversation([]);
    setConversationInput('');
    setIsInDiagnosis(false);
    setCurrentQuestion(0);
    setDiagnosisAnswers([]);
    setDiagnosisResult(null);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
        
        {/* Header */}
        <header className="py-8 md:py-12 px-4 md:px-8 text-center">
          <h1 className="text-3xl md:text-5xl font-bold text-black tracking-tight mb-2 md:mb-3 animate-fade-in font-display">
            Jobs Wall
          </h1>
          <p className="text-lg md:text-xl text-gray-600 font-medium animate-fade-in-delay">
            違うことを考えよう。明確に考えよう。
          </p>
        </header>

        {/* Main Content */}
        <main className="max-w-5xl mx-auto px-4 md:px-8 pb-16 md:pb-20">
          
          {/* Input Section */}
          <div className="mb-8 md:mb-16 animate-slide-up">
            <div className="bg-white rounded-2xl md:rounded-3xl shadow-lg hover:shadow-xl transition-all duration-500 overflow-hidden group">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="プロダクトのアイデア、ビジネス戦略、デザインの判断など、ジョブズの洞察が欲しい内容を入力してください..."
                className="w-full h-64 md:h-96 text-lg md:text-2xl leading-relaxed p-6 md:p-12
                           border-none resize-none outline-none font-text
                           bg-transparent text-gray-900 placeholder:text-gray-400
                           selection:bg-blue-100 transition-all duration-300
                           group-hover:bg-gray-50/30"
                style={{ 
                  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
                  caretColor: '#007AFF'
                }}
              />
              
              {/* Input Footer */}
              <div className="px-6 md:px-12 pb-4 md:pb-8 flex flex-col sm:flex-row justify-between items-center gap-2 transition-all duration-300">
                <div className="text-gray-400 text-sm md:text-lg transition-colors duration-300 group-hover:text-gray-600">
                  {input.length} 文字
                </div>
                <div className="text-gray-400 text-sm md:text-lg transition-colors duration-300 group-hover:text-gray-600">
                  ⌘ + Enter で分析
                </div>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex justify-center mb-12 md:mb-20">
            <button
              onClick={analyze}
              disabled={!input.trim() || isAnalyzing}
              className="analyze-button group relative w-24 h-24 md:w-40 md:h-40 rounded-full bg-black 
                         hover:bg-gray-800 disabled:bg-gray-300
                         transition-all duration-500 shadow-2xl
                         hover:shadow-3xl hover:scale-105
                         disabled:scale-100 disabled:shadow-xl
                         focus:outline-none focus:ring-4 focus:ring-blue-500/50
                         active:scale-95"
            >
              {isAnalyzing ? (
                <div className="flex flex-col items-center justify-center h-full">
                  <div className="w-6 h-6 md:w-10 md:h-10 border-2 md:border-3 border-white border-t-transparent 
                                  rounded-full animate-spin mb-1 md:mb-2" />
                  <span className="text-white text-xs md:text-sm font-medium animate-pulse">
                    分析中...
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full transition-all duration-300 group-hover:scale-110">
                  <span className="text-white text-lg md:text-2xl font-semibold mb-0 md:mb-1">
                    分析
                  </span>
                  <span className="text-gray-300 text-xs md:text-sm">
                    Jobs モード
                  </span>
                </div>
              )}
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-8 md:mb-12 bg-red-50 border-l-4 border-red-500 p-6 md:p-8 rounded-r-2xl animate-slide-in-left">
              <p className="text-red-800 text-lg md:text-xl font-medium">
                {error}
              </p>
            </div>
          )}

          {/* Results Display */}
          {result && (
            <div className={`bg-white rounded-2xl md:rounded-3xl shadow-lg overflow-hidden transition-all duration-700 transform ${
              showResult ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-8 scale-95'
            }`}>
              <div className="p-6 md:p-12">
                
                {/* Score Badge */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 md:mb-8">
                  <div className={`bg-black text-white px-4 py-2 md:px-6 md:py-3 rounded-full transition-all duration-500 transform ${
                    showResult ? 'scale-100 rotate-0' : 'scale-75 rotate-12'
                  }`}>
                    <span className="text-sm md:text-lg font-bold">
                      ジョブズ度: {result.score}/10
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-3">
                    {/* 診断ボタン */}
                    <button
                      onClick={startDiagnosis}
                      className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 md:px-6 md:py-3 rounded-full 
                                 transition-all duration-300 shadow-lg hover:shadow-xl
                                 flex items-center gap-2 text-sm md:text-base font-medium"
                    >
                      ジョブズ度診断
                    </button>
                    
                    {/* 対話開始ボタン */}
                    <button
                      onClick={startConversation}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 md:px-6 md:py-3 rounded-full 
                                 transition-all duration-300 shadow-lg hover:shadow-xl
                                 flex items-center gap-2 text-sm md:text-base font-medium"
                    >
                      対話する
                    </button>
                    
                    {/* プレゼンモードボタン */}
                    <button
                      onClick={startPresentation}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 md:px-6 md:py-3 rounded-full 
                                 transition-all duration-300 shadow-lg hover:shadow-xl
                                 flex items-center gap-2 text-sm md:text-base font-medium"
                    >
                      プレゼンモード
                    </button>
                    
                    <button
                      onClick={clearAll}
                      className="text-gray-400 hover:text-gray-600 text-xl md:text-2xl transition-all duration-300 hover:scale-110 active:scale-95 p-2"
                    >
                      ×
                    </button>
                  </div>
                </div>
                
                {/* Heading */}
                <h2 className={`text-2xl md:text-4xl font-bold text-black leading-tight mb-8 md:mb-10 transition-all duration-700 delay-200 transform font-display ${
                  showResult ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                }`}>
                  "{result.heading}"
                </h2>
                
                {/* Core Points */}
                <div className="space-y-6 md:space-y-8 mb-8 md:mb-12">
                  {result.bullets?.map((bullet, i) => (
                    <div 
                      key={i} 
                      className={`flex items-start space-x-4 md:space-x-6 group transition-all duration-700 transform ${
                        showResult ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
                      }`}
                      style={{ transitionDelay: `${300 + i * 150}ms` }}
                    >
                      <div className="w-2 h-2 md:w-3 md:h-3 bg-black rounded-full mt-3 md:mt-4 flex-shrink-0 
                                      group-hover:scale-125 transition-transform duration-300" />
                      <p className="text-lg md:text-2xl text-gray-800 leading-relaxed font-medium">
                        {bullet}
                      </p>
                    </div>
                  ))}
                </div>
                
                {/* Decision */}
                <div className={`pt-6 md:pt-8 border-t-2 border-gray-100 transition-all duration-700 delay-700 transform ${
                  showResult ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                }`}>
                  <div className="bg-gray-50 rounded-xl md:rounded-2xl p-6 md:p-8 hover:bg-gray-100 transition-colors duration-300">
                    <h3 className="text-sm md:text-lg font-semibold text-gray-600 mb-3 md:mb-4 uppercase tracking-wide">
                      ジョブズの決断
                    </h3>
                    <p className="text-xl md:text-3xl font-bold text-black leading-relaxed">
                      {result.decision}
                    </p>
                  </div>
                </div>
                
                {/* Next Action */}
                {result.next_action && (
                  <div className={`mt-6 md:mt-8 pt-6 md:pt-8 border-t border-gray-100 transition-all duration-700 delay-900 transform ${
                    showResult ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                  }`}>
                    <h3 className="text-sm md:text-lg font-semibold text-gray-600 mb-3 md:mb-4 uppercase tracking-wide">
                      次のアクション
                    </h3>
                    <p className="text-lg md:text-xl text-gray-800 leading-relaxed">
                      {result.next_action}
                    </p>
                  </div>
                )}
                
                {/* ジョブズの名言 */}
                <div className={`mt-8 md:mt-12 pt-6 md:pt-8 border-t border-gray-100 text-center transition-all duration-700 delay-1000 transform ${
                  showResult ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                }`}>
                  <div className={`rounded-xl md:rounded-2xl p-6 md:p-8 ${
                    result.score >= 9 ? 'bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200' :
                    result.score >= 7 ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200' :
                    result.score >= 4 ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200' :
                    'bg-gradient-to-r from-red-50 to-pink-50 border border-red-200'
                  }`}>
                    {(() => {
                      const quote = getQuoteByScore(result.score);
                      return (
                        <>
                          {/* 英語 */}
                          <p className="text-lg md:text-xl italic text-gray-800 leading-relaxed mb-3 md:mb-4 font-medium">
                            "{quote.en}"
                          </p>
                          {/* 日本語訳 */}
                          <p className="text-base md:text-lg text-gray-600 leading-relaxed mb-4 md:mb-6">
                            「{quote.ja}」
                          </p>
                          {/* スコア別のラベル */}
                          <div className="flex items-center justify-center gap-3 mb-3">
                            <span className={`text-sm md:text-base font-semibold px-3 py-1 rounded-full ${
                              result.score >= 9 ? 'bg-green-100 text-green-800' :
                              result.score >= 7 ? 'bg-blue-100 text-blue-800' :
                              result.score >= 4 ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {result.score >= 9 ? 'Excellent' :
                               result.score >= 7 ? 'Great Job' :
                               result.score >= 4 ? 'Keep Going' :
                               'Challenge'}
                            </span>
                          </div>
                          <p className="text-sm md:text-base text-gray-500 font-medium">
                            — Steve Jobs
                          </p>
                        </>
                      );
                    })()}
                  </div>
                </div>
                
              </div>
            </div>
          )}

          {/* ジョブズとの対話モード */}
          {isInConversation && result && (
            <div className={`mt-8 bg-gray-900 rounded-2xl md:rounded-3xl shadow-lg overflow-hidden transition-all duration-700 transform ${
              isInConversation ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-8 scale-95'
            }`}>
              <div className="p-6 md:p-8">
                
                {/* 対話ヘッダー */}
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl md:text-2xl font-bold text-white">
                    ジョブズとの対話
                  </h3>
                  <button
                    onClick={endConversation}
                    className="text-gray-400 hover:text-gray-200 text-xl transition-colors duration-300 p-2"
                  >
                    ×
                  </button>
                </div>

                {/* 会話履歴 */}
                <div className="bg-black rounded-xl p-6 mb-6 max-h-96 overflow-y-auto">
                  <div className="space-y-4">
                    {conversation.map((msg, index) => (
                      <div key={index} className={`flex ${msg.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] p-4 rounded-2xl ${
                          msg.speaker === 'user' 
                            ? 'bg-blue-600 text-white ml-4' 
                            : 'bg-gray-800 text-gray-100 mr-4'
                        }`}>
                          {msg.speaker === 'jobs' && (
                            <div className="text-xs text-gray-400 mb-2 font-medium">Steve Jobs</div>
                          )}
                          <p className="text-sm md:text-base leading-relaxed">{msg.message}</p>
                        </div>
                      </div>
                    ))}
                    
                    {/* ジョブズが考え中 */}
                    {isJobsThinking && (
                      <div className="flex justify-start">
                        <div className="bg-gray-800 text-gray-100 p-4 rounded-2xl mr-4">
                          <div className="text-xs text-gray-400 mb-2 font-medium">Steve Jobs</div>
                          <div className="flex items-center gap-2">
                            <div className="flex gap-1">
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                            </div>
                            <span className="text-sm text-gray-400">考え中...</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 入力エリア */}
                <div className="flex gap-3">
                  <textarea
                    ref={conversationInputRef}
                    value={conversationInput}
                    onChange={(e) => setConversationInput(e.target.value)}
                    onKeyDown={handleConversationKeyDown}
                    placeholder="ジョブズに質問や意見を伝えてください..."
                    className="flex-1 p-4 bg-gray-800 text-white rounded-xl border border-gray-700 
                               resize-none outline-none focus:border-blue-500 transition-colors duration-300
                               text-sm md:text-base"
                    rows={3}
                    disabled={isJobsThinking}
                  />
                  <button
                    onClick={() => sendToJobs(conversationInput)}
                    disabled={!conversationInput.trim() || isJobsThinking}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 
                               text-white rounded-xl font-medium transition-colors duration-300
                               self-end"
                  >
                    送信
                  </button>
                </div>

                {/* 操作ヒント */}
                <div className="text-center mt-4">
                  <p className="text-gray-400 text-sm">
                    Cmd/Ctrl + Enter で送信
                  </p>
                </div>

              </div>
            </div>
          )}

          {/* ジョブズ度診断モード */}
          {isInDiagnosis && (
            <div className={`mt-8 bg-gradient-to-br from-purple-900 to-indigo-900 rounded-2xl md:rounded-3xl shadow-lg overflow-hidden transition-all duration-700 transform ${
              isInDiagnosis ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-8 scale-95'
            }`}>
              
              {/* 診断中の場合 */}
              {isDiagnosing && (
                <div className="p-8 md:p-16 text-center">
                  <div className="mb-8">
                    <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
                      ジョブズが分析中...
                    </h3>
                    <div className="flex justify-center gap-2 mb-6">
                      <div className="w-4 h-4 bg-white rounded-full animate-bounce"></div>
                      <div className="w-4 h-4 bg-white rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                      <div className="w-4 h-4 bg-white rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    </div>
                    <p className="text-purple-200 text-lg">
                      あなたの回答を元に、ジョブズタイプを判定しています...
                    </p>
                  </div>
                </div>
              )}

              {/* 診断結果の場合 */}
              {diagnosisResult && !isDiagnosing && (
                <div className="p-6 md:p-12">
                  
                  {/* レア結果の特別表示 */}
                  {diagnosisResult.isRare && (
                    <div className="text-center mb-8 p-6 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl">
                      <h2 className="text-2xl md:text-4xl font-bold text-black mb-2">
                        ✨ RARE RESULT ✨
                      </h2>
                      <p className="text-lg md:text-xl text-black font-bold">
                        出現率 {diagnosisResult.isRare.rarity}
                      </p>
                    </div>
                  )}

                  {/* 診断結果ヘッダー */}
                  <div className="text-center mb-8">
                    <h3 className="text-xl md:text-2xl font-bold text-white mb-6">
                      🎉 診断結果
                    </h3>
                    
                    <div className="bg-black rounded-2xl p-8 mb-6">
                      <h2 className="text-2xl md:text-4xl font-bold text-white mb-4">
                        あなたは...
                      </h2>
                      <div className="text-3xl md:text-5xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
                        {(() => {
                          const typeNames = {
                            perfectionist: '完璧主義者ジョブズ',
                            innovator: '革新者ジョブズ', 
                            simplicity: 'シンプル主義者ジョブズ',
                            focus: 'フォーカス型ジョブズ',
                            experience: '体験重視ジョブズ',
                            decisive: '決断者ジョブズ'
                          };

                          const rareNames = {
                            true_jobs: '真のジョブズ',
                            anti_jobs: '反ジョブズ',
                            balanced_jobs: 'バランス型ジョブズ',
                            extreme_jobs: '極端ジョブズ'
                          };

                          return diagnosisResult.isRare 
                            ? rareNames[diagnosisResult.rareType as keyof typeof rareNames]
                            : typeNames[diagnosisResult.primaryType as keyof typeof typeNames];
                        })()}
                      </div>
                      <p className="text-white text-lg mt-4">
                        です！
                      </p>
                    </div>
                  </div>

                  {/* スコア詳細 */}
                  <div className="bg-white rounded-2xl p-6 md:p-8 mb-8">
                    <h4 className="text-xl font-bold text-black mb-6 text-center">
                      📊 あなたのジョブズ度内訳
                    </h4>
                    
                    <div className="space-y-4">
                      {Object.entries(diagnosisResult.scores).map(([type, score]: [string, any]) => {
                        const typeLabels = {
                          perfectionist: '🔥 完璧主義',
                          innovator: '⚡ 革新性',
                          simplicity: '✂️ シンプル',
                          focus: '🎯 フォーカス',
                          experience: '💎 体験重視',
                          decisive: '⚔️ 決断力'
                        };
                        
                        const percentage = Math.round((score / diagnosisResult.totalScore) * 100);
                        
                        return (
                          <div key={type} className="flex items-center gap-4">
                            <div className="w-24 text-sm font-medium text-gray-700">
                              {typeLabels[type as keyof typeof typeLabels]}
                            </div>
                            <div className="flex-1 bg-gray-200 rounded-full h-3">
                              <div 
                                className="bg-gradient-to-r from-purple-500 to-blue-500 h-3 rounded-full transition-all duration-1000"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <div className="w-12 text-sm font-bold text-gray-700">
                              {percentage}%
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ジョブズからのメッセージ */}
                  <div className="bg-black rounded-2xl p-6 md:p-8 mb-8">
                    <h4 className="text-lg font-bold text-yellow-400 mb-4">
                      💬 ジョブズからのメッセージ
                    </h4>
                    <div className="text-white text-base md:text-lg leading-relaxed">
                      {(() => {
                        const messages = {
                          perfectionist: "君の完璧主義は素晴らしい。ただし、完璧を求めすぎて前に進めないことがある。80%の完璧で出荷し、残り20%は市場で学べ。",
                          innovator: "君は世界を変える力がある。革新のための革新ではなく、人々の生活を本当に良くする革新を目指せ。",
                          simplicity: "複雑なものをシンプルにする君の才能は貴重だ。ただし、シンプルは簡単ではない。真のシンプルさは、複雑さを理解した上で達成される。",
                          focus: "君の集中力は武器だ。ただし、フォーカスしすぎて視野が狭くならないよう注意しろ。時には一歩下がって全体を見ることも必要だ。",
                          experience: "ユーザーを理解する君の力は素晴らしい。ただし、感情だけでなく実用性も忘れるな。美しさと機能性の両立が真の体験を生む。",
                          decisive: "君の決断力がチームを前進させる。ただし、独断にならないよう気をつけろ。最高の決断は、最高の情報から生まれる。",
                          true_jobs: "君は真のジョブズの思考を持っている。すべての要素をバランス良く兼ね備えた稀有な人材だ。世界を変える準備はできているか？",
                          anti_jobs: "君は私とは正反対だ。しかし、それも一つの価値かもしれない。時には常識的なアプローチが必要な場面もあるからな。",
                          balanced_jobs: "君はバランス感覚に優れている。どの分野でも一定のレベルを保てる貴重な人材だ。チームのまとめ役に向いている。",
                          extreme_jobs: "君は一つの分野に特化した天才だ。その特化した才能を活かせる分野で、圧倒的な成果を上げることができるだろう。"
                        };

                        return diagnosisResult.isRare 
                          ? messages[diagnosisResult.rareType as keyof typeof messages]
                          : messages[diagnosisResult.primaryType as keyof typeof messages];
                      })()}
                    </div>
                  </div>

                  {/* シェアボタン */}
                  <div className="flex flex-col sm:flex-row gap-4 mb-6">
                    <button
                      onClick={() => shareDiagnosis('twitter')}
                      className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-3 px-6 rounded-xl 
                                 transition-colors duration-300 font-medium text-center"
                    >
                      Twitterでシェア
                    </button>
                    <button
                      onClick={() => shareDiagnosis('copy')}
                      className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 px-6 rounded-xl 
                                 transition-colors duration-300 font-medium text-center"
                    >
                      URLをコピー
                    </button>
                  </div>

                  {/* 終了ボタン */}
                  <div className="text-center">
                    <button
                      onClick={endDiagnosis}
                      className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-full 
                                 transition-colors duration-300 font-medium"
                    >
                      診断を終了
                    </button>
                  </div>
                </div>
              )}

              {/* 質問中の場合 */}
              {!isDiagnosing && !diagnosisResult && (
                <div className="p-6 md:p-12">
                  
                  {/* 進行状況 */}
                  <div className="mb-8">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-white text-sm md:text-base">
                        質問 {currentQuestion + 1} / {diagnosisQuestions.length}
                      </span>
                      <button
                        onClick={endDiagnosis}
                        className="text-gray-300 hover:text-white text-xl p-2"
                      >
                        ×
                      </button>
                    </div>
                    <div className="w-full h-2 bg-purple-800 rounded-full">
                      <div 
                        className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full transition-all duration-500"
                        style={{ width: `${((currentQuestion + 1) / diagnosisQuestions.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* 質問 */}
                  <div className="bg-black rounded-2xl p-6 md:p-8 mb-8">
                    <h3 className="text-xl md:text-2xl font-bold text-white leading-relaxed">
                      {diagnosisQuestions[currentQuestion].question}
                    </h3>
                  </div>

                  {/* 選択肢 */}
                  <div className="space-y-4">
                    {diagnosisQuestions[currentQuestion].options.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => answerQuestion(index)}
                        className="w-full bg-white hover:bg-purple-50 p-6 rounded-xl 
                                   text-left transition-colors duration-300 shadow-lg hover:shadow-xl
                                   border-2 border-transparent hover:border-purple-300"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-8 h-8 bg-purple-600 text-white rounded-full 
                                          flex items-center justify-center font-bold flex-shrink-0">
                            {String.fromCharCode(65 + index)}
                          </div>
                          <p className="text-gray-800 text-base md:text-lg leading-relaxed">
                            {option.text}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>

                </div>
              )}
              
            </div>
          )}

          {/* Empty State Guidance */}
          {!result && !isAnalyzing && !error && input.length === 0 && (
            <div className="text-center py-12 md:py-20 animate-fade-in-slow">
              <div className="max-w-2xl mx-auto">
                <h3 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6">
                  何をジョブズに相談しますか？
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 text-left">
                  {[
                    {
                      title: "プロダクトアイデア",
                      example: "AIで写真を整理するアプリを作りたいと思っています。ユーザーは写真をアップロードするだけで..."
                    },
                    {
                      title: "ビジネス戦略", 
                      example: "我々の会社は3つの新市場への展開を検討しています。限られたリソースで..."
                    },
                    {
                      title: "デザインの判断",
                      example: "ミニマルなインターフェースか、機能豊富なインターフェースか迷っています..."
                    },
                    {
                      title: "ローンチ計画",
                      example: "基本機能でまずローンチするか、フル機能を待つべきか悩んでいます..."
                    }
                  ].map((item, i) => (
                    <div 
                      key={i}
                      className={`bg-white p-6 md:p-8 rounded-xl md:rounded-2xl shadow-sm hover:shadow-md transition-all duration-500 cursor-pointer group animate-fade-in-up`}
                      style={{ animationDelay: `${i * 100}ms` }}
                      onClick={() => setInput(item.example)}
                    >
                      <h4 className="text-lg md:text-xl font-semibold mb-3 md:mb-4 text-black group-hover:text-blue-600 transition-colors duration-300">
                        {item.title}
                      </h4>
                      <p className="text-sm md:text-base text-gray-600 leading-relaxed group-hover:text-gray-800 transition-colors duration-300">
                        "{item.example}"
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* プレゼンテーションモード */}
      {isPresentationMode && result && (
        <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
          {(() => {
            const slides = generateSlides(result);
            const slide = slides[currentSlide];
            
            if (!slide) return null;

            return (
              <div className="w-full h-full flex flex-col">
                {/* プレゼンテーション内容 */}
                <div 
                  className="flex-1 flex items-center justify-center p-8 md:p-16 cursor-pointer"
                  onClick={nextSlide}
                >
                  <div className="text-center max-w-6xl mx-auto">
                    
                    {slide.type === 'opening' && (
                      <div className="animate-fade-in presentation-slide-enter">
                        <h1 className="text-4xl md:text-8xl font-bold text-white leading-tight mb-8 md:mb-16 font-display">
                          "{slide.content}"
                        </h1>
                        <p className="text-2xl md:text-4xl text-gray-300 font-medium">
                          {slide.subtitle}
                        </p>
                      </div>
                    )}

                    {slide.type === 'bullet' && (
                      <div className="animate-slide-up presentation-slide-enter">
                        <div className="text-6xl md:text-8xl font-bold text-blue-400 mb-8 md:mb-16 animate-pulse">
                          {slide.number}
                        </div>
                        <h2 className="text-3xl md:text-6xl font-bold text-white leading-tight px-4">
                          {slide.content}
                        </h2>
                      </div>
                    )}

                    {slide.type === 'decision' && (
                      <div className="animate-fade-in presentation-slide-enter">
                        <div className="text-2xl md:text-4xl text-yellow-400 font-bold mb-8 md:mb-16 uppercase tracking-wide animate-pulse">
                          ジョブズの決断
                        </div>
                        <h2 className="text-4xl md:text-7xl font-bold text-white leading-tight">
                          {slide.content}
                        </h2>
                      </div>
                    )}

                    {slide.type === 'quote' && (
                      <div className="animate-fade-in presentation-slide-enter">
                        <div className="text-2xl md:text-3xl text-gray-400 font-medium mb-6 md:mb-12 italic presentation-quote">
                          "{slide.content}"
                        </div>
                        <div className="text-xl md:text-2xl text-gray-300 mb-8 md:mb-16">
                          「{slide.subtitle}」
                        </div>
                        <div className="text-lg md:text-xl text-gray-500">
                          — Steve Jobs
                        </div>
                      </div>
                    )}

                    {slide.type === 'onemorething' && (
                      <div className="animate-fade-in presentation-slide-enter">
                        <div className="text-3xl md:text-5xl text-gray-400 font-light mb-8 md:mb-16 italic animate-pulse">
                          One more thing...
                        </div>
                        <h2 className="text-4xl md:text-6xl font-bold text-white leading-tight">
                          {slide.content}
                        </h2>
                      </div>
                    )}

                  </div>
                </div>

                {/* プレゼンテーション操作 */}
                <div className="bg-black bg-opacity-75 p-3 md:p-6">
                  <div className="flex flex-col sm:flex-row justify-between items-center gap-4 max-w-6xl mx-auto">
                    
                    {/* 進行状況 */}
                    <div className="flex items-center gap-3 md:gap-4">
                      <span className="text-white text-sm md:text-base">
                        {currentSlide + 1} / {slides.length}
                      </span>
                      <div className="w-32 sm:w-48 md:w-64 h-1 bg-gray-700 rounded-full">
                        <div 
                          className="h-full bg-blue-500 rounded-full transition-all duration-300"
                          style={{ width: `${((currentSlide + 1) / slides.length) * 100}%` }}
                        />
                      </div>
                    </div>

                    {/* コントロールボタン */}
                    <div className="flex items-center gap-2 md:gap-3">
                      <button
                        onClick={prevSlide}
                        disabled={currentSlide === 0}
                        className="text-white hover:text-blue-400 disabled:text-gray-600 
                                   text-xl md:text-3xl transition-colors duration-200 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
                      >
                        ←
                      </button>
                      
                      <button
                        onClick={nextSlide}
                        disabled={currentSlide === slides.length - 1}
                        className="text-white hover:text-blue-400 disabled:text-gray-600 
                                   text-xl md:text-3xl transition-colors duration-200 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
                      >
                        →
                      </button>
                      
                      <div className="w-px h-6 md:h-8 bg-gray-600 mx-1 md:mx-2"></div>
                      
                      <button
                        onClick={exitPresentation}
                        className="text-white hover:text-red-400 text-lg md:text-2xl 
                                   transition-colors duration-200 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>

                  </div>
                </div>

                {/* 操作ヒント */}
                <div className="absolute bottom-16 sm:bottom-20 left-1/2 transform -translate-x-1/2">
                  <div className="text-gray-400 text-xs md:text-sm text-center px-4">
                    <p className="hidden sm:block">← → キーまたはスペースキーで操作 | ESC で終了</p>
                    <p className="sm:hidden">タップまたはスワイプで操作 | × で終了</p>
                  </div>
                </div>

              </div>
            );
          })()}
        </div>
      )}

      {/* Global Styles */}
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        
        * {
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        
        /* Apple-like font hierarchy */
        .font-display {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-weight: 700;
          letter-spacing: -0.025em;
        }
        
        .font-text {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-weight: 400;
        }
        
        .font-medium {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-weight: 500;
        }
        
        .font-semibold {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-weight: 600;
        }
        
        .font-bold {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-weight: 700;
        }
      `}</style>

      {/* CSS Animations + Mobile Optimizations */}
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes fadeInSlow {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-30px); }
          to { opacity: 1; transform: translateX(0); }
        }
        
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        /* Presentation-specific animations */
        @keyframes slideInFromRight {
          from { opacity: 0; transform: translateX(100px); }
          to { opacity: 1; transform: translateX(0); }
        }
        
        @keyframes slideInFromBottom {
          from { opacity: 0; transform: translateY(100px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes typewriter {
          from { width: 0; }
          to { width: 100%; }
        }
        
        @keyframes glow {
          0%, 100% { text-shadow: 0 0 20px rgba(59, 130, 246, 0.5); }
          50% { text-shadow: 0 0 40px rgba(59, 130, 246, 0.8); }
        }
        
        .presentation-slide-enter {
          animation: slideInFromRight 0.8s ease-out;
        }
        
        .presentation-quote {
          animation: glow 3s ease-in-out infinite;
        }
        
        .animate-fade-in {
          animation: fadeIn 0.8s ease-out;
        }
        
        .animate-fade-in-delay {
          animation: fadeIn 0.8s ease-out 0.2s both;
        }
        
        .animate-fade-in-slow {
          animation: fadeInSlow 1.2s ease-out;
        }
        
        .animate-slide-up {
          animation: slideUp 0.8s ease-out 0.3s both;
        }
        
        .animate-slide-in-left {
          animation: slideInLeft 0.5s ease-out;
        }
        
        .animate-fade-in-up {
          animation: fadeInUp 0.6s ease-out both;
        }
        
        .analyze-button {
          background: linear-gradient(145deg, #000000, #1a1a1a);
          -webkit-tap-highlight-color: transparent;
        }
        
        .analyze-button:hover:not(:disabled) {
          background: linear-gradient(145deg, #1a1a1a, #333333);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }
        
        .border-3 {
          border-width: 3px;
        }
        
        .shadow-3xl {
          box-shadow: 0 35px 60px -12px rgba(0, 0, 0, 0.25);
        }
        
        /* Mobile-specific optimizations */
        @media (max-width: 768px) {
          .analyze-button:active {
            transform: scale(0.9);
          }
          
          /* Better touch targets */
          button {
            min-height: 44px;
            min-width: 44px;
          }
          
          /* Prevent zoom on input focus - ensure Inter font loads */
          textarea {
            font-size: 16px !important;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
          }
          
          /* Presentation mode mobile optimizations */
          .presentation-slide-enter h1 {
            font-size: 2.5rem !important;
            line-height: 1.1 !important;
          }
          
          .presentation-slide-enter h2 {
            font-size: 1.8rem !important;
            line-height: 1.2 !important;
          }
          
          /* Smoother scrolling on mobile */
          html {
            -webkit-overflow-scrolling: touch;
          }
          
          /* Better text selection on mobile */
          * {
            -webkit-touch-callout: none;
            -webkit-user-select: none;
            -khtml-user-select: none;
            -moz-user-select: none;
            -ms-user-select: none;
            user-select: none;
          }
          
          textarea, input {
            -webkit-user-select: text;
            -khtml-user-select: text;
            -moz-user-select: text;
            -ms-user-select: text;
            user-select: text;
          }
        }
        
        /* iOS Safari specific fixes */
        @supports (-webkit-appearance: none) {
          .analyze-button {
            -webkit-appearance: none;
            border: none;
          }
        }
        
        /* Android Chrome specific fixes */
        @media screen and (-webkit-min-device-pixel-ratio: 0) {
          textarea {
            font-size: 16px;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          }
        }
        
        /* Ensure fonts load properly */
        @font-face {
          font-family: 'Inter Fallback';
          src: local('Helvetica Neue'), local('Helvetica'), local('Arial');
          font-weight: 400;
          font-style: normal;
        }
      `}</style>
      
    </>
  );
}