import { NextResponse } from 'next/server'

/** 🔒 ที่อยู่ผู้ผลิต (ผู้ถือใบอนุญาต) สำหรับพิมพ์หลังใบ ลซ.๒ — อ่านจาก env ฝั่งเซิร์ฟเวอร์ LZ2_MAKER_ADDRESS_JSON
 *  ย้ายออกจากโค้ดเพราะ repo สาธารณะ (CEO ตัดสิน 30 พ.ย. 23:53) · ห้ามใช้ NEXT_PUBLIC_ (จะฝังใน JS สาธารณะ)
 *  เส้นนี้ไม่อยู่ใน PUBLIC_PATHS ของ middleware ⇒ ต้องล็อกอินหลังร้านก่อนเสมอ
 *  ไม่มีค่า/อ่านไม่ออก = ส่งช่องว่าง (จอพิมพ์เว้นช่อง ไม่ล้ม) */
const ช่อง = ['บ้านเลขที่', 'หมู่ที่', 'ตำบล', 'อำเภอ', 'จังหวัด', 'ไปรษณีย์', 'โทรศัพท์'] as const

export async function GET() {
  let src: Record<string, unknown> = {}
  try { src = JSON.parse(process.env.LZ2_MAKER_ADDRESS_JSON || '{}') } catch { src = {} }
  const out: Record<string, string> = {}
  for (const k of ช่อง) out[k] = typeof src[k] === 'string' ? (src[k] as string) : ''
  return NextResponse.json({ ok: true, มีค่า: ช่อง.some((k) => out[k]), ...out }, { headers: { 'cache-control': 'no-store' } })
}
