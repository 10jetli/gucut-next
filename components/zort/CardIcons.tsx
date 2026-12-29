/* ไอคอนเส้นในวงกลมของการ์ดตัวเลข (แดชบอร์ด) — ZORT ใช้ปฏิทิน 3 แบบ (วันนี้ · เดือนนี้ · ทั้งปี) และกล่องซ้อน (หมวดขายดี · YTD)
 * ภาพ /Dashboard/Main 20 ต.ค. 2569 · วาดเองทั้งหมด ไม่ใช้ไฟล์ภาพ/ฟอนต์ไอคอนของ ZORT · สีตามตัวอักษรของวง (currentColor)
 * ใช้ร่วมได้ทุกการ์ดตัวเลข — เพิ่มไอคอนใหม่ที่นี่ ไม่วาด SVG ซ้ำในเพจ (กฎข้อ 5) */
const เส้น = { width: 26, height: 26, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round', 'aria-hidden': true } as const

/** ปฏิทินกรอบเดียว + ช่องเล็กหนึ่งช่อง = วันนี้ */
export function IconCalendarDay() {
  return <svg {...เส้น}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9h16M8 3v4M16 3v4" /><rect x="8" y="12" width="3.5" height="3.5" rx=".5" /></svg>
}

/** ปฏิทิน + แถบสองแถว = เดือนนี้ */
export function IconCalendarMonth() {
  return <svg {...เส้น}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9h16M8 3v4M16 3v4M7.5 13h9M7.5 16.5h9" /></svg>
}

/** ปฏิทิน + ตารางจุด = ทั้งปี */
export function IconCalendarGrid() {
  return <svg {...เส้น}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9h16M8 3v4M16 3v4" /><path d="M8 12.5h.01M12 12.5h.01M16 12.5h.01M8 16h.01M12 16h.01M16 16h.01" strokeWidth="2.4" /></svg>
}

/** กล่องซ้อนสามใบ = หมวดสินค้า */
export function IconCubes() {
  return <svg {...เส้น}><path d="M12 3l4 2.2v4.4L12 11.8 8 9.6V5.2z" /><path d="M8 11.5l4 2.2v4.4l-4 2.2-4-2.2v-4.4z" /><path d="M16 11.5l4 2.2v4.4l-4 2.2-4-2.2v-4.4z" /></svg>
}

/** รถเข็น + เครื่องหมายบวก = ยอดขายวันนี้ (หน้าแรกแบบ /Dashboard/Initial) */
export function IconCartPlus() {
  return <svg {...เส้น}><path d="M2.5 4h2.2l2.2 10.5h11l2-7.5H7" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /><path d="M13 8.5v4M11 10.5h4" /></svg>
}

/** วงกลม + เครื่องหมายเงิน = ค้างชำระเงิน */
export function IconDollarCircle() {
  return <svg {...เส้น}><circle cx="12" cy="12" r="9" /><path d="M14.8 8.8c-.5-.9-1.6-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2.1 0 2.9 5.8 1.5 5.8 4.6 0 1.3-1.3 2.2-3 2.2-1.3 0-2.4-.6-2.9-1.5M12 5.5v2M12 16.5v2" /></svg>
}

/** กล่องพัสดุ = ค้างโอนสินค้า */
export function IconBoxOpen() {
  return <svg {...เส้น}><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M3.5 10h17M12 4.5V10" /></svg>
}
