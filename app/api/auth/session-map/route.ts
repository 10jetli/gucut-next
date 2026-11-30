import { NextRequest, NextResponse } from 'next/server'
import { staffSessionMap } from '@/lib/staff-users'
import { sessionMapKey } from '@/lib/session-map'

/** 🔐 เส้นภายในให้ middleware ถามสถานะโทเคน (แคชฝั่ง middleware 30 วิ) — ต้องมีหัว x-session-map-key ที่ถูก
 *  ไม่มีชื่อ ไม่มีรหัส: id → { v · a · m } เท่านั้น · อยู่ใน PUBLIC_EXACT ของ middleware (ไม่งั้นวนถามตัวเอง) แต่ตรวจกุญแจเอง */
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const secret = (process.env.SITE_PASSWORD ?? '').trim()
  const got = req.headers.get('x-session-map-key') ?? ''
  if (!secret || !got) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const want = await sessionMapKey(secret)
  let diff = got.length ^ want.length
  for (let i = 0; i < Math.min(got.length, want.length); i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i)
  if (diff !== 0) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  try {
    return NextResponse.json({ ok: true, map: await staffSessionMap() }, { headers: { 'cache-control': 'no-store' } })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e?.message ?? e) }, { status: 503 })
  }
}
