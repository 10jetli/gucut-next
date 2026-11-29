'use client'
// ตัวแทนจำหน่าย → คอมมิชชั่น — ผังจากจอ ZORT `/Contact/CommissionList` (อ่าน DOM 29 พ.ย. 2569 · อ่านอย่างเดียว)
// ZORT: เหนือหัวจอมีคำ "ตัวแทนจำหน่าย" เป็นทางย้อน · หัว "คอมมิชชั่น" · "จำนวน 0 รายการ" · ช่องค้นหา + ค้นหาขั้นสูง
//       คอลัมน์ # / รายการ / ตัวแทนจำหน่าย / วันที่เริ่มต้น / วันที่สิ้นสุด / ยอดขาย / คอมมิชชั่น / สถานะ
//       ตารางว่าง "ไม่มีข้อมูล" · แถบ "จำนวน 0 รายการ | จำนวนต่อหน้า" · ปุ่ม Export to Excel · **ไม่มีปุ่มสร้าง**
// 🔬 ยิงตรวจ 29 พ.ย. 2569 (zort-probe.sh --sweep Commission CommissionTemplate Dropship Agent) = 404 ทุกชื่อ · ตัวควบคุมผ่าน
// 🔴 ZORT ไม่เปิด API เรื่องคอมมิชชั่น ⇒ เลข 0 คือ **ภาพจอ ZORT วันที่ 29 พ.ย. 2569** ไม่ใช่การนับสด
//    ⇒ ส่ง sumLabel + sumSeenAt ให้ LedgerScreen เขียนวันที่กำกับเสมอ (แบบเดียวกับจอเซลเพจ)
// ⚠️ อ่านอย่างเดียว — ไม่มีปุ่มที่เขียนข้อมูล
import Link from 'next/link'
import LedgerScreen from '@/components/zort/LedgerScreen'
import { ZORT_EXPORT_BTN, ไอคอนไฟล์ } from '@/components/zort/ExportButton'

const คอลัมน์ZORT = ['รายการ', 'ตัวแทนจำหน่าย', 'วันที่เริ่มต้น', 'วันที่สิ้นสุด', 'ยอดขาย', 'คอมมิชชั่น', 'สถานะ']

export default function AgentsCommissionPage() {
  return (
    <>
      {/* ทางย้อนเหนือหัวจอแบบ ZORT — จอตัวแทนจำหน่ายของเราอยู่ที่ /core/soon/dealer */}
      <p className="px-4 md:px-6 pt-4 -mb-3 text-[12.5px]">
        <Link href="/core/soon/dealer" className="text-[#337ab7] hover:underline">ตัวแทนจำหน่าย</Link>
      </p>
      <LedgerScreen
        title="คอมมิชชั่น"
        cols={คอลัมน์ZORT.map((label) => ({ label, right: label === 'ยอดขาย' || label === 'คอมมิชชั่น' }))}
        zortCols={{ วัดเมื่อ: '29 พ.ย. 2569', ชื่อ: คอลัมน์ZORT }}
        ว่างZORT={['ไม่มีข้อมูล', '']}
        /* ZORT จอนี้ไม่มีปุ่มสร้าง — คอมมิชชั่นออกจากจอตัวแทนจำหน่าย */
        noCreate
        createLabel="สร้างคอมมิชชั่น"
        soonKey="dealer"
        sumLabel="จอ ZORT โชว์ 0 รายการ (ZORT ไม่เปิด API ให้นับเอง)"
        sumSeenAt="2026-11-29"
        sumสั้นZORT="0 รายการ"
        purpose="ดูรายการคอมมิชชั่นของตัวแทนจำหน่ายตามช่วงวัน — ยอดขายและคอมมิชชั่นของแต่ละรอบ"
        meanwhile="ดูที่ ZORT — ระบบเราอ่านคอมมิชชั่นจาก ZORT ไม่ได้ (ZORT ไม่เปิด API เรื่องนี้)"
      />
      {/* 📐 ZORT มีปุ่ม Export to Excel ใต้ตาราง · ของเราไม่มีแถวให้ส่งออก ⇒ ปุ่มกดไม่ได้พร้อมเหตุ (ไม่ใช่ปุ่มหลอก) */}
      <div className="px-4 md:px-6 -mt-3 pb-6">
        <button type="button" disabled className={ZORT_EXPORT_BTN}
          title="ส่งออกไม่ได้ — ZORT ไม่เปิด API คอมมิชชั่น ระบบเราจึงไม่มีรายการให้ส่งออก">
          <ไอคอนไฟล์ />Export to Excel
        </button>
      </div>
    </>
  )
}
