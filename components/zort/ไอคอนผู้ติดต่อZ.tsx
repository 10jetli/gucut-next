/* ไอคอนปุ่มผู้ติดต่อ + ลูกศรเลื่อนจำนวน แบบเส้นบาง (โหมด ZORT) — วาดเอง ไม่ลอก ZORT
 * 1 ม.ค. 2570 c14 (ส้ม e532ed32 · ภาพ s0000 แถว 20/68/97): ไอคอนผู้ติดต่อของ ZORT เป็นสมุดรายชื่อกรอบ ~17×16 และเอกสารมีวงบวก
 *   สี #adb5bd เส้น 1 ⇒ ของเราเดิมเป็นคนไม่มีกรอบ เล็กและจางกว่า · ลูกศรเลื่อนจำนวนของ ZORT สามเหลี่ยมทึบ 9×5 #333 (ของเรา ▲ 8px เล็กกว่า) */

/** สมุดรายชื่อ: กรอบมน + คน + ขีดสันสมุดด้านซ้าย */
export function ไอคอนสมุดติดต่อ({ สี = '#adb5bd' }: { สี?: string }) {
  return (
    <svg aria-hidden width="18" height="17" viewBox="0 0 18 17" fill="none" stroke={สี} strokeWidth="1" strokeLinecap="round">
      <rect x="3.5" y="0.5" width="13" height="16" rx="2.5" />
      <path d="M1.5 4h3M1.5 8.5h3M1.5 13h3" />
      <circle cx="10" cy="6" r="2.2" />
      <path d="M6.5 12.5c.4-1.9 1.8-2.9 3.5-2.9s3.1 1 3.5 2.9" />
    </svg>
  )
}

/** เอกสารพับมุม + วงบวก (เพิ่มผู้ติดต่อใหม่) */
export function ไอคอนเอกสารบวก({ สี = '#adb5bd' }: { สี?: string }) {
  return (
    <svg aria-hidden width="18" height="17" viewBox="0 0 18 17" fill="none" stroke={สี} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 15.5H2.5v-15h7l4 4v3" /><path d="M9.5 .5v4h4" />
      <path d="M4.5 6h4M4.5 9h3" />
      <circle cx="13" cy="12.5" r="3.5" /><path d="M13 10.8v3.4M11.3 12.5h3.4" />
    </svg>
  )
}

/** สามเหลี่ยมทึบ 9×5 ใต้ช่องจำนวน (ขึ้น/ลง) */
export function ลูกศรจำนวน({ ขึ้น }: { ขึ้น: boolean }) {
  return <svg aria-hidden width="9" height="5" viewBox="0 0 9 5" fill="#333333">{ขึ้น ? <path d="M0 5h9L4.5 0z" /> : <path d="M0 0h9L4.5 5z" />}</svg>
}

/** ✕ ลบบรรทัดสินค้าแบบ ZORT: กากบาทสีฟ้าเข้ม #337ab7 กว้าง 11 สูง 9 เส้นหนา */
export function กากบาทลบ() {
  return <svg aria-hidden width="11" height="9" viewBox="0 0 11 9" fill="none" stroke="#337ab7" strokeWidth="2.2" strokeLinecap="round"><path d="M1.5 1l8 7M9.5 1l-8 7" /></svg>
}
