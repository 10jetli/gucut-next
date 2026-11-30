import Link from 'next/link'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** 📐 ท้ายหน้าแบบ ZORT (ทุกหน้า) — ท่านประธานสั่ง 30 พ.ย. 2569 ผ่าน CEO
 *  ผังและลิงก์ตาม ZORT · ชื่อบริษัท/โดเมนเป็นของเรา (ต่างโดยตั้งใจ: ชื่อแบรนด์ — ห้ามอ้างลิขสิทธิ์ของ ZORTOUT)
 *  ลิงก์ Log ทั้งสี่เป็นประวัติในบัญชี ZORT ⇒ ไปหน้าบอกเหตุ (ไม่ต่อของจริง) */
export default function ZortFooter({ กลางจอเต็ม = false }: { กลางจอเต็ม?: boolean } = {}) {
  if (!เหมือนZORT) return null
  const L = 'text-[#337ab7] hover:underline'
  return (
    <footer className={`${กลางจอเต็ม ? 'md:-ml-[200px]' : ''} text-center font-['Boon',sans-serif] text-[14px] font-light text-[#3e3e3e] pt-[35px] pb-[47px] leading-[20px]`}>
      {/* data-zone: ตัวถ่ายภาพเทียบอ่านกรอบบรรทัดนี้ไปเป็นโซนยกเว้นรายหน้า (ชื่อบริษัท = ต่างโดยตั้งใจที่ท่านอนุมัติ · บรรทัดจัดกลางจึงเลื่อนทั้งบรรทัด) */}
      {/* 📏 โซนห่อเฉพาะตัวบรรทัด (ไม่ใช่กว้างเต็มแถว 1180) — แคบลงตามหลัก CEO 18:51 'ห่อเฉพาะที่ต่างจริง' · เผื่อ 4px ซ้ายขวาให้ครอบบรรทัดของ ZORT ที่สั้นกว่า */}
      <p><span data-zone="ชื่อบริษัทท้ายหน้า" className="inline-block px-1">
        Copyright © 2026 บริษัท ศีตกาล เทรดดิ้ง จำกัด All rights reserved.{' '}
        <Link href="/core/soon/zort-log" className={L}>Log</Link>{'   '}
        <Link href="/core/soon/zort-sms-log" className={L}>SMS Log</Link>{' '}
        <Link href="/core/soon/zort-verifyslip-log" className={L}>VerifySlip Log</Link>{' '}
        <Link href="/core/soon/zort-accounting-log" className={L}>Accounting Log</Link>
      </span></p>
      {/* ZORT วัด DOM 30 พ.ย.: บรรทัด Copyright → Privacy ห่าง 39px (บรรทัด 20 + เว้น 19) · ตัว 14 บาง */}
      <p className="mt-[19px]">
        <a href="https://gucut.com/policy/privacy/" className={L}>Privacy Policy</a> | <a href="https://gucut.com/policy/terms/" className={L}>Terms and Conditions</a>
      </p>
      <p><span data-zone="เว็บของเราท้ายหน้า" className="inline-block px-[6px]"><a href="https://gucut.com" className={`${L} underline`}>www.gucut.com</a></span></p>
    </footer>
  )
}
