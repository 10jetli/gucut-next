import { NextRequest, NextResponse } from 'next/server'

/* ท่อไปบริการรวมแชท (chathub บนเครื่องเดียวกัน 127.0.0.1:7700) — ท่านประธานสั่ง 9 ธ.ค. 2569
 * 🔑 เบราว์เซอร์ยิงตรงไม่ได้ (บริการฟังเฉพาะในเครื่อง) ⇒ ผ่านเส้นนี้ซึ่งอยู่หลังล็อกอินหลังร้าน (middleware)
 * 🔒 รับแค่ 3 ทาง: GET list · GET thread · POST send — ทางอื่นตอบ 404 */
export const dynamic = 'force-dynamic'

const ฐาน = 'http://127.0.0.1:7700'
const ทางที่ให้ผ่าน = new Set(['list', 'thread', 'send', 'health'])

async function ส่งต่อ(req: NextRequest, path: string[], method: 'GET' | 'POST') {
  const ทาง = (path || []).join('/')
  if (!ทางที่ให้ผ่าน.has(ทาง) || (method === 'POST') !== (ทาง === 'send'))
    return NextResponse.json({ error: 'ไม่พบเส้นนี้' }, { status: 404 })
  try {
    const r = await fetch(`${ฐาน}/${ทาง}${req.nextUrl.search}`, {
      method,
      cache: 'no-store',
      headers: { 'content-type': 'application/json' },
      body: method === 'POST' ? await req.text() : undefined,
      signal: AbortSignal.timeout(method === 'POST' ? 45_000 : 40_000),
    })
    return new NextResponse(await r.text(), { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8' } })
  } catch (e) {
    return NextResponse.json({ error: `ต่อบริการรวมแชทไม่ได้: ${String((e as Error)?.message ?? e).slice(0, 120)}` }, { status: 502 })
  }
}

export async function GET(req: NextRequest, ctx: { params: { path: string[] } }) {
  return ส่งต่อ(req, ctx.params.path, 'GET')
}
export async function POST(req: NextRequest, ctx: { params: { path: string[] } }) {
  return ส่งต่อ(req, ctx.params.path, 'POST')
}
