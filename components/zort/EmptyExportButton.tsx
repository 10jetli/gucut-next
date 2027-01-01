'use client'
// 📤 ปุ่ม Export to Excel บนจอว่าง — ZORT กดได้แม้ไม่มีแถว (CEO ตัดสิน 30 พ.ย. 2569 · ท่านประธานกลับได้)
//    ไฟล์มีแต่หัวตารางตามหัวคอลัมน์บนจอ · ยังไม่ได้เทียบกับไฟล์จริงที่ ZORT ส่งออก
//    🔴 ใช้เฉพาะตอนรู้ว่าว่างจริง ("ยังไม่รู้" ห้ามใช้ — ไฟล์เปล่าจะอ่านว่าไม่มีรายการ)
import { useState } from 'react'
import { downloadCsv, exportFilename } from '@/lib/csv-export'
import { ZORT_EXPORT_BTN, ไอคอนไฟล์ } from '@/components/zort/ExportButton'

export default function EmptyExportButton({ title, header, ที่มา, เมนู, ลูกศรเส้น = false }: {
  title: string
  header: string[]
  /** รู้ได้อย่างไรว่าว่าง — เขียนลงหัวไฟล์ ไฟล์ออกนอกระบบแล้วคนเปิดย้อนมาดูจอไม่ได้ */
  ที่มา: string
  /** จอ ZORT คู่นี้ปุ่มเป็นเมนู แบบสรุป / แบบละเอียด */
  เมนู?: boolean
  /** ลูกศรเมนูเป็นเส้น ⌄ แบบ ZORT แทน ▾ ทึบ (ไม่ส่ง = ▾ เหมือนเดิม) · 1 ม.ค. 2570 c22 แถว 28 ภาพ s0700/z28 */
  ลูกศรเส้น?: boolean
}) {
  const [เปิด, setเปิด] = useState(false)
  const โหลด = (แบบ?: string) => {
    setเปิด(false)
    downloadCsv({
      filename: exportFilename(แบบ ? `${title}-${แบบ}` : title, 'ว่าง'),
      preamble: [
        [`${title} (ส่งออกจาก admin.gucut.com)`],
        ['ขอบเขตข้อมูล', `ไม่มีแถว — มีแต่หัวตาราง · ${ที่มา}`],
        ...(แบบ ? [['หมายเหตุ', 'หัวตารางตามที่เห็นบนจอ ทั้งแบบสรุปและแบบละเอียด (ยังไม่ได้เทียบกับไฟล์จริงของ ZORT)']] : []),
        [''],
      ],
      header,
      rows: [],
    })
  }
  return (
    <span className="relative inline-block">
      <button type="button" className={ZORT_EXPORT_BTN} title="ไม่มีรายการ — ไฟล์จะมีแต่หัวตาราง"
        aria-expanded={เมนู ? เปิด : undefined} onClick={() => (เมนู ? setเปิด((v) => !v) : โหลด())}>
        <ไอคอนไฟล์ />Export to Excel{เมนู && (ลูกศรเส้น
          ? <svg aria-hidden width="8" height="5" viewBox="0 0 8 5"><path d="M1 1l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
          : <span aria-hidden className="text-[9px]">▾</span>)}
      </button>
      {เมนู && เปิด && (
        <span className="absolute left-0 top-full mt-1 z-10 flex flex-col min-w-[120px] bg-white border border-gray-200 rounded shadow">
          {['แบบสรุป', 'แบบละเอียด'].map((แบบ) => (
            <button key={แบบ} type="button" onClick={() => โหลด(แบบ)} className="text-left px-3 py-1.5 text-[13px] hover:bg-gray-50">{แบบ}</button>
          ))}
        </span>
      )}
    </span>
  )
}
