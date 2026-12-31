'use client'
// รายการขาย → ใบเสนอราคา → แก้ไข — ผังจาก ZORT `/Quotation/Edit` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/qed.png)
// ผัง ZORT: ‹ กลับ · หัว "ใบเสนอราคา" · การ์ดสองคอลัมน์ [ข้อมูล: รายการ* · วันที่* · อ้างอิง · ช่องทางการขาย · ประเภทภาษี |
//   ลูกค้า: ประเภทผู้เสียภาษี (วิทยุ 3) · ชื่อลูกค้า · รหัสลูกค้า · เบอร์โทรศัพท์ · มือถือ · โทรสาร · อีเมล · ที่อยู่]
//   การ์ด "สินค้า" + ปุ่มเลือกสินค้า: # · [เลือก] · รหัส · ชื่อสินค้า* · จำนวน* · มูลค่าต่อหน่วย* · ส่วนลดต่อหน่วย · รวม · ✕ · + เพิ่มสินค้า
//   ล่าง: ช่องทางจัดส่ง · หมายเหตุ | ส่วนลด · ค่าส่ง (+ภาษีมูลค่าเพิ่ม) · มูลค่ารวมก่อนภาษี · ภาษีมูลค่าเพิ่ม (7%) · แถบเทา "มูลค่ารวมสุทธิ"
//   ท้าย: กลับ (ซ้าย) · บันทึก (ขวา)
// ค่า: /api/web/core?quotation= (ชุดเดียวกับหน้ารายละเอียด) — ช่องที่ท่อไม่ส่ง = ว่าง/“—” ไม่เดา
// 🔴 ใบเสนอราคาเป็นของ ZORT — แก้ต้องเขียนกลับ ZORT (EditQuotation ตอบ Invalid ID ทุกแบบ · ดูหัวไฟล์ /new) ⇒ ทุกช่องปิด + เตือนเห็นเสมอ
import ไอคอนZ from '@/components/zort/ZortIcon'
import { ลายในวง } from '@/components/zort/ZortCardTitle'
import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { วันที่ZORT } from '@/lib/zort-date'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const เหตุ = 'ใบเสนอราคาเป็นของ ZORT — แก้จากจอนี้ไม่ได้ (ต้องแก้ที่ ZORT) · จอนี้ไม่ส่งอะไรเข้า ZORT'
const ช่อง = 'h-[40px] border border-[#adb5bd] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] placeholder:text-[#adb5bd] cursor-not-allowed'
interface Line { sku?: string; name?: string; qty?: number; unit?: string; pricePerUnit?: number; total?: number }
interface Resp {
  number?: string; status?: string; date?: string; customer?: string
  customerPhone?: string | null; customerEmail?: string | null; customerAddress?: string | null
  amount?: number; vatAmount?: number; discountAmount?: number; shippingAmount?: number
  /** ท่อขึ้น 18 ธ.ค. (b28ac8c7): '' = ใบไม่ได้เลือกช่องทาง · ไม่มีคีย์ = ท่อเก่า (ไม่รู้) */
  saleschannel?: string | null; vattype?: number | null; vatpercent?: number | null
  lines?: Line[] | null; error?: string; skip?: string
  /** บรรทัดแบบจอ ZORT (CEO ใบ 1206-022706) — สินค้าชุดเป็นแถวเดียว · มีก่อน lines */
  displayLines?: { kind?: string; sku?: string; name?: string; qty?: number | null; pricePerUnit?: number | null; discountAmount?: number | null; total?: number | null; components?: Line[] | null }[] | null
}
/** ประเภทภาษีของ ZORT (vattype) — วัดจากใบจริง 18 ธ.ค.: 675744 vattype 3 ⇒ จอ ZORT "รวมภาษีมูลค่าเพิ่ม 7%" · 974090 vattype 1 vatAmount 0 */
function ป้ายภาษี(d?: Resp | null): string | null {
  const pct = typeof d?.vatpercent === 'number' ? d.vatpercent : null
  if (d?.vattype === 1) return 'ไม่มีภาษี'
  if (d?.vattype === 2 && pct != null) return `แยกภาษีมูลค่าเพิ่ม ${pct}%`
  if (d?.vattype === 3 && pct != null) return `รวมภาษีมูลค่าเพิ่ม ${pct}%`
  return null
}
const เงิน = (n?: number | null) => (typeof n === 'number' ? n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—')

/** DOM ZORT 6 ธ.ค.: ป้าย 16px x265/x843 · ช่อง x453/x1030 กว้าง 315 สูง 40 · แถวห่าง 60 */
function แถว({ ป้าย, ต้องมี, children, กว้างป้าย = 188, สูง = 60 }: { ป้าย: ReactNode; ต้องมี?: boolean; children: ReactNode; กว้างป้าย?: number; สูง?: number }) {
  return (
    <div className="flex items-start" style={{ minHeight: สูง }}>
      <span className="shrink-0 pr-2 pt-0 text-[16px] leading-[23px] font-medium text-[#3e3e3e]" style={{ width: กว้างป้าย }}>{ป้าย}{ต้องมี && <span className="text-[#ff7f7f] ml-[10px]">*</span>}</span>{/* ภาพ ZORT 23:36: ป้ายสูงกว่าเรา 5 · ดอกจันชมพูห่าง 10 */}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}
function หัว({ รูป, children, ขวา }: { รูป: string; children: string; ขวา?: ReactNode }) {
  return (
    <div className="flex items-center justify-between -mt-[7px] mb-[20px]">
      <p className="flex items-center gap-[10px] text-[20px] font-semibold text-[#3e3e3e]">
        <span aria-hidden className="w-[30px] h-[30px] rounded-full bg-[#e0e7fd] text-[#4165ed] text-[13px] flex items-center justify-center"><ลายในวง><ไอคอนZ k={รูป} size={15} color="#4165ed" /></ลายในวง></span>{children}{/* 9 ธ.ค.: เดิมพิมพ์อีโมจิดิบ (ขึ้นสีเข้มทึบ) ⇒ ไอคอนเส้นแบบ ZORT */}
      </p>{ขวา}
    </div>
  )
}

function เนื้อ() {
  const id = useSearchParams().get('id') ?? ''
  const [d, setD] = useState<Resp | null | undefined>(undefined)
  const [ผิด, setผิด] = useState('')
  useEffect(() => {
    if (!id) { setD(null); return }
    let dead = false
    fetch(`/api/web/core?quotation=${encodeURIComponent(id)}`).then((r) => r.json()).then((j: Resp) => {
      if (dead) return
      if (j?.error || j?.skip) { setผิด(String(j.error ?? j.skip)); setD(null); return }
      setD(j)
    }).catch((e) => { if (!dead) { setผิด(String(e instanceof Error ? e.message : e)); setD(null) } })
    return () => { dead = true }
  }, [id])
  const บรรทัด: { sku?: string; name?: string; qty?: number | null; pricePerUnit?: number | null; discountAmount?: number | null; total?: number | null; kind?: string }[] =
    Array.isArray(d?.displayLines) ? d!.displayLines! : Array.isArray(d?.lines) ? d!.lines! : []
  const ก่อนภาษี = typeof d?.amount === 'number' && typeof d?.vatAmount === 'number' ? d.amount - d.vatAmount : null
  const s = (v?: string | null) => (v == null ? '' : String(v))
  const กลับ = id ? `/core/quotations/detail?id=${encodeURIComponent(id)}` : '/core/quotations'
  return (
    <div className="pt-[22px] pl-[24px] pr-[39px] pb-10" title={เหตุ}>{/* ภาพ ZORT 19 ธ.ค. 15:1x (อ่านอย่างเดียว): การ์ดจบขวา x1395 (ของเรา 1404) ⇒ เว้นขวา 39 */}
      <Link href={กลับ} className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[1px]">ใบเสนอราคา</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (คลาสคำเตือนอนุมัติล่วงหน้า CEO · 6 ธ.ค.)" className="text-[12px] text-amber-800">⚠️ {เหตุ} · <span className="text-gray-600">“—”/ว่าง = ท่อยังไม่ส่งค่านั้น (ไม่ใช่ว่าไม่มี)</span></p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านใบเสนอราคาไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      {d === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบใบเสนอราคา “{id || '—'}”</p>}
      <div className="mt-[28px] bg-white rounded-[6px] pl-[50px] pr-[30px] pt-[27px] pb-[10px] grid xl:grid-cols-[578px_1fr] gap-y-6">{/* ภาพ ZORT 22:5x: ป้ายซ้ายเริ่ม x281 (ของเรา 266) ⇒ เยื้อง 50 · คอลัมน์ขวาคงที่ */}
        <div>
          <หัว รูป="📄">ข้อมูล</หัว>
          <แถว กว้างป้าย={173} ป้าย="รายการ" ต้องมี><input disabled readOnly value={s(d?.number)} title={เหตุ} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          <แถว กว้างป้าย={173} ป้าย="วันที่" ต้องมี สูง={54}>
            <span className="inline-flex">
              <input disabled readOnly value={วันที่ZORT(d?.date)} title={เหตุ} className={`${ช่อง} w-[236px] !h-[34px] !rounded-r-none !bg-[#eeeeee] !border-[#cccccc]`} />
              <span className="w-[39px] h-[34px] border border-l-0 border-[#cccccc] flex items-center justify-center text-[#868e96]" aria-hidden>✖</span>
              <span className="w-[39px] h-[34px] border border-l-0 border-[#cccccc] rounded-r-[4px] flex items-center justify-center text-[#868e96]" aria-hidden>▦</span>
            </span>
          </แถว>
          <แถว กว้างป้าย={173} ป้าย="อ้างอิง"><input disabled readOnly value="" title="ท่อไม่ส่งเลขอ้างอิงของใบ" className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          {/* ภาพ ZORT: ช่องทางการขายเป็นกล่องเลือกแบบ ZORT สูง 34 ลูกศรสามเหลี่ยม */}
          <แถว กว้างป้าย={173} ป้าย="ช่องทางการขาย">{typeof d?.saleschannel === 'string'
            ? <span role="textbox" aria-readonly="true" aria-label="ช่องทางการขาย" title="ดูอย่างเดียว — แก้ที่ ZORT" className={`${ช่อง} w-full max-w-[315px] !h-[34px] !border-[#cccccc] flex items-center justify-between ${d.saleschannel ? 'text-[#3e3e3e]' : 'text-[#adb5bd]'}`}>{d.saleschannel || 'กรุณาเลือก'}<span aria-hidden className="text-[9px] text-[#868e96]">▼</span></span>
            : <select disabled title="ท่อไม่ส่งช่องทางการขายของใบ" className={`${ช่อง} w-full max-w-[315px] appearance-auto`}><option>—</option></select>}</แถว>
          <แถว กว้างป้าย={173} ป้าย="ประเภทภาษี">{ป้ายภาษี(d)
            ? <select disabled title="ดูอย่างเดียว — แก้ที่ ZORT" className={`${ช่อง} w-full max-w-[315px] appearance-auto disabled:opacity-100 disabled:text-[#3e3e3e]`}><option>{ป้ายภาษี(d)}</option></select>
            : <select disabled title="ท่อไม่ส่งประเภทภาษีของใบ" className={`${ช่อง} w-full max-w-[315px] appearance-auto`}><option>{typeof d?.vatAmount === 'number' ? (d.vatAmount > 0 ? 'มีภาษีมูลค่าเพิ่ม (ไม่รู้ว่ารวมหรือแยก)' : '—' /* audit-c6: ภาษี 0 แต่ไม่รู้ประเภท ⇒ ไม่เดาว่า ไม่มีภาษี */) : '—'}</option></select>}</แถว>
        </div>
        <div>
          <หัว รูป="👤">ลูกค้า</หัว>
          <แถว กว้างป้าย={172} ป้าย={<span className="relative top-[8px]">ประเภทผู้เสียภาษี</span>} สูง={56}>{/* ภาพ ZORT 19 ธ.ค.: ป้ายแถววิทยุอยู่บรรทัดเดียวกับวิทยุ (ลง 8) */}
            <span className="flex flex-wrap gap-x-[17px] pt-[9px] text-[15px] leading-[23px] text-[#3e3e3e]" title="ZORT API ไม่มีช่องประเภทผู้เสียภาษีของใบ (ดู fields ของท่อ 31 ธ.ค.) — ไม่เลือกให้ (ไม่เดา) · จอนี้ดูอย่างเดียว">
              {/* 31 ธ.ค. c10 s2340/z99: วิทยุสีปกติแบบ ZORT (เดิม disabled เทา) · ยังไม่ติ๊กเพราะไม่มีข้อมูล ห้ามเดา */}
              {/* 1 ม.ค. ส้มอนุมัติ (7ceef547): ท่อไม่มีช่องประเภทผู้เสียภาษี ⇒ ติ๊ก "ไม่ระบุ" (= ไม่ได้ระบุจริง ไม่ใช่เดาประเภท) · ห้ามติ๊กบุคคลธรรมดา/นิติบุคคลเอง */}
              {['ไม่ระบุ', 'บุคคลธรรมดา', 'นิติบุคคล'].map((t) => <label key={t} className="inline-flex items-center gap-1"><input type="radio" readOnly checked={t === 'ไม่ระบุ'} tabIndex={-1} onClick={(e) => e.preventDefault()} className="w-[13px] h-[13px]" />{t}</label>)}
              <span className="text-[#868e96] text-[11px] cursor-help self-center" title="ติ๊ก ไม่ระบุ เพราะท่อ (ZORT API) ไม่ส่งประเภทผู้เสียภาษีของใบ — ไม่ได้แปลว่าลูกค้าเป็นประเภทใด">ⓘ</span>
            </span>
          </แถว>
          <แถว กว้างป้าย={172} ป้าย="ชื่อลูกค้า" สูง={61}><span className="flex items-start">{/* 1 ม.ค. c10 ภาพ s0100/z99: ช่อง 248 แล้วกล่องปุ่มติดกัน 67×32 ต่ำกว่าช่อง 4 ขอบ #ccc ไอคอนสมุดรายชื่อชิดล่าง (แบบแถว 26) · ปุ่มสีปกติ กดแล้วบอกเหตุ */}<input disabled readOnly value={s(d?.customer)} title={เหตุ} className={`${ช่อง} w-[248px]`} /><button type="button" onClick={() => alert('ค้นจากรายชื่อผู้ติดต่อ — จอนี้ดูอย่างเดียว แก้ที่ ZORT')} title="ค้นจากรายชื่อผู้ติดต่อ — จอนี้ดูอย่างเดียว แก้ที่ ZORT" aria-label="ค้นจากรายชื่อผู้ติดต่อ" className="w-[67px] h-[32px] mt-[4px] shrink-0 inline-flex justify-center pt-[18px] border border-[#cccccc] bg-white text-[#868e96] overflow-visible"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden><rect x="2.5" y="1.5" width="11" height="13" rx="1.5" /><circle cx="8" cy="6.5" r="2" /><path d="M4.8 11.5c.6-1.5 1.8-2.2 3.2-2.2s2.6.7 3.2 2.2" /></svg></button></span></แถว>
          <แถว กว้างป้าย={172} ป้าย="รหัสลูกค้า"><input disabled readOnly value="" title="ท่อไม่ส่งรหัสลูกค้าของใบ" className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          <แถว กว้างป้าย={172} ป้าย="เบอร์โทรศัพท์ลูกค้า"><input disabled readOnly value={s(d?.customerPhone)} title={เหตุ} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          <แถว กว้างป้าย={172} ป้าย="เบอร์มือถือลูกค้า"><input disabled readOnly value="" title="ท่อไม่ส่งเบอร์มือถือแยก" className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          <แถว กว้างป้าย={172} ป้าย="เบอร์โทรสารลูกค้า"><input disabled readOnly value="" title="ท่อไม่ส่งเบอร์โทรสาร" className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          <แถว กว้างป้าย={172} ป้าย="อีเมลลูกค้า"><input disabled readOnly value={s(d?.customerEmail)} title={เหตุ} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          <แถว กว้างป้าย={172} ป้าย="ที่อยู่ลูกค้า" สูง={36}><span title={เหตุ} className="block max-w-[315px] text-[16px] leading-[23px] text-[#3e3e3e] whitespace-pre-line break-words cursor-not-allowed">{s(d?.customerAddress) || "—"}</span></แถว>{/* ภาพ ZORT dep0700/z99 (หน้าแก้ ?rd=1): ที่อยู่ลูกค้าเป็นข้อความธรรมดา ไม่ใช่กล่องพิมพ์ */}
        </div>
      </div>
      <div className="mt-[30px] bg-white rounded-[6px] px-[20px] pt-[27px] pb-[17px]">{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดบน 163–760 · ห่าง 30 · การ์ดสินค้า 790–1312 */}
        <div className="pl-[3px]"><หัว รูป="📦" ขวา={<span aria-disabled="true" title={เหตุ} className="h-[40px] px-4 inline-flex items-center border border-[#adb5bd] rounded-[4px] text-[15px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</span>}>สินค้า</หัว></div>
        <div className="overflow-x-auto -mt-[5px]">{/* ขอบล่างหัว 20 ยุบรวมกับ mt (margin collapse) ⇒ ใช้ค่าลบ: ห่างจริง 12 · ภาพ ZORT 19 ธ.ค. */}
          <table className="w-full min-w-[1124px] text-[14px] text-[#3e3e3e]">
            <thead><tr className="bg-[#e9ecef] h-[36px] text-left [&>th]:font-semibold [&>th]:text-[15px]">{/* 1 ม.ค. c10 ภาพ s0100/z99: ช่องรหัส x357–528 ชื่อ 537–786 จำนวน 795–916 มูลค่า 925–1051 ส่วนลด 1060–1198 ⇒ คอลัมน์ 24/79/180/258/130/135/147/127/45 (รวมเท่าเดิม 1125) */}
              <th className="w-[24px] text-center !text-[11px] text-[#868e96] !font-normal">#</th><th className="w-[79px]" aria-hidden /><th className="w-[180px] px-1">รหัส</th><th className="w-[258px] px-1">ชื่อสินค้า <span className="text-[#ff7f7f]">*</span></th>
              <th className="w-[130px] px-1 text-right">จำนวน <span className="text-[#ff7f7f]">*</span></th><th className="w-[135px] px-1 text-right">มูลค่าต่อหน่วย <span className="text-[#ff7f7f]">*</span></th>
              <th className="w-[147px] px-1 text-right">ส่วนลดต่อหน่วย</th><th className="w-[127px] px-1 text-right">รวม</th><th className="w-[45px]" aria-hidden />
            </tr></thead>
            <tbody>
              {บรรทัด.map((l, i) => (
                <tr key={i} className="align-top [&>td]:pt-[8px] [&>td]:pb-[9px]">{/* ภาพ ZORT dep0700/z99: ช่องจำนวน y845–884 + ปุ่มขึ้นลงใต้ช่อง y884–923 ⇒ ช่องทั้งแถวชิดบน */}
                  <td className="!align-middle text-center text-[11px] text-[#868e96]">{i + 1}</td>
                  <td className="!align-middle pl-[17px]"><span className="h-[28px] px-2 inline-flex items-center border border-[#adb5bd] rounded-[3px] text-[12px] cursor-not-allowed" aria-disabled="true" title={เหตุ}>เลือก</span></td>
                  <td className="px-1"><input disabled readOnly value={l.sku ?? ''} title={เหตุ} className={`${ช่อง} w-full !bg-white !text-[#868e96] !border-[#dee2e6] !text-[14px]`} /></td>
                  <td className="px-1"><input disabled readOnly value={l.name ?? ''} title={l.name ?? ''} className={`${ช่อง} w-full !bg-white !text-[#868e96] !border-[#dee2e6] !text-[14px]`} /></td>
                  <td className="px-1"><input disabled readOnly value={typeof l.qty === 'number' ? l.qty.toFixed(2) : '—'} title={เหตุ} className={`${ช่อง} w-full text-right`} />
                    <span aria-hidden className="flex gap-[4px] leading-none text-[#333]">{/* ปุ่มขึ้นลงของ ZORT อยู่ใต้ช่อง 35×39 · 34×39 ขอบ #ccc · จอนี้ดูอย่างเดียว ⇒ ไม่มีการทำงาน */}
                      <span className="w-[35px] h-[39px] border border-[#cccccc] rounded-[4px] grid place-items-center cursor-not-allowed"><svg width="8" height="5" viewBox="0 0 8 5" fill="currentColor" className="translate-y-[1px]"><path d="M0 5L4 0L8 5Z" /></svg></span>{/* 1 ม.ค. c10 s0100: ZORT สามเหลี่ยมทึบกว้าง 6–7 สูง 5 · กล่องที่สอง 35 (x834–868) (เดิมตัวอักษร 8px เล็กกว่า) */}
                      <span className="w-[35px] h-[39px] border border-[#cccccc] rounded-[4px] grid place-items-center cursor-not-allowed"><svg width="8" height="5" viewBox="0 0 8 5" fill="currentColor" className="translate-y-[1px]"><path d="M0 0L8 0L4 5Z" /></svg></span>
                    </span></td>
                  <td className="px-1"><input disabled readOnly value={เงิน(l.pricePerUnit)} title={l.kind === 'bundle' ? 'ราคาต่อชุด = รวมชิ้นส่วน ÷ จำนวนชุด (ZORT ไม่ส่งราคาชุด · อาจต่าง 0.01)' : เหตุ} className={`${ช่อง} w-full text-right`} /></td>
                  <td className="px-1"><input disabled readOnly value={l.discountAmount == null ? '—' : l.discountAmount === 0 ? '' : เงิน(l.discountAmount)} title={l.discountAmount == null ? 'ท่อไม่ส่งส่วนลด — ไม่ใช่ 0' : l.discountAmount === 0 ? 'ไม่มีส่วนลด (0)' : เหตุ} /* ตรวจ 02:44 P2: 0 = '-' · null = '—' แบบหน้ารายละเอียด */ className={`${ช่อง} w-full text-right`} /></td>
                  <td className="px-1 text-right pr-[2px] leading-[40px]">{เงิน(l.total)}</td>{/* 1 ม.ค. c10 s0100: ZORT รวม/✕ อยู่กลางช่อง y845–884 (เดิมชิดบน สูงกว่า ~10) */}
                  <td className="text-center pr-[14px] leading-[40px] text-[#4165ed] cursor-not-allowed" title={เหตุ} aria-hidden>✕</td>{/* audit-c6: ✕ ไม่ได้ลบจริง — บอกเหตุ */}
                </tr>
              ))}
              {d && บรรทัด.length === 0 && <tr><td colSpan={9} className="py-6 text-center text-[#868e96]">{Array.isArray(d.displayLines) || Array.isArray(d.lines) ? 'ใบนี้ไม่มีรายการสินค้า' : 'ท่อไม่ส่งรายการสินค้าของใบนี้ — ไม่ใช่ว่าไม่มีสินค้า'}</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-[17px] pl-[9px] text-[15px] leading-[20px] text-[#868e96] cursor-not-allowed" aria-disabled="true" title={เหตุ}>＋ เพิ่มสินค้า</p>{/* ภาพ ZORT 22:47: ห่างแถวสินค้าอีก 16 */}
        {/* DOM ZORT 6 ธ.ค. ส่วนล่าง: ช่องทางจัดส่ง x235 (select x394 กว้าง 403 สูง 34) · หมายเหตุ y+60 ·
            ขวา: ส่วนลด/ค่าส่ง ห่าง 60 (ช่อง x1116 กว้าง 259 สูง 40) · ก่อนภาษี/ภาษี ห่าง 34 · แถบ มูลค่ารวมสุทธิ */}
        <div className="mt-[34px] border-t border-[#e9ecef] pt-[20px] grid xl:grid-cols-[578px_1fr] gap-y-4 text-[16px] text-[#3e3e3e]">
          <div>
            <div className="flex items-start h-[60px]"><span className="w-[144px] shrink-0 font-medium leading-[23px]">ช่องทางจัดส่ง</span><span role="textbox" aria-readonly="true" aria-label="ช่องทางจัดส่ง" title={d?.saleschannel === '' ? 'ใบนี้ไม่ได้เลือกช่องทางจัดส่ง (ท่อส่ง saleschannel ว่าง)' : typeof d?.saleschannel === 'string' ? เหตุ : 'ท่อไม่ส่งช่องทางจัดส่งของใบ'} className={`${ช่อง} !h-[34px] w-full max-w-[403px] flex items-center justify-between`}>{/* 31 ธ.ค. c10 s2340/z99 */}{d?.saleschannel === '' ? 'ไม่ระบุ' : typeof d?.saleschannel === 'string' ? d.saleschannel : '—'}<span aria-hidden className="text-[9px] text-[#3e3e3e]">▼</span></span></div>
            <div className="flex items-start"><span className="w-[144px] shrink-0 font-medium leading-[23px]">หมายเหตุ</span><textarea disabled readOnly value="" title="ท่อไม่ส่งหมายเหตุของใบ" className="w-full max-w-[403px] h-[130px] border border-[#adb5bd] rounded-[4px] bg-white px-3 py-2 text-[13px] cursor-not-allowed" /></div>
          </div>
          <div>
            <div className="flex items-start justify-end gap-[30px] h-[60px]"><span className="font-semibold leading-[23px]">ส่วนลด</span><input disabled readOnly value={เงิน(d?.discountAmount)} title={เหตุ} className={`${ช่อง} w-[259px] text-right`} /></div>
            <div className="flex items-start justify-end gap-[30px] h-[48px]">
              <span className="text-right leading-[23px]"><b>ค่าส่ง</b> <span className="text-[14px] text-[#868e96]">(ที่เรียกเก็บจากลูกค้า)</span><br /><label className="inline-flex items-center gap-1 text-[14px]"><input type="checkbox" readOnly checked={false} tabIndex={-1} onClick={(e) => e.preventDefault()} className="w-[12px] h-[12px]" />ภาษีมูลค่าเพิ่ม <span className="text-[#868e96] text-[11px] cursor-help" title="ไม่รู้ — ท่อไม่ส่งว่าค่าส่งคิด VAT ไหม · ช่องไม่ติ๊กไม่ได้แปลว่าไม่มี">ⓘ</span>{/* 31 ธ.ค. c10 s2340/z99: ส้มให้ย้าย (ไม่รู้) เข้า ⓘ */}</label></span>
              <input disabled readOnly value={เงิน(d?.shippingAmount)} title={เหตุ} className={`${ช่อง} w-[259px] text-right`} />
            </div>
            <div className="flex justify-end gap-[30px] h-[34px] items-center"><span>มูลค่ารวมก่อนภาษี</span><span className="w-[259px] text-right pr-0" title="คิดจาก มูลค่ารวมสุทธิ − ภาษี">{เงิน(ก่อนภาษี)}</span></div>
            <div className="flex justify-end gap-[30px] h-[34px] items-center"><span>ภาษีมูลค่าเพิ่ม{typeof d?.vatpercent === 'number' ? ` (${d.vatpercent}%)` : ''}</span>{/* audit-c6: เดิมเขียน 7% ตายตัว */}<span className="w-[259px] text-right pr-0">{เงิน(d?.vatAmount)}</span></div>
            <div className="mt-[13px] ml-auto -mr-[15px] max-w-[577px] h-[56px] bg-[#e9ecef] flex items-center justify-end gap-[30px] pr-[15px]">{/* ภาพ ZORT 19 ธ.ค.: แถบ x813–1390 ค่าชิดขวา x1375 */}
              <span className="font-bold text-[18px]">มูลค่ารวมสุทธิ</span><span className="w-[260px] text-right text-[21px] font-semibold">{เงิน(d?.amount)}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-[31px] mb-[13px] flex justify-between items-center">
        <Link href={กลับ} className="relative top-[1px] pl-[30px] text-[18px] leading-[21px] text-[#868e96] hover:underline">กลับ</Link>
        <button type="button" disabled title={เหตุ} className="w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
      </div>
    </div>
  )
}

export default function EditQuotation() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
