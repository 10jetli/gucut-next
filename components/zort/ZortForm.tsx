import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
/* ชิ้นส่วนฟอร์มสร้างเอกสารแบบ ZORT (การ์ดขาว · ป้ายซ้าย ช่องขวา) — อ่านผังจาก /Sell/Add และ /Product/CreateMainProduct 29 พ.ย. 2569
 * ใช้ร่วม: สร้างรายการขาย · เพิ่มสินค้า · ประกาศระดับโมดูลเสมอ (ประกาศในคอมโพเนนต์จะทำให้ช่องพิมพ์หลุดโฟกัส) */
import type { ReactNode } from 'react'
import ZortCardTitle from './ZortCardTitle'
import { useวันนี้ไทย } from './useวันนี้ไทย'

export const การ์ด = 'bg-white rounded-md p-6 mt-4 shadow-[0_3px_6px_#4165ed1a]'
export const หัวการ์ด = 'text-[16px] font-medium text-[#3e3e3e] mb-4'
export const ปิด = 'w-full border border-gray-200 rounded px-3 py-2 text-[12.5px] bg-gray-100 text-gray-400'

/** แถวป้ายซ้าย-ช่องขวา · ค่าตั้งต้นเดิม (ป้าย 150 · ห่าง 12) ใช้ร่วม 06/12/41
 *  ป้ายกว้าง/ช่องกว้าง/ห่างล่าง = ผังรายจอ (จอเพิ่มสินค้า /Product/CreateMainProduct ภาพ 29 พ.ย.: ป้าย 128 · ห่าง 20 · ช่องกว้างไม่เท่ากัน)
 *  hint: เห็นเสมอ (ตรวจ 20:01 P2 — บางคำช่วยเป็นเงื่อนไขส่งผ่าน เช่น ประตูรูป/หมวดต้องมีอยู่จริง) */
/** ห่อ: ห่อแถวด้วย div อีกชั้น (แถวไม่เป็นพี่น้องกันตรง ๆ แบบ ZORT ที่แต่ละแถวเป็น .form-group ของตัวเอง)
 *  ⇒ ตัวปิดข้อมูลตอนวัด (zmask: ป้ายที่ตรง อีเมล/เบอร์ ⇒ ปิด "พี่น้องถัดไป") ไม่ไปปิดทั้งแถวถัดไปที่ ZORT ไม่โดน · หน้าตา/การกดป้ายเหมือนเดิม */
export function แถวZ({ ห่อ, ...p }: Parameters<typeof แถวZเดี่ยว>[0] & { ห่อ?: boolean }) {
  return ห่อ ? <div><แถวZเดี่ยว {...p} /></div> : <แถวZเดี่ยว {...p} />
}
function แถวZเดี่ยว({ label, required, hint, children, ป้ายกว้าง, ช่องกว้าง, ห่างล่าง, ป้ายลง = 0 }: { ป้ายลง?: number; label: string; required?: boolean; hint?: string; children: ReactNode; ป้ายกว้าง?: number; ช่องกว้าง?: number; ห่างล่าง?: number }) {
  return (
    /* 29 ธ.ค. ผัง ZORT (bootstrap form-group): แถวเป็น div · ป้ายเป็น <label> พี่น้องกับช่อง (เดิมทั้งแถวเป็น <label> ⇒ ตัวปิดข้อมูลเห็นป้ายอีเมลแล้วลบแถวถัดไปทั้งแถว ทั้งที่ ZORT ไม่โดน) */
    <div className={`grid ${ป้ายกว้าง ? 'sm:grid-cols-[var(--ป้าย)_1fr]' : 'sm:grid-cols-[150px_1fr]'} items-start gap-x-3 gap-y-1 ${ห่างล่าง === undefined ? 'mb-3' : ''}`}
      style={{ ...(ป้ายกว้าง ? { ['--ป้าย' as string]: `${ป้ายกว้าง - 12}px` } : {}), ...(ห่างล่าง !== undefined ? { marginBottom: ห่างล่าง } : {}) }}>
      {/* 6 ธ.ค. DOM ZORT /Buy/Add: ป้าย 16/500 บรรทัด 22.86 ชิดบนแถว (โหมด ZORT) */}
      <label style={เหมือนZORT && ป้ายลง ? { paddingTop: ป้ายลง } : undefined} className={`text-[#3e3e3e] ${เหมือนZORT ? 'text-[16px] font-medium leading-[22.86px] pt-0' : 'text-[13px] pt-2'}`}>{/* ป้ายลง: /Quotation/Add ป้ายลงจากบนแถว 8 (6 ธ.ค. ภาพ ZORT) — จออื่นชิดบน */}{label}{required && <span className="text-red-500"> *</span>}</label>
      <span className="block min-w-0" style={ช่องกว้าง ? { maxWidth: ช่องกว้าง } : undefined}>{children}{hint && <span className="block text-[11.5px] text-gray-400 mt-1">{hint}</span>}</span>
    </div>
  )
}

