import type React from "react"

// 白と金のページの外側。しっぽり明朝は public/fonts/shippori-mincho/ から読む（Google Fonts にはつながない）
export default function HpPage({ page, children }: { page: string; children: React.ReactNode }) {
  return (
    <div className={`pg hp-${page}`}>
      {/* eslint-disable-next-line @next/next/no-css-tags -- React 19 の precedence 付きで読み込む、この面だけの字体の CSS */}
      <link rel="stylesheet" href="/fonts/shippori-mincho/shippori-mincho.css" precedence="default" />
      {children}
    </div>
  )
}
