'use client'
import { useEffect } from 'react'
/** 🪟 ป๊อปอัปฟอร์มแบบ ZORT (ปุ่ม เพิ่ม…/สร้าง… ที่ ZORT เปิดเป็นป๊อปอัป) — โหมดดูตัวอย่าง
 *  ท่านประธานสั่ง 30 พ.ย. 2569 (ผ่าน CEO): กดทุกปุ่มต้องเปิดของที่หน้าตาเหมือน ZORT · ฟอร์มที่เขียนเข้า ZORT ยังไม่ส่งจริง
 *  📐 ผังวัดจากป๊อปอัปจริงของ ZORT (เรนเดอร์ HTML ตอนเปิดป๊อปอัป 30 พ.ย.): กว้าง 600 · ห่างบน 30 · หัวซ้าย 24px ·
 *     คอลัมน์ป้าย ~143px · ปุ่ม × วงกลมเทามุมขวาบน · ไม่มีปุ่มยกเลิก · ปุ่มบันทึกขวาล่าง
 *  ⇒ ปุ่มบันทึกกดไม่ได้ · ป้าย 'โหมดดูตัวอย่าง ยังไม่บันทึกเข้า ZORT' ต้องอยู่เสมอ (CEO สั่ง — ต่างโดยตั้งใจ · วางแถวล่างไม่ดันผัง) */
export interface ช่องป๊อปอัป {
  label: string; required?: boolean; kind?: 'text' | 'select' | 'textarea' | 'check' | 'file'
  /** กว้างของช่อง (px) ตาม ZORT · ไม่ใส่ = เต็มแถว */ กว้าง?: number
  placeholder?: string
  /** ลิงก์ใต้ช่อง เช่น "+เพิ่มคุณสมบัติ" (กดไม่ได้ในโหมดดูตัวอย่าง) */ ลิงก์ใต้?: string
  /** ปุ่ม × ลบแถวข้างช่อง (ZORT มีที่ช่องคุณสมบัติ) */ ลบได้?: boolean
}

export default function ZortPreviewModal({ title, fields, onClose, หน้าเต็ม }: { title: string; fields: ช่องป๊อปอัป[]; onClose: () => void; /** มีหน้าฟอร์มของเราที่ทำงานอยู่แล้ว ⇒ ลิงก์ไปที่นั่น ไม่ทิ้งของที่ใช้ได้ */ หน้าเต็ม?: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const ช่อง = 'h-[40px] border border-[#ced4da] rounded-[4px] px-3 text-[13px] bg-white cursor-not-allowed placeholder:text-gray-400'
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-[30px] overflow-y-auto" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[6px] w-[600px] max-w-[94vw] shadow-xl font-['Kanit','Boon',sans-serif] mb-8">
        <div className="flex items-start justify-between px-[30px] pt-[18px] pb-6">
          <h3 className="text-[24px] text-[#3e3e3e] m-0 font-normal">{title}</h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="mt-1 w-[20px] h-[20px] rounded-full bg-[#e3e5e8] text-white text-[14px] font-bold leading-none grid place-items-center hover:bg-[#d3d6da]">×</button>
        </div>
        <div className="px-[30px] space-y-5">
          {fields.map((f) => (
            <div key={f.label} className="flex items-start gap-[0px] text-[14px] text-[#3e3e3e]">
              <span className="w-[143px] shrink-0 pt-1.5 pr-[30px] leading-[23px]">{f.label}{f.required && <span className="text-[#f1556c] align-top text-[16px]"> *</span>}</span>
              <div className="flex-1 min-w-0">
                {f.kind === 'check'
                  ? <input type="checkbox" disabled className="mt-2" />
                  : f.kind === 'textarea'
                    ? <textarea disabled placeholder={f.placeholder} className={`${ช่อง} w-full h-[80px] py-2`} />
                    : f.kind === 'select'
                      ? <select disabled className={`${ช่อง} w-full`} style={f.กว้าง ? { width: f.กว้าง } : undefined}><option>กรุณาเลือก</option></select>
                      : f.kind === 'file'
                        ? <span className={`${ช่อง} w-full border-dashed grid items-center text-gray-400`}>เลือกไฟล์</span>
                        : <span className="flex items-center gap-[18px]"><input disabled placeholder={f.placeholder} className={`${ช่อง} w-full`} style={f.กว้าง ? { width: f.กว้าง } : undefined} />{f.ลบได้ && <span aria-hidden className="text-[#333] text-[18px] ml-[7px]">×</span>}</span>}
                {f.ลิงก์ใต้ && <span className="block mt-2 text-[15px] text-[#4165ed] cursor-not-allowed">{f.ลิงก์ใต้}</span>}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-2 px-[30px] pt-[25px] pb-6">
          {/* ป้ายโหมดดูตัวอย่างอยู่แถวล่างข้างปุ่มบันทึก — ไม่ดันช่องลง ผังช่องจึงตรง ZORT (ป้ายเป็นข้อต่างโดยตั้งใจที่ CEO สั่ง) */}
          <span className="mr-auto text-[12px] leading-snug">
            <span className="block text-amber-800">โหมดดูตัวอย่าง ยังไม่บันทึกเข้า ZORT</span>
            {หน้าเต็ม && <a href={หน้าเต็ม} className="text-[#4165ed] hover:underline">เปิดฟอร์มเต็มของเรา →</a>}
          </span>
          <button type="button" disabled title="โหมดดูตัวอย่าง — ยังไม่บันทึกเข้า ZORT (รอท่านประธานอนุมัติการเขียน)"
            className="rounded-full px-[30px] h-[42px] text-[15px] text-white bg-[#4165ed] cursor-not-allowed">บันทึก</button>
        </div>
      </div>
    </div>
  )
}
