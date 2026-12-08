'use client'
// คลัง → รายการโอนสินค้า → แก้ไข — ผังจาก ZORT `/Warehouse/EditTransfer` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/etr.png)
// ผัง ZORT: หัว "โอนสินค้า" (ไม่มีลิงก์กลับ) · การ์ด "ข้อมูล": รายการ · จาก (ตัวหนังสือ) · ไป (select) · วันที่ (ช่องเทา + ✖ + ปฏิทิน) · อ้างอิง — ช่องกว้าง 320
//   การ์ด "สินค้า" + ปุ่ม "เลือกสินค้า" ขวา: ตาราง # · [เลือก] · รหัสสินค้า · ชื่อสินค้า* · จำนวน* (+หน่วยใต้ช่อง) · ✕ · "+ เพิ่มสินค้า"
//   · เส้นคั่น · หมายเหตุ (กล่อง 386×130) · ปุ่มบันทึกแคปซูลชิดขวานอกการ์ด
// ค่า: /api/web/core?transfer= (ชุดเดียวกับหน้ารายละเอียด) + list=warehouses (ชื่อคลัง) — ช่องที่ท่อไม่ส่ง (อ้างอิง · หมายเหตุ) = ว่าง ไม่เดา
// 🔴 ใบโอนเป็นของ ZORT — แก้ต้องเขียนกลับ ZORT (ดูอย่างเดียว) ⇒ ทุกช่องปิด + เตือนเห็นเสมอ
import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { วันที่ZORT } from '@/lib/zort-date'
import Link from 'next/link'
import ไอคอนZ from '@/components/zort/ZortIcon'
import { useSearchParams } from 'next/navigation'

const เหตุ = 'ใบโอนเป็นของ ZORT — แก้จากจอนี้ไม่ได้ (ต้องแก้ที่ ZORT) · จอนี้ไม่ส่งอะไรเข้า ZORT'
const ช่อง = 'h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] disabled:text-[#3e3e3e] disabled:opacity-100 cursor-not-allowed' /* 6 ธ.ค. DOM ZORT: ตัวหนังสือในช่อง 14 */
interface Line { unit?: string | null; sku?: string; name?: string; qty?: number }
interface Resp { number?: string; date?: string; from?: string; to?: string;
  /** ท่อ 4cbecd7c (6 ธ.ค.): null = ZORT ไม่ส่งช่องมา/ไม่รู้ · '' = ว่างจริง */
  note?: string | null; reference?: string | null; transferType?: string | null; lines?: Line[] | null; error?: string; skip?: string }

