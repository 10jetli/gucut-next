import Link from 'next/link'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** 📐 ท้ายหน้าแบบ ZORT (ทุกหน้า) — ท่านประธานสั่ง 30 พ.ย. 2569 ผ่าน CEO
 *  ผังและลิงก์ตาม ZORT · ชื่อบริษัท/โดเมนเป็นของเรา (ต่างโดยตั้งใจ: ชื่อแบรนด์ — ห้ามอ้างลิขสิทธิ์ของ ZORTOUT)
 *  ลิงก์ Log ทั้งสี่เป็นประวัติในบัญชี ZORT ⇒ ไปหน้าบอกเหตุ (ไม่ต่อของจริง) */
/** แอปแยก = จอเซลเพจของ ZORT (แอป Chakra): ท้ายหน้าตัวเข้มทั้งบรรทัด ลิงก์ไม่ฟ้า ตัวปกติไม่บาง ชิดตารางกว่า (ภาพ /SalePage/List 29 พ.ย.) */
export default function ZortFooter({ กลางจอเต็ม = false, แอปแยก = false }: { กลางจอเต็ม?: boolean; แอปแยก?: boolean } = {}) {
  if (!เหมือนZORT) return null
  const L = แอปแยก ? 'hover:underline' : 'text-[#337ab7] hover:underline'
  return (
    <footer className={`${กลางจอเต็ม ? 'xl:-ml-[200px]' : ''} text-center ${แอปแยก ? "font-['Boon',sans-serif]" : "font-['Kanit','Boon',sans-serif]"} text-[14px] leading-[20px] ${แอปแยก ? 'font-normal text-[#222] pt-0 pb-[47px]' : 'font-light text-[#3e3e3e] pt-[35px] pb-[45px]'}`}>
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
      <p className={แอปแยก ? 'mt-[22px]' : 'mt-[19px]'}>{/* 9 ธ.ค. ภาพคู่ 7 จอ: บรรทัด1→2 ของเรา 42 ZORT 40 · 30 ธ.ค. วัดหมึกจริง (ภาพ z2812c 43/22/28/35/45 + z2812b 52): ZORT ยอดบรรทัด Copyright→Privacy 40 ทุกจอ ของเรา 37 ⇒ mt 17→19 (ห่าง 39) และ pb 47→45 ให้สูงท้ายหน้าเท่าเดิม · ไม่ใช้ 20: จุดเริ่มท้ายหน้าแต่ละจอต่าง ZORT ±3 (เช่นจอ 28 เราต่ำ 3) ⇒ 20 ทำจอ 28 แย่ลง · 39 อยู่ในระยะเลื่อน 2px ทุกจอที่วัด */}
        <a href="https://gucut.com/policy/privacy/" className={L}>Privacy Policy</a> | <a href="https://gucut.com/policy/terms/" className={L}>Terms and Conditions</a>
      </p>
      <p className={แอปแยก ? undefined : 'pb-[2px]'}>{/* คืน 2px ที่ลดจากบรรทัด 1→2 ให้สูงหน้าเท่าเดิม */}<span data-zone="เว็บของเราท้ายหน้า" className="inline-block px-[6px]"><a href="https://gucut.com" className={`${L} underline`}>www.gucut.com</a></span></p>
    </footer>
  )
}
