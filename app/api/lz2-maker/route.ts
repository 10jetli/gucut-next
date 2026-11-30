import { NextResponse } from 'next/server'

/** อ่าน env ทุกคำขอ — ห้ามให้ build แช่ค่า (ผู้ตรวจ 00:02) */
export const dynamic = 'force-dynamic'

/** 🔒 ที่อยู่ผู้ผลิต (ผู้ถือใบอนุญาต) สำหรับพิมพ์หลังใบ ลซ.๒ — อ่านจาก env ฝั่งเซิร์ฟเวอร์ LZ2_MAKER_ADDRESS_JSON
 *  ย้ายออกจากโค้ดเพราะ repo สาธารณะ (CEO ตัดสิน 30 พ.ย. 23:53) · ห้ามใช้ NEXT_PUBLIC_ (จะฝังใน JS สาธารณะ)
 *  เส้นนี้ไม่อยู่ใน PUBLIC_PATHS ของ middleware ⇒ ต้องล็อกอินหลังร้านก่อนเสมอ
 *  ไม่มีค่า/อ่านไม่ออก = ส่งช่องว่าง (จอพิมพ์เว้นช่อง ไม่ล้ม) */
const ช่อง = ['บ้านเลขที่', 'หมู่ที่', 'ตำบล', 'อำเภอ', 'จังหวัด', 'ไปรษณีย์', 'โทรศัพท์'] as const

export async function GET() {
  let src: Record<string, unknown> = {}
  try { const v = JSON.parse(process.env.LZ2_MAKER_ADDRESS_JSON || '{}'); src = v && typeof v === 'object' ? v : {} } catch { src = {} }
  const out: Record<string, string> = {}
  for (const k of ช่อง) { const v = src[k]; out[k] = typeof v === 'string' || (typeof v === 'number' && k !== 'โทรศัพท์') ? String(v).trim() : '' }  // เบอร์ต้องเป็นข้อความ (ตัวเลขจะทิ้ง 0 นำหน้า)
  /* 'ครบ' เฉพาะเมื่อทุกช่องมีค่า — ขาดช่องเดียวก็ต้องเตือน (เอกสารราชการพิมพ์ขาดช่องไม่ได้ · ผู้ตรวจ 00:02) */
  const นับ = ช่อง.filter((k) => out[k]).length
  return NextResponse.json({ ok: true, มีค่า: นับ === ช่อง.length ? 'ครบ' : นับ ? 'ไม่ครบ' : 'ไม่มี', ...out }, { headers: { 'cache-control': 'no-store' } })
}
