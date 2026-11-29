'use client'
// 📤 ปุ่ม Export to Excel บนจอว่าง — ZORT กดได้แม้ไม่มีแถว (CEO ตัดสิน 30 พ.ย. 2569 · ท่านประธานกลับได้)
//    ไฟล์มีแต่หัวตารางตามหัวคอลัมน์บนจอ · ยังไม่ได้เทียบกับไฟล์จริงที่ ZORT ส่งออก
//    🔴 ใช้เฉพาะตอนรู้ว่าว่างจริง ("ยังไม่รู้" ห้ามใช้ — ไฟล์เปล่าจะอ่านว่าไม่มีรายการ)
import { downloadCsv, exportFilename } from '@/lib/csv-export'
import { ZORT_EXPORT_BTN, ไอคอนไฟล์ } from '@/components/zort/ExportButton'

export default function EmptyExportButton({ title, header, ที่มา }: {
  title: string
  header: string[]
  /** รู้ได้อย่างไรว่าว่าง — เขียนลงหัวไฟล์ ไฟล์ออกนอกระบบแล้วคนเปิดย้อนมาดูจอไม่ได้ */
  ที่มา: string
}) {
  return (
    <button type="button" className={ZORT_EXPORT_BTN} title="ไม่มีรายการ — ไฟล์จะมีแต่หัวตาราง"
      onClick={() => downloadCsv({
        filename: exportFilename(title, 'ว่าง'),
        preamble: [[`${title} (ส่งออกจาก admin.gucut.com)`], ['ขอบเขตข้อมูล', `ไม่มีแถว — มีแต่หัวตาราง · ${ที่มา}`], ['']],
        header,
        rows: [],
      })}>
      <ไอคอนไฟล์ />Export to Excel
    </button>
  )
}
