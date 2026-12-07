/* 🖨 ใบพิมพ์จากจอรายละเอียด (ใบเสนอราคา · ใบโอน) — CEO ใบ 1208-004802: ปุ่ม "พิมพ์เอกสาร" ต้องใช้ได้จริง ไม่ใช่โซนให้เลขผ่าน
 *    · พิมพ์จาก **ข้อมูลที่จอโหลดมาแล้ว** (กระจก) — ไม่ยิง ZORT เพิ่ม
 *    · บนจอซ่อนไว้ (`hidden`) โผล่เฉพาะตอนพิมพ์ (`print:block`) · ส่วนจอทั้งหมดต้องห่อ `print:hidden`
 *    · 🔴 ค่าที่ไม่รู้ = "—" ห้ามพิมพ์ 0 (ใบที่พิมพ์ออกไปแก้ไม่ได้ · 0 อ่านว่าฟรี/ไม่มีของ)
 *    · ไม่ใส่ที่อยู่/เบอร์ลูกค้า — กระจกได้มาแค่บางใบ และใบที่หลุดออกนอกร้านไม่ควรพาข้อมูลส่วนตัวไปด้วย
 */
'use client'
import { useCompanyName } from '@/components/layout/TopBar'

export interface PrintRow { sku?: string | null; name?: string | null; qty?: string; unit?: string | null; price?: string; total?: string }

export default function PrintSheet({ title, number, date, party, rows, money, totals, note, สถานะ, ยกเลิก, ราคาต่อหน่วย = true }: {
  /** false = ไม่มีคอลัมน์ราคาต่อหน่วย (ใบรับคืน: ท่อส่งแค่ยอดบรรทัด ห้ามหารเอง) */
  ราคาต่อหน่วย?: boolean
  title: string
  /** สถานะเอกสารตามคำ ZORT ('' = ไม่รู้ → '—') — ตรวจ 01:01 P2: ใบยกเลิกต้องไม่ดูเหมือนใบใช้ได้ */
  สถานะ: string
  ยกเลิก: boolean
  number: string
  date: string
  /** [ป้าย, ค่า] เช่น ['ลูกค้า', 'ชื่อ'] หรือ ['ไป', 'คลัง'] */
  party: [string, string][]
  rows: PrintRow[]
  /** แสดงคอลัมน์ราคา/รวมไหม (ใบโอนไม่มีราคา) */
  money: boolean
  totals?: [string, string][]
  note?: string | null
}) {
  const td = 'border border-[#999] px-2 py-1 align-top'
  /* ชื่อผู้ออกใบ = ชื่อนิติบุคคลจาก ?shopinfo=1 (แหล่งเดียวกับแถบบน · ห้าม hardcode) · โหลดไม่ได้ = '—' */
  const บริษัท = useCompanyName()
  return (
    <div className="print-sheet hidden print:block text-[12px] text-black leading-[1.5]">
      {ยกเลิก && <p className="border-2 border-black text-[16px] font-bold text-center py-1 mb-3">ใบนี้ถูกยกเลิกแล้ว — ไม่ใช่เอกสารที่ใช้ได้</p>}
      <div className="flex justify-between items-start mb-3">
        <div>
          <p className="text-[18px] font-bold m-0">{title}</p>
          <p className="m-0">{บริษัท || '—'}</p>
        </div>
        <table className="text-[12px]"><tbody>
          <tr><td className="pr-3">เลขที่</td><td className="font-semibold">{number || '—'}</td></tr>
          <tr><td className="pr-3">วันที่</td><td>{date || '—'}</td></tr>
          <tr><td className="pr-3">สถานะ</td><td className="font-semibold">{สถานะ || '—'}</td></tr>
        </tbody></table>
      </div>
      <table className="mb-3"><tbody>
        {party.map(([k, v]) => <tr key={k}><td className="pr-3 text-[#444]">{k}</td><td>{v || '—'}</td></tr>)}
      </tbody></table>
      <table className="w-full border-collapse mb-3">
        <thead><tr className="bg-[#eee]">
          <th className={`${td} w-[28px]`}>#</th><th className={`${td} text-left`}>รหัสสินค้า</th><th className={`${td} text-left`}>ชื่อสินค้า</th>
          <th className={`${td} text-right`}>จำนวน</th>
          {money && <>{ราคาต่อหน่วย && <th className={`${td} text-right`}>ราคาต่อหน่วย</th>}<th className={`${td} text-right`}>รวม</th></>}
        </tr></thead>
        <tbody>
          {rows.length === 0
            ? <tr><td colSpan={money ? (ราคาต่อหน่วย ? 6 : 5) : 4} className={`${td} text-center`}>— ไม่มีบรรทัดสินค้าในข้อมูลที่อ่านได้ —</td></tr>
            : rows.map((r, i) => (
              <tr key={i}>
                <td className={`${td} text-center`}>{i + 1}</td><td className={td}>{r.sku || '—'}</td><td className={td}>{r.name || '—'}</td>
                <td className={`${td} text-right`}>{r.qty || '—'}{r.unit ? ` ${r.unit}` : ''}</td>
                {money && <>{ราคาต่อหน่วย && <td className={`${td} text-right`}>{r.price || '—'}</td>}<td className={`${td} text-right`}>{r.total || '—'}</td></>}
              </tr>
            ))}
        </tbody>
      </table>
      {totals && totals.length > 0 && (
        <table className="ml-auto mb-3"><tbody>
          {totals.map(([k, v]) => <tr key={k}><td className="pr-6 text-right">{k}</td><td className="text-right font-semibold min-w-[100px]">{v || '—'}</td></tr>)}
        </tbody></table>
      )}
      {note ? <p className="m-0"><span className="text-[#444]">หมายเหตุ </span>{note}</p> : null}
    </div>
  )
}

/** 🖨 ตรวจ 01:01 P3: กด Ctrl+P ตอนยังพิมพ์ไม่ได้ (โหลดอยู่ · อ่านไม่สำเร็จ · ท่อผิดชั้น · ไม่มีบรรทัด) ต้องได้กระดาษที่บอกเหตุ ไม่ใช่กระดาษว่าง */
export function PrintBlocked({ เหตุ }: { เหตุ: string }) {
  return <p className="print-sheet hidden print:block text-[14px] text-black">พิมพ์เอกสารไม่ได้ตอนนี้ — {เหตุ}</p>
}
