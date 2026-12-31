// ── เส้นจัดการผู้ใช้งานที่เพิ่มจากหน้าเว็บ — เฉพาะแอดมิน ──────────────────────────
//
// GET    → รายชื่อ (ไม่มี salt/hash และไม่มีเงาของรหัสเลย) + บอกว่าที่เก็บอ่านได้ไหม
// POST   { name, password, role? } → เพิ่ม · role = 'staff' (ค่าเริ่มต้น) | 'account'
// PATCH  { id, active }          → ปิด/เปิดการใช้งาน (เฉพาะผู้ใช้จากเว็บ · admin/env ห้าม)
// DELETE ?id=…                   → ลบบันทึกทิ้ง (มีไว้เก็บบัญชีทดสอบ — คนจริงให้ "ปิด" พอ)
//
// 🔴 **ด่านแอดมินตรวจสองชั้นโดยตั้งใจ**
//    ชั้นแรก: middleware — พนักงานเข้าได้เฉพาะ prefix ที่อนุญาต เส้นนี้ไม่อยู่ในนั้น
//    ชั้นสอง: ในไฟล์นี้เทียบคุกกี้กับลายนิ้วมือของ SITE_PASSWORD เอง
//    ⇒ วันที่มีคนแก้ allowlist ของ middleware แล้วเผลอปล่อยเส้นนี้หลุด จะยังไม่พัง
//       (เส้นที่ "สร้างผู้ใช้ใหม่ได้" คือเส้นที่ห้ามพึ่งด่านเดียว)
//
// 🔴 **ห้ามส่งรหัสกลับ ห้าม log รหัส** — ทุกทางออกผ่าน publicView() ของ lib/staff-users.ts
//    และข้อความผิดพลาดห้ามมีเนื้อรหัสติดไป (เช่นห้ามเขียนว่า "รหัส abc สั้นเกินไป")
import { NextRequest, NextResponse } from 'next/server'
import { authToken, sameToken } from '@/lib/auth-token'
import { envPasswords } from '@/lib/env-passwords'
import { listStaffUsers, addStaffUser, setStaffUserActive, removeStaffUser, MAX_USERS, resetStaffUserPassword, appendResetAudit } from '@/lib/staff-users'

export const dynamic = 'force-dynamic'

async function isAdmin(req: NextRequest): Promise<boolean> {
  const adminPass = (process.env.SITE_PASSWORD ?? '').trim()
  if (!adminPass) return false
  const auth = req.cookies.get('gucut_auth')?.value
  return !!auth && sameToken(auth, await authToken(adminPass))
}
const deny = () => NextResponse.json({ error: 'เฉพาะแอดมินเท่านั้น' }, { status: 403 })

export async function GET(req: NextRequest) {
  if (!(await isAdmin(req))) return deny()
  try {
    return NextResponse.json({ ok: true, users: await listStaffUsers(), max: MAX_USERS })
  } catch (e: any) {
    /* 🔴 อ่านที่เก็บไม่ได้ ≠ ไม่มีผู้ใช้ — ต้องบอกให้จอขึ้นแถบเตือน ห้ามคืนรายการว่างเฉย ๆ
       (วันนั้นการล็อกอินจะตกไปใช้ช่อง env ซึ่งเส้นล็อกอินประกาศไว้แล้วว่าใช้ทางถอย) */
    return NextResponse.json({ ok: false, storeError: String(e?.message ?? e), users: null, max: MAX_USERS }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin(req))) return deny()
  let body: any = null
  try { body = await req.json() } catch { /* ไม่มี body */ }
  const name = String(body?.name ?? '')
  const password = String(body?.password ?? '')
  /* 🔴 **ค่าที่ไม่ใช่ 'account' เป๊ะ ๆ ตกเป็นพนักงานทั้งหมด** (เพิ่ม 14 ก.ย. 2569 · t_mu1bkqy4)
     ห้ามรับค่าจากภายนอกแบบเปิดกว้าง — พิมพ์ผิดหรือยิงมั่วต้องได้สิทธิ์ต่ำสุดเสมอ ไม่ใช่สูงสุด */
  const role = body?.role === 'account' ? 'account' : 'staff'
  try {
    const r = await addStaffUser(name, password, new Date(), role, envPasswords())
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 })
    return NextResponse.json({ ok: true, user: r.user })
  } catch (e: any) {
    return NextResponse.json({ error: `บันทึกไม่สำเร็จ: ${String(e?.message ?? e)}` }, { status: 503 })
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdmin(req))) return deny()
  let body: any = null
  try { body = await req.json() } catch { /* ไม่มี body */ }
  const id = String(body?.id ?? '')
  if (!id || typeof body?.active !== 'boolean') {
    return NextResponse.json({ error: 'ต้องส่ง id และ active (true/false)' }, { status: 400 })
  }
  /* 🔐 31 ธ.ค. c20 (คุณ1): ห้ามระงับเจ้าของร้าน/ตัวเอง — เจ้าของร้าน (admin) มีคนเดียวคือ SITE_PASSWORD ใน env
     ไม่ได้อยู่ในที่เก็บนี้ และคนเรียกเส้นนี้ได้ต้องเป็น admin เท่านั้น (isAdmin ข้างบน) ⇒ ผู้ใช้จากเว็บระงับตัวเองไม่ได้ (403)
     กันซ้ำอีกชั้น: กุญแจแถวของหน้าเว็บ (admin · env-<n>) ห้ามส่งเข้ามา — ผู้ใช้ env ระงับที่ Netlify เท่านั้น */
  if (id === 'admin' || /^env-/.test(id)) {
    return NextResponse.json({ error: 'ระงับเจ้าของร้าน/ผู้ใช้จาก env จากหน้านี้ไม่ได้' }, { status: 400 })
  }
  try {
    const ok = await setStaffUserActive(id, body.active)
    if (!ok) return NextResponse.json({ error: 'ไม่พบผู้ใช้นี้' }, { status: 404 })
    /* ⏳ บอกความจริงเรื่องเวลาที่มีผล — ห้ามให้จอเขียนว่า "ออกจากระบบทันที" ถ้าไม่จริง */
    return NextResponse.json({
      ok: true,
      note: body.active
        ? 'เปิดใช้งานแล้ว — ล็อกอินได้ทันที'
        : 'ปิดแล้ว — ล็อกอินครั้งใหม่ถูกปฏิเสธทันที · เครื่องที่ยังค้างล็อกอินอยู่จะหลุดเมื่อโทเคนหมดอายุ (ไม่เกิน 8 ชั่วโมง)',
    })
  } catch (e: any) {
    return NextResponse.json({ error: `บันทึกไม่สำเร็จ: ${String(e?.message ?? e)}` }, { status: 503 })
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin(req))) return deny()
  const id = String(new URL(req.url).searchParams.get('id') ?? '')
  if (!id) return NextResponse.json({ error: 'ต้องมี ?id=' }, { status: 400 })
  try {
    const ok = await removeStaffUser(id)
    if (!ok) return NextResponse.json({ error: 'ไม่พบผู้ใช้นี้' }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: `ลบไม่สำเร็จ: ${String(e?.message ?? e)}` }, { status: 503 })
  }
}

