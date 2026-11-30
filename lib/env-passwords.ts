/** 🔐 รหัสที่ตั้งใน env ทั้งหมด (แอดมิน + พนักงาน env) — ใช้กันตั้งรหัสใหม่ซ้ำ (ผู้ตรวจ 01:09 P1)
 *  ล็อกอินจับคู่ด้วยรหัสอย่างเดียว ⇒ รหัสซ้ำกัน = เข้าเป็นอีกคนได้ · ฝั่งเซิร์ฟเวอร์เท่านั้น ห้าม import ในฝั่งเบราว์เซอร์ */
const clean = (v: string | undefined) => (v ?? '').trim()
export function envPasswords(): string[] {
  const out = [clean(process.env.SITE_PASSWORD), clean(process.env.STAFF_PASSWORD)]
  for (let i = 1; i <= 8; i++) out.push(clean(process.env[`STAFF_PASS_${i}`]))
  return out.filter(Boolean)
}
