'use client'
import Link from 'next/link'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
// แถบบนเดสก์ท็อป — **ลอกผังจาก ZORT ของจริง** (~/claude-shared/zort-ui/01-รายการขาย.jpg)
//
// ผังของ ZORT: ซ้าย = โลโก้ ST + ชื่อบริษัท · ขวา = กระดิ่ง · เครื่องหมายคำถาม ·
// ตารางจุด 9 ช่อง · เส้นคั่น · โลโก้ ST + ชื่อบัญชีที่ล็อกอิน
//
// ⚠️ ร้านมี **สองนิติบุคคล** (ศีตกาล เทรดดิ้ง = คนขาย · นิวเวฟ ซันไชน์ = ผู้ผลิต)
//    แถบนี้แสดงชื่อ "ผู้ขาย" ซึ่งเป็นเจ้าของข้อมูลในระบบหลังร้าน — ห้ามสลับกัน
//
// ที่ **ไม่ได้ลอกมา** ของ ZORT ตรงมุมขวา คือ "จำนวนรายการเดือนนี้ 36/2,000" กับปุ่ม
// "Shipping Point" — อันแรกคือมาตรวัดโควตาแพ็กเกจที่ร้านจ่ายให้ ZORT (ไม่มีความหมายกับเรา
// และการทำให้เหมือนเท่ากับวาดขีดจำกัดที่ไม่มีอยู่จริงขึ้นมาเอง) อันที่สองเป็นบริการเรียกขนส่ง
// ของ ZORT ที่ร้านไม่ได้ใช้ — ใบปะหน้าออกจากแอปของแพลตฟอร์มโดยตรง
import { useEffect, useState } from 'react'
import UserMenu from './UserMenu'
import TopBarActions, { StMark } from './TopBarActions'

/* 🔴 **ห้าม hardcode ชื่อบริษัทกลับมาในไฟล์นี้** (แก้ 8 ก.ย. 2569 — เจ้าของร้านจับได้)
   ค่าที่พิมพ์ตายตัวถูกอบเข้า bundle/HTML ตอน build ⇒ คนไม่ล็อกอิน curl หน้า /login
   ก็เห็นชื่อนิติบุคคล (คลาสเดียวกับกฎ "ห้ามใส่ address ใน shop.ts" ฝั่งหน้าร้าน)
   ⇒ ดึงสดจาก ?shopinfo=1 ซึ่งอยู่หลังด่านล็อกอิน — คนนอกยิงได้แค่ 401
   (และตรงกฎ single-source: ข้อมูลนิติบุคคลมีแหล่งเดียวที่ shop.ts ฝั่งหน้าร้าน)
   ระหว่างโหลด/โหลดไม่ได้ = ว่าง — ช่องว่างชั่วครู่ดีกว่าชื่อผิดหรือชื่อหลุด */
export function useCompanyName(): string {
  const [name, setName] = useState('')
  useEffect(() => {
    let alive = true
    fetch('/api/web/core?shopinfo=1')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && typeof d?.seller?.name === 'string') setName(d.seller.name) })
      // ตรวจแล้ว: ตั้งใจให้ว่างตอนโหลดไม่ได้ — ช่องว่างชั่วครู่ดีกว่าชื่อร้านผิด (เหตุผลเต็มอยู่เหนือฟังก์ชันนี้)
      .catch(() => {})
    return () => { alive = false }
  }, [])
  return name
}

/** โหมด ZORT (CEO 17:52 · ตามที่ ZORT แสดง): 'บริษัท X จำกัด' → 'บจก. X' · 'ห้างหุ้นส่วนจำกัด X' → 'หจก. X'
 *  แปลงจากชื่อที่ดึงสด (ไม่ hardcode ชื่อ) · รูปแบบอื่นคงเดิม */
export function ย่อนิติบุคคล(n: string): string {
  const t = n.trim()
  const บริษัท = /^บริษัท\s+(.+?)\s+จำกัด(\s*\(มหาชน\))?$/.exec(t)
  if (บริษัท) return `${บริษัท[2] ? 'บมจ.' : 'บจก.'} ${บริษัท[1]}`
  const หจก = /^ห้างหุ้นส่วนจำกัด\s+(.+)$/.exec(t)
  if (หจก) return `หจก. ${หจก[1]}`
  return t
}

interface TopBarProps { mainMl: string; anim: string }

