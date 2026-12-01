'use client'
// การ์ด "พูดคุย" ท้ายจอรายละเอียดใบแบบ ZORT (โหมด ZORT เท่านั้น · CEO 1 ธ.ค. 13:17)
// 🔴 ห้ามเป็นการ์ดเปล่าที่ดูเหมือน "ไม่มีคอมเมนต์" — ใบใน ZORT อาจมีคอมเมนต์อยู่จริง แต่ ZORT API ไม่ส่งมา
//    ⇒ เขียนบอกในการ์ดเสมอ · ช่องพิมพ์ปิดพร้อมเหตุ (การพิมพ์คอมเมนต์ = เขียนเข้า ZORT · ห้ามผ่านเส้นภายใน)
import { ZORT_ICON_BG } from '@/components/zort'
import ไอคอนZ from '@/components/zort/ZortIcon'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

export default function ZortChatCard() {
  if (!เหมือนZORT) return null
  return (
    <section className="mt-[45px] mb-4 bg-white rounded-[6px] px-5 py-5">{/* ZORT: การ์ดพูดคุยห่างการ์ดก่อนหน้า ~90 (มีบรรทัดพับของเราคั่นอยู่แล้ว) */}
      <div className="max-w-[700px] mx-auto">
        <div className="flex items-center gap-3 mb-3">
          <span aria-hidden className="w-8 h-8 rounded-full grid place-items-center" style={{ background: ZORT_ICON_BG }}><ไอคอนZ k="💬" size={17} color="#4165ed" /></span>
          <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">พูดคุย</h2>
        </div>
        <p className="font-['Boon',sans-serif] text-[14px] text-[#868e96] mb-3">คอมเมนต์ในใบอยู่ใน ZORT — ZORT API ไม่ส่งมา (ใบนี้อาจมีคอมเมนต์อยู่ที่ ZORT)</p>
        <div className="border-t border-gray-200 pt-3 pb-[40px]">
          <textarea disabled rows={2} aria-label="เขียนข้อความ (ปิดไว้)" title="ปิดไว้ — การพิมพ์คอมเมนต์คือการเขียนเข้า ZORT ซึ่ง ZORT API ไม่เปิดให้ · พิมพ์ได้ที่ ZORT"
            placeholder="เขียนข้อความที่นี่..." className="w-full border border-[#ced4da] rounded px-3 py-2 text-[14px] bg-gray-50 cursor-not-allowed" />
        </div>
      </div>
    </section>
  )
}
