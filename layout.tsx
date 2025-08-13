// src/app/layout.tsx
import './globals.css'
import type { ReactNode } from 'react'

export const metadata = {
  title: 'Jobs Wall',
  description: 'スティーブ・ジョブズ風の審美眼で企画を削ぎ落とす壁打ちMVP'
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  )
}
