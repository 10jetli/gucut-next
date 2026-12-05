'use client'
// คลัง → รายการโอนสินค้า → แก้ไข — ผังจาก ZORT `/Warehouse/EditTransfer` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/etr.png)
// ผัง ZORT: หัว "โอนสินค้า" (ไม่มีลิงก์กลับ) · การ์ด "ข้อมูล": รายการ · จาก (ตัวหนังสือ) · ไป (select) · วันที่ (ช่องเทา + ✖ + ปฏิทิน) · อ้างอิง — ช่องกว้าง 320
//   การ์ด "สินค้า" + ปุ่ม "เลือกสินค้า" ขวา: ตาราง # · [เลือก] · รหัสสินค้า · ชื่อสินค้า* · จำนวน* (+หน่วยใต้ช่อง) · ✕ · "+ เพิ่มสินค้า"
//   · เส้นคั่น · หมายเหตุ (กล่อง 386×130) · ปุ่มบันทึกแคปซูลชิดขวานอกการ์ด
// ค่า: /api/web/core?transfer= (ชุดเดียวกับหน้ารายละเอียด) + list=warehouses (ชื่อคลัง) — ช่องที่ท่อไม่ส่ง (อ้างอิง · หมายเหตุ) = ว่าง ไม่เดา
// 🔴 ใบโอนเป็นของ ZORT — แก้ต้องเขียนกลับ ZORT (ดูอย่างเดียว) ⇒ ทุกช่องปิด + เตือนเห็นเสมอ
import { Suspense, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const เหตุ = 'ใบโอนเป็นของ ZORT — แก้จากจอนี้ไม่ได้ (ต้องแก้ที่ ZORT) · จอนี้ไม่ส่งอะไรเข้า ZORT'
const ช่อง = 'h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 text-[13px] text-[#3e3e3e] cursor-not-allowed'
interface Line { unit?: string | null; sku?: string; name?: string; qty?: number }
interface Resp { number?: string; date?: string; from?: string; to?: string; lines?: Line[] | null; error?: string; skip?: string }

function แถว({ ป้าย, children }: { ป้าย: string; children: ReactNode }) {
  return (
    <div className="flex items-start min-h-[56px]">
      <span className="w-[174px] shrink-0 pt-[9px] text-[14px] font-semibold text-[#3e3e3e]">{ป้าย}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}
function หัว({ children, ขวา }: { children: string; ขวา?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-[16px]">
      <p className="flex items-center gap-[10px] text-[20px] font-semibold text-[#3e3e3e]">
        <span aria-hidden className="w-[30px] h-[30px] rounded-full bg-[#e0e7fd] text-[#4165ed] text-[13px] flex items-center justify-center">▤</span>{children}
      </p>{ขวา}
    </div>
  )
}

function เนื้อ() {
  const id = useSearchParams().get('id') ?? ''
  const [d, setD] = useState<Resp | null | undefined>(undefined)
  const [ชื่อคลัง, setชื่อคลัง] = useState<Record<string, string>>({})
  const [ผิด, setผิด] = useState('')
  useEffect(() => {
    if (!id) { setD(null); return }
    let dead = false
    ;(async () => {
      const j: Resp = await fetch(`/api/web/core?transfer=${encodeURIComponent(id)}`).then((r) => r.json())
      if (dead) return
      if (j?.error || j?.skip) { setผิด(String(j.error ?? j.skip)); setD(null); return }
      setD(j)
      const w = await fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null)
      if (!dead && Array.isArray(w?.warehouses)) setชื่อคลัง(Object.fromEntries(w.warehouses.map((x: { code: string; name: string }) => [x.code, x.name || x.code])))
    })().catch((e) => { if (!dead) { setผิด(String(e instanceof Error ? e.message : e)); setD(null) } })
    return () => { dead = true }
  }, [id])
  const คลัง = (c?: string) => (c ? ชื่อคลัง[c] ?? c : '')
  const บรรทัด = Array.isArray(d?.lines) ? d!.lines! : []
  return (
    <div className="pt-[22px] pl-[24px] pr-[30px] pb-10" title={เหตุ}>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[36px] font-semibold text-[#3e3e3e] mt-[44px]">โอนสินค้า</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        <p className="text-[12px] text-amber-800 pb-1.5">⚠️ {เหตุ}</p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านใบโอนไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      <p className="mt-2 text-[12.5px] text-gray-600">ช่องที่ขึ้น “—” หรือว่าง = ท่อยังไม่ส่งค่านั้น (ไม่ใช่ว่าไม่มี/ไม่ระบุ)</p>
      {d === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบใบโอน “{id || '—'}”</p>}
      <div className="mt-[14px] bg-white rounded-[6px] pl-[50px] pr-6 pt-[24px] pb-[14px]">
        <หัว>ข้อมูล</หัว>
        <แถว ป้าย="รายการ"><input disabled readOnly value={d?.number ?? ''} title={เหตุ} className={`${ช่อง} w-full max-w-[320px]`} /></แถว>
        <แถว ป้าย="จาก"><p className="pt-[9px] text-[13px] text-[#3e3e3e]">{คลัง(d?.from) || (d ? '—' : '')}</p></แถว>
        <แถว ป้าย="ไป"><select disabled title={เหตุ} className={`${ช่อง} w-full max-w-[320px] appearance-auto`}><option>{คลัง(d?.to) || '—'}</option></select></แถว>
        <แถว ป้าย="วันที่">
          <span className="inline-flex">
            <input disabled readOnly value={d?.date ?? ''} title={เหตุ} className={`${ช่อง} w-[242px] !rounded-r-none bg-[#e9ecef]`} />
            <span className="w-[39px] h-[40px] border border-l-0 border-[#ced4da] flex items-center justify-center text-[#868e96]" aria-hidden>✖</span>
            <span className="w-[39px] h-[40px] border border-l-0 border-[#ced4da] rounded-r-[4px] flex items-center justify-center text-[#868e96]" aria-hidden>▦</span>
          </span>
        </แถว>
        <แถว ป้าย="อ้างอิง"><input disabled readOnly value="" title="ท่อไม่ส่งเลขอ้างอิงของใบโอน" className={`${ช่อง} w-full max-w-[320px]`} /></แถว>
      </div>
      <div className="mt-[30px] bg-white rounded-[6px] px-[20px] pt-[18px] pb-[22px]">
        <div className="pl-[16px]"><หัว ขวา={<span title={เหตุ} className="h-[40px] px-4 inline-flex items-center border border-[#adb5bd] rounded-[4px] text-[14px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</span>}>สินค้า</หัว></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-[13px] text-[#3e3e3e]">
            <thead><tr className="bg-[#e9ecef] h-[34px] text-left font-semibold">
              <th className="w-[60px] text-center">#</th><th className="w-[310px] px-1">รหัสสินค้า</th><th className="px-1">ชื่อสินค้า <span className="text-red-500">*</span></th><th className="w-[340px] px-1 text-right pr-[40px]">จำนวน <span className="text-red-500">*</span></th>
            </tr></thead>
            <tbody>
              {บรรทัด.map((l, i) => (
                <tr key={i} className="align-top">
                  <td className="pt-[12px]"><span className="flex items-center gap-[14px] pl-[14px]"><span>{i + 1}</span><span className="h-[24px] px-2 inline-flex items-center border border-[#adb5bd] rounded-[3px] text-[12px] cursor-not-allowed" title={เหตุ}>เลือก</span></span></td>
                  <td className="px-1 pt-[6px]"><input disabled readOnly value={l.sku ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1 pt-[6px]"><input disabled readOnly value={l.name ?? ''} title={l.name ?? ''} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1 pt-[6px] pr-[40px] relative">
                    <input disabled readOnly value={typeof l.qty === 'number' ? l.qty.toFixed(2) : '—'} title={เหตุ} className={`${ช่อง} w-full text-right`} />
                    <p className="text-right text-[11px] text-[#868e96] mt-[2px]">{l.unit || ''}</p>
                    <span className="absolute right-[14px] top-[16px] text-[#4165ed]" aria-hidden>✕</span>
                  </td>
                </tr>
              ))}
              {d && บรรทัด.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-[#868e96]">{Array.isArray(d.lines) ? 'ใบนี้ไม่มีรายการสินค้า' : 'ท่อไม่ส่งรายการสินค้าของใบนี้ — ไม่ใช่ว่าไม่มีสินค้า'}</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-[16px] pl-[14px] text-[13px] text-[#868e96] cursor-not-allowed" title={เหตุ}>+ เพิ่มสินค้า</p>
        <div className="mt-[18px] border-t border-[#e9ecef] pt-[18px] flex items-start">
          <span className="w-[144px] pl-[14px] text-[14px] font-semibold text-[#3e3e3e]">หมายเหตุ</span>
          <textarea disabled readOnly value="" title="ท่อไม่ส่งหมายเหตุของใบโอน" className="w-full max-w-[386px] h-[130px] border border-[#ced4da] rounded-[4px] bg-white px-3 py-2 text-[13px] cursor-not-allowed" />
        </div>
      </div>
      <div className="mt-[30px] flex justify-between items-center">
        {id ? <Link href={`/core/transfers/detail?id=${encodeURIComponent(id)}`} className="text-[13px] text-[#868e96] hover:underline">‹ กลับไปรายละเอียดใบโอน</Link> : <span />}
        <button type="button" disabled title={เหตุ} className="w-[124px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
      </div>
    </div>
  )
}

export default function EditTransfer() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
