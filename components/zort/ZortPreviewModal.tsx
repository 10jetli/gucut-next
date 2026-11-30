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
  /** คำเทาใต้ช่อง (คำแนะนำของ ZORT) */ คำใต้?: string
  /** ข้อความที่ select โชว์เป็นค่าเริ่ม (ตาม ZORT) */ ตัวเลือก?: string
  /** ช่องวันที่แบบ ZORT (มีปุ่ม ✖ และปฏิทินต่อท้าย) */ วันที่?: boolean
}

export interface ส่วนเสริมป๊อปอัป {
  /** กว้างกล่อง (px) — ZORT ส่วนใหญ่ 600 · การเชื่อมต่อ 900 */ กว้างกล่อง?: number
  /** แท็บใต้หัว (แท็บแรก = ที่เลือกอยู่) */ แท็บ?: string[]
  /** หัวใหญ่ในเนื้อ (เช่นชื่อแพลตฟอร์ม · เป็นตัวหนังสือ ไม่ลอกโลโก้) */ หัวใน?: string
  /** ปุ่มเข้มในเนื้อ (เช่น Connect to Lazada) — กดไม่ได้ */ ปุ่มใน?: string
  /** ZORT ไม่มีปุ่มบันทึกในป๊อปอัปนี้ */ ไม่มีบันทึก?: boolean
}
export default function ZortPreviewModal({ title, fields, onClose, หน้าเต็ม, เสริม }: { title: string; fields: ช่องป๊อปอัป[]; onClose: () => void; เสริม?: ส่วนเสริมป๊อปอัป; /** มีหน้าฟอร์มของเราที่ทำงานอยู่แล้ว ⇒ ลิงก์ไปที่นั่น ไม่ทิ้งของที่ใช้ได้ */ หน้าเต็ม?: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const ช่อง = 'h-[40px] border border-[#ced4da] rounded-[4px] px-3 text-[13px] bg-white cursor-not-allowed placeholder:text-gray-400'
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-[30px] overflow-y-auto" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        style={{ width: เสริม?.กว้างกล่อง ?? 600 }} className="bg-white rounded-[6px] max-w-[94vw] shadow-xl font-['Kanit','Boon',sans-serif] mb-8">
        <div className="flex items-start justify-between px-[30px] pt-[18px] pb-6">
          <h3 className="text-[24px] text-[#3e3e3e] m-0 font-normal">{title}</h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="mt-1 w-[20px] h-[20px] rounded-full bg-[#e3e5e8] text-white text-[14px] font-bold leading-none grid place-items-center hover:bg-[#d3d6da]">×</button>
        </div>
        {เสริม?.แท็บ && (
          <div className="flex border-b border-[#dee2e6] -mt-2 mb-5">
            {เสริม.แท็บ.map((x, i) => <span key={x} className={`px-4 py-2.5 text-[15px] ${i === 0 ? 'text-[#4165ed] border-b-2 border-[#4165ed]' : 'text-gray-400'}`}>{x}</span>)}
          </div>
        )}
        {เสริม?.หัวใน && <p className="px-[30px] text-[38px] font-medium text-[#0f146d] mb-3 leading-tight">{เสริม.หัวใน}</p>}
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
                      ? <select disabled className={`${ช่อง} w-full`} style={f.กว้าง ? { width: f.กว้าง } : undefined}><option>{f.ตัวเลือก ?? 'กรุณาเลือก'}</option></select>
                      : f.kind === 'file'
                        ? <span className={`${ช่อง} w-full border-dashed grid items-center text-gray-400`}>เลือกไฟล์</span>
                        : f.วันที่
                          ? <span className="flex" style={{ width: f.กว้าง ?? 200 }}><span className={`${ช่อง} flex-1 bg-[#e9ecef] rounded-r-none`} /><span className="w-[29px] h-[40px] border border-l-0 border-[#ced4da] grid place-items-center text-[12px]">✖</span><span className="w-[29px] h-[40px] border border-l-0 border-[#ced4da] rounded-r-[4px] grid place-items-center text-[12px]">▦</span></span>
                        : <span className="flex items-center gap-[18px]"><input disabled placeholder={f.placeholder} className={`${ช่อง} w-full`} style={f.กว้าง ? { width: f.กว้าง } : undefined} />{f.ลบได้ && <span aria-hidden className="text-[#333] text-[18px] ml-[7px]">×</span>}</span>}
                {f.ลิงก์ใต้ && <span className="block mt-2 text-[15px] text-[#4165ed] cursor-not-allowed">{f.ลิงก์ใต้}</span>}
                {f.คำใต้ && <span className="block mt-1 text-[11px] text-gray-400">{f.คำใต้}</span>}
              </div>
            </div>
          ))}
        </div>
        {เสริม?.ปุ่มใน && <div className="px-[30px] pt-5"><button type="button" disabled className="w-[250px] h-[45px] rounded-[4px] bg-[#0f146d] text-white text-[15px] cursor-not-allowed">{เสริม.ปุ่มใน}</button></div>}
        <div className="flex items-center justify-end gap-2 px-[30px] pt-[25px] pb-6">
          {/* ป้ายโหมดดูตัวอย่างอยู่แถวล่างข้างปุ่มบันทึก — ไม่ดันช่องลง ผังช่องจึงตรง ZORT (ป้ายเป็นข้อต่างโดยตั้งใจที่ CEO สั่ง) */}
          <span className="mr-auto text-[12px] leading-snug">
            <span className="block text-amber-800">โหมดดูตัวอย่าง ยังไม่บันทึกเข้า ZORT</span>
            {หน้าเต็ม && <a href={หน้าเต็ม} className="text-[#4165ed] hover:underline">เปิดฟอร์มเต็มของเรา →</a>}
          </span>
          {!เสริม?.ไม่มีบันทึก && <button type="button" disabled title="โหมดดูตัวอย่าง — ยังไม่บันทึกเข้า ZORT (รอท่านประธานอนุมัติการเขียน)"
            className="rounded-full px-[30px] h-[42px] text-[15px] text-white bg-[#4165ed] cursor-not-allowed">บันทึก</button>}
        </div>
      </div>
    </div>
  )
}