/** รูปช่องแบบ ZORT (5 ธ.ค. วัด DOM /Sell/Add): วันที่ = ช่อง 241×34 + ปุ่ม ✕/ปฏิทิน · เลือก = ปุ่มดรอปดาวน์ 34 · select = กล่องเลือก 40
 *  ข้อความยาว = กล่อง 90 · วิทยุ = ตัวเลือกวิทยุ (ตัวแรกถูกเลือก = ค่าตั้งต้นของ ZORT ซึ่งเป็นค่าที่เราส่งจริงเมื่อไม่ส่งช่องนี้) */
export type ชนิดช่องZ = 'ช่อง' | 'วันที่' | 'เลือก' | 'select' | 'ข้อความยาว' | { วิทยุ: string[] }
const กรอบZ = 'border border-[#adb5bd] rounded-[4px] bg-white cursor-not-allowed'
function รูปช่องปิด({ label, ชนิด, วันนี้ = false, จาง }: { label: string; ชนิด: ชนิดช่องZ; วันนี้?: boolean; จาง?: string }) {
  const t = `${label}: ระบบยังส่งช่องนี้เข้า ZORT ไม่ได้ — กรอกที่ ZORT`, al = `${label} (ยังส่งไม่ได้)`
  const ค่าวันนี้ = useวันนี้ไทย()
  if (typeof ชนิด === 'object') return (
    <span className="flex flex-wrap items-center gap-x-[13px] h-[37px]" title={t} aria-label={al}>{/* ภาพ ZORT /Quotation/Add 19 ธ.ค.: วิทยุถัดไปห่าง 67/111 */}
      {ชนิด.วิทยุ.map((o, i) => <span key={o} className="inline-flex items-center gap-1 text-[16px] text-[#3e3e3e]"><input type="radio" disabled defaultChecked={i === 0} className="w-[13px] h-[13px]" />{o}</span>)}
    </span>)
  if (ชนิด === 'วันที่') return (
    <span className="flex" title={วันนี้ ? `${label}: ZORT บันทึกเป็นวันที่สร้างใบ (วันนี้) — ระบบยังเลือกวันอื่นไม่ได้` : t}><input disabled readOnly value={วันนี้ ? ค่าวันนี้ : ''} aria-label={al} className={`${กรอบZ} w-[241px] h-[34px] px-3 text-[14px] !bg-[#eeeeee] rounded-r-none`} />
      <span className={`${กรอบZ} w-[40px] h-[34px] grid place-items-center -ml-px rounded-none text-[17px] text-[#3e3e3e] !bg-[#eeeeee]`} aria-hidden>✖</span>
      <span className={`${กรอบZ} w-[40px] h-[34px] grid place-items-center -ml-px rounded-l-none text-[#3e3e3e] !bg-[#eeeeee]`} aria-hidden><svg width="13" height="14" viewBox="0 0 13 14" fill="currentColor"><rect x="2.5" y="0" width="2" height="3" rx=".5" /><rect x="8.5" y="0" width="2" height="3" rx=".5" /><path d="M0 3.5a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1V5H0z" /><path fillRule="evenodd" d="M0 5.8h13V13a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1zM1.5 7v1.6h2V7zm3 0v1.6h2V7zm3 0v1.6h2V7zm3 0v1.6h1.5V7zM1.5 9.6v1.6h2V9.6zm3 0v1.6h2V9.6zm3 0v1.6h2V9.6zm3 0v1.6h1.5V9.6z" /></svg></span></span>)
  if (ชนิด === 'เลือก') return (
    <span className={`${กรอบZ} flex items-center justify-between w-full h-[34px] px-3 text-[14px] text-[#999]`} title={t} aria-label={al}>กรุณาเลือก<span className="text-[9px] text-[#3e3e3e]">▼</span></span>)
  if (ชนิด === 'select') return <select disabled title={จาง ? `${label}: ${จาง}` : t} aria-label={al} className={`${กรอบZ} w-full h-[40px] px-3 text-[14px] ${จาง ? 'text-[#adb5bd]' : ''}`}><option>{จาง ?? ''}</option></select> // จาง = ค่าตั้งต้นของ ZORT แบบจาง (ยังไม่ใช่ค่าที่ส่ง)
  if (ชนิด === 'ข้อความยาว') return <textarea disabled title={t} aria-label={al} className={`${กรอบZ} block w-full h-[90px] px-3 text-[14px] resize-none`} />
  return <input disabled title={จาง ? `${label}: ${จาง}` : t} placeholder={จาง} aria-label={al} className={`${กรอบZ} w-full h-[40px] px-3 text-[14px] placeholder:text-[#adb5bd]`} />
}

