'use client'
// 💰 จอ "รายการรับเงิน COD" แบบ ZORT `/Logistics/CODReport` — **หน้าตาอย่างเดียว** (ท่านประธานอนุมัติ 21 ธ.ค. 2569)
//   ⚠️ ไม่ใช่การเปิดบริการ COD กับร้าน · ไม่มีข้อความชวนใช้ COD · ไม่เพิ่มตัวเลือก COD ที่จออื่น
//   ร้านไม่มีข้อมูลรับเงิน COD ในระบบเรา (ZORT ไม่เปิดเส้น — ดู SOON['cod-receive']) ⇒ ตารางว่างแบบ ZORT
//   🔴 ห้ามแต่งแถว/ตัวเลข · จำนวนรายการไม่ได้นับ ⇒ เขียน "—" ไม่ใช่ 0
//   เหตุเต็ม ๆ ยังเปิดได้ที่ ?why=1 (หน้าเดิมของ soon)
//
// 📏 ผังวัดจากภาพ ZORT 20261129/36 (กว้าง 1440): หัวจอ y≈97 · บรรทัดจำนวน y≈131 · ช่องค้น 164–204
//    หัวตาราง 232–276 (44) · แถว 60 · กล่องตาราง x230–1395 (1165) · แถบเลขหน้าห่างตาราง 20
//    กึ่งกลางหัวคอลัมน์: วันที่ 297 · ขนส่ง ชิดซ้าย 388 · รายการ ชิดซ้าย 487 · จำนวนเงิน 711 · ค่าธรรมเนียม 860 · VAT 1025 · สุทธิ 1170 · สลิป 1319
import { useState } from 'react'
import Link from 'next/link'
import { PageHead, SearchRow, TableWrap, TH } from './index'
import { แถบเลขหน้านิ่ง } from '@/lib/โหมดเหมือนzort'

const THC = TH.replace('text-left', 'text-center')
const COLS: { label: string; กว้าง: number; cls: string }[] = [
  { label: 'วันที่', กว้าง: 134, cls: THC },
  { label: 'ขนส่ง', กว้าง: 115, cls: `${TH} !pl-[24px]` },
  { label: 'รายการ', กว้าง: 177, cls: TH },
  { label: 'จำนวนเงิน', กว้าง: 110, cls: THC },
  { label: 'ค่าธรรมเนียม COD', กว้าง: 188, cls: THC },
  { label: 'ภาษีมูลค่าเพิ่ม', กว้าง: 142, cls: THC },
  { label: 'มูลค่ารวมสุทธิ', กว้าง: 148, cls: THC },
  { label: 'สลิปโอนเงิน', กว้าง: 151, cls: THC },
]

const ไม่ได้นับ = 'ระบบเรายังไม่มีข้อมูลรับเงิน COD (ZORT ไม่เปิดเส้นให้ดึง) — จึงไม่ได้นับจำนวน'

export default function CodReportScreen({ title }: { title: string }) {
  const [q, setQ] = useState('')
  return (
    /* 📏 ZORT ขอบขวาเนื้อหา x1395 (ของเรา 1410) ⇒ ขวา 24→39 แบบ /Bundle/Details · Bundle/Edit */
    <div className="p-4 md:p-6 lg:!pr-[39px]">
      <PageHead
        title={title}
        summary={<span title={ไม่ได้นับ}>จำนวน — รายการ</span>}
      />
      <SearchRow value={q} onChange={setQ} onSubmit={() => {}} zortPlaceholder="พิมพ์คำค้นหา" placeholder="ค้นหา (ยังไม่มีข้อมูลให้ค้น)" />
      {/* pt ไม่ใช่ mt: mt-2 ยุบรวมกับ mb-5 ของ SearchRow (margin collapse) ⇒ หัวตารางเคยอยู่ y224 แทน 232 (วัด3 C8_1 21 ธ.ค.) */}
      <div className="pt-2">
        <TableWrap>
          <table className="w-full table-fixed">
            <colgroup>{COLS.map((c) => <col key={c.label} style={{ width: c.กว้าง }} />)}</colgroup>
            <thead>
              <tr>{COLS.map((c) => <th key={c.label} className={c.cls}>{c.label}</th>)}</tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={COLS.length} className="py-5 text-center !bg-white font-['Boon',sans-serif] text-[14px] leading-[20px] text-[#868e96]">
                  ยังไม่มีข้อมูล
                  <Link href="/core/soon/cod-receive?why=1" className="ml-2 text-[12px] text-[#337ab7] hover:underline" title={ไม่ได้นับ}>ทำไม?</Link>
                </td>
              </tr>
            </tbody>
          </table>
        </TableWrap>
      </div>
      {/* แถบท้ายตาราง: ZORT 0 รายการ = ไม่มีปุ่มเลขหน้า · ตัวเลือกจำนวนต่อหน้าล็อกไว้ (ไม่มีข้อมูลให้แบ่งหน้า) */}
      <div className={แถบเลขหน้านิ่ง}>
        <span />
        <span className="flex items-center gap-2 font-['Kanit','Boon',sans-serif] text-[14px] font-light text-[#868e96]" title={ไม่ได้นับ}>
          จำนวน — รายการ | จำนวนต่อหน้า
          <select value={25} disabled aria-label="จำนวนต่อหน้า" onChange={() => {}}
            className="font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2 py-1 bg-white opacity-50 cursor-not-allowed">
            <option value={25}>25</option>
          </select>
        </span>
      </div>
    </div>
  )
}
