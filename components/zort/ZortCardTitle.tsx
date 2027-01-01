/* 📐 หัวการ์ดแบบ ZORT (โหมดเหมือน ZORT) — วงไอคอน 34 + ชื่อ Kanit 20 w500 #3e3e3e (วัด DOM /Dashboard/ProductReport 19 ต.ค. 2569 — เดิมเดา 24 จากภาพ ผิด)
 *    วัดจากภาพ /Dashboard/ContactReport · /Product/CategoryDetail 19 ต.ค. 2569 (ที่ซูม 125%: วง 42 · ตัวอักษร 30)
 *    สัญลักษณ์ในวงเป็นของเราเอง (ไม่เอาไอคอนของ ZORT) · สีวงเดียวกับการ์ดสถานะ ZORT_ICON_BG / ZORT_BLUE
 */
import type { ReactNode } from 'react'
import ไอคอนZ from './ZortIcon'
import { ZORT_ICON_BG, ZORT_BLUE } from './index'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** `วงเล็ก` = วง 26 (กลางเดิม · ต่ำลง 2.5 · ห่างชื่อ 10) — วัดภาพ ZORT /Dashboard/BuyReport 6 ธ.ค. 2569 (จอนี้วงเล็กกว่าจออื่น) */
/** `วงฟอร์ม` = วง 27 (เริ่ม +4 · กลางต่ำลง 1.5 · ชื่อเริ่มที่เดิม -1) — วัดภาพ ZORT จอสร้าง /Buy/Add /Quotation/Add /Sell/Add /Product/CreateMainProduct 20 ธ.ค. 2569 */
/** `วงคลาส` / `ห่างคลาส` = ส่งคลาสขนาด/ตำแหน่งวง และช่องห่างชื่อ เองรายจอ (ไม่ส่ง = ค่าเดิม ทุกจอที่ใช้อยู่ไม่เปลี่ยน) — เพิ่ม 1 ม.ค. c2 แถว 18 */
/** `วง28` = วง 28 ห่างชื่อ 12 — วัดภาพ ZORT /Product/CategoryDetail (z92 29 ธ.ค. 2569: วงกว้าง 28 เริ่มขอบการ์ด+24 ชื่อเริ่มวง+40) */
export default function ZortCardTitle({ รูป, children, วงเล็ก = false, วงฟอร์ม = false, วง28 = false, วงคลาส, ห่างคลาส }: { รูป: string; children: ReactNode; วงเล็ก?: boolean; วงฟอร์ม?: boolean; วง28?: boolean; วงคลาส?: string; ห่างคลาส?: string }) {
  return (
    <span className={`flex items-center min-w-0 ${ห่างคลาส ?? (วงเล็ก ? 'gap-[10px] min-h-[34px]' : วงฟอร์ม ? 'gap-[11px] min-h-[34px]' : 'gap-3')}`}>
      <span aria-hidden className={`rounded-full grid place-items-center text-[16px] shrink-0 ${วงคลาส ?? (วงเล็ก ? 'w-[26px] h-[26px] mx-[4px] relative top-[2.5px]' : วงฟอร์ม ? 'w-[27px] h-[27px] ml-[4px] mr-[3px] relative top-[1.5px]' : วง28 ? 'w-[28px] h-[28px]' : 'w-[34px] h-[34px]')}`} style={{ background: ZORT_ICON_BG, color: ZORT_BLUE }}>{/* ไอคอนเส้นวาดเอง (ZortIcon ชุดเดียวกับจอรายละเอียด) */}<ลายในวง><ไอคอนZ k={รูป} size={18} /></ลายในวง></span>
      <span className="font-['Kanit',sans-serif] text-[20px] leading-[28px] font-medium text-[#3e3e3e] truncate">{children}</span>
    </span>
  )
}

/** 🎯 โซน "ลายไอคอนในวง" จุดเดียว (CEO ใบ 1207-224852): ครอบเฉพาะลายข้างในวง — สี/ขนาด/ตำแหน่งของวงยังถูกเทียบ
 *  ใช้ใน ZortCardTitle และวงไอคอนหัวการ์ดของจอรายละเอียด (ห่อ <ไอคอนZ> ไว้ข้างในวง) */
export function ลายในวง({ children }: { children: ReactNode }) {
  return <span className="grid place-items-center" data-zone={เหมือนZORT ? 'ลายไอคอนในวงหัวการ์ด — วาดเองไม่ลอก ZORT (CEO ใบ 1207-224852 · เฉพาะลาย วงยังเทียบ)' : undefined}>{children}</span>
}
