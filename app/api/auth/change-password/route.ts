import { NextRequest, NextResponse } from 'next/server'
import { verifyStaffToken, signStaffToken, STAFF_TOKEN_TTL_SEC } from '@/lib/staff-token'
import { changeOwnStaffPassword, staffSessionMap } from '@/lib/staff-users'
import { ตัดสินโทเคน } from '@/lib/session-map'
import { envPasswords } from '@/lib/env-passwords'

/** 🔐 เปลี่ยนรหัสของตัวเอง (หลังล็อกอินด้วยรหัสชั่วคราว · CEO 30 พ.ย. 00:35)
 *  /api/auth อยู่ใน PUBLIC_PATHS ของ middleware ⇒ เส้นนี้ตรวจโทเคนเอง · เฉพาะผู้ใช้จากหน้าเว็บ (โทเคนเซ็นชื่อ)
 *  สำเร็จ = รุ่นโทเคน +1 แล้วออกคุกกี้ใหม่ทันที (โทเคนชั่วคราวใช้ต่อไม่ได้) · ห้าม log รหัส */
export const dynamic = 'force-dynamic'
const ครั้ง = new Map<string, number[]>()
const ชนแล้ว = new Map<string, number[]>()

export async function POST(req: NextRequest) {
  const secret = (process.env.SITE_PASSWORD ?? '').trim()
  const claims = await verifyStaffToken(req.cookies.get('gucut_auth')?.value, secret)
  if (!secret || !claims) return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบด้วยรหัสชั่วคราวก่อน' }, { status: 401 })
  /* 🔴 เส้นนี้อยู่ใต้ /api/auth (สาธารณะใน middleware) ⇒ ต้องตรวจรุ่นโทเคน+active เอง ด้วยฟังก์ชันเดียวกับ middleware
     (อ่านที่เก็บตรง ไม่ใช้แคช) — โทเคนที่ถูกเพิกถอนห้ามตั้งรหัสใหม่ (ผู้ตรวจ 01:09 P1 · CEO 01:10) */
  let แผนที่
  try { แผนที่ = await staffSessionMap() } catch { return NextResponse.json({ error: 'ตรวจสถานะบัญชีไม่ได้ — ลองใหม่อีกครั้ง' }, { status: 503 }) }
  if (ตัดสินโทเคน(แผนที่, claims) === 'revoked') return NextResponse.json({ error: 'เซสชันนี้ถูกยกเลิกแล้ว — ล็อกอินใหม่' }, { status: 401 })
  /* เปลี่ยนรหัสได้เฉพาะช่วงต้องเปลี่ยน (หลังรีเซ็ต) — ลดช่องให้ใช้เส้นนี้ลองเดารหัสคนอื่น (ผู้ตรวจ 01:35 P2) */
  if (!แผนที่[claims.u]?.m) return NextResponse.json({ error: 'เปลี่ยนรหัสจากหน้านี้ได้เฉพาะหลังเจ้าของร้านรีเซ็ตให้' }, { status: 403 })
  const ชนวันนี้ = (ชนแล้ว.get(claims.u) ?? []).filter((t) => Date.now() - t < 24 * 60 * 60 * 1000)
  if (ชนวันนี้.length >= 3) return NextResponse.json({ error: 'ลองรหัสที่ใช้ไม่ได้หลายครั้งแล้ว — ขอให้เจ้าของร้านรีเซ็ตใหม่' }, { status: 429 })
  const now = Date.now()
  const รอบ = (ครั้ง.get(claims.u) ?? []).filter((t) => now - t < 10 * 60 * 1000)
  if (รอบ.length >= 10) return NextResponse.json({ error: 'ลองถี่เกินไป — รออีกสักครู่' }, { status: 429 })
  ครั้ง.set(claims.u, [...รอบ, now])
  let body: any = null
  try { body = await req.json() } catch { /* ไม่มี body */ }
  const pass = String(body?.password ?? '')
  if (pass !== String(body?.confirm ?? '')) return NextResponse.json({ error: 'รหัสใหม่สองช่องไม่ตรงกัน' }, { status: 400 })
  try {
    const r = await changeOwnStaffPassword(claims.u, pass, { expectVersion: typeof claims.v === 'number' ? claims.v : 0, envPasswords: envPasswords() })
    if (!r.ok) {
      if (r.ชน) ชนแล้ว.set(claims.u, [...ชนวันนี้, Date.now()])  // จำกัดการลองรหัสที่ชน 3 ครั้ง/วัน (กันใช้เป็นเครื่องเดารหัสคนอื่น)
      return NextResponse.json({ error: r.error }, { status: r.status ?? 400 })
    }
    const token = await signStaffToken(
      { u: r.user.id, n: r.user.name, ...(r.user.role === 'account' ? { r: 'account' as const } : {}), v: r.version },
      secret,
    )
    const res = NextResponse.json({ ok: true, role: r.user.role })
    res.cookies.set('gucut_auth', token, { httpOnly: true, secure: true, sameSite: 'none', path: '/', maxAge: STAFF_TOKEN_TTL_SEC })
    return res
  } catch (e: any) {
    return NextResponse.json({ error: `บันทึกไม่สำเร็จ: ${String(e?.message ?? e)}` }, { status: 503 })
  }
}
