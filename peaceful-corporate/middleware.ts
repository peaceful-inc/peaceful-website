import { NextResponse, type NextRequest } from "next/server"

// LinkedIn は、ページを読む時に先頭の一部だけを頼んでくる（Range の要求）。Vercel は、前もって作った
// ページと画像にはその一部だけを返すので、og:image（URL を貼った時に出す画像の行）まで届かず、画像が出ない。
// ここは Range の付いた要求にだけ働き、Range を外して読み直した全体を返す。ふつうに見る人の要求では動かない。

// 読み直しに行く先は、このサイトだけ。要求に書かれた行き先は使わず、この一覧と同じ物がある時だけ、一覧の方を使う。
// VERCEL_ で始まる2つは、Vercel が入れる試しの画面の住所。
const HOSTS = ["peaceful-inc.com", "www.peaceful-inc.com", process.env.VERCEL_BRANCH_URL, process.env.VERCEL_URL]

// ページの住所に使う字（英字の小文字・数字・ハイフン）と、URL 用の画像の1枚だけを通す。「//」や「..」は通らない。
const PATHS = /^(?:\/|(?:\/[a-z0-9-]+)+|\/og-image\.png)$/

// 全体を読むのに要る物だけを渡す。ほかの値（転送の指示など）は渡さない。cookie は、試しの画面を開くのに要る。
const PASSED = ["accept", "accept-language", "cookie", "user-agent"]

export async function middleware(request: NextRequest) {
  const host = HOSTS.find((name) => name && name === request.nextUrl.host)
  const path = request.nextUrl.pathname
  if (request.method !== "GET" || !host || !PATHS.test(path)) return NextResponse.next()

  const headers = new Headers({ "accept-encoding": "identity" })
  for (const name of PASSED) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  // ページは前もって作ってあり、「?」の後ろで中身は変わらないので、付けない。
  const whole = await fetch(`https://${host}${path}`, { headers, redirect: "manual" })

  const answer = new Headers(whole.headers)
  for (const name of ["accept-ranges", "content-encoding", "content-length", "transfer-encoding", "connection"]) {
    answer.delete(name)
  }
  return new NextResponse(whole.body, { status: whole.status, headers: answer })
}

// 動画は入れない（iPhone の Safari は、Range に一部だけが返らないと動画を再生しないため）。
export const config = {
  matcher: [
    { source: "/((?!_next/|.*\\.).*)", has: [{ type: "header", key: "range" }] },
    { source: "/og-image.png", has: [{ type: "header", key: "range" }] },
  ],
}
