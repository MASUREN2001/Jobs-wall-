## Jobs Wall（スティーブ・ジョブズ風 壁打ち） – Starter

“Jobs風の審美眼”で企画を削ぎ落とし、**見出し→要点3→決断**を返すMVP。RAGでジョブズ関連コーパスを参照可能。

### 構成
- Next.js (App Router) + TypeScript + Tailwind（最小UI）
- API: `/api/jobs/analyze`（Jobs風出力 + RAG）
- 簡易ベクトル検索: OpenAI Embeddings（ローカルJSONストア）

### セットアップ
```bash
pnpm i   # または npm i / yarn
cp .env.example .env.local
# .env.local に OPENAI_API_KEY= を設定
pnpm dev
```

### .env
```
OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://api.openai.com/v1
MODEL_CHAT=gpt-4o-mini
MODEL_EMBED=text-embedding-3-small
```