/* ── 🔐 รีเซ็ตรหัสผ่าน (CEO อนุมัติแบบ 30 พ.ย. 00:35) ─────────────────────────────
   PUT { id, confirm: true } — เจ้าของร้านเท่านั้น (ตรวจคุกกี้แอดมินที่เซิร์ฟเวอร์ ไม่ใช่แค่ซ่อนปุ่ม)
   · ห้ามรีเซ็ตตัวเอง: แอดมินไม่อยู่ในที่เก็บพนักงาน ⇒ id ที่รีเซ็ตได้ต้องเป็นพนักงานเสมอ + ปฏิเสธถ้าคนเรียกเป็นเจ้าของ id นั้น
   · กันกดรัว 5 ครั้ง/10 นาที · รหัสชั่วคราวคืนในคำตอบครั้งเดียว — ห้าม log/Telegram/เก็บ · บันทึก {ใคร ใคร เมื่อไร} ไม่มีรหัส */
const รีเซ็ตล่าสุด: number[] = []
const เพดานรีเซ็ต = 5
const ช่วงรีเซ็ต = 10 * 60 * 1000

export async function PUT(req: NextRequest) {
  if (!(await isAdmin(req))) return deny()
  let body: any = null
  try { body = await req.json() } catch { /* ไม่มี body */ }
  const id = String(body?.id ?? '')
  if (!id) return NextResponse.json({ error: 'ต้องส่ง id' }, { status: 400 })
  if (body?.confirm !== true) return NextResponse.json({ error: 'ต้องยืนยันก่อนรีเซ็ต (confirm: true)' }, { status: 400 })
  const ตอนนี้ = Date.now()
  while (รีเซ็ตล่าสุด.length && ตอนนี้ - รีเซ็ตล่าสุด[0] > ช่วงรีเซ็ต) รีเซ็ตล่าสุด.shift()
  if (รีเซ็ตล่าสุด.length >= เพดานรีเซ็ต) return NextResponse.json({ error: 'รีเซ็ตถี่เกินไป — รออีกสักครู่' }, { status: 429 })
  รีเซ็ตล่าสุด.push(ตอนนี้)
  try {
    const r = await resetStaffUserPassword(id)
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status })
    /* รีเซ็ตสำเร็จแล้ว ⇒ บันทึกล้มต้องไม่ทำให้รหัสชั่วคราวหาย — คืนรหัส + เตือนว่าบันทึกไม่สำเร็จ (ผู้ตรวจ 01:09 P2) */
    let auditWarn: string | undefined
    try { await appendResetAudit({ at: new Date().toISOString(), by: 'เจ้าของร้าน (แอดมิน)', targetId: r.user.id, targetName: r.user.name }) }
    catch (e: any) { auditWarn = 'รีเซ็ตแล้ว แต่บันทึกประวัติการรีเซ็ตไม่สำเร็จ'; console.error('[staff-users] audit ล้ม', String(e?.message ?? e)) }
    return NextResponse.json(
      { ok: true, temp: r.temp, user: r.user, ...(auditWarn ? { auditWarn } : {}), note: 'รหัสชั่วคราวใช้ได้ 24 ชม. · ล็อกอินแล้วต้องเปลี่ยนรหัสทันที · เครื่องที่ล็อกอินค้างของคนนี้หลุดภายใน 30 วิ' },
      { headers: { 'cache-control': 'no-store' } },
    )
  } catch (e: any) {
    return NextResponse.json({ error: `รีเซ็ตไม่สำเร็จ: ${String(e?.message ?? e)}` }, { status: 503 })
  }
}
