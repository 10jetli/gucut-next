'use client'
import { useState } from 'react'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** 📐 หุ่นนิ่งของเครื่องมือในบัญชี ZORT (ปุ่มแชทลอย + แถบ Task Manager) — ท่านประธานสั่ง 'หน้าตาเหมือนทุกหน้า' ผ่าน CEO 30 พ.ย. 2569
 *  ไม่ต่อระบบ · กดแล้วบอกตรง ๆ ว่าไม่ได้ใช้ในระบบนี้ (ต่างโดยตั้งใจ: หุ่นนิ่ง) */
export default function ZortWidgets() {
  const [บอก, setบอก] = useState(false)
  if (!เหมือนZORT) return null
  return (
    <div className="hidden md:block">
      {บอก && (
        <div className="fixed right-5 bottom-[84px] z-30 bg-white border border-gray-200 rounded shadow px-3 py-2 text-[12px] text-gray-600">
          เครื่องมือของ ZORT — ไม่ได้ใช้ในระบบนี้
          {/* 6 ธ.ค.: ผังหน้ารายการ Task แบบ ZORT (/excels/viewallexport) — ข้อมูล — (ZORT ไม่เปิด API) */}
          <a href="/core/export-tasks" className="block mt-1 text-[#4165ed] hover:underline">ดูหน้าการจัดการ Task</a>
        </div>
      )}
      <button type="button" onClick={() => setบอก((v) => !v)} aria-label="Task Manager (เครื่องมือของ ZORT)"
        className="fixed bottom-0 right-[90px] z-20 w-[250px] h-[34px] flex items-center justify-between px-[15px] bg-[#4165ed] text-white text-[16px] font-light">
        Task Manager <span aria-hidden>–</span>
      </button>
      <button type="button" onClick={() => setบอก((v) => !v)} aria-label="แชท (เครื่องมือของ ZORT)"
        className="fixed right-4 bottom-4 z-30 w-[64px] h-[64px] rounded-[22px] bg-[#003e9a] grid place-items-center shadow-lg">
        <svg aria-hidden width="30" height="26" viewBox="0 0 30 26"><rect x="1" y="1" width="28" height="19" rx="7" fill="#fff" /><path d="M18 20l7 5-2-5z" fill="#fff" /></svg>
      </button>
    </div>
  )
}
