'use client'
// ชิ้นส่วนร่วมของจอกลุ่ม "กระเป๋าเงิน" (/Fin/walletlist · /Fin/WalletHistory · /Fin/walletedit)
//
// 🔴 ZORT ไม่เปิด API กระเป๋าเงิน (`Wallet/*` 404 ยิงตรวจ 15 ก.ย. 2569 · ดูทะเบียน lib/zort-menu.ts คีย์ wallet)
//    ⇒ จอของเรา "มีผังครบ ไม่มีข้อมูล" · ห้ามวาดแถวตัวอย่าง ห้ามใส่ตัวเลขสมมติ
//    ⇒ ตัวเลขที่ ZORT โชว์บนหัวจอ (จำนวนรายการ / ยอดคงเหลือ) ของเราเขียนเป็น "-" = ยังไม่รู้ (ไม่ใช่ 0)
//
// 📏 ผังวัดจาก DOM ZORT จริง 21 ธ.ค. 2569 (อ่านอย่างเดียว · zshot3/zdom ของส้ม · กว้าง 1440)
//    ตาราง ZORT โชว์ 20 แถวต่อหน้า ⇒ ส่วนตัวตารางว่างของเรา "จองที่เท่า 20 แถว" (สูง = แถว × 20)
//    เพื่อให้ปุ่มเลขหน้า / Export / ท้ายหน้า อยู่ตำแหน่งเดียวกับ ZORT · ข้างในเขียนสถานะว่าง ไม่ใช่แถวปลอม
import Link from 'next/link'
import type { ReactNode } from 'react'
import { TableWrap, TH, THR, TH_NO } from '@/components/zort'
import { ZORT_EXPORT_BTN, ไอคอนไฟล์ } from '@/components/zort/ExportButton'
import { ปุ่มเลขหน้านิ่ง } from '@/lib/โหมดเหมือนzort'

export const เหตุไม่มีข้อมูล =
  'ZORT ไม่เปิดเส้นดึงข้อมูลกระเป๋าเงิน (Wallet/* ตอบ 404 · ยิงตรวจ 15 ก.ย. 2569) — ระบบเราจึงยังไม่มีข้อมูลชุดนี้'
export const เหตุปุ่มปิด =
  'ปิดไว้ — ZORT ไม่เปิดเส้นเขียนกระเป๋าเงิน (ยิงตรวจ 15 ก.ย. 2569) ระบบเราจึงบันทึก/แก้กระเป๋าเงินไม่ได้'

export interface WalletCol { label: string; กว้าง: number; right?: boolean; ลิงก์?: boolean }

/** ช่องค้นหา + ลิงก์ค้นหาขั้นสูง แบบ ZORT (ช่องกว้าง 400 สูง 40 · ลิงก์ x646) — ปิดไว้เพราะไม่มีอะไรให้ค้น */
export function WalletSearchRow() {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-1 mb-5">
      <div className="relative w-[400px] max-w-full">
        <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#868e96" strokeWidth={1.4} strokeLinecap="round" className="absolute left-4 top-1/2 -translate-y-1/2"><circle cx={7} cy={7} r={5.5} /><path d="M11 11l4 4" /></svg>
        <input
          disabled
          placeholder="พิมพ์คำค้นหา"
          title={`${เหตุไม่มีข้อมูล} — ยังไม่มีอะไรให้ค้น`}
          aria-label="พิมพ์คำค้นหา"
          className="w-full h-10 text-[14px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded-[24px] pl-[42px] pr-4 py-2 font-['Boon',sans-serif] cursor-not-allowed"
        />
      </div>
      <span title={`${เหตุไม่มีข้อมูล} — ยังไม่มีอะไรให้ค้น`} className="text-[14px] text-[#337ab7] cursor-not-allowed">ค้นหาขั้นสูง</span>
    </div>
  )
}

