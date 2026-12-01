'use client'
/* โหมดเหมือน ZORT: หมายเหตุประกอบของเรา (กล่องพับสีเทา .zort-note) ZORT ไม่มีบนจอ ⇒ ซ่อนไว้หลังปุ่ม ⓘ ปุ่มเดียว
 * กดแล้วกางกลับมาครบ ไม่ได้ลบอะไร · กล่องคำเตือน (สีเหลือง) และกล่องที่ต้องกางเองไม่ถูกซ่อน
 * ปุ่มอยู่มุมขวาล่างตำแหน่งเดียวกับปุ่มแชตของ ZORT */
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { ที่มาข้อมูล as ThiMa } from './TopBarActions'

export default function ZortNotesToggle() {
  const pathname = usePathname()
  const [เปิด, setเปิด] = useState(false)
  /** กล่อง 'ที่มาข้อมูล' แยก state จากหมายเหตุ (ผู้ตรวจ 08:07 P2): เปิดพร้อมกันตอนกด ⓘ แต่ปิดกล่องได้เองโดยหมายเหตุยังกางอยู่ */
  const [ที่มาเปิด, setที่มาเปิด] = useState(false)
  useEffect(() => { setเปิด(false); setที่มาเปิด(false) }, [pathname])
  useEffect(() => {
    document.body.classList.toggle('show-notes', เปิด)
    return () => document.body.classList.remove('show-notes')
  }, [เปิด])
  if (!เหมือนZORT) return null
  return (
    <>
    {/* 'ข้อมูลในหน้าจอมาจากไหน' ย้ายมาจากปุ่ม ? (แถบบน ZORT ปัจจุบันไม่มีปุ่มนั้น · CEO 07:56 ก) — กล่องอยู่เหนือปุ่ม ⓘ ไม่ทับปุ่มแชท/Task Manager */}
    {ที่มาเปิด && (
      <div className="fixed right-5 bottom-[128px] md:bottom-[152px] z-30 w-[300px] bg-white border border-gray-200 rounded-lg shadow-[0_12px_32px_-12px_rgba(15,23,42,0.3)] p-3.5 pt-6">
        <button type="button" onClick={() => setที่มาเปิด(false)} aria-label="ปิดกล่องที่มาข้อมูล" className="absolute right-2 top-1.5 w-6 h-6 rounded text-gray-500 hover:bg-gray-100">×</button>
        <ThiMa onGo={() => setที่มาเปิด(false)} />
      </div>
    )}
    <button type="button" onClick={() => { const ใหม่ = !เปิด; setเปิด(ใหม่); setที่มาเปิด(ใหม่) }} aria-pressed={เปิด} data-zone="ปุ่ม ⓘ ของเรามุมขวาล่าง (CEO อนุมัติ 30 พ.ย. 10:54) — โซนติดตัวปุ่ม ตามไปทุกตำแหน่ง"
      title={เปิด ? 'ซ่อนหมายเหตุของจอนี้' : 'ดูหมายเหตุของจอนี้'} aria-label="หมายเหตุของจอ"
      className="fixed right-5 bottom-[76px] md:bottom-[100px] z-30 w-11 h-11 rounded-full bg-[#0a3d91] text-white text-[18px] shadow-lg">
      ⓘ
    </button>
    </>
  )
}
