'use client'
/* โหมดเหมือน ZORT: หมายเหตุประกอบของเรา (กล่องพับสีเทา .zort-note) ZORT ไม่มีบนจอ ⇒ ซ่อนไว้หลังปุ่ม ⓘ ปุ่มเดียว
 * กดแล้วกางกลับมาครบ ไม่ได้ลบอะไร · กล่องคำเตือน (สีเหลือง) และกล่องที่ต้องกางเองไม่ถูกซ่อน
 * ปุ่มอยู่มุมขวาล่างตำแหน่งเดียวกับปุ่มแชตของ ZORT */
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

export default function ZortNotesToggle() {
  const pathname = usePathname()
  const [เปิด, setเปิด] = useState(false)
  useEffect(() => { setเปิด(false) }, [pathname])
  useEffect(() => {
    document.body.classList.toggle('show-notes', เปิด)
    return () => document.body.classList.remove('show-notes')
  }, [เปิด])
  if (!เหมือนZORT) return null
  return (
    <button type="button" onClick={() => setเปิด((v) => !v)} aria-pressed={เปิด}
      title={เปิด ? 'ซ่อนหมายเหตุของจอนี้' : 'ดูหมายเหตุของจอนี้'} aria-label="หมายเหตุของจอ"
      className="fixed right-5 bottom-[76px] md:bottom-[100px] z-30 w-11 h-11 rounded-full bg-[#0a3d91] text-white text-[18px] shadow-lg">
      ⓘ
    </button>
  )
}