/** ตารางหัวครบ + ตัวตารางว่างที่จองที่เท่าหนึ่งหน้า (20 แถว) ของ ZORT */
export function WalletEmptyTable({ cols, แถวสูง, เลขลำดับ, คอลัมน์ท้าย }: {
  cols: WalletCol[]
  /** ความสูงแถวของ ZORT จอนั้น (px) — จองที่ 20 แถว */
  แถวสูง: number
  /** กว้างคอลัมน์ # (ไม่ส่ง = จอนั้นไม่มี #) */
  เลขลำดับ?: number
  /** คอลัมน์ท้ายว่าง (ที่วางปุ่มเมนูแถวของ ZORT) */
  คอลัมน์ท้าย?: number
}) {
  const span = cols.length + (เลขลำดับ ? 1 : 0) + (คอลัมน์ท้าย ? 1 : 0)
  return (
    <TableWrap>
      <table className="w-full min-w-[720px] table-fixed">
        <thead className="bg-white">
          <tr>
            {เลขลำดับ ? <th className={`${TH_NO} !text-center !pl-[5px]`} style={{ width: เลขลำดับ }}>#</th> : null}
            {cols.map((c) => (
              <th key={c.label} className={`${c.right ? THR : TH} ${c.ลิงก์ ? '!text-[#337ab7]' : ''}`} style={{ width: c.กว้าง }}>{c.label}</th>
            ))}
            {คอลัมน์ท้าย ? <th aria-hidden style={{ width: คอลัมน์ท้าย }} /> : null}
          </tr>
        </thead>
        <tbody>
          <tr className="!bg-white">
            <td colSpan={span} className="align-middle text-center" style={{ height: แถวสูง * 20 }}>
              <p className="font-['Boon',sans-serif] text-[14px] leading-5 text-[#868e96]">ยังไม่มีข้อมูล</p>
              <p className="zort-note text-[12px] leading-5 text-gray-400 mt-1">
                {เหตุไม่มีข้อมูล} · ข้อมูลที่คัดจากจอ ZORT (ภาพนิ่ง ไม่ใช่ยอดสด) ดูได้ที่{' '}
                <Link href="/core/zort-archive" className="underline">ของที่คัดจาก ZORT</Link>
              </p>
            </td>
          </tr>
        </tbody>
      </table>
    </TableWrap>
  )
}

/** แถบเลขหน้า (ซ้าย) + จำนวน | จำนวนต่อหน้า (ขวา) ห่างตาราง 20 แล้วปุ่ม Export to Excel ห่าง 24 — ปิดทั้งหมด */
export function WalletPagerExport() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-[20px]">
        <span className={`${ปุ่มเลขหน้านิ่ง} opacity-50 cursor-not-allowed`} title={เหตุไม่มีข้อมูล}>1</span>
        <span className="flex items-center gap-2">
          <span className="font-['Kanit',sans-serif] text-[14px] font-light text-[#868e96]" title={เหตุไม่มีข้อมูล}>
            จำนวน - รายการ | จำนวนต่อหน้า
          </span>
          <select disabled title={เหตุไม่มีข้อมูล}
            className="font-['Lato','Boon',sans-serif] text-[12px] text-[#555] w-[60px] h-7 bg-white border border-[#ccc] rounded px-2 cursor-not-allowed">
            <option>20</option>
          </select>
        </span>
      </div>
      <div className="mt-[24px] flex items-center">
        <button type="button" disabled title={`${เหตุไม่มีข้อมูล} — ไม่มีอะไรให้ส่งออก`} className={ZORT_EXPORT_BTN}>
          {ไอคอนไฟล์()} Export to Excel
        </button>
      </div>
    </>
  )
}

/** ปุ่มหลักแบบ ZORT ที่ปิดไว้ (opacity-50 + tooltip) — ไม่ยิงคำขอใด ๆ */
export function ปุ่มหลักปิด({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <button type="button" disabled aria-disabled="true" title={เหตุปุ่มปิด}
      className={`font-['Kanit',sans-serif] text-[16px] leading-6 font-normal text-white rounded-full border border-transparent opacity-50 cursor-not-allowed ${className}`}
      style={{ background: '#4165ed' }}>
      {children}
    </button>
  )
}
