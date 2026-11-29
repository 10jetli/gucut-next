'use client'
// ตัวแทนจำหน่าย → รูปแบบคอมมิชชั่น — ผังจากจอ ZORT `/Dropship/CommissionTemplatelist` (อ่าน DOM 29 พ.ย. 2569 · อ่านอย่างเดียว)
// ZORT: หัว "รูปแบบคอมมิชชั่น" · "จำนวน 0 รายการ" · ปุ่ม "เพิ่มรูปแบบคอมมิชชั่น"
//       คอลัมน์ ชื่อ / การคำนวณยอดขาย / วิธีการคำนวณ / ไม่รวมค่าส่ง
//       ตารางว่าง "เพิ่มรูปแบบคอมมิชชั่น" + "ตั้งค่ารูปแบบคอมมิชชั่นในการคำนวณต่างๆ"
// 🔴 ZORT ไม่เปิด API เรื่องนี้ ⇒ เลข 0 คือ **ภาพจอ ZORT วันที่ 29 พ.ย. 2569** ไม่ใช่การนับสด (LedgerScreen เขียนวันที่กำกับ)
// ⚠️ อ่านอย่างเดียว — ปุ่มเพิ่มวาดตามผัง ZORT แต่ **กดไม่ได้** พร้อม title บอกเหตุ
//    (LedgerScreen วาดปุ่มสร้างเป็นลิงก์เสมอ ⇒ ปิดของมัน (noCreate) แล้ววางปุ่ม disabled ของเราตรงมุมขวาบนแทน)
import LedgerScreen from '@/components/zort/LedgerScreen'
import { HEAD_BTN } from '@/components/zort/headBtn'

const คอลัมน์ZORT = ['ชื่อ', 'การคำนวณยอดขาย', 'วิธีการคำนวณ', 'ไม่รวมค่าส่ง']

export default function CommissionTemplatesPage() {
  return (
    <div className="relative">
      <LedgerScreen
        title="รูปแบบคอมมิชชั่น"
        cols={คอลัมน์ZORT.map((label) => ({ label }))}
        zortCols={{ วัดเมื่อ: '29 พ.ย. 2569', ชื่อ: คอลัมน์ZORT }}
        ว่างZORT={['เพิ่มรูปแบบคอมมิชชั่น', 'ตั้งค่ารูปแบบคอมมิชชั่นในการคำนวณต่างๆ']}
        noCreate
        createLabel="เพิ่มรูปแบบคอมมิชชั่น"
        soonKey="dealer"
        sumLabel="จอ ZORT โชว์ 0 รายการ (ZORT ไม่เปิด API ให้นับเอง)"
        sumSeenAt="2026-11-29"
        sumสั้นZORT="0 รายการ"
        purpose="ตั้งค่ารูปแบบคอมมิชชั่นในการคำนวณต่างๆ ของตัวแทนจำหน่าย"
        meanwhile="ตั้งที่ ZORT — ระบบเราเขียนรูปแบบคอมมิชชั่นไปที่ ZORT ไม่ได้ และอ่านกลับมาก็ไม่ได้ (ZORT ไม่เปิด API เรื่องนี้)"
      />
      <button type="button" disabled
        className={`${HEAD_BTN} absolute right-4 md:right-6 top-4 md:top-6 opacity-60 cursor-not-allowed`}
        style={{ background: '#4165ed' }}
        title="เพิ่มไม่ได้จากที่นี่ — ระบบเราเขียนข้อมูลกลับไปที่ ZORT ไม่ได้ (ZORT ไม่เปิด API รูปแบบคอมมิชชั่น) · ต้องเพิ่มที่ ZORT">
        เพิ่มรูปแบบคอมมิชชั่น
      </button>
    </div>
  )
}
