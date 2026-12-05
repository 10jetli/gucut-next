/** วันที่แบบช่องวันที่ของ ZORT: `5/12/2569` · มีเวลา `7/12/2569 23:59` (ภาพ ZORT 6 ธ.ค. 2569)
 *  รับ `YYYY-MM-DD` หรือ `YYYY-MM-DDTHH:mm[:ss]` / `YYYY-MM-DD HH:mm` — **แปลงรูปแบบอย่างเดียว ไม่เลื่อนวัน/โซนเวลา**
 *  (ค่าที่ท่อส่งเป็นวันไทยแล้ว · ห้ามผ่าน Date() ซึ่งจะตีเป็น UTC) · อ่านไม่ออก = คืนค่าเดิม (ไม่ทิ้งข้อมูล) */
export function วันที่ZORT(v?: string | null): string {
  if (v == null) return ''
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(String(v).trim())
  if (!m) return String(v)
  const [, y, mo, d, hh, mm] = m
  const วัน = `${Number(d)}/${Number(mo)}/${Number(y) + 543}`
  return hh ? `${วัน} ${hh}:${mm}` : วัน
}
