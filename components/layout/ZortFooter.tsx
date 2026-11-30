import Link from 'next/link'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** 📐 ท้ายหน้าแบบ ZORT (ทุกหน้า) — ท่านประธานสั่ง 30 พ.ย. 2569 ผ่าน CEO
 *  ผังและลิงก์ตาม ZORT · ชื่อบริษัท/โดเมนเป็นของเรา (ต่างโดยตั้งใจ: ชื่อแบรนด์ — ห้ามอ้างลิขสิทธิ์ของ ZORTOUT)
 *  ลิงก์ Log ทั้งสี่เป็นประวัติในบัญชี ZORT ⇒ ไปหน้าบอกเหตุ (ไม่ต่อของจริง) */
export default function ZortFooter() {
  if (!เหมือนZORT) return null
  const L = 'text-[#337ab7] hover:underline'
  return (
    <footer className="text-center font-['Boon',sans-serif] text-[13px] text-[#3e3e3e] pt-[45px] pb-8 leading-[22px]">
      <p>
        Copyright © 2026 บริษัท ศีตกาล เทรดดิ้ง จำกัด All rights reserved.{' '}
        <Link href="/core/soon/zort-log" className={L}>Log</Link>{'   '}
        <Link href="/core/soon/zort-sms-log" className={L}>SMS Log</Link>{' '}
        <Link href="/core/soon/zort-verifyslip-log" className={L}>VerifySlip Log</Link>{' '}
        <Link href="/core/soon/zort-accounting-log" className={L}>Accounting Log</Link>
      </p>
      <p className="mt-2">
        <a href="https://gucut.com/policy/privacy/" className={L}>Privacy Policy</a> | <a href="https://gucut.com/policy/terms/" className={L}>Terms and Conditions</a>
      </p>
      <p><a href="https://gucut.com" className={`${L} underline`}>www.gucut.com</a></p>
    </footer>
  )
}
