'use client'
// รายการซื้อ → แก้ไข — ผังจาก ZORT `/Buy/Edit` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/bed.png)
// ผัง ZORT: ‹ กลับ · หัว "แก้ไขรายการซื้อ" · การ์ดสองคอลัมน์ [ข้อมูล: ประเภท · รายการ* · วันที่* · อ้างอิง · ประเภทภาษี |
//   ผู้ติดต่อ: ประเภทผู้เสียภาษี · ชื่อผู้ติดต่อ · รหัส · เบอร์โทร/มือถือ/โทรสาร · อีเมล · ที่อยู่]
//   การ์ด "สินค้า": # · [เลือก] · รหัส · ชื่อสินค้า* · จำนวน* · มูลค่าต่อหน่วย* · ส่วนลดต่อหน่วย · รวม · ✕ · + เพิ่มสินค้า
//   ล่าง: ช่องทางจัดส่ง · หมายเหตุ | ส่วนลด · ค่าส่ง · มูลค่ารวมก่อนภาษี · ภาษี (7%) · แถบเทา มูลค่ารวมสุทธิ
//   การ์ด "ข้อมูลการจัดส่งสินค้า": วันที่จัดส่ง · Tracking No. · ท้าย: กลับ · บันทึก
// ค่า: /api/web/core?purchase=&store= (ชุดเดียวกับหน้ารายละเอียด) — ช่องที่ท่อไม่ส่ง = ว่าง/“—” ไม่เดา
// 🔴 รายการซื้อเป็นของ ZORT — แก้ต้องเขียนกลับ ZORT (ดูอย่างเดียว) ⇒ เตือนเห็นเสมอ · 31 ธ.ค. c14 แถว68: ช่องเปิดใช้แบบ ZORT (พิมพ์/เลือกได้ในจอ) แต่ไม่บันทึก ปุ่มบันทึกขึ้นข้อความ ไม่ยิงคำขอ
import ไอคอนZ from '@/components/zort/ZortIcon'
import { ไอคอนสมุดติดต่อ, ไอคอนเอกสารบวก } from '@/components/zort/ไอคอนผู้ติดต่อZ'
import { Fragment, Suspense, useEffect, useState, type ReactNode } from 'react'
import { วันที่ZORT } from '@/lib/zort-date'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const เหตุ = 'รายการซื้อเป็นของ ZORT — แก้จากจอนี้ไม่ได้ (ต้องแก้ที่ ZORT) · จอนี้ไม่ส่งอะไรเข้า ZORT'
const ช่อง = 'h-[40px] border border-[#adb5bd] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] placeholder:text-[#adb5bd]'
interface Line { sku?: string; name?: string; qty?: number; price?: number; unit?: string | null }
interface Resp {
  number?: string; vendor?: string | null; poDate?: string | null; note?: string | null; amount?: number; lines?: Line[]; error?: string; skip?: string; duplicate?: boolean
  /** ท่ออ่านสดจาก ZORT GetPurchaseOrderDetail (gucut-web d7c940a6 + แถว 68) · null/ไม่มีคีย์ = ไม่รู้ ⇒ เว้นว่าง ห้ามแต่ง */
  vatType?: string | number | null; vatAmount?: number | null; amountPretax?: number | null
  reference?: string | null; discount?: string | null; shippingAmount?: number | null
  /** ส่วนลดรายบรรทัด — ท่อเส้นเดียวกัน (?purchase=) ส่งมาแล้วตั้งแต่ 29 ธ.ค. (หน้ารายละเอียดแถว 67 ใช้อยู่) · จับคู่ด้วย sku ที่ไม่ซ้ำ ไม่งั้นเว้นว่าง */
  lineDiscounts?: { sku: string | null; discount: string | null; discountAmount: number | null }[] | null
}
const เงิน = (n?: number | null) => (typeof n === 'number' ? n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—')
const s = (v?: string | null) => (v == null ? '' : String(v))
/** ช่องเงินที่ไม่รู้ค่า = เว้นว่าง (30 ธ.ค. คุณ1: ไม่มีข้อมูล = ว่าง ห้ามแต่ง) */
const เงินหรือว่าง = (n?: number | null) => (typeof n === 'number' ? เงิน(n) : '')
/** vattype ของ ZORT (เอกสาร V4: 1 No Vat · 2 Exclude Vat · 3 Include Vat) ⇒ ข้อความตัวเลือกใน select vattypeid ของ ZORT (DOM /Buy/Add 4 ต.ค.) · อื่น/ไม่รู้ = ว่าง */
const ป้ายภาษี = (v?: string | number | null) => ({ '1': 'ไม่มีภาษี', '2': 'แยกภาษีมูลค่าเพิ่ม 7%', '3': 'รวมภาษีมูลค่าเพิ่ม 7%' } as Record<string, string>)[String(v ?? '')] ?? ''

/** DOM ZORT 6 ธ.ค. (ผังเดียวกับแก้ไขใบเสนอราคา): ป้าย 16px x265/x843 · ช่อง x453/x1030 กว้าง 315 สูง 40 · แถวห่าง 60 */
function แถว({ ป้าย, ต้องมี, children, กว้างป้าย = 188, สูง = 60, ป้ายบน = 0 }: { ป้ายบน?: number; ป้าย: ReactNode; ต้องมี?: boolean; children: ReactNode; กว้างป้าย?: number; สูง?: number }) {
  return (
    <div className="flex items-start" style={{ minHeight: สูง }}>
      <span className="shrink-0 pr-2 text-[16px] leading-[23px] font-medium text-[#3e3e3e]" style={{ width: กว้างป้าย, paddingTop: ป้ายบน }}>{ป้าย}{ต้องมี && <span className="text-[#ff7f7f] ml-[10px]">*</span>}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}
function หัว({ รูป, children, ขวา, บน = false }: { รูป: string; children: string; ขวา?: ReactNode; บน?: boolean }) {
  return (
    <div className="flex items-center justify-between -mt-[3px] mb-[21px]">
      <p style={{ fontFamily: "Kanit, Boon, sans-serif", transform: รูป === "👤" ? "translateY(-1px)" : undefined }} className={`flex items-center text-[20px] font-medium text-[#3e3e3e] ${บน ? 'gap-[13px] pl-[3px]' : 'gap-[10px]'}`}>{/* 19 ธ.ค. ภาพ ZORT: หัวการ์ดบน ไอคอนขวา 3 ตัวหนังสือขวา 6 */}
        <span aria-hidden className="w-[30px] h-[30px] rounded-full bg-[#e0e7fd] text-[#4165ed] text-[13px] flex items-center justify-center"><ไอคอนZ k={รูป} size={15} color="#4165ed" /></span>{children}{/* 9 ธ.ค.: เดิมพิมพ์อีโมจิดิบ (ขึ้นสีเข้มทึบ) ⇒ ไอคอนเส้นแบบ ZORT */}
      </p>{ขวา}
    </div>
  )
}
const ช่องวันที่ = (v: string, title: string) => (
  <span className="inline-flex">
    {/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z68: กล่องท้ายช่องวันที่ ZORT พื้น #eee ขอบ #ccc ไอคอนเข้ม #555 (เดิม #868e96 จาง) · ช่องขอบ #ccc */}
    <input defaultValue={v} title={title} className={`${ช่อง} w-[236px] !h-[34px] !rounded-r-none !bg-[#eeeeee] !border-[#cccccc]`} />
    {/* 1 ม.ค. c14 ส้ม a13df9da ภาพ s0340/z68: กล่อง ✖ ZORT ไม่ทับขอบช่อง (ขอบช่อง x688 · กล่อง 689–728) ⇒ เลิก -ml-px · ✖ ZORT หนาเข้ม 13×12 สูงกว่ากลาง 1 ⇒ วาดเองเส้น 3.8 ปลายตัด (เทียบพิกเซลกล่องนี้กับภาพ ZORT ต่าง 5008 → 785) */}
    <span className="w-[40px] h-[34px] border border-[#cccccc] bg-[#eeeeee] flex items-center justify-center" aria-hidden><svg width="12" height="12" viewBox="0 0 12 12" overflow="visible" fill="none" stroke="#555555" strokeWidth="3.8" strokeLinecap="butt"><path d="M1 0.75L10 9.75M10 0.75L1 9.75" /></svg></span>
    <span className="w-[40px] h-[34px] -ml-px border border-[#cccccc] bg-[#eeeeee] rounded-r-[4px] flex items-center justify-center" aria-hidden><svg width="14" height="14" viewBox="0 0 14 14" fill="#555555"><path d="M3 0h2v2H3zM9 0h2v2H9z" /><path d="M0 2.5h14v3H0z" /><path fillRule="evenodd" d="M0 6.5h14V14H0zM2 8v1.6h2V8zm4 0v1.6h2V8zm4 0v1.6h2V8zM2 11v1.6h2V11zm4 0v1.6h2V11zm4 0v1.6h2V11z" /></svg></span>
  </span>
)

function เนื้อ() {
  const sp = useSearchParams()
  const no = sp.get('no') ?? ''
  const store = (() => { const v = sp.get('store') ?? ''; return v === 'z1' || v === 'z2' ? v : '' })()
  const [d, setD] = useState<Resp | null | undefined>(undefined)
  const [ผิด, setผิด] = useState('')
  useEffect(() => {
    if (!no) { setD(null); return }
    let dead = false
    fetch(`/api/web/core?purchase=${encodeURIComponent(no)}${store ? `&store=${store}` : ''}`).then(async (r) => {
      const j = (await r.json().catch(() => null)) as Resp | null
      if (dead) return
      if (!j) { setผิด(`อ่านคำตอบไม่ออก (HTTP ${r.status})`); setD(null); return }
      if (j.skip || j.error || !r.ok) { setผิด(String(j.skip ?? j.error ?? `HTTP ${r.status}`)); setD(null); return }
      if (j.duplicate) { setผิด('เลขที่ใบนี้ซ้ำกันหลายใบ — ท่อไม่เลือกให้ เปิดจากหน้ารายละเอียดแทน'); setD(null); return }
      setD(j)
    }).catch((e) => { if (!dead) { setผิด(String(e instanceof Error ? e.message : e)); setD(null) } })
    return () => { dead = true }
  }, [no, store])
  const กลับ = no ? `/core/purchases/detail?no=${encodeURIComponent(no)}${store ? `&store=${store}` : ''}` : '/core/purchases'
  const บรรทัด = Array.isArray(d?.lines) ? d!.lines! : []
  return (
    <div key={d ? 'มีข้อมูล' : 'รอ'} className="pt-[22px] pl-[24px] pr-[39px] pb-10" title={เหตุ}>{/* 19 ธ.ค. 15:2x ภาพ ZORT (อ่านอย่างเดียว): การ์ดจบขวา x1395 (ของเรา 1410) ⇒ เว้นขวา 39 · เดิม 18 ธ.ค. วัดได้ 1409 */}
      <Link href={กลับ} className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[1px]">แก้ไขรายการซื้อ</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (คลาสคำเตือนอนุมัติล่วงหน้า CEO · 7 ธ.ค.)" className="text-[12px] text-amber-800">⚠️ {เหตุ} · <span className="text-gray-600">“—”/ว่าง = ท่อยังไม่ส่งค่านั้น (ไม่ใช่ว่าไม่มี)</span></p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านรายการซื้อไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      {d === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบรายการซื้อ “{no || '—'}”</p>}
      <div className="mt-[28px] bg-white rounded-[6px] pl-[50px] pr-[30px] pt-[22px] pb-[10px] grid xl:grid-cols-[578px_1fr] gap-y-6">{/* ภาพ ZORT 22:5x: ป้ายซ้ายเริ่ม x281 (ของเรา 266) ⇒ เยื้อง 50 · คอลัมน์ขวาคงที่ */}
        <div>
          <หัว รูป="📄" บน>ข้อมูล</หัว>
          <div className="-mt-[8px]" />{/* ภาพ ZORT 8 ธ.ค. 04:27: แถวประเภทสูงกว่าเรา 8 · ช่องรายการต่ำกว่า 7 */}<แถว กว้างป้าย={173} ป้าย="ประเภท" สูง={55} ป้ายบน={7}><p className="pt-[7px] text-[16px] leading-[23px] text-[#3e3e3e]">ซื้อสินค้าเข้า</p></แถว>
          <แถว กว้างป้าย={173} ป้าย="รายการ" ต้องมี><input defaultValue={s(d?.number)} title={เหตุ} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          <แถว กว้างป้าย={173} ป้าย="วันที่" ต้องมี สูง={54}>{ช่องวันที่(วันที่ZORT(d?.poDate), เหตุ)}</แถว>
          <แถว กว้างป้าย={173} ป้าย="อ้างอิง"><input defaultValue={s(d?.reference)} title={d?.reference == null ? 'ยังไม่รู้เลขอ้างอิงของใบ (ท่อยังไม่ส่ง)' : เหตุ} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          <แถว กว้างป้าย={173} ป้าย="ประเภทภาษี"><select title={ป้ายภาษี(d?.vatType) ? เหตุ : 'ยังไม่รู้ประเภทภาษีของใบ (ท่อยังไม่ส่ง) — เว้นว่าง ไม่เดา'} className={`${ช่อง} w-full max-w-[315px] appearance-auto`}><option>{ป้ายภาษี(d?.vatType)}</option></select></แถว>
        </div>
        <div className="pt-[1px]">{/* 18 ธ.ค. shift.py: คอลัมน์ขวาของเราสูงกว่า ZORT 1 */}
          <หัว รูป="👤" บน>ผู้ติดต่อ</หัว>
          <แถว กว้างป้าย={172} ป้าย={<span className="relative top-[7px]">ประเภทผู้เสียภาษี</span>} สูง={54}>{/* c11 30 ธ.ค. ภาพ ZORT v1415/z68: วงกลม 245–257 (เรา 243) · ช่องชื่อผู้ติดต่อเริ่ม 288 (เรา 290) · ป้าย 251 (เรา 252) ⇒ แถวสูง 54 วงกลมลง 2 ป้ายขึ้น 1 · การ์ดบนจบ 758 เท่า ZORT */}
            <span className="flex flex-wrap gap-x-[17px] pt-[11px] text-[14px] leading-[23px] text-[#3e3e3e]" title="ติ๊ก ไม่ระบุ ไว้ก่อนแบบฟอร์ม ZORT — ท่อรายใบไม่ส่งประเภทผู้เสียภาษีของใบนี้ (ไม่รู้ค่าจริง · จอนี้ดูอย่างเดียว)">{/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z68: ZORT ติ๊ก ไม่ระบุ เป็นตัวแรก ⇒ ติ๊กตาม ("ไม่ระบุ" = ไม่บอกค่า ไม่ใช่เดาบุคคล/นิติ) · เหตุใน title */}
              {['ไม่ระบุ', 'บุคคลธรรมดา', 'นิติบุคคล'].map((t, n) => <label key={t} className="inline-flex items-center gap-1 cursor-pointer"><input type="radio" name="ประเภทผู้เสียภาษี" defaultChecked={n === 0} className="w-[13px] h-[13px]" />{t}</label>)}
            </span>
          </แถว>
          <แถว กว้างป้าย={172} ป้าย="ชื่อผู้ติดต่อ"><span className="flex items-start">{/* ภาพ ZORT z68 (dep0650 28 ธ.ค.): ช่อง 182 · ปุ่มสองช่องติดกันเป็นกล่องเดียว x1211–1344 สูง 32 ลงจากขอบบน 4 · ไอคอนชิดล่าง */}<input defaultValue={s(d?.vendor)} placeholder="พิมพ์ ชื่อ,รหัส" title={เหตุ} className={`${ช่อง} w-[182px] relative z-[1]`} /><span aria-hidden title="เลือกผู้ติดต่อ — จอนี้ดูอย่างเดียว" className="-ml-[1px] mt-[4px] w-[134px] h-[32px] border border-[#cccccc] flex">{/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z68: ไอคอน ZORT สมุดรายชื่อมีกรอบ/เอกสารมีวงบวก #adb5bd y311–327 (เดิมคนเล็กจาง ต่ำ) */}{(['👤', '📄'] as const).map((k, n) => <span key={k} className={`flex-1 flex justify-center items-end -mb-[5px] ${n ? 'border-l border-[#cccccc]' : ''}`}>{n ? <ไอคอนเอกสารบวก /> : <ไอคอนสมุดติดต่อ />}</span>)}</span></span></แถว>
          {['รหัสผู้ติดต่อ', 'เบอร์โทรศัพท์ผู้ติดต่อ', 'เบอร์มือถือผู้ติดต่อ', 'เบอร์โทรสารผู้ติดต่อ', 'อีเมลผู้ติดต่อ'].map((t) => (
            <แถว key={t} ป้าย={t} กว้างป้าย={172}><input defaultValue="" title="ท่อรายใบยังไม่ส่งช่องนี้" className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          ))}
          <แถว กว้างป้าย={172} ป้าย="ที่อยู่ผู้ติดต่อ" สูง={100}><textarea defaultValue="" title="ท่อรายใบยังไม่ส่งที่อยู่ผู้ติดต่อ" className="w-full max-w-[315px] h-[90px] border border-[#ced4da] rounded-[4px] bg-white px-3 py-2 text-[13px] cursor-not-allowed" /></แถว>
        </div>
      </div>
      <div className="mt-[30px] bg-white rounded-[6px] px-[20px] pt-[23px] pb-[20px]">{/* 19 ธ.ค. ภาพ ZORT: หัวสินค้าลง 5 */}{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดบน 163–760 · การ์ดสินค้า 790–1351 · การ์ดจัดส่ง 1381–1565 */}
        <div className="pl-[3px]"><หัว รูป="📦" ขวา={<span aria-disabled="true" title={เหตุ} className="h-[39px] px-4 inline-flex items-center border border-[#adb5bd] rounded-[4px] text-[14px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</span>}>สินค้า</หัว></div>
        <div className="overflow-x-auto -mt-[5px]">{/* ขอบล่างหัวยุบรวม ⇒ ค่าลบให้ตารางอยู่ที่เดิม */}
          <table className="w-full min-w-[1124px] text-[14px] text-[#3e3e3e]">
            <thead><tr className="bg-[#e9ecef] h-[36px] text-left [&>th]:font-semibold [&>th]:text-[16px]">{/* 31 ธ.ค. c14 (ส้ม e33316f5 ภาพ s2200/z68): หัวตาราง ZORT กว้างกว่าเรา 1.31 เท่า สูงตัว 10 vs 8 ⇒ 12→16px */}{/* c11 30 ธ.ค. ภาพ ZORT v2030/z68: จุดปิดหัวตาราง ZORT เล็กกว่าเรามาก (ห่าง 4.75 vs 8.75) ⇒ 15→12px · ช่องจำนวน/ราคา ZORT ห่าง 8.2 vs 7.8 ⇒ 15px (1.1→0.9) */}{/* DOM ZORT 6 ธ.ค.: คอลัมน์ 24/78/177/253/111/131/142/163/45 (เหมือนแก้ไขใบเสนอราคา) */}
              <th className="w-[24px] pl-[6px] text-center !text-[11px] text-[#868e96] !font-normal"><span className="relative top-[2px]">#</span></th>{/* 1 ม.ค. c19 แถว 68 (c13 วัด z68): # หัว/แถว ของเราซ้ายกว่า ZORT 3 · หัวสูงกว่า 2 · เลขแถวต่ำกว่า 3 */}<th className="w-[79px]" aria-hidden /><th className="w-[180px] px-1">รหัส</th><th className="w-[258px] px-1">ชื่อสินค้า <span className="text-[#ff7f7f]">*</span></th>
              <th className="w-[130px] px-1 text-right"><span className="relative -top-[3px]">จำนวน <span className="text-[#ff7f7f]">*</span></span></th><th className="w-[135px] px-1 text-right"><span className="relative -top-[3px]">มูลค่าต่อหน่วย <span className="text-[#ff7f7f]">*</span></span></th>
              <th className="w-[147px] px-1 text-right">ส่วนลดต่อหน่วย</th><th className="w-[127px] px-1 text-right">รวม</th>{/* 1 ม.ค. c19 แถว 68 (ส้ม 32436a89 ภาพ s0745/z68 เทียบ r90/D68): กล่อง รหัส/ชื่อ/จำนวน/มูลค่า/ส่วนลด ZORT เริ่มขวากว่า 2/6/16/16/23 กว้างกว่า 4/10/0/7/8 ⇒ คอลัมน์ 79/180/258/130/135/147 · รวมแคบลง 31 (ขอบขวาเท่าเดิม) */}<th className="w-[45px]" aria-hidden />
            </tr></thead>
            <tbody>
              {บรรทัด.map((l, i) => (
                <Fragment key={i}>
                <tr className="align-middle h-[49px] [&>td]:pt-[7px]">{/* 19 ธ.ค. ภาพ ZORT: แถวสินค้าต่ำกว่าเรา 3 · c11 30 ธ.ค. ภาพ ZORT v1415/z68 (เทียบจากขอบการ์ด): ปุ่มเลือกสินค้า 39 (เรา 40) · ▲▼ ต่ำกว่า ZORT 1 ⇒ แถวสูง 49 ช่องกรอกที่เดิม · # / เลือก / รวม / หน่วย ลงตาม ZORT */}
                  <td rowSpan={2} className="pl-[6px] text-center text-[11px] text-[#868e96] !align-middle !pt-[6px]">{i + 1}</td>
                  <td rowSpan={2} className="pl-[17px] !align-middle !pt-[5px]"><span aria-disabled="true" className="h-[28px] px-2 inline-flex items-center border border-[#adb5bd] rounded-[3px] text-[13px] font-medium cursor-not-allowed" title={เหตุ}>เลือก</span></td>
                  <td className="px-1"><input defaultValue={l.sku ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1"><input defaultValue={l.name ?? ''} title={l.name ?? ''} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1"><input defaultValue={typeof l.qty === 'number' ? l.qty.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : '—'} title={เหตุ} className={`${ช่อง} w-full text-right !rounded-r-none font-medium !text-[15px]`} /></td>
                  <td className="px-1"><input defaultValue={เงิน(l.price)} title={เหตุ} className={`${ช่อง} w-full text-right font-medium !text-[15px]`} /></td>
                  {/* ส่วนลดรายบรรทัด: กฎเดียวกับหน้ารายละเอียด (แถว 67) — sku ตรงแถวเดียวเท่านั้น · ซ้ำ/ไม่เจอ/ไม่ส่ง = ว่าง ไม่เดา */}
                  {(() => {
                    const คู่ = l.sku && Array.isArray(d?.lineDiscounts) ? d!.lineDiscounts!.filter((x) => x.sku === l.sku) : []
                    const ส = คู่.length === 1 ? คู่[0] : null
                    // 1 ม.ค. c14 ส้ม a13df9da: ZORT ส่ง discount ว่าง + discountAmount 0 = บรรทัดนี้ไม่มีส่วนลด ⇒ ช่องว่างโชว์ placeholder แบบ ZORT (เดิมเติม "0.00")
                    const ไม่มีส่วนลด = !!ส && !(ส.discount && ส.discount.trim()) && ส.discountAmount === 0
                    const ค่า = ส && !ไม่มีส่วนลด ? (ส.discount && ส.discount.trim() ? ส.discount.trim() : typeof ส.discountAmount === 'number' ? เงิน(ส.discountAmount) : '') : ''
                    return <td className="px-1"><input defaultValue={ค่า} placeholder="จำนวนเงิน หรือ %" title={ค่า ? `ส่วนลดบรรทัดนี้จาก ZORT · ${เหตุ}` : ไม่มีส่วนลด ? `บรรทัดนี้ไม่มีส่วนลด (ZORT ส่งส่วนลด 0) · ${เหตุ}` : 'ยังไม่รู้ส่วนลดของบรรทัดนี้ (ท่อไม่ส่ง หรือจับคู่บรรทัดกับ ZORT ไม่ได้) — ช่องว่างไม่ได้แปลว่าไม่มีส่วนลด'} className={`${ช่อง} w-full text-right`} /></td>
                  })()}
                  <td className="px-1 text-right pr-[8px] relative top-[2px]" title="จำนวน × มูลค่าต่อหน่วย (ยังไม่หักส่วนลดรายบรรทัด)">{typeof l.qty === 'number' && typeof l.price === 'number' ? เงิน(l.qty * l.price) : '—'}</td>
                  <td className="text-center pr-[14px] text-[#4165ed]" aria-hidden>✕</td>
                </tr>
                {/* ภาพ ZORT /Buy/Edit 22:53: หน่วยสินค้าใต้ช่องส่วนลด (ชิดขวา) · ท่อ lines[].unit — ไม่รู้ = ขีด */}
                <tr className="h-[22px] align-top"><td colSpan={2} />{/* ภาพ ZORT z68 (dep0650 28 ธ.ค.): ปุ่ม ▲▼ ของช่องจำนวนอยู่ใต้ช่อง (34×38 สองปุ่ม ห่าง 4 ชิดขวา) · แถวสินค้าสูงขึ้น 18 · # กับ เลือก อยู่กลางสองแถว */}<td className="px-1"><span aria-hidden className="flex justify-end gap-[4px]">{['up', 'down'].map((k) => <span aria-disabled="true" key={k} title={เหตุ} className="relative -top-[2px] -mb-[1px] w-[35px] h-[39px] border border-[#ced4da] rounded-[4px] bg-white grid place-items-center cursor-not-allowed"><span className={`w-0 h-0 border-x-[5px] border-x-transparent ${k === 'up' ? 'border-b-[5px] border-b-[#212529]' : 'border-t-[5px] border-t-[#212529]'}`} /></span>)}</span></td><td /><td className="px-1 text-right text-[14px] leading-[16px] text-[#3e3e3e]">{typeof l.unit === 'string' && l.unit.trim() ? l.unit.trim() : <span className="text-gray-300" title="ท่อไม่ส่งหน่วยของบรรทัดนี้">—</span>}</td><td colSpan={2} /></tr>
                </Fragment>
              ))}
              {d && บรรทัด.length === 0 && <tr><td colSpan={9} className="py-6 text-center text-[#868e96]">{Array.isArray(d.lines) ? 'ใบนี้ไม่มีรายการสินค้า' : 'ท่อไม่ส่งรายการสินค้าของใบนี้ — ไม่ใช่ว่าไม่มีสินค้า'}</td></tr>}
            </tbody>
          </table>
        </div>
        <p aria-disabled="true" className="mt-[23px] pl-[8px] text-[16px] leading-[21px] text-[#868e96] cursor-not-allowed" title={เหตุ}>＋ เพิ่มสินค้า</p>
        {/* DOM ZORT /Buy/Edit 6 ธ.ค. ส่วนล่าง (ผังเดียวกับแก้ไขใบเสนอราคา): ช่องทางจัดส่ง select 403×34 · ส่วนลด/ค่าส่ง ห่าง 60 ช่อง 259 · ก่อนภาษี/ภาษี ห่าง 34 · แถบสุทธิ */}
        <div className="mt-[33px] border-t border-[#e9ecef] pt-[20px] grid xl:grid-cols-[578px_1fr] gap-y-4 text-[16px] text-[#3e3e3e]">
          <div>
            <div className="flex items-start h-[60px]"><span className="w-[144px] shrink-0 font-medium leading-[23px]">ช่องทางจัดส่ง</span><select aria-label="ช่องทางจัดส่ง" defaultValue="" title="ZORT ไม่ส่งช่องทางจัดส่งในคำตอบรายใบ (เอกสาร V4 GetPurchaseOrderDetail ไม่มีช่องนี้) — ตัวเลือกว่างแบบ ZORT ไม่ใช่ค่าของใบ" className={`${ช่อง} !h-[34px] w-full max-w-[404px] appearance-none !border-[#cccccc] !pl-[14px] cursor-pointer`}><option value="">ไม่ระบุ</option></select><span aria-hidden className="relative -ml-[21px] mt-[15px] w-0 h-0 border-x-[4px] border-x-transparent border-t-[4px] border-t-[#333333] pointer-events-none" />{/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z68: ZORT select ขอบ #ccc ลูกศรสามเหลี่ยมทึบ #333 8×4 ห่างขอบขวา 12 (เดิมลูกศร native) */}{/* 31 ธ.ค. c14 แถว68 (ส้ม e33316f5 · s2200/z68): ZORT select ค่าตั้งต้น "ไม่ระบุ" = ตัวเลือกว่าง · เดิมกล่องว่าง */}</div>
            <div className="flex items-start"><span className="w-[144px] shrink-0 font-medium leading-[23px]">หมายเหตุ</span><textarea defaultValue={s(d?.note)} title={เหตุ} className="w-full max-w-[404px] h-[130px] border border-[#adb5bd] rounded-[4px] bg-white px-3 py-2 text-[13px] cursor-not-allowed" /></div>
          </div>
          <div className="mr-[12px]">{/* 19 ธ.ค. ภาพ ZORT: ช่องยอดรวม x886–1133 กว้าง 247 · แถบ 595–1148 */}
            <div className="flex items-start justify-end gap-[30px] h-[60px]"><span className="font-normal leading-[23px]">ส่วนลด</span><input defaultValue={s(d?.discount)} placeholder="จำนวนเงิน หรือ %" title={d?.discount == null ? 'ยังไม่รู้ส่วนลดของใบซื้อ (ท่อยังไม่ส่ง) — ช่องว่างไม่ได้แปลว่า 0' : เหตุ} className={`${ช่อง} w-[247px] text-right`} /></div>
            <div className="flex items-start justify-end gap-[30px] h-[68px]">
              <span className="text-right leading-[23px]"><b>ค่าส่ง</b> <span className="text-[14px] text-[#868e96]">(ที่ถูกเก็บจากผู้ติดต่อ)</span><br /><label className="inline-flex items-center gap-[3px] text-[14px] cursor-pointer relative top-[5px]">{/* c11 30 ธ.ค. ภาพ ZORT v1415/z68: ป้ายต่ำกว่าเรา 5 · กล่องติ๊ก 13 ต่ำกว่า 1 */}<input type="checkbox" className="w-[13px] h-[13px] relative -top-[4px]" />ภาษีมูลค่าเพิ่ม <span className="zort-note-inline text-[#868e96]" title="ท่อไม่ส่งว่าค่าส่งคิด VAT ไหม — ช่องไม่ติ๊กไม่ได้แปลว่าไม่มี">(ไม่รู้)</span></label></span>
              <input defaultValue={เงินหรือว่าง(d?.shippingAmount)} title={typeof d?.shippingAmount === 'number' ? เหตุ : 'ยังไม่รู้ค่าส่งของใบซื้อ (ท่อยังไม่ส่ง) — ช่องว่างไม่ใช่ 0'} className={`${ช่อง} w-[247px] text-right`} />
            </div>
            {([['มูลค่ารวมก่อนภาษี', d?.amountPretax], ['ภาษีมูลค่าเพิ่ม (7%)', d?.vatAmount]] as const).map(([t, ค่า]) => (
              <div key={t} className="flex justify-end gap-[30px] h-[34px] items-center"><span className="font-normal">{t}</span>{/* 6 ธ.ค. ภาพ ZORT: ป้ายสองแถวนี้ตัวปกติ */}<span className="w-[247px] text-right pr-0" title={typeof ค่า === 'number' ? 'ค่าจาก ZORT (amount_pretax / vatamount) ไม่คิดเอง' : 'ยังไม่รู้ค่านี้ (ท่อยังไม่ส่ง) — เว้นว่าง ไม่คิดเอง'}>{เงินหรือว่าง(ค่า)}</span></div>
            ))}
            <div className="mt-[13px] ml-auto -mr-[15px] max-w-[553px] h-[53px] bg-[#e9ecef] flex items-center justify-end gap-[30px] pr-[15px]">
              <span className="font-semibold text-[18px]">มูลค่ารวมสุทธิ</span><span className="w-[247px] text-right text-[24px] font-semibold">{เงิน(d?.amount)}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-[30px] bg-white rounded-[6px] pl-[34px] pr-[50px] pt-[22px] pb-[20px]">{/* 19 ธ.ค.: เนื้อขึ้น 3 ท้ายเท่าเดิม */}{/* 18 ธ.ค. shift.py: เนื้อการ์ดสูงกว่า ZORT 3 · ขวา 1 */}{/* 6 ธ.ค. ภาพ ZORT /Buy/Edit: การ์ดสูง 184 · ป้าย 'วันที่ส่งสินค้า' (เดิมเขียน 'วันที่จัดส่ง' ไม่ตรง ZORT) */}
        <div className="pl-[19px]"><หัว รูป="🚚">ข้อมูลการจัดส่งสินค้า</หัว></div>{/* ภาพ ZORT 8 ธ.ค. 04:27: หัวการ์ดนี้เริ่ม x284 ของเรา x265 */}
        <div className="pl-[16px] mt-0">{/* ภาพ ZORT 23:44: ป้ายการ์ดนี้อยู่ขวากว่าเรา 16 · ช่องตรงแล้ว */}
        <แถว ป้าย="วันที่ส่งสินค้า" กว้างป้าย={173} สูง={54} ป้ายบน={0}>{ช่องวันที่('', 'ท่อไม่ส่งวันที่จัดส่งของใบซื้อ')}</แถว>
        <แถว ป้าย="Tracking No." กว้างป้าย={173} สูง={40} ป้ายบน={0}><input defaultValue="" title="ท่อไม่ส่งเลขพัสดุของใบซื้อ" className={`${ช่อง} w-full max-w-[315px]`} /></แถว></div>
      </div>
      <div className="mt-[30px] mb-[13px] flex justify-between items-center">
        <Link href={กลับ} className="pl-[30px] text-[16px] leading-[21px] text-[#868e96] hover:underline">กลับ</Link>
        <button type="button" title={เหตุ} onClick={() => window.alert(`บันทึกจากจอนี้ยังทำไม่ได้\n${เหตุ}`)} className="w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px]">บันทึก</button>{/* 31 ธ.ค. c14 แถว68: ช่องเปิดใช้แบบ ZORT (พิมพ์ได้ในจอ) แต่ไม่บันทึก — กดแล้วบอกเหตุ ไม่ยิงคำขอ */}
      </div>
    </div>
  )
}

export default function EditPurchase() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
