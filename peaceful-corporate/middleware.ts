import { NextResponse, type NextRequest } from "next/server"

// LinkedIn は、ページを読む時に先頭の一部だけを頼んでくる（Range の要求）。Vercel は、前もって作った
// ページと画像にはその一部だけを返すので、og:image（URL を貼った時に出す画像の行）まで届かず、画像が出ない。
// ここは Range の付いた要求にだけ働き、Range を外して読み直した全体を返す。ふつうに見る人の要求では動かない。
export async function middleware(request: NextRequest) {
  if (request.method !== "GET") return NextResponse.next()

  const headers = new Headers(request.headers)
  for (const name of ["range", "if-range", "host", "connection"]) headers.delete(name)
  headers.set("accept-encoding", "identity")

  const whole = await fetch(request.nextUrl, { headers, redirect: "manual" })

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