/** `วันนี้` = ช่องวันที่โชว์วันนี้ (ZORT บันทึกวันนี้เมื่อไม่ส่ง · CEO ใบ 1208-145743) · `จาง` = ข้อความจางแทนค่า (เช่นเลขเอกสารที่ ZORT ออกให้) */
export function ยังส่งไม่ได้({ label, ชนิด = 'ช่อง', วันนี้, จาง, ...ผัง }: { label: string; ชนิด?: ชนิดช่องZ; วันนี้?: boolean; จาง?: string; ป้ายกว้าง?: number; ห่อ?: boolean; ช่องกว้าง?: number; ห่างล่าง?: number; ป้ายลง?: number; /** ZORT ติด * ที่ป้าย */ required?: boolean }) {
  /* 📐 โหมดเหมือน ZORT (คำสั่งท่านประธาน 30 พ.ย. 2569 'หน้าตาเหมือนก่อน'): ช่องหน้าตาเหมือนช่องกรอกของ ZORT (พื้นขาว ไม่มีคำในช่อง)
     แต่ยังกรอกไม่ได้ — ท่อยังไม่รับช่องนี้ เหตุอยู่ใน title (ชี้ค้าง) · ห้ามเปิดให้กรอกแล้วทิ้งค่าเงียบ ๆ */
  if (เหมือนZORT) return <แถวZ label={label} {...ผัง}><รูปช่องปิด label={label} ชนิด={ชนิด} วันนี้={วันนี้} จาง={จาง} /></แถวZ>
  return <แถวZ label={label}><input className={ปิด} disabled placeholder="ยังส่งไม่ได้" aria-label={`${label} (ยังส่งไม่ได้)`} /></แถวZ>
}

/** หัวการ์ดมีวงไอคอนแบบ ZORT */
export function หัวมีไอคอน({ รูป, ห่างบน, วงฟอร์ม, children }: { รูป: string; ห่างบน?: boolean; วงฟอร์ม?: boolean; children: ReactNode }) {
  return <h2 className={`mb-4 m-0 ${ห่างบน ? 'mt-5' : ''}`}><ZortCardTitle รูป={รูป} วงฟอร์ม={วงฟอร์ม}>{children}</ZortCardTitle></h2>
}
