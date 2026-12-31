'use client'
/* 31 ธ.ค. c14 (ส้ม e33316f5 · แถว 20/31/97): ช่องที่ ZORT เปิดให้กรอก แต่ท่อของเรายังไม่รับค่า
 * เดิมใช้ `ยังส่งไม่ได้` (ZortForm) ซึ่งปิดเป็น disabled ⇒ หน้าตาจางต่างจาก ZORT
 * ไฟล์นี้ = ช่องเปิดใช้ได้แบบ ZORT (กรอก/เลือกได้ในจอ) ไม่แตะตัวกลาง ZortForm
 * 🔴 กฎเดิมของ ZortForm "ห้ามเปิดให้กรอกแล้วทิ้งค่าเงียบ ๆ" ยังอยู่ ⇒ ทุกช่องติด data-ยังไม่ส่ง
 *    แล้วจอที่ส่งจริงเรียก `ช่องที่กรอกแต่ยังไม่ส่ง()` ก่อนส่ง เพื่อเตือนว่าค่าไหนจะไม่ถึง ZORT (ไม่ยิงคำขอเพิ่ม) */
import { แถวZ } from './ZortForm'

const กรอบ = 'border border-[#adb5bd] rounded-[4px] bg-white'

/** ชื่อช่องที่ผู้ใช้แก้จากค่าตั้งต้นแล้ว แต่ท่อยังไม่รับ (อ่านจาก DOM ตอนกดส่ง) */
export function ช่องที่กรอกแต่ยังไม่ส่ง(): string[] {
  if (typeof document === 'undefined') return []
  const ชื่อ = new Set<string>()
  document.querySelectorAll<HTMLElement>('[data-ยังไม่ส่ง]').forEach((el) => {
    const n = el.dataset['ยังไม่ส่ง'] || ''
    if (el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox')) { if (el.checked !== el.defaultChecked) ชื่อ.add(n); return }
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) { if (el.value !== el.defaultValue) ชื่อ.add(n); return }
    if (el instanceof HTMLSelectElement) { if (Array.from(el.options).some((o) => o.selected !== o.defaultSelected)) ชื่อ.add(n) }
  })
  return Array.from(ชื่อ)
}

/** ข้อความยืนยันก่อนส่งจริง · คืน true = ส่งต่อได้ */
export function ยืนยันช่องที่ไม่ส่ง(): boolean {
  const ช = ช่องที่กรอกแต่ยังไม่ส่ง()
  if (!ช.length || typeof window === 'undefined') return true
  return window.confirm(`ช่องเหล่านี้ระบบยังส่งเข้า ZORT ไม่ได้ ค่าที่กรอกจะไม่ถูกบันทึก:\n• ${ช.join('\n• ')}\n\nส่งต่อโดยไม่มีค่าเหล่านี้ไหม? (ถ้าต้องการ ให้ไปกรอกที่ ZORT หลังบันทึก)`)
}

export type ชนิดช่องเปิด = 'ช่อง' | { select: string[]; ค่าตั้งต้น?: string } | { วิทยุ: string[] }

/** แถวป้าย+ช่องแบบ ZORT ที่เปิดใช้ได้ (ผังเดียวกับ ยังส่งไม่ได้ ในโหมด ZORT) */
export function ช่องเปิดZ({ label, ชนิด = 'ช่อง', placeholder, ...ผัง }: { label: string; ชนิด?: ชนิดช่องเปิด; placeholder?: string; required?: boolean; ป้ายกว้าง?: number; ห่อ?: boolean; ช่องกว้าง?: number; ห่างล่าง?: number; ป้ายลง?: number }) {
  const t = `${label}: กรอก/เลือกได้ แต่ระบบยังส่งช่องนี้เข้า ZORT ไม่ได้ — ตอนส่งจะเตือนก่อน (กรอกต่อที่ ZORT)`
  let ช่อง
  if (typeof ชนิด === 'object' && 'วิทยุ' in ชนิด) {
    ช่อง = (
      <span className="flex flex-wrap items-center gap-x-[13px] h-[37px]" title={t} role="radiogroup" aria-label={label}>
        {ชนิด.วิทยุ.map((o, i) => <label key={o} className="inline-flex items-center gap-1 text-[16px] text-[#3e3e3e] cursor-pointer"><input type="radio" name={`เปิด-${label}`} data-ยังไม่ส่ง={label} defaultChecked={i === 0} className="w-[13px] h-[13px]" />{o}</label>)}
      </span>)
  } else if (typeof ชนิด === 'object') {
    ช่อง = (
      <select data-ยังไม่ส่ง={label} defaultValue={ชนิด.ค่าตั้งต้น ?? ''} title={t} aria-label={label} className={`${กรอบ} w-full h-[40px] px-3 text-[14px] text-[#3e3e3e] cursor-pointer`}>
        {ชนิด.select.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>)
  } else {
    ช่อง = <input data-ยังไม่ส่ง={label} title={t} placeholder={placeholder} aria-label={label} className={`${กรอบ} w-full h-[40px] px-3 text-[14px] text-[#3e3e3e] placeholder:text-[#adb5bd]`} />
  }
  return <แถวZ label={label} {...ผัง}>{ช่อง}</แถวZ>
}
