'use client'
import { useState } from 'react'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** 📐 หุ่นนิ่งของเครื่องมือในบัญชี ZORT (แถบ Task Manager) — ท่านประธานสั่ง 'หน้าตาเหมือนทุกหน้า' ผ่าน CEO 30 พ.ย. 2569
 *  28 ธ.ค. 69 (คุณ1 สั่ง): ภาพ ZORT ชุดใหม่ แถบเป็นสีพื้นหน้า ขอบเงาจาง ตัวอักษรเทาเข้ม สูง ~25px · ไม่มีปุ่มแชทลอยแล้ว จึงเอาออก
 *  ไม่ต่อระบบ · กดแล้วบอกตรง ๆ ว่าไม่ได้ใช้ในระบบนี้ (ต่างโดยตั้งใจ: หุ่นนิ่ง) */
export default function ZortWidgets() {
  const [บอก, setบอก] = useState(false)
  if (!เหมือนZORT) return null
  return (
    <div className="hidden md:block">
      {บอก && (
        <div className="fixed right-[90px] bottom-[34px] z-30 bg-white border border-gray-200 rounded shadow px-3 py-2 text-[12px] text-gray-600">
          เครื่องมือของ ZORT — ไม่ได้ใช้ในระบบนี้
          {/* 6 ธ.ค.: ผังหน้ารายการ Task แบบ ZORT (/excels/viewallexport) — ข้อมูล — (ZORT ไม่เปิด API) */}
          <a href="/core/export-tasks" className="block mt-1 text-[#4165ed] hover:underline">ดูหน้าการจัดการ Task</a>
        </div>
      )}
      <button type="button" onClick={() => setบอก((v) => !v)} aria-label="Task Manager (เครื่องมือของ ZORT)"
        className="fixed bottom-0 right-[90px] z-20 w-[250px] h-[25px] flex items-center justify-between pl-0 pr-[5px] bg-[#eff2f9] text-[#3e3e3e] text-[16px] font-light leading-none shadow-[0_1px_3px_rgba(0,0,0,0.1)]">
        Task Manager <span aria-hidden>–</span>
      </button>
    </div>
  )
}