export default function TopBar({ mainMl, anim }: TopBarProps) {
  const company = useCompanyName()
  return (
    <header
      /* 🔴 ต้องมี left-0 — ของเดิมมีแค่ right-0 ⇒ แถบหดเท่าเนื้อหาแล้วไปเกาะขวา (วัดได้ x=870 กว้าง 401 ที่จอ 1280)
         📏 ZORT (วัด DOM 17 ต.ค. 2569): แถบบนเต็มความกว้าง · ชื่อบริษัทเริ่ม x=258 = Kanit 16 น้ำหนัก 400 สี #3e3e3e
         ของเรา: margin 206 + pl 27 + โลโก้ 17 + ช่อง 8 = 258 */
      className={`hidden md:flex fixed top-0 left-0 ${mainMl} right-0 h-[52px] bg-white border-b border-gray-200 items-center justify-between ${เหมือนZORT ? 'pl-[10px]' : 'pl-[27px]'} pr-5 z-20 ${anim}`}
    >
      <div data-zone-ink="1" data-zone="ชื่อบริษัท+โลโก้แถบบน (ท่านอนุมัติ: ของเรา · ย่อเหลือหมึก แทนกรอบกว้าง 520 เดิม)" className={`flex items-center ${เหมือนZORT ? 'gap-[16px]' : 'gap-2'} min-w-0`}>
        {/* ภาพ ZORT ชุด z2812c (28 ธ.ค. · ครบ 50 ภาพ): โลโก้ร้านกลับมาอยู่หน้าชื่อบริษัท x216 ชื่อเริ่ม x258 ⇒ โหมด ZORT วาดโลโก้ ST ของเราอีกครั้ง (ไม่ใช้รูปของ ZORT) */}
        {เหมือนZORT ? <StMark size={26} /> : <StMark size={17} />}
        <p className="font-['Kanit','Boon',sans-serif] text-[16px] font-normal text-[#3e3e3e] truncate">{เหมือนZORT ? ย่อนิติบุคคล(company) : company}</p>
      </div>

      <div className="flex items-center gap-1.5">
        {/* 📐 แถบบนขวาแบบ ZORT (ภาพ 30 พ.ย. 2569): ตัวนับรายการเดือนนี้ + ปุ่ม Shipping Point
            · ตัวนับเป็นโควตาแพ็กเกจของบัญชี ZORT (API ไม่ส่ง) ⇒ วาดแถบเปล่า + ขีด ไม่แต่งเลข
            · Shipping Point ของเราพาไปจอบริการขนส่ง */}
        {เหมือนZORT && (
          <>
            <span className="flex flex-col items-start mr-2" title="จำนวนรายการเดือนนี้ตามแพ็กเกจ ZORT — API ของ ZORT ไม่ส่งมา จึงยังไม่รู้">
              <span className="text-[10px] text-[#868e96] leading-none mb-[3px]">จำนวนรายการเดือนนี้</span>
              <span data-zone-ink="1" data-zone="ค่าจำนวนรายการเดือนนี้ (โควตาแพ็กเกจบัญชี ZORT — ท่านสั่งข้ามเรื่องแพ็กเกจ · CEO อนุมัติ 01:17)" className="relative w-[76px] h-[14px] rounded-[3px] bg-[#e9ecef] text-[10px] leading-[14px] text-[#666] text-center">— / —</span>
            </span>
            <span className="w-px h-6 mr-2" />{/* ภาพ z2812c ไม่มีเส้นคั่นตรงนี้ · คงช่องไว้ให้ปุ่มอยู่ x1043 */}
            {/* 30 ธ.ค. ภาพ z2812c (43/22): ขอบปุ่ม x1042–1181 · ไอคอน L วงกลมทึบ #029cf2 20px (ไม่มีวงขาวด้านใน) เริ่ม x1056 · ตัวหนังสือเริ่ม x1082 ⇒ pl 13 · pr 7 · mr 5 (กว้างปุ่มเท่าเดิม 140) */}
            <Link href="/core/logistics" className="flex items-center gap-1.5 h-[30px] pl-[13px] pr-[7px] mr-[5px] rounded-full border border-[#029cf2] font-['Kanit',sans-serif] text-[14px] font-normal text-[#868e96] hover:bg-[#eaf6fe]">
              <span className="inline-grid place-items-center w-[20px] h-[20px] rounded-full bg-[#029cf2] text-white text-[11px] font-light">L</span>
              Shipping Point
            </Link>
          </>
        )}
        <TopBarActions />
        <div className={`w-px h-5 bg-gray-200 ${เหมือนZORT ? 'ml-[2px] mr-0' : 'mx-1.5'}`} />
        <UserMenu />
      </div>
    </header>
  )
}
