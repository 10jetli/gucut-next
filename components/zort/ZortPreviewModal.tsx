'use client'
/** 🪟 ป๊อปอัปฟอร์มแบบ ZORT (ปุ่ม เพิ่ม…/สร้าง… ที่ ZORT เปิดเป็นป๊อปอัป) — โหมดดูตัวอย่าง
 *  ท่านประธานสั่ง 30 พ.ย. 2569 (ผ่าน CEO): กดทุกปุ่มต้องเปิดของที่หน้าตาเหมือน ZORT · ฟอร์มที่เขียนเข้า ZORT ยังไม่ส่งจริง
 *  ⇒ ช่องตามที่อ่านจากป๊อปอัปจริงของ ZORT · ปุ่มบันทึกกดไม่ได้ · ป้ายบอกชัดว่า 'โหมดดูตัวอย่าง ยังไม่บันทึกเข้า ZORT' */
export interface ช่องป๊อปอัป { label: string; required?: boolean; kind?: 'text' | 'select' | 'textarea' | 'check' | 'file' }

export default function ZortPreviewModal({ title, fields, onClose }: { title: string; fields: ช่องป๊อปอัป[]; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-[60px]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[6px] w-[560px] max-w-[94vw] shadow-xl font-['Kanit','Boon',sans-serif]">
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h3 className="text-[20px] text-[#3e3e3e] m-0 font-normal">{title}</h3>
          <button type="button" onClick={onClose} aria-label="ปิด" className="text-gray-400 hover:text-gray-600 text-[20px] leading-none">×</button>
        </div>
        <p className="mx-6 mb-3 text-[12px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-1.5">โหมดดูตัวอย่าง ยังไม่บันทึกเข้า ZORT — หน้าตาตามป๊อปอัปจริงของ ZORT</p>
        <div className="px-6 pb-2 space-y-3">
          {fields.map((f) => (
            <label key={f.label} className="flex items-start gap-3 text-[14px] text-[#3e3e3e]">
              <span className="w-[160px] shrink-0 pt-2">{f.label}{f.required && <span className="text-red-500"> *</span>}</span>
              {f.kind === 'check'
                ? <input type="checkbox" disabled className="mt-2.5" />
                : f.kind === 'textarea'
                  ? <textarea disabled className="flex-1 h-[80px] border border-[#ced4da] rounded-[4px] px-3 bg-white cursor-not-allowed" />
                  : f.kind === 'select'
                    ? <select disabled className="flex-1 h-[40px] border border-[#ced4da] rounded-[4px] px-3 bg-white cursor-not-allowed"><option>กรุณาเลือก</option></select>
                    : f.kind === 'file'
                      ? <span className="flex-1 h-[40px] border border-dashed border-[#ced4da] rounded-[4px] px-3 grid items-center text-gray-400 text-[13px]">เลือกไฟล์</span>
                      : <input disabled className="flex-1 h-[40px] border border-[#ced4da] rounded-[4px] px-3 bg-white cursor-not-allowed" />}
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2 px-6 py-5">
          <button type="button" onClick={onClose} className="rounded-full px-5 h-[40px] text-[14px] border border-[#adb5bd] text-[#3e3e3e] bg-white">ยกเลิก</button>
          <button type="button" disabled title="โหมดดูตัวอย่าง — ยังไม่บันทึกเข้า ZORT (รอท่านประธานอนุมัติการเขียน)"
            className="rounded-full px-6 h-[40px] text-[14px] text-white bg-[#4165ed] opacity-60 cursor-not-allowed">บันทึก</button>
        </div>
      </div>
    </div>
  )
}
