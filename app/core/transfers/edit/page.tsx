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
const ช่อง = 'h-[40px] border border-[#adb5bd] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] disabled:text-[#3e3e3e] disabled:opacity-100 cursor-not-allowed' /* 6 ธ.ค. DOM ZORT: ตัวหนังสือในช่อง 14 */
interface Line { unit?: string | null; sku?: string; name?: string; qty?: number }
interface Resp { number?: string; date?: string; from?: string; to?: string;
  /** ท่อ 4cbecd7c (6 ธ.ค.): null = ZORT ไม่ส่งช่องมา/ไม่รู้ · '' = ว่างจริง */
  note?: string | null; reference?: string | null; transferType?: string | null; lines?: Line[] | null; error?: string; skip?: string }

/** DOM ZORT 6 ธ.ค.: ป้าย x265 (16px) · ช่อง x453 กว้าง 315 · แถวห่าง 60/47/60/54 */
function แถว({ ป้าย, children, สูง = 60 }: { ป้าย: string; children: ReactNode; สูง?: number }) {
  return (
    <div className="flex items-start" style={{ minHeight: สูง }}>
      <span className="w-[190px] shrink-0 pl-[15px] text-[16px] leading-[23px] font-medium text-[#3e3e3e]">{ป้าย}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}
/** ภาพ ZORT etr.png (27 ธ.ค. วัดพิกเซล): วงไอคอน 27 · หัว 22px · ช่องวง→ตัวหนังสือ ข้อมูล 16 / สินค้า 12 · วงข้อมูลต่ำกว่าแถว 2 · วงสินค้าต่ำ 4 */
function หัว({ children, ขวา, รูป, ระยะ = 'mb-[16px]', จัด = '' }: { children: string; ขวา?: ReactNode; รูป: ReactNode; ระยะ?: string; จัด?: string }) {
  return (
    <div className={`flex items-center justify-between ${ระยะ}`}>
      <p className={`flex items-center relative h-[30px] leading-[30px] text-[22px] font-semibold text-[#3e3e3e] ${จัด}`}>
        <span aria-hidden className="w-[27px] h-[27px] rounded-full bg-[#e0e7fd] flex items-center justify-center">{typeof รูป === 'string' ? <ไอคอนZ k={รูป} size={16} color="#4165ed" /> : รูป}</span>{children}{/* 6 ธ.ค.: ไอคอนเส้นแบบ ZORT (ข้อมูล=คลิปบอร์ด · สินค้า=กล่อง) แทน ▤ */}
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
    <div className="pt-[22px] pl-[24px] pr-[39px] pb-[33px]" title={เหตุ}>{/* ภาพ ZORT 28 ธ.ค. (z2812/etr.png): การ์ดจบ x1395 (ภาพ 6 ธ.ค. 1410) */}
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[2px]">โอนสินค้า</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        {/* โซนเตือนรายหน้า: ต่างโดยตั้งใจ (กติกาคำเตือนต้องเห็นเสมอ) · อนุมัติ CEO ใบ 1206-044137 · 6 ธ.ค. 2569 · กรอบ = กล่องจริงของบรรทัด · ถอดพร้อมคำเตือนเมื่อหน้านี้แก้ได้จริง (ตรวจ 05:06: รายละเอียดย้ายจาก DOM มาไว้คอมเมนต์) */}
        <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (CEO 1206-044137)" className="text-[12px] text-amber-800">⚠️ {เหตุ} · <span className="text-gray-600">“—”/ว่าง = ท่อยังไม่ส่งค่านั้น (ไม่ใช่ว่าไม่มี)</span></p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านใบโอนไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      {d === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบใบโอน “{id || '—'}”</p>}
      <div className="mt-[28px] bg-white rounded-[6px] pl-[35px] pr-6 pt-[24px] pb-0">
        <หัว รูป="📄" ระยะ="-mt-[5px] mb-[21px]" จัด="ml-[19px] top-[2px] gap-[16px]">ข้อมูล</หัว>{/* 6 ธ.ค. ภาพ ZORT: หัวข้อมูลสูงกว่าของเรา 5 แถวล่างตรงแล้ว */}
        <แถว ป้าย="รายการ"><input disabled readOnly value={d?.number ?? ''} title={เหตุ} className={`${ช่อง} w-full max-w-[320px]`} /></แถว>
        <แถว ป้าย="จาก" สูง={47}><p className="text-[14px] leading-[23px] text-[#3e3e3e]">{คลัง(d?.from) || (d ? '—' : '')}</p></แถว>
        <แถว ป้าย="ไป"><select disabled title={d && !d.to ? 'ไป: ZORT ไม่ส่งคลังปลายทางของใบนี้มา (ไม่รู้) — ไม่เดาเป็นคลังแรกในรายการ' : เหตุ} className={`${ช่อง} w-full max-w-[320px] appearance-auto`}><option>{คลัง(d?.to) || '—'}</option></select></แถว>
        <แถว ป้าย="วันที่" สูง={54}>
          <span className="inline-flex">
            <input disabled readOnly value={วันที่ZORT(d?.date)} title={เหตุ} className={`${ช่อง} w-[240px] !h-[34px] !border-[#cccccc] !rounded-r-none !bg-[#eeeeee]`} />
            <span className="w-[40px] h-[34px] border border-l-0 border-[#cccccc] flex items-center justify-center text-[#555555]" aria-hidden>✖</span>
            <span className="w-[40px] h-[34px] border border-l-0 border-[#cccccc] rounded-r-[4px] flex items-center justify-center" aria-hidden><svg width="13" height="14" viewBox="0 0 13 14" fill="#555555"><rect x="0" y="1.5" width="13" height="3" /><rect x="2.5" y="0" width="1.6" height="3" /><rect x="8.9" y="0" width="1.6" height="3" /><path fillRule="evenodd" d="M0 5.5h13V14H0zM1.2 6.7v1.8h2.2V6.7zm3.3 0v1.8h2.2V6.7zm3.3 0v1.8H10V6.7zm3.3 0v1.8h1.7V6.7zM1.2 9.6v1.8h2.2V9.6zm3.3 0v1.8h2.2V9.6zm3.3 0v1.8H10V9.6zm3.3 0v1.8h1.7V9.6z" /></svg></span>
          </span>
        </แถว>
        <แถว ป้าย="อ้างอิง"><input disabled readOnly value={d?.reference ?? ''} placeholder={d && d.reference == null ? '—' : undefined} title={d && d.reference == null ? 'ZORT ไม่ส่งเลขอ้างอิงของใบนี้มา (ไม่รู้)' : เหตุ} className={`${ช่อง} w-full max-w-[320px]`} /></แถว>
      </div>
      <div className="mt-[30px] bg-white rounded-[6px] pl-[20px] pr-[20px] pt-[18px] pb-[20px]">{/* DOM ZORT 6 ธ.ค.: ตาราง 250–1390 (1140) */}
        <div><หัว ระยะ="mb-[17px]" จัด="ml-[4px] top-[4px] gap-[12px]" รูป={<svg width="14" height="13" viewBox="0 0 14 13" fill="none" stroke="#4165ed" strokeWidth="1.2"><rect x="0.6" y="0.6" width="12.8" height="11.8" rx="1.6" /><path d="M0.6 4.6h12.8M7 0.6v4" /></svg>} ขวา={<span aria-disabled="true" title={เหตุ} className="h-[40px] px-4 inline-flex items-center border border-[#adb5bd] rounded-[4px] text-[14px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</span>}>สินค้า</หัว></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] table-fixed text-[13px] text-[#3e3e3e]">
            <thead><tr className="bg-[#e9ecef] h-[36px] text-left text-[14px] [&>th]:font-['Kanit',sans-serif] [&>th]:font-normal">{/* c21 31 ธ.ค. ภาพ s2200/z113: หมึก "รหัสสินค้า" ZORT 54px = Kanit-Regular 14 (Boon ได้ 48) */}{/* DOM ZORT: หัวตาราง 14/400 สูง 36 · # 12 เทา */}
              <th className="w-[39px] text-center text-[12px] !font-['Boon',sans-serif] text-[#868e96]">#</th><th className="w-[78px]" aria-hidden /><th className="w-[312px] px-1">รหัสสินค้า</th><th className="w-[311px] px-1">ชื่อสินค้า <span className="text-red-500">*</span></th><th className="w-[335px] px-1 text-right">จำนวน <span className="text-red-500">*</span></th><th className="w-[50px]" aria-hidden />
            </tr></thead>
            <tbody>
              {บรรทัด.map((l, i) => (
                <tr key={i} className="align-top h-[113px]">{/* ภาพ ZORT 28 ธ.ค.: แถว 113 (ปุ่ม ▲▼ อยู่ใต้ช่องจำนวน) */}
                  <td className="pt-[48px] pl-[10px] text-center text-[12px] text-[#868e96]">{i + 1}</td>
                  <td className="pt-[42px] pl-[18px]"><span aria-disabled="true" className="h-[28px] w-[41px] justify-center inline-flex items-center border border-[#adb5bd] rounded-[3px] text-[12px] font-medium cursor-not-allowed" title={เหตุ}>เลือก</span></td>
                  <td className="px-1 pt-[8px]"><input disabled readOnly value={l.sku ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1 pt-[8px]"><input disabled readOnly value={l.name ?? ''} title={l.name ?? ''} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1 pt-[8px]">{/* ภาพ ZORT 28 ธ.ค.: ช่องจำนวน 204 ขอบ #ccc · ปุ่ม ▲ ▼ 34×39 ใต้ช่อง ห่าง 4 · หน่วยชิดขวาใต้ปุ่ม — ของเรากดไม่ได้ (ไม่แก้ใบใน ZORT) */}
                    <input disabled readOnly value={typeof l.qty === 'number' ? l.qty.toFixed(2) : '—'} title={เหตุ} className={`${ช่อง} block w-[204px] text-right !text-[16px] !border-[#cccccc] !rounded-none`} />
                    <div aria-hidden className="flex gap-[4px] -mt-px">
                      {['M0 5 4.5 0 9 5z', 'M0 0 4.5 5 9 0z'].map((p) => <span aria-disabled="true" key={p} title={เหตุ} className="w-[34px] h-[39px] grid place-items-center border border-[#cccccc] bg-white cursor-not-allowed"><svg width="9" height="5" viewBox="0 0 9 5" fill="#333333"><path d={p} /></svg></span>)}
                    </div>
                    <p className="text-right text-[11px] text-[#868e96] mt-[3px] -mr-[3px]">{l.unit || ''}</p>
                  </td>
                  <td className="pt-[18px] pr-[9px] text-center text-[15px] font-bold text-[#337ab7]" aria-hidden>✕</td>
                </tr>
              ))}
              {d && บรรทัด.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-[#868e96]">{Array.isArray(d.lines) ? 'ใบนี้ไม่มีรายการสินค้า' : 'ท่อไม่ส่งรายการสินค้าของใบนี้ — ไม่ใช่ว่าไม่มีสินค้า'}</td></tr>}
            </tbody>
          </table>
        </div>
        <p aria-disabled="true" className="mt-[9px] h-[39px] inline-flex items-center pl-[12px] pr-[10px] text-[16px] text-[#8691a6] cursor-not-allowed" title={เหตุ}><svg aria-hidden width="11" height="11" viewBox="0 0 11 11" stroke="currentColor" strokeWidth="1.4" className="mr-[7px]"><path d="M5.5 0v11M0 5.5h11" /></svg>เพิ่มสินค้า</p>
        <div className="mt-[22px] border-t border-[#eeeeee] pt-[20px] flex items-start">
          <span className="w-[154px] shrink-0 pl-[14px] relative -top-px text-[16px] font-semibold text-[#3e3e3e]">หมายเหตุ</span>
          <textarea disabled readOnly value={d?.note ?? ''} placeholder={d && d.note == null ? '—' : undefined} title={d && d.note == null ? 'ZORT ไม่ส่งหมายเหตุของใบนี้มา (ไม่รู้)' : เหตุ} className="w-full max-w-[386px] h-[130px] border border-[#adb5bd] rounded-[4px] bg-white px-3 pt-[14px] pb-2 text-[14px] cursor-not-allowed" />
        </div>
      </div>
      <div className="mt-[30px] flex justify-between items-center">
        {/* ตรวจ2 ข้อ H (31 ธ.ค.): เดิมคลาส zort-note ทำให้ลิงก์กลับหายในโหมด ZORT ⇒ เอาออก ให้กลับได้เสมอ */}
        {id ? <Link href={`/core/transfers/detail?id=${encodeURIComponent(id)}`} className="text-[13px] text-[#868e96] hover:underline">‹ กลับไปรายละเอียดใบโอน</Link> : <span />}
        <button type="button" disabled title={เหตุ} className="ml-auto w-[123px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
      </div>
    </div>
  )
}

export default function EditTransfer() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
