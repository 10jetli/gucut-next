import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
/* ชิ้นส่วนฟอร์มสร้างเอกสารแบบ ZORT (การ์ดขาว · ป้ายซ้าย ช่องขวา) — อ่านผังจาก /Sell/Add และ /Product/CreateMainProduct 29 พ.ย. 2569
 * ใช้ร่วม: สร้างรายการขาย · เพิ่มสินค้า · ประกาศระดับโมดูลเสมอ (ประกาศในคอมโพเนนต์จะทำให้ช่องพิมพ์หลุดโฟกัส) */
import type { ReactNode } from 'react'
import ZortCardTitle from './ZortCardTitle'

export const การ์ด = 'bg-white rounded-md p-6 mt-4 shadow-[0_3px_6px_#4165ed1a]'
export const หัวการ์ด = 'text-[16px] font-medium text-[#3e3e3e] mb-4'
export const ปิด = 'w-full border border-gray-200 rounded px-3 py-2 text-[12.5px] bg-gray-100 text-gray-400'

/** แถวป้ายซ้าย-ช่องขวา · ค่าตั้งต้นเดิม (ป้าย 150 · ห่าง 12) ใช้ร่วม 06/12/41
 *  ป้ายกว้าง/ช่องกว้าง/ห่างล่าง = ผังรายจอ (จอเพิ่มสินค้า /Product/CreateMainProduct ภาพ 29 พ.ย.: ป้าย 128 · ห่าง 20 · ช่องกว้างไม่เท่ากัน)
 *  hint: โหมด ZORT อยู่หลัง ⓘ (ZORT ไม่มีคำช่วยใต้ช่อง) — ไม่ลบ */
export function แถวZ({ label, required, hint, children, ป้ายกว้าง, ช่องกว้าง, ห่างล่าง }: { label: string; required?: boolean; hint?: string; children: ReactNode; ป้ายกว้าง?: number; ช่องกว้าง?: number; ห่างล่าง?: number }) {
  return (
    <label className={`grid ${ป้ายกว้าง ? 'sm:grid-cols-[var(--ป้าย)_1fr]' : 'sm:grid-cols-[150px_1fr]'} items-start gap-x-3 gap-y-1 ${ห่างล่าง === undefined ? 'mb-3' : ''}`}
      style={{ ...(ป้ายกว้าง ? { ['--ป้าย' as string]: `${ป้ายกว้าง - 12}px` } : {}), ...(ห่างล่าง !== undefined ? { marginBottom: ห่างล่าง } : {}) }}>
      <span className="text-[13px] text-[#3e3e3e] pt-2">{label}{required && <span className="text-red-500"> *</span>}</span>
      <span className="block min-w-0" style={ช่องกว้าง ? { maxWidth: ช่องกว้าง } : undefined}>{children}{hint && <span className={`block text-[11.5px] text-gray-400 mt-1 ${เหมือนZORT ? 'zort-note' : ''}`}>{hint}</span>}</span>
    </label>
  )
}

export function ยังส่งไม่ได้({ label, ...ผัง }: { label: string; ป้ายกว้าง?: number; ช่องกว้าง?: number; ห่างล่าง?: number }) {
  /* 📐 โหมดเหมือน ZORT (คำสั่งท่านประธาน 30 พ.ย. 2569 'หน้าตาเหมือนก่อน'): ช่องหน้าตาเหมือนช่องกรอกของ ZORT (พื้นขาว ไม่มีคำในช่อง)
     แต่ยังกรอกไม่ได้ — ท่อยังไม่รับช่องนี้ เหตุอยู่ใน title (ชี้ค้าง) · ห้ามเปิดให้กรอกแล้วทิ้งค่าเงียบ ๆ */
  if (เหมือนZORT) return <แถวZ label={label} {...ผัง}><input disabled title={`${label}: ระบบยังส่งช่องนี้เข้า ZORT ไม่ได้ — กรอกที่ ZORT`} aria-label={`${label} (ยังส่งไม่ได้)`}
    className="w-full h-[40px] border border-[#ced4da] rounded-[4px] px-3 text-[14px] bg-white cursor-not-allowed" /></แถวZ>
  return <แถวZ label={label}><input className={ปิด} disabled placeholder="ยังส่งไม่ได้" aria-label={`${label} (ยังส่งไม่ได้)`} /></แถวZ>
}

/** หัวการ์ดมีวงไอคอนแบบ ZORT */
export function หัวมีไอคอน({ รูป, ห่างบน, children }: { รูป: string; ห่างบน?: boolean; children: string }) {
  return <h2 className={`mb-4 m-0 ${ห่างบน ? 'mt-5' : ''}`}><ZortCardTitle รูป={รูป}>{children}</ZortCardTitle></h2>
}
