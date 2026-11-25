import type { NextRequest } from 'next/server'

/**
 * ที่อยู่จริงของเว็บตามที่ผู้ใช้เห็น (เช่น https://admin.gucut.com)
 *
 * 🔴 ทำไมต้องมีไฟล์นี้ — เจอของจริง 25 พ.ย. 2569 ตอนย้ายจอมาอยู่เครื่องของเราเอง
 *    `req.nextUrl.origin` ของ Next 14 คืน **`https://localhost:3001`** เมื่อรันหลัง reverse proxy
 *    วัดแล้วทีละหัว: Next ยอมฟัง `x-forwarded-proto` (http→https) แต่ **ไม่ฟัง `host` และ
 *    `x-forwarded-host` เลย** — ใช้ชื่อโฮสต์ที่เซิร์ฟเวอร์ผูกไว้ตายตัว
 *    ⇒ `redirect_uri` ที่ส่งไป Google กลายเป็น localhost ซึ่งไม่ได้ลงทะเบียน ⇒ ล็อกอินพัง
 *
 * 🔑 เป็นบั๊กคลาสเดียวกับที่หน้าร้านเจอ 24 พ.ย. (origin เพี้ยนเพราะอยู่หลัง proxy)
 *    ต่างกันแค่ตอนนั้นผิดที่ "โปรโตคอล" รอบนี้ผิดที่ "ชื่อโฮสต์"
 *    🚫 **เทียบรหัสสถานะจับคลาสนี้ไม่ได้** — ทั้งสองฝั่งตอบ 302 เท่ากัน ต้องถอดเนื้อในมาดู
 *
 * ⚠️ ลำดับความน่าเชื่อถือ: x-forwarded-host → host → ของเดิมจาก Next
 *    บน Netlify ไม่มีผลอะไร เพราะที่นั่น host ถูกต้องอยู่แล้ว ⇒ พฤติกรรมเดิมทุกประการ
 */
export function ที่อยู่จริง(req: NextRequest): string {
  const h = req.headers
  const host = (h.get('x-forwarded-host') || h.get('host') || '').split(',')[0].trim()
  if (!host) return req.nextUrl.origin
  const proto = (h.get('x-forwarded-proto') || '').split(',')[0].trim()
    || (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https')
  return `${proto}://${host}`
}
