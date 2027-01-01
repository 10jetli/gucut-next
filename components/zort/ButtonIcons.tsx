/* ไอคอนเส้นบนปุ่มแถบหัวจอรายละเอียด (แก้ไข · ลบ · พิมพ์เอกสาร · แชร์) — ZORT มีไอคอนหน้าคำบนปุ่มพวกนี้
 * วาดเองทั้งหมด ไม่ใช้ฟอนต์ไอคอนของ ZORT · ขนาด 15 สีตามตัวอักษรของปุ่ม (currentColor)
 * ใช้ร่วมหลายจอ (คลัง · หมวด · ชุด) — เพิ่มไอคอนใหม่ที่นี่ ไม่วาด SVG ซ้ำในเพจ (กฎข้อ 5) */
const เส้น = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, 'aria-hidden': true } as const

export function IconEdit() {
  return <svg {...เส้น} strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M14 6l4 4" /></svg>
}

/** แก้ไขแบบกรอบ+ดินสอ (จอรายละเอียดหมวด ZORT ~19px) — 19 ธ.ค. ส้ม-ZORT/OpenBot */
export function IconEditBox() {
  return <svg aria-hidden width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round"><path d="M11 4.5H4.5v15h15V13" /><path d="M9.5 14.5l.6-3.1 8.2-8.2 2.5 2.5-8.2 8.2z" /></svg>
}

export function IconTrash() {
  return <svg {...เส้น} strokeLinecap="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></svg>
}

/** ถังขยะทรงสูงแบบปุ่มลบหัวจอรายละเอียดคลัง ZORT (ภาพ m1610: เส้นกว้าง 12 สูง 15) — ส้ม 31 ธ.ค. */
export function IconTrashTall() {
  return <svg aria-hidden width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d="M4.4 5h15.2M9.5 5V3h5v2M6 5l1 17h10l1-17M10 9.5v8M14 9.5v8" /></svg>
}

export function IconPrint() {
  return <svg {...เส้น} strokeLinejoin="round"><path d="M7 9V4h10v5" /><rect x="4" y="9" width="16" height="7" rx="1.5" /><path d="M7 14h10v6H7z" /></svg>
}

export function IconShare() {
  return <svg {...เส้น} strokeLinecap="round"><circle cx="6" cy="12" r="2.2" /><circle cx="18" cy="6" r="2.2" /><circle cx="18" cy="18" r="2.2" /><path d="M8 11l8-4M8 13l8 4" /></svg>
}

export function IconPlusCircle() {
  return <svg {...เส้น} strokeLinecap="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 8v8M8 12h8" /></svg>
}

/** ตั้งค่าคอลัมน์ (ปุ่มท้ายหัวตาราง) = แถบคอลัมน์ + เฟือง · วาดเอง 18×10 — 1 ม.ค. c18 แถว 39 */
export function IconColumnsGear() {
  return <svg aria-hidden width={18} height={10} viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"><path d="M1.5 1v8M4.5 1.5h1.5M4.5 5h1.5M4.5 8.5h1.5" /><circle cx="13" cy="5" r="2.1" /><path d="M16.10 5.00L17.40 5.00 M14.55 7.68L15.20 8.81 M11.45 7.68L10.80 8.81 M9.90 5.00L8.60 5.00 M11.45 2.32L10.80 1.19 M14.55 2.32L15.20 1.19" strokeWidth={1.5} /></svg>
}

/** โหลดใหม่ (ปุ่มมุมขวาแถบแท็บจอรายได้/รายจ่ายอื่น) = วงกลมเปิดขวา + หัวลูกศร · วาดเอง 9×9 — 1 ม.ค. 2570 c3 แถว 47/48 */
export function IconRefresh() {
  return <svg aria-hidden width={9} height={9} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M8.6 6.2A3.8 3.8 0 1 1 8.1 2.6" /><path d="M8.5 0.8v2.2H6.3" /></svg>
}