/** DOM ZORT 6 ธ.ค.: ป้าย x265 (16px) · ช่อง x453 กว้าง 315 · แถวห่าง 60/47/60/54 */
function แถว({ ป้าย, children, สูง = 60 }: { ป้าย: string; children: ReactNode; สูง?: number }) {
  return (
    <div className="flex items-start" style={{ minHeight: สูง }}>
      <span className="w-[188px] shrink-0 pl-[15px] text-[16px] leading-[23px] font-medium text-[#3e3e3e]">{ป้าย}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}
function หัว({ children, ขวา, รูป, ระยะ = 'mb-[16px]' }: { children: string; ขวา?: ReactNode; รูป: string; ระยะ?: string }) {
  return (
    <div className={`flex items-center justify-between ${ระยะ}`}>
      <p className="flex items-center gap-[10px] ml-[18px] text-[20px] font-semibold text-[#3e3e3e]">{/* ภาพ ZORT: หัวการ์ดเริ่มขวาอีก ~18 */}
        <span aria-hidden className="w-[30px] h-[30px] rounded-full bg-[#e0e7fd] flex items-center justify-center"><ไอคอนZ k={รูป} size={17} color="#4165ed" /></span>{children}{/* 6 ธ.ค.: ไอคอนเส้นแบบ ZORT (ข้อมูล=คลิปบอร์ด · สินค้า=กล่อง) แทน ▤ */}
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
    <div className="pt-[22px] pl-[24px] pr-[30px] pb-[33px]" title={เหตุ}>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[2px]">โอนสินค้า</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        {/* โซนเตือนรายหน้า: ต่างโดยตั้งใจ (กติกาคำเตือนต้องเห็นเสมอ) · อนุมัติ CEO ใบ 1206-044137 · 6 ธ.ค. 2569 · กรอบ = กล่องจริงของบรรทัด · ถอดพร้อมคำเตือนเมื่อหน้านี้แก้ได้จริง (ตรวจ 05:06: รายละเอียดย้ายจาก DOM มาไว้คอมเมนต์) */}
        <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (CEO 1206-044137)" className="text-[12px] text-amber-800">⚠️ {เหตุ} · <span className="text-gray-600">“—”/ว่าง = ท่อยังไม่ส่งค่านั้น (ไม่ใช่ว่าไม่มี)</span></p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านใบโอนไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      {d === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบใบโอน “{id || '—'}”</p>}
      <div className="mt-[28px] bg-white rounded-[6px] pl-[35px] pr-6 pt-[24px] pb-[10px]">
        <หัว รูป="📄" ระยะ="-mt-[5px] mb-[21px]">ข้อมูล</หัว>{/* 6 ธ.ค. ภาพ ZORT: หัวข้อมูลสูงกว่าของเรา 5 แถวล่างตรงแล้ว */}
        <แถว ป้าย="รายการ"><input disabled readOnly value={d?.number ?? ''} title={เหตุ} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
        <แถว ป้าย="จาก" สูง={47}><p className="text-[14px] leading-[23px] text-[#3e3e3e]">{คลัง(d?.from) || (d ? '—' : '')}</p></แถว>
        <แถว ป้าย="ไป"><select disabled title={เหตุ} className={`${ช่อง} w-full max-w-[315px] appearance-auto`}><option>{คลัง(d?.to) || '—'}</option></select></แถว>
        <แถว ป้าย="วันที่" สูง={54}>
          <span className="inline-flex">
            <input disabled readOnly value={วันที่ZORT(d?.date)} title={เหตุ} className={`${ช่อง} w-[236px] !h-[34px] !rounded-r-none !bg-[#eeeeee]`} />
            <span className="w-[39px] h-[34px] border border-l-0 border-[#ced4da] flex items-center justify-center text-[#868e96]" aria-hidden>✖</span>
            <span className="w-[39px] h-[34px] border border-l-0 border-[#ced4da] rounded-r-[4px] flex items-center justify-center text-[#868e96]" aria-hidden>▦</span>
          </span>
        </แถว>
        <แถว ป้าย="อ้างอิง"><input disabled readOnly value={d?.reference ?? ''} placeholder={d && d.reference == null ? '—' : undefined} title={d && d.reference == null ? 'ZORT ไม่ส่งเลขอ้างอิงของใบนี้มา (ไม่รู้)' : เหตุ} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
      </div>
      <div className="mt-[21px] bg-white rounded-[6px] pl-[20px] pr-[14px] pt-[18px] pb-[22px]">{/* DOM ZORT 6 ธ.ค.: ตาราง 250–1390 (1140) */}
        <div className="pl-[16px]"><หัว รูป="📦" ขวา={<span title={เหตุ} className="h-[40px] px-4 inline-flex items-center border border-[#adb5bd] rounded-[4px] text-[14px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</span>}>สินค้า</หัว></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-[13px] text-[#3e3e3e]">
            <thead><tr className="bg-[#e9ecef] h-[36px] text-left text-[14px] [&>th]:font-normal">{/* DOM ZORT: หัวตาราง 14/400 สูง 36 · # 12 เทา */}
              <th className="w-[39px] text-center text-[12px] text-[#868e96]">#</th><th className="w-[79px]" aria-hidden /><th className="w-[314px] px-1">รหัสสินค้า</th><th className="w-[314px] px-1">ชื่อสินค้า <span className="text-red-500">*</span></th><th className="w-[335px] px-1 text-right">จำนวน <span className="text-red-500">*</span></th><th className="w-[45px]" aria-hidden />
            </tr></thead>
            <tbody>
              {บรรทัด.map((l, i) => (
                <tr key={i} className="align-top h-[73px]">{/* DOM ZORT: แถว 73 */}
                  <td className="pt-[12px] text-center text-[12px] text-[#868e96]">{i + 1}</td>
                  <td className="pt-[8px] pl-[18px]"><span className="h-[28px] px-2 inline-flex items-center border border-[#adb5bd] rounded-[3px] text-[12px] cursor-not-allowed" title={เหตุ}>เลือก</span></td>
                  <td className="px-1 pt-[6px]"><input disabled readOnly value={l.sku ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1 pt-[6px]"><input disabled readOnly value={l.name ?? ''} title={l.name ?? ''} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1 pt-[8px]">
                    <div className="flex">{/* 6 ธ.ค. ภาพ ZORT: ช่องจำนวนมีปุ่มเพิ่ม/ลดติดขวา กว้าง 18 — ของเรากดไม่ได้ (ไม่แก้ใบใน ZORT) */}
                      <input disabled readOnly value={typeof l.qty === 'number' ? l.qty.toFixed(2) : '—'} title={เหตุ} className={`${ช่อง} w-full text-right !rounded-r-none`} />
                      <span aria-hidden title={เหตุ} className="w-[18px] shrink-0 flex flex-col border border-l-0 border-[#ced4da] rounded-r-[4px] text-[#3e3e3e] cursor-not-allowed">
                        <span className="flex-1 grid place-items-center border-b border-[#ced4da] text-[10px] leading-none">▲</span>
                        <span className="flex-1 grid place-items-center text-[10px] leading-none">▼</span>
                      </span>
                    </div>
                    <p className="text-right text-[11px] text-[#868e96] mt-[2px]">{l.unit || ''}</p>
                  </td>
                  <td className="pt-[18px] text-center text-[#4165ed]" aria-hidden>✕</td>
                </tr>
              ))}
              {d && บรรทัด.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-[#868e96]">{Array.isArray(d.lines) ? 'ใบนี้ไม่มีรายการสินค้า' : 'ท่อไม่ส่งรายการสินค้าของใบนี้ — ไม่ใช่ว่าไม่มีสินค้า'}</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-[17px] h-[39px] inline-flex items-center px-[10px] text-[14px] text-[#868e96] cursor-not-allowed" title={เหตุ}>+ เพิ่มสินค้า</p>
        <div className="mt-[26px] border-t border-[#e9ecef] pt-[10px] flex items-start">
          <span className="w-[152px] shrink-0 text-[16px] font-semibold text-[#3e3e3e]">หมายเหตุ</span>
          <textarea disabled readOnly value={d?.note ?? ''} placeholder={d && d.note == null ? '—' : undefined} title={d && d.note == null ? 'ZORT ไม่ส่งหมายเหตุของใบนี้มา (ไม่รู้)' : เหตุ} className="w-full max-w-[381px] h-[130px] border border-[#ced4da] rounded-[4px] bg-white px-3 py-2 text-[13px] cursor-not-allowed" />
        </div>
      </div>
      <div className="mt-[28px] flex justify-between items-center">
        {id ? <Link href={`/core/transfers/detail?id=${encodeURIComponent(id)}`} className="zort-note text-[13px] text-[#868e96] hover:underline">‹ กลับไปรายละเอียดใบโอน</Link> : <span />}
        <button type="button" disabled title={เหตุ} className="ml-auto mr-[-6px] w-[123px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
      </div>
    </div>
  )
}

export default function EditTransfer() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
