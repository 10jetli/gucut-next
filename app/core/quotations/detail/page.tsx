'use client'
// ใบเสนอราคารายใบ — เปิดจากเลขที่ใบในจอใบเสนอราคา (กวาดคลาส "ZORT กดได้เราไม่" 8 ก.ย. 2569)
// เส้น: ?quotation=<id ZORT ไม่ใช่เลขที่ใบ> — โครงจากซอร์สท่อจริง getQuotationDetail:
//   {live, number, 'เงินที่ ZORT เก็บไว้':{ช่องเงินทุกช่องที่มีค่า}, lines:[{'ทุกช่องในบรรทัด':{...}}]|null, fields}
// ⚠️ ท่อจงใจ**ไม่เลือกช่องเงินให้** (ส่งทุกช่องที่มีค่า) — จอก็แสดงตามนั้น ไม่ตีความแทน
//   (บทเรียนใบราคา ฿0: การตีความให้เรียบร้อยเคยปิดบังโครงสร้างจริงจนไล่ปัญหาไม่ได้)
// ⚠️ ห้าม log/ส่งต่อเนื้อหาใบ — มีชื่อ/เบอร์ลูกค้าจริง
import { DETAIL_BTN_OFF } from '@/components/zort/headBtn'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
import { docErrorView, isDocFail, type DocFail, type DocErrorView } from '@/lib/doc-error'
import { PageHead, TableWrap, TH, THR, TD, TDR, TD_NO, TH_NO, DL_CARD, DL_CARD_TITLE, DL_LABEL, DL_VALUE, thaiDate, RowMenu, toneOfStatus, PILL_ZORT_CLASS , ZORT_ICON_BG, ZORT_BLUE, แปลงเลข } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import NavPrevNext from '@/components/zort/NavPrevNext'
import ไอคอนZ from '@/components/zort/ZortIcon'
import { ลายในวง } from '@/components/zort/ZortCardTitle'
import ZortChatCard from '@/components/zort/ZortChatCard'
import PrintSheet, { PrintBlocked } from '@/components/zort/PrintSheet'
import { fmtMoney2 } from '@/lib/format'
import { QUOTATION_DETAIL_STATUS, zortWord } from '@/lib/zort-words'

interface Line {
  sku?: string; name?: string; qty?: number; unit?: string
  pricePerUnit?: number; total?: number
  'ทุกช่องในบรรทัด'?: Record<string, unknown>
}
interface DisplayLine { kind?: 'bundle' | 'item'; sku?: string; name?: string; qty?: number | null; unit?: string; pricePerUnit?: number | null; discountAmount?: number | null; total?: number | null; components?: Line[] | null }
interface Resp {
  live?: boolean; number?: string
  /* ── ช่องที่ท่อตั้งชื่อให้แล้ว (ท่อรุ่น 9 ก.ย. 2569 ขึ้นไป) ──
     ⚠️ ท่อรุ่นก่อนหน้าไม่มีช่องพวกนี้เลย และ **deploy สองฝั่งเหลื่อมกันเสมอ**
        ⇒ จอต้องอ่านได้ทั้งสองรุ่น · แยกรุ่นด้วย "มีคีย์ไหม" ไม่ใช่ "ค่าจริงไหม"
        เพราะ amount = 0 เป็นค่าที่ถูกต้องได้ (ใบราคา ฿0 มีจริง) */
  status?: string; date?: string; customer?: string
  /** ท่อรุ่น 7933ab3a (CTO 20 ต.ค. 2569) ส่งต่อช่องลูกค้า/ผู้สร้างของ ZORT — 🔑 ไม่มีคีย์ = ท่อรุ่นเก่ายังไม่ส่ง ·
   *  null หรือ '' = ZORT เองไม่มีค่า (ใบที่สร้างผ่าน API ว่างทุกช่อง) ⇒ แยกสองสถานะ ห้ามยุบ */
  createUserName?: string | null; customerPhone?: string | null; customerEmail?: string | null; customerAddress?: string | null
  amount?: number; vatAmount?: number; discountAmount?: number; shippingAmount?: number
  'เงินที่ ZORT เก็บไว้'?: Record<string, unknown>
  lines?: Line[] | null
  /** บรรทัดแบบจอ ZORT (CEO ใบ 1206-022706): สินค้าชุดรวมเป็นแถวเดียว · qty null = ไม่รู้ · pricePerUnit ชุด = รวม÷จำนวน (ปัด 2 ตำแหน่ง ไม่ใช่ค่าที่ ZORT เก็บ) · null/ไม่มีคีย์ = ใช้ lines */
  displayLines?: DisplayLine[] | null
  fields?: string[]; error?: string; skip?: string
}

const fmtVal = (v: unknown) =>
  typeof v === 'number' ? v.toLocaleString('th-TH') : String(v ?? '—')
const baht = (v?: number) =>
  typeof v === 'number' ? `฿${v.toLocaleString('th-TH', { maximumFractionDigits: 2 })}` : '—'

/* 1 ม.ค. c5 แถว98 (ส้ม · วัด3 ภาพ s2340/z98 ตัวปิด v7): ไอคอนการ์ดสถานะ/สินค้าของ ZORT เป็นกล่องลังมองตรง (ฝาคางหมู เส้นกลางฝา) ของเราเป็นลูกบาศก์
   ⇒ ลายเดียวกับ กล่องลัง ของ sales/detail (c4 แถว100) · ขนาดตามภาพ: การ์ดสถานะ กล่อง 23×24 เส้น ~2 · การ์ดสินค้า 14×14 */
const กล่องลังZ = (px: number, เส้น: number, color: string) => (
  <svg aria-hidden width={px} height={px} viewBox="4 4 16 16" fill="none" stroke={color} strokeWidth={เส้น} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 10.5h15v9h-15zM6 4.5h12l1.5 6h-15zM12 4.5v6" />{/* 1 ม.ค. t1 แถว98: ภาพ s2340 ฝากล่อง ZORT สูง 10 (y294-304) ตัว 13 · เดิมฝา 7 ⇒ ฝา 6 หน่วย */}
  </svg>
)

function Inner() {
  const sp = useSearchParams()
  const id = sp.get('id') ?? ''
  /* 1 ม.ค. c5 แถว98 (ส้ม · วัด3 ภาพ s2340/z98 เปิดลิงก์ตรง): ZORT ไม่มี "N จาก T ‹ ›" ⇒ ตัวเลื่อนขึ้นเฉพาะเมื่อกดมาจากจอรายการ (nav=1) แบบ c4 แถว100 */
  const มาจากรายการ = sp.get('nav') === '1'
  const [d, setD] = useState<Resp | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  /* 🔴 **สาเหตุที่ล้มเหลว แยกสามแบบ** (ท่อ gucut-web 01f7b9f · 15 ก.ย. 2569)
     เดิมทุกแบบขึ้นข้อความเดียวกัน ⇒ คนอ่านเดาเองว่า "ไม่มีใบนี้" ซึ่งผิดได้ทั้งสองทาง
     ⚠️ คำตอบที่ล้มเหลว **มาเป็น HTTP 200 + ok:false** ⇒ ดูแต่ res.ok ไม่พอ (ยิงเห็นเองแล้ว) */
  const [why, setWhy] = useState<DocErrorView | null>(null)

  const load = useCallback(async () => {
    if (!id) { setError('ไม่ได้ระบุใบ (ต้องเปิดจากจอใบเสนอราคา)'); setLoading(false); return }
    setLoading(true); setError(''); setWhy(null)
    try {
      const res = await fetch(`/api/web/core?quotation=${encodeURIComponent(id)}`)
      const j = (await res.json().catch(() => null)) as Resp | null
      if (j === null) throw new Error(`อ่านคำตอบไม่ออก (HTTP ${res.status})`)
      if (typeof j.skip === 'string') throw new Error(SKIP + j.skip)
      if (isDocFail(j, res.ok)) {
        const v = docErrorView(j as DocFail, res.status)
        setWhy(v)
        throw new Error(v.text)
      }
      setD(j)
    } catch (e) { setError(String(e instanceof Error ? e.message : e)) } finally { setLoading(false) }
  }, [id])
  useEffect(() => { load() }, [load])

  const money = d?.['เงินที่ ZORT เก็บไว้']
  /* 🛡️ ด่านกัน "ท่อส่งของผิดชั้น" — **เก็บไว้ถาวรโดยตั้งใจ ไม่ใช่ของชั่วคราว**
     เคยเกิดจริง 9 ก.ย. 2569: ท่อหยิบบรรทัดสินค้ามาเป็นหัวใบ ⇒ number = จำนวนสินค้า (3/2/1)
     และกล่องเงินเป็นราคาต่อหน่วยของบรรทัดแรก ซึ่ง**หน้าตาเหมือนยอดใบทุกประการ**
     ท่อแก้แล้ว (6ab53c6) และยืนยันด้วย scripts/check-detail-live.mjs — แต่ด่านนี้ราคาถูกมาก
     และเป็นอย่างเดียวที่จับได้ทันทีถ้าโครง ZORT เปลี่ยนอีก ⇒ ไม่ถอด
     เกณฑ์: ช่องที่มีได้เฉพาะในบรรทัดสินค้าโผล่ในรายชื่อช่องหัวใบ */
  const LINE_ONLY = ['sku', 'productid', 'pricepernumber', 'bundleitemid']
  const wrongLevel = (d?.fields ?? []).some((f) => LINE_ONLY.includes(String(f).toLowerCase()))
  /** ท่อรุ่นที่ตั้งชื่อช่องให้แล้วหรือยัง — ดูจาก **การมีคีย์** ไม่ใช่ค่า (amount = 0 ถูกต้องได้) */
  const named = !!d && 'amount' in d
  /* 🖨 ใบพิมพ์ (ซ่อนบนจอ) — บรรทัดแบบจอ ZORT ถ้ามี ไม่งั้นบรรทัดดิบ · ตัวเลขไม่รู้ = '—' */
  /* ท่อไม่ส่งบรรทัดเลย (null) = ไม่รู้ ⇒ ปิดปุ่มพิมพ์ ไม่พิมพ์ใบเปล่าที่อ่านว่า "ไม่มีสินค้า" */
  /* ตรวจ 01:01 P3: เลือกแหล่งบรรทัดเงื่อนไขเดียวกับตารางบนจอ (โหมด ZORT + displayLines เป็นอาร์เรย์ → displayLines ไม่งั้น lines) */
  const บรรทัดพิมพ์ = !d ? null : เหมือนZORT && Array.isArray(d.displayLines) ? d.displayLines : Array.isArray(d.lines) ? d.lines : null
  const แถวพิมพ์ = (บรรทัดพิมพ์ ?? []).map((l) => ({ // coerce-ok: null แล้วไม่ได้พิมพ์ (PrintSheet ไม่ถูกวาด + ปุ่มปิดพร้อมเหตุ)
    sku: l.sku ?? null, name: l.name ?? null, unit: l.unit ?? null,
    qty: typeof l.qty === 'number' ? l.qty.toLocaleString('th-TH') : '—',
    price: fmtMoney2(l.pricePerUnit ?? null), total: fmtMoney2(l.total ?? null),
  }))
  return (
    <>
    {!(d && !wrongLevel && บรรทัดพิมพ์ !== null) && <PrintBlocked เหตุ={loading ? 'กำลังอ่านใบ' : !d ? 'อ่านใบไม่สำเร็จ' : wrongLevel ? 'ข้อมูลใบจากท่อผิดชั้น' : 'ท่อไม่ส่งบรรทัดสินค้ามา (ไม่รู้ ≠ ไม่มีสินค้า)'} />}
    {d && !wrongLevel && บรรทัดพิมพ์ !== null && (
      <PrintSheet สถานะ={d.status ? zortWord(QUOTATION_DETAIL_STATUS, d.status).text || d.status : ''} ยกเลิก={String(d.status ?? '').trim().toLowerCase() === 'voided'} title="ใบเสนอราคา" number={d.number ?? ''} date={d.date ? thaiDate(d.date, 'เต็ม') : ''}
        party={[['ลูกค้า', d.customer ?? '']]} rows={แถวพิมพ์} money
        totals={named ? [['ส่วนลด', fmtMoney2(d.discountAmount ?? null)], ['ค่าส่ง', fmtMoney2(d.shippingAmount ?? null)], ['ภาษีมูลค่าเพิ่ม', fmtMoney2(d.vatAmount ?? null)], ['มูลค่ารวมสุทธิ', fmtMoney2(d.amount ?? null)]] : [['มูลค่ารวมสุทธิ', '—']]} />
    )}
    <div className={`p-4 md:p-6 print:hidden ${เหมือนZORT ? 'md:pr-[39px]' : 'max-w-[860px]'}`}>{/* 31 ธ.ค. c10 s2340/z98 (zmask-c2e): ZORT การ์ดจบ x1394 อีกรอบ (ภาพมีแถบเลื่อน 15) ของเราจบ 1409 ⇒ คืน pr-39 แบบ purchases/detail */}{/* 30 ธ.ค. ภาพ ZORT v2245/z98 (zmask-c1 VH1475): การ์ดจบ x1410 เท่าขอบขวา 24 เดิม · ภาพ dep0700 เก่าจบ 1394 (น่าจะติดแถบเลื่อน 15px) ⇒ เลิก pr-39 */}
      {/* 📐 โหมดเหมือน ZORT (วัด /Quotation/Details 19 ต.ค. 2569 · ใบ QT-202506001): ลิงก์กลับ Kanit 14 · จอกว้างเต็ม */}
      <p className={เหมือนZORT ? "font-['Kanit',sans-serif] text-[14px] mb-[1px]" : 'text-[12.5px] mb-2'}><Link href="/core/quotations" className="text-[#337ab7] hover:underline">‹ ใบเสนอราคา</Link></p>
      {/* ⚠️ ห้ามเอา number ขึ้นหัวเรื่องตอนท่อส่งผิดชั้น — มันคือจำนวนสินค้า ไม่ใช่เลขที่ใบ */}
      {/* หัวจอตาม ZORT: "รายละเอียดใบเสนอราคา" · เลขที่ใบอยู่ในช่อง "รายการ" (อ่านจอจริง 16 ต.ค. 2569) */}
      <PageHead title="รายละเอียดใบเสนอราคา"
        /* 📐 โหมดเหมือน ZORT: มุมขวาบน N จาก T ‹ › (ZORT /Quotation/Details ขึ้น 4 จาก 6 · 21 ต.ค. 2569) · ลำดับเดียวกับจอรายการ */
        actions={เหมือนZORT && id && มาจากรายการ ? (
          <NavPrevNext ลิสต์URL="/api/web/core?list=quotations&limit=200" คีย์="id" ปัจจุบัน={id}
            ลิงก์={(k) => `/core/quotations/detail?id=${encodeURIComponent(k)}`} />
        ) : undefined}
        summary={เหมือนZORT
          /* 📐 โหมดเหมือน ZORT: แนบไฟล์อยู่ใต้หัวจอ (ไม่ใช่ท้ายแถวปุ่ม) */
          /* 29 ธ.ค. วัด3 (ส้ม · ภาพ ZORT v2215/z98): ZORT ใต้หัวจอมีแค่ไอคอนไฟล์มีบวก + คำว่าแนบไฟล์ (ไม่มี ⓘ) · อีโมจิ 📎 ของตัวกลางไม่ขึ้น
             ⇒ วาดไอคอนเองแบบจอ /Buy/Details · ที่มาของข้อมูลย้ายเข้า title ของบรรทัดเดียวกัน · ยังกดไม่ได้เหมือนเดิม */
          ? <span aria-disabled="true" title="ยังทำไม่ได้ — แนบไฟล์เข้าใบใน ZORT = เขียนกลับ · ดึงสดจาก ZORT รายใบ · จอแสดงช่องตามที่ ZORT ส่งจริง ไม่ตีความแทน"
              className="inline-flex items-center gap-[4px] font-['Kanit',sans-serif] text-[12px] text-[#868e96] cursor-not-allowed mr-3">
              <svg aria-hidden width="10" height="13" viewBox="0 0 10 13" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
                <path d="M.5.5h6l3 3v9h-9z" /><path d="M6.5.5v3h3" /><path d="M5 6v4.5M2.75 8.25h4.5" />
              </svg>แนบไฟล์</span>
          : <span className="text-gray-400">ดึงสดจาก ZORT รายใบ · จอแสดงช่องตามที่ ZORT ส่งจริง ไม่ตีความแทน</span>}
        /* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — ZORT /Quotation/Details ไม่มี · แถบปุ่มแบบ ZORT อยู่ข้างล่าง */ />

      {/* 🧰 แถบปุ่มแบบ ZORT /Quotation/Details (อ่านปุ่ม+เมนูจาก HTML 16 ต.ค. 2569 · ไม่ได้กด)
          คำสั่ง ▾ (คัดลอก · เพิ่ม Tag · ซ่อน) · พิมพ์เอกสาร ▾ (พิมพ์เอกสาร · พิมพ์เอกสาร + จัดเก็บ) — ยังทำไม่ได้ทั้งหมด ⇒ สีเทาพร้อมเหตุ */}
      {d && !wrongLevel && (
        <div className={`flex flex-wrap items-center gap-2 mb-4 ${เหมือนZORT ? 'mt-[28px]' : ''}`} /* 📐 โหมดเหมือน ZORT: แถบปุ่มที่ y=194 เท่า ZORT (วัด DOM 19 ต.ค. 2569 · margin ยุบรวมกับ mb หัวจอ ⇒ ใส่ระยะเต็ม) */>
          <RowMenu label="คำสั่ง" items={([
            ['คัดลอก', 'ยังทำไม่ได้ — จอสร้างใบเสนอราคายังรับค่าจากใบเดิมไม่ได้ (สร้างใหม่ได้ที่ปุ่ม "สร้าง" ของจอรายการ)'],
            ['เพิ่ม Tag', 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT'],
            ['ซ่อน', 'ยังทำไม่ได้ — ซ่อนใบต้องเขียนกลับ ZORT'],
          ] as const).map(([label, disabled]) => ({ label, disabled }))} />
          <RowMenu label="🖨 พิมพ์เอกสาร" items={([
            /* 🖨 CEO ใบ 1208-004802: พิมพ์จากข้อมูลที่จอโหลดแล้ว (PrintSheet) · ท่อส่งของผิดชั้น/ยังไม่ได้ใบ = ปิดพร้อมเหตุ */
            ['พิมพ์เอกสาร', !d ? 'ยังอ่านใบไม่สำเร็จ — พิมพ์ไม่ได้' : wrongLevel ? 'ข้อมูลใบจากท่อผิดชั้น — พิมพ์ไม่ได้จนกว่าจะอ่านใหม่' : บรรทัดพิมพ์ === null ? 'ท่อไม่ส่งบรรทัดสินค้ามา — พิมพ์ไม่ได้ (ไม่รู้ ≠ ไม่มีสินค้า)' : null, () => window.print()],
            ['พิมพ์เอกสาร + จัดเก็บ', 'ยังทำไม่ได้ — จัดเก็บไฟล์ไว้ในระบบไฟล์ของ ZORT = เขียนกลับ', undefined],
          ] as const).map(([label, disabled, onClick]) => ({ label, disabled: disabled ?? undefined, onClick }))} />
          {/* 31 ธ.ค. c10 s2340/z98: ปุ่ม ZORT สีปกติ ⇒ สีปกติ กดแล้วบอกเหตุ ไม่ยิง POST (ไม่แก้ DETAIL_BTN_OFF ที่ใช้ร่วม) */}<button type="button" title="ยังดูกิจกรรมจากระบบเราไม่ได้ — ประวัติการแก้ใบเก็บอยู่ที่ ZORT (/User/activitylog) ระบบเราไม่ได้เก็บ" onClick={() => window.alert('ยังดูกิจกรรมจากระบบเราไม่ได้ — ประวัติการแก้ใบเก็บอยู่ที่ ZORT (/User/activitylog) ระบบเราไม่ได้เก็บ')}
            className={เหมือนZORT ? "inline-block font-['Kanit',sans-serif] text-[14px] leading-[21px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded px-3 py-2" : DETAIL_BTN_OFF}>ดูกิจกรรมของรายการ</button>
          {!เหมือนZORT && <span aria-disabled="true" title="ยังทำไม่ได้ — แนบไฟล์เข้าใบใน ZORT = เขียนกลับ"
            className="text-[12.5px] text-gray-300 cursor-not-allowed">📎 แนบไฟล์</span>}
        </div>
      )}

      {/* 🔴 กล่องนี้ต้องบอก **สามอย่างที่ต่างกัน** ไม่ใช่ประโยคเดียวคลุมทุกกรณี
             · เลขผิดรูป ⇒ ยังไม่ได้ถาม ZORT เลย  · ติดต่อ ZORT ไม่ได้ ⇒ ยังไม่รู้ว่ามีใบไหม
             · ZORT ตอบแต่ไม่ส่งใบ ⇒ อาจเลขผิดหรือไม่มีใบ — **ห้ามฟันว่า "ไม่มีใบนี้"** */}
      {error && why && (
        <ErrorBox title={why.title}>
          {why.text}
          <br /><span className="text-[12.5px] text-gray-700">⇒ {why.next}</span>
          {why.raw && why.raw !== why.text && (
            <><br /><span className="text-[11.5px] text-gray-500">ข้อความจากระบบ: {why.raw}</span></>
          )}
        </ErrorBox>
      )}
      {error && !why && <ErrorBox title={isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้' : 'ดึงใบเสนอราคาไม่ได้'}>{error}</ErrorBox>}
      {loading && <LoadingState />}

      {!loading && !error && d && wrongLevel && (
        <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2.5 mb-4 text-[12.5px] text-red-800">
          <b>ท่อส่งข้อมูลผิดชั้น — ตัวเลขในใบนี้เชื่อไม่ได้</b>
          <p className="mt-1 text-[11.5px] text-red-700">
            สิ่งที่ได้กลับมาเป็น<b>บรรทัดสินค้าบรรทัดเดียว</b> ไม่ใช่หัวใบ (เห็นจากช่อง sku · productid ·
            pricepernumber ที่ติดมากับหัวใบ) ⇒ เลขที่ใบด้านบนคือ<b>จำนวนสินค้าในบรรทัด</b> ไม่ใช่เลขที่ใบ
            และช่องเงินคือราคาต่อหน่วย ไม่ใช่ยอดของใบ · แจ้งฝั่งท่อทันที แล้วดูใบจริงที่ ZORT ไปก่อน
          </p>
        </div>
      )}

      {/* 🔴 ตอบ 200 แต่ไม่มีแม้แต่เลขที่ใบ = **ท่อตอบไม่ครบ ไม่ใช่ใบว่าง**
          เจอด้วยท่อปลอมโหมด partialgood (9 ก.ย. 2569): ทุกช่องขึ้นขีดสวยงาม
          อ่านแล้วเหมือนใบที่ไม่มีข้อมูล ทั้งที่ความจริงคือยังไม่ได้อะไรมาเลย */}
      {!loading && !error && d && !wrongLevel && !d.number && (
        <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2.5 mb-4 text-[12.5px] text-red-800">
          <b>ท่อตอบมาไม่ครบ — ไม่มีแม้แต่เลขที่ใบ</b>
          <p className="mt-1 text-[11.5px] text-red-700">
            ช่องที่ขึ้นขีดข้างล่างคือ &ldquo;ยังไม่ได้ข้อมูล&rdquo; ไม่ใช่ &ldquo;ใบนี้ไม่มีข้อมูล&rdquo; ·
            โหลดหน้านี้ใหม่อีกครั้ง ถ้ายังเหมือนเดิมให้ดูใบจริงที่ ZORT
          </p>
        </div>
      )}

      {!loading && !error && d && !wrongLevel && (
        <>
          {/* หัวใบแบบ ZORT — ขึ้นเมื่อท่อรุ่นใหม่ส่งช่องที่ตั้งชื่อแล้วมาให้
              ⚠️ เช็ค "มีคีย์ไหม" ไม่ใช่ค่า truthy — ใบยอด ฿0 มีจริง (ของแถม/ลดเต็มจำนวน) */}
          {named && เหมือนZORT ? (
            /* 📐 โหมดเหมือน ZORT: การ์ดสถานะ (ครึ่งแถว) → การ์ดเดียว ข้อมูลซ้าย/ลูกค้าขวา (หัว Kanit 20 · ป้าย Boon 16 เทา · ค่า Boon 16)
               ยอดเงิน 4 ช่องยังอยู่ครบในการ์ดถัดไป (ZORT วางยอดไว้ท้ายตารางสินค้า — ของเรายังไม่ย้าย) */
            <>
              {/* 📏 การ์ดสถานะต่ำกว่าแถวปุ่ม 30 แบบ ZORT (ของเรา 20) ⇒ padding บน 8 · ป้าย Boon 14 (h2 รับ Kanit จากหัวเรื่องร่วม) */}
              <div className="mb-[30px] pt-2 grid gap-[30px] md:grid-cols-2">
                <div className="bg-white rounded-[6px] p-5 flex items-center justify-between">
                  <span aria-hidden className={`w-12 h-12 rounded-full grid place-items-center text-[22px] font-semibold ${เหมือนZORT ? 'ml-[6px] mt-[2px]' : ''}`} /* 1 ม.ค. t1 แถว98: ภาพ s2340 วง ZORT x257-303 y282-329 ของเรา x250-297 y281-328 ⇒ ขวา 6 ลง 1 */ style={{ background: ZORT_ICON_BG, color: ZORT_BLUE }}>{เหมือนZORT ? กล่องลังZ(24, 1.4, 'currentColor') : <ลายในวง><ไอคอนZ k="📦" size={26} /></ลายในวง>}</span>{/* ภาพ ZORT: ไอคอนกล่องพัสดุ */}
                  <div className="text-right">
                    <h2 className="font-['Boon',sans-serif] text-[14px] leading-[18px] font-medium text-[#868e96] m-0">สถานะรายการ</h2>
                    <div className="mt-[6px]">
                      {d.status
                        ? <span title={`ค่าที่ท่อส่งมา: ${d.status}`} className={`inline-block rounded-[24px] text-[16px] leading-[23px] ${เหมือนZORT ? "font-['Kanit',sans-serif] px-[8px] pt-[5px] pb-[3px]" : 'px-3 py-1'} ${PILL_ZORT_CLASS(toneOfStatus(zortWord(QUOTATION_DETAIL_STATUS, d.status).text))}`}>{zortWord(QUOTATION_DETAIL_STATUS, d.status).text}</span>
                        /* 1 ม.ค. t1 แถว98: ภาพ s2340 ป้าย ZORT ตัว Kanit (สระอิแบน เส้นหนา) กว้าง 80 x698-777 y301-332 ตัวหนังสือ x707-768 ⇒ Kanit ช่องใน ข้าง 8 บน 5 ล่าง 3 (ล่าง 4 แล้วหน้าสูงเกิน 1px) */
                        : <span className="text-gray-300">—</span>}
                    </div>
                  </div>
                </div>
              </div>
              {/* 📐 ผังเดียวกับใบโอน/ใบซื้อ (ภาพ /Quotation/Details QT-202506001 20 ต.ค. 2569): กล่องช่องใน 20 · หัวเว้นซ้าย 30 · แถว 1/3|2/3 สูง 23 ห่าง 31
                  ลูกค้า ZORT มี 5 แถว — ท่อส่งแค่ชื่อ (ZORT ตอบ createusername/customerphone/customeremail/customeraddress มาในช่องดิบ แต่ท่อไม่ส่งต่อ · ขอ CTO แล้ว 20 ต.ค.)
                  ⇒ แถวที่ยังไม่มีขึ้นขีด + เหตุใน title ไม่เดาค่า */}
              <div className={`mb-4 bg-white rounded-[6px] p-5 md:grid md:grid-cols-2 ${เหมือนZORT ? '!mb-[30px] pb-[22px]' : ''}`}>{/* ZORT การ์ดข้อมูลสูง 162 · ถัดไปมีบรรทัดพับ ~25 ⇒ รวมห่างการ์ดสินค้า 30 */}
                {([
                  ['ข้อมูล', '📄', [['รายการ', d.number || null], ['วันที่', d.date ? thaiDate(d.date, 'เต็ม') : null]]],
                  /* ค่า: undefined = ท่อไม่ส่งคีย์ (ขีด + เหตุ) · '' = ZORT ไม่มีค่า (ขึ้น - แบบ ZORT) · สตริง = ค่าจริง */
                  ['ลูกค้า', '👤', [
                    ['ผู้สร้างรายการ', 'createUserName' in d ? (d.createUserName || '') : undefined],
                    ['ชื่อลูกค้า', d.customer || null],
                    ['เบอร์โทรศัพท์ลูกค้า', 'customerPhone' in d ? (d.customerPhone || '') : undefined],
                    ['อีเมลลูกค้า', 'customerEmail' in d ? (d.customerEmail || '') : undefined],
                    ['ที่อยู่ลูกค้า', 'customerAddress' in d ? (d.customerAddress || '') : undefined],
                  ]],
                ] as const).map(([หัว, รูป, แถว]) => (
                  <section key={หัว} className={`mt-4 md:mt-0 ${เหมือนZORT && หัว === 'ลูกค้า' ? 'md:ml-[15px]' : ''}`}>{/* 6 ธ.ค. DOM ZORT: คอลัมน์ลูกค้าขวา 15 */}
                    <div className={`flex items-center gap-3 pl-[30px] ${เหมือนZORT ? 'mt-[10px] mb-[16px]' : 'mb-4'}`}>{/* 6 ธ.ค. ภาพ ZORT (การ์ดสถานะ 95 แล้ว): หัวห่างขอบการ์ด 45 · หัว→แถวแรก 45 */}
                      <span aria-hidden className="w-8 h-8 rounded-full grid place-items-center text-[14px]" style={{ background: ZORT_ICON_BG }}><ลายในวง><ไอคอนZ k={รูป} size={17} color="#4165ed" /></ลายในวง></span>
                      <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">{หัว}</h2>
                    </div>
                    {(แถว as ReadonlyArray<readonly [string, string | null | undefined]>).filter(([k, v]) => !(เหมือนZORT && v === '' && k !== 'ผู้สร้างรายการ')).map(([k, v]) => (/* ZORT ซ่อนแถวลูกค้าที่ว่าง (REA ev_1ac55508) · ไม่รู้ (undefined) ยังขึ้นขีด+เหตุ */
                      <div key={k} className="grid grid-cols-[1fr_2fr] py-1 pl-[15px] md:pr-[45px]">
                        <span className="font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#868e96] px-[15px]">{k}</span>
                        <span className={`font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#3e3e3e] px-[15px] break-words ${เหมือนZORT ? (หัว === 'ลูกค้า' ? '!pl-[27px]' : '!pl-[20px]') : ''}`}>{/* ภาพ ZORT 21:33: ค่าฝั่งลูกค้าเริ่มขวากว่าอีก 7 */}
                          {v === '' ? '-'
                            /* ZORT: ชื่อลูกค้าเป็นลิงก์ไปรายละเอียดผู้ติดต่อ (ภาพ QT-202506001 21 ต.ค. 2569) · ของเรามีจอปลายทางแล้ว (/core/customers/detail) */
                            : k === 'ชื่อลูกค้า' && v
                              ? <Link href={`/core/customers/detail?name=${encodeURIComponent(v)}`} className="text-[#337ab7] hover:underline">{v}</Link>
                            : v ?? <span className="text-gray-300 cursor-help" title={v === undefined ? 'ZORT มีช่องนี้ แต่ท่อยังไม่ส่งต่อมาให้จอ' : 'ZORT ไม่ได้ส่งค่านี้มา'}>—</span>}
                        </span>
                      </div>
                    ))}
                  </section>
                ))}
              </div>
              {/* แถบยอดเงิน (ยอดใบ · ภาษี · ส่วนลด · ค่าส่ง) ย้ายไปใต้ตารางสินค้า — ZORT วางยอดไว้ท้ายการ์ดสินค้า (DOM /Quotation/Details 21 ต.ค. 2569: ส่วนลด y1066 · ภาษี y1132 ใต้ตาราง) */}
            </>
          ) : named ? (
            <div className={`${DL_CARD} mb-4 grid grid-cols-2 md:grid-cols-4 gap-3 ${DL_VALUE}`}>
              {/* 🔤 เดิมโชว์ค่าดิบ ("Voided") — เขียนเป็น `{d.status || …}` จึงรอดการกวาดสองรอบก่อน
                  คำ + ป้ายช่องลอกจากจอ ZORT จอเดียวกัน (`/Quotation/Details` ใช้ป้ายว่า "สถานะรายการ")
                  จับคู่ใบเดียวกันสองฝั่งแล้ว 16 ก.ย. 2569 ⇒ Voided = "ถูกยกเลิก" (ตารางของ ZORT ใช้ "ยกเลิก") */}
              <div><p className={DL_LABEL}>รายการ</p><span className="font-medium">{d.number || <span className="text-gray-300">—</span>}</span></div>
              <div><p className={DL_LABEL}>สถานะรายการ</p>
                {d.status
                  ? <span title={`ค่าที่ท่อส่งมา: ${d.status}`}>{zortWord(QUOTATION_DETAIL_STATUS, d.status).text}</span>
                  : <span className="text-gray-300">—</span>}</div>
              <div><p className={DL_LABEL}>วันที่</p>{d.date ? thaiDate(d.date) : <span className="text-gray-300">—</span>}</div>
              <div><p className={DL_LABEL}>ชื่อลูกค้า</p>{d.customer || <span className="text-gray-300">—</span>}</div>
              <div><p className={DL_LABEL}>ยอดใบ</p><span className="tabular-nums font-medium">{baht(d.amount)}</span></div>
              <div><p className={DL_LABEL}>ภาษี</p><span className="tabular-nums">{baht(d.vatAmount)}</span></div>
              <div><p className={DL_LABEL}>ส่วนลด</p><span className="tabular-nums">{baht(d.discountAmount)}</span></div>
              <div><p className={DL_LABEL}>ค่าส่ง</p><span className="tabular-nums">{baht(d.shippingAmount)}</span></div>
            </div>
          ) : (
            <div className={`${DL_CARD} mb-4`}>
              <p className={`${DL_CARD_TITLE} mb-2`}>ช่องเงินที่ ZORT เก็บไว้ (ทุกช่องที่มีค่า)</p>
              <p className="text-[11.5px] text-gray-400 mb-2">
                ท่อรุ่นนี้ยังไม่ได้ตั้งชื่อช่องให้ — จอจึงยังไม่รู้ว่าช่องไหนคือยอดใบ และ<b>จะไม่เดาให้</b>
              </p>
              {money && Object.keys(money).length > 0 ? (
                <dl className="grid grid-cols-2 md:grid-cols-3 gap-2 text-[12.5px]">
                  {Object.entries(money).map(([k, v]) => (
                    <div key={k}><dt className="text-gray-400 text-[11.5px] font-mono">{k}</dt>
                      <dd className="tabular-nums">{fmtVal(v)}</dd></div>
                  ))}
                </dl>
              ) : (
                <p className="text-[12.5px] text-gray-400">ไม่มีช่องเงินที่มีค่าติดมากับใบนี้</p>
              )}
            </div>
          )}

          {/* 🔬 **เทียบกับจอรายละเอียดใบเสนอราคาของ ZORT** (`/Quotation/Details` · อ่านอย่างเดียว 16 ก.ย. 2569)
              ของเขามีกล่อง/ปุ่มที่จอเราไม่มี — เขียนไว้บนจอ ดีกว่าให้คนเปิดหาแล้วไม่เจอ
              ⚠️ ทุกอย่างในรายการนี้เป็น **การเขียนข้อมูล** (แนบไฟล์ · Tag · โอนสินค้า · ส่ง SMS)
                 ⇒ ทำไม่ได้จนท่านประธานอนุมัติจอเขียน — ห้ามทำเงียบ ๆ */}
          <ZortLookFold tone="gray" ซ่อนได้ สรุป={<>ที่จอ ZORT มีแต่จอนี้ยังทำไม่ได้: คอมเมนต์ในใบ · Tag ผู้ใช้งาน · โอนสินค้าบางส่วน · ส่ง SMS · วันที่อนุมัติ</>}>
          <div className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
            <b>ที่จอ ZORT มีแต่จอนี้ยังไม่มี</b> (เทียบของจริง 16 ก.ย. 2569) —
            {' '}คอมเมนต์ในใบ (ZORT API ไม่ส่งมา{เหมือนZORT ? ' — การ์ดพูดคุยมีให้เห็นแต่ปิดพร้อมเหตุ' : ''}) · <b>Tag ผู้ใช้งาน</b> ·
            {' '}<b>โอนสินค้าบางส่วน</b> (ระบุจำนวนที่โอนต่อรายการ) · ส่ง SMS ให้ลูกค้า · ช่อง <b>วันที่อนุมัติ</b>
            {' '}· <b>พิมพ์เอกสาร</b> ใช้ได้แล้ว (พิมพ์จากข้อมูลที่จออ่านมา · 8 ธ.ค. 2569) · ปุ่มอื่นในแถบบน (คำสั่ง · ดูกิจกรรม — กระจกไม่เก็บประวัติกิจกรรม · แนบไฟล์) <b>ยังเป็นสีเทา</b> — ชี้ค้างดูเหตุ
            <div className="mt-1 text-gray-500">
              ทั้งหมดเป็นการ<b>เขียนข้อมูลเข้า ZORT</b> ⇒ จอนี้เป็นจออ่านอย่างเดียวจนกว่าท่านประธานจะอนุมัติ ·
              ระหว่างนี้ทำได้ที่ ZORT ตามปกติ
            </div>
          </div>
          </ZortLookFold>

          {/* ตรวจ 02:44: มี displayLines = ใช้ได้แม้ lines ว่าง/null */}
          {/* ตรวจ 03:15 P2: displayLines ใช้ได้เฉพาะตารางโหมด ZORT — โหมดอื่นยังอิง lines ⇒ lines null ในโหมดอื่น = บอกว่าไม่ส่ง */}
          {!(เหมือนZORT && Array.isArray(d.displayLines)) && (d.lines === null || d.lines === undefined) ? (
            <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2">
              ⏳ ZORT ไม่ส่งช่องบรรทัดสินค้ามากับใบนี้ — ไม่ใช่ว่าใบว่าง
            </p>
          ) : (เหมือนZORT && Array.isArray(d.displayLines) ? d.displayLines : d.lines ?? []).length === 0 ? (
            <p className="text-[12.5px] text-gray-400">ใบนี้ไม่มีบรรทัดสินค้า</p>
          ) : (
            <>
              {เหมือนZORT ? (
                /* 📐 โหมด ZORT (REA ev_1ac55508 · /Quotation/Details 1 ธ.ค.): การ์ด 'สินค้า' หัวมีไอคอน · ตาราง · ใต้ตาราง หมายเหตุ (ซ้าย) + จำนวนทั้งหมด/ส่วนลด/มูลค่ารวมสุทธิ (ขวา) */
                <div className="mb-[30px] bg-white rounded-[6px] p-5 pb-6">
                  <div className="flex items-center gap-3 mb-3">
                    <span aria-hidden className="w-8 h-8 rounded-full grid place-items-center" style={{ background: ZORT_ICON_BG }}>{เหมือนZORT ? กล่องลังZ(15, 1.6, '#4165ed') : <ลายในวง><ไอคอนZ k="📦" size={17} color="#4165ed" /></ลายในวง>}</span>
                    <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">สินค้า</h2>
                  </div>
                  <div className="overflow-x-auto">{/* ตรวจ 13:32 P3: จอแคบเลื่อนในการ์ด ไม่ดันทั้งหน้า */}
                  <table className="w-full min-w-[560px]">
                    <thead className="bg-[#e9ecef]">
                      <tr>
                        <th className={`${เหมือนZORT ? TH_NO : TH} ${เหมือนZORT ? 'w-[34px] !px-[5px]' : ''}`}>#</th>{/* 6 ธ.ค. DOM ZORT: คอลัมน์ # กว้าง 34 pad 5 */}<th className={TH}>รหัส</th><th className={TH}>ชื่อสินค้า</th>
                        <th className={THR}>จำนวน</th><th className={THR}>มูลค่าต่อหน่วย</th><th className={THR}>ส่วนลดต่อหน่วย</th><th className={THR}>รวม</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.isArray(d.displayLines) ? d.displayLines.map((l, i) => {
                        /* 📐 บรรทัดแบบจอ ZORT — สินค้าชุดเป็นแถวเดียว (ชิ้นส่วนอยู่ใน title) */
                        const เลข = (v?: number | null) => typeof v === 'number' ? v.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—'
                        const ชิ้น = Array.isArray(l.components) ? l.components.map((c) => `${c.sku ?? '—'} ${c.name ?? ''} ×${c.qty ?? '—'}`).join('\n') : ''
                        return (
                          <tr key={`${l.sku ?? ''}-${i}`}>
                            <td className={TD_NO}>{i + 1}</td>
                            <td className={TD}>{l.sku ? <Link href={`/core/stock/${encodeURIComponent(l.sku)}`} className="text-[#337ab7] hover:underline">{l.sku}</Link> : '—'}</td>
                            <td className={TD} title={l.kind === 'bundle' ? (Array.isArray(l.components) ? `สินค้าชุด — ชิ้นส่วน:\n${ชิ้น || '(ไม่มีรายการ)'}` : 'สินค้าชุด — ท่อไม่ส่งรายการชิ้นส่วนมา') : undefined}>{l.sku && l.name ? <Link href={`/core/stock/${encodeURIComponent(l.sku)}`} className="text-[#337ab7] hover:underline">{l.name}</Link> : (l.name || '—')}</td>
                            <td className={TDR}>{เลข(l.qty)}{l.unit ? ` ${l.unit}` : ''}</td>
                            <td className={TDR} title={l.kind === 'bundle' ? 'ราคาต่อชุด = รวมชิ้นส่วน ÷ จำนวนชุด (ZORT ไม่ส่งราคาชุด · อาจต่าง 0.01)' : undefined}>{เลข(l.pricePerUnit)}</td>
                            <td className={TDR}>{l.discountAmount == null ? <span className="text-gray-300" title="ไม่รู้ส่วนลด — ไม่ใช่ 0">—</span> : l.discountAmount === 0 ? '-' : เลข(l.discountAmount)}</td>
                            <td className={TDR}>{เลข(l.total)}</td>
                          </tr>
                        )
                      }) : (d.lines ?? []).map((l, i) => {
                        const raw = l['ทุกช่องในบรรทัด']?.discount
                        const ลด = แปลงเลข(raw)
                        const จำนวน = แปลงเลข(l.qty)
                        /* ตรวจ 13:32 P2: ไม่ส่งคีย์ = '—' ยังไม่รู้ · แปลงไม่ได้ (เช่น '10%') = โชว์ค่าดิบ · 0/ว่าง = '-' แบบ ZORT */
                        const ช่องลด = raw === undefined || raw === null
                          ? <span className="text-gray-300 cursor-help" title="ท่อยังไม่ส่งส่วนลดรายบรรทัดมา — ไม่ใช่ว่าไม่มี">—</span>
                          : Number.isFinite(ลด) ? (ลด !== 0 ? ลด.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '-')
                          : typeof raw === 'string' && raw.trim() === '' ? '-'
                          : typeof raw === 'string' ? raw
                          : <span className="text-gray-300 cursor-help" title="ส่วนลดจากท่อเป็นชนิดที่อ่านไม่ได้ — ไม่ใช่ว่าไม่มี">—</span>
                        const เลข = (v?: number) => typeof v === 'number' ? v.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—'
                        return (
                          <tr key={`${l.sku ?? ''}-${i}`}>
                            <td className={TD_NO}>{i + 1}</td>
                            <td className={TD}>{l.sku ? <Link href={`/core/stock/${encodeURIComponent(l.sku)}`} className="text-[#337ab7] hover:underline">{l.sku}</Link> : '—'}</td>
                            <td className={TD}>{l.sku && l.name ? <Link href={`/core/stock/${encodeURIComponent(l.sku)}`} className="text-[#337ab7] hover:underline">{l.name}</Link> : (l.name || '—')}</td>
                            <td className={TDR}>{Number.isFinite(จำนวน) ? จำนวน.toLocaleString('th-TH') : '—'}{l.unit ? ` ${l.unit}` : ''}</td>
                            <td className={TDR}>{เลข(l.pricePerUnit)}</td>
                            <td className={TDR}>{ช่องลด}</td>
                            <td className={TDR}>{เลข(l.total)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  </div>
                  <div className="mt-5 border-t border-[#e9ecef] grid md:grid-cols-2 gap-4 font-['Boon',sans-serif]">
                    <div className="pt-[18px]">
                      <p className="text-[14px] text-[#868e96]">หมายเหตุ</p>
                      <p className="text-[14px] text-gray-300 cursor-help" title="ท่อยังไม่ส่งหมายเหตุของใบมา — ไม่ใช่ว่าไม่มี">—</p>
                    </div>
                    <div className="text-[16px] text-[#3e3e3e] pt-1">{/* 5 ธ.ค. ภาพ ZORT: ป้ายชิดขวาที่ ~x1100 (ช่องค่ากว้าง 250) */}
                      <div className="flex justify-end gap-10 py-[15px]"><span>จำนวนทั้งหมด</span><span className="w-[250px] text-right pr-3">{ยอดจำนวน(Array.isArray(d.displayLines) ? d.displayLines : Array.isArray(d.lines) ? d.lines : null)}</span></div>
                      <div className="flex justify-end gap-10 py-[15px]"><span>ส่วนลด</span><span className="w-[250px] text-right pr-3">{เงินหรือขีด(d.discountAmount)}</span></div>
                      {/* ตรวจ 13:32 P2: ภาษี/ค่าส่ง — ZORT โชว์เมื่อมีค่า · 0 = ไม่โชว์แบบ ZORT · ท่อไม่ส่ง = ขีดพร้อมเหตุ (ไม่ทำให้หายเงียบ) */}
                      {!(typeof d.vatAmount === 'number' && d.vatAmount === 0) && <div className="flex justify-end gap-10 py-[15px]"><span>ภาษีมูลค่าเพิ่ม</span><span className="w-[250px] text-right pr-3">{เงินหรือขีด(d.vatAmount)}</span></div>}
                      {!(typeof d.shippingAmount === 'number' && d.shippingAmount === 0) && <div className="flex justify-end gap-10 py-[15px]"><span>ค่าขนส่ง</span><span className="w-[250px] text-right pr-3">{เงินหรือขีด(d.shippingAmount)}</span></div>}
                      <div className="flex justify-end gap-[29px] pt-[14px] pb-[11px] mt-[2px] -mb-[3px] pl-4 pr-3 ml-1 -mr-[2px] bg-[#e9ecef] font-semibold text-[18px]">{/* ภาพคู่ 06:11 (2 เท่า): กล่อง 832–1392 · ป้ายจบ x1097 · เลขจบ x1377 */}<span>มูลค่ารวมสุทธิ</span><span className="w-[250px] text-right text-[22px] leading-[27px]">{typeof d.amount === 'number' ? d.amount.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—'}</span></div>
                    </div>
                  </div>
                </div>
              ) : (<>
              <p className={`${DL_CARD_TITLE} mb-2`}>บรรทัดสินค้า ({(d.lines ?? []).length})</p>
              <TableWrap>
                <table className="w-full min-w-[560px]">
                  <thead className="bg-white border-b border-gray-200">
                    <tr>
                      {/* คอลัมน์ตาม ZORT: # · รหัส · ชื่อสินค้า · จำนวน (มีหน่วยต่อท้าย) · มูลค่าต่อหน่วย · ส่วนลดต่อหน่วย · รวม */}
                      <th className={TH}>#</th><th className={TH}>รหัส</th><th className={TH}>ชื่อสินค้า</th>
                      <th className={THR}>จำนวน</th>
                      <th className={THR}>มูลค่าต่อหน่วย</th><th className={THR}>ส่วนลดต่อหน่วย</th><th className={THR}>รวม</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(d.lines ?? []).map((l, i) => (
                      <tr key={`${l.sku ?? ''}-${i}`} className="border-b border-[#e8ecf8] last:border-0">
                        <td className={TD_NO}>{i + 1}</td>
                        <td className={`${TD} font-mono text-[12.5px]`}>{l.sku || '—'}</td>
                        <td className={TD}>{l.name || '—'}</td>
                        <td className={TDR}>{typeof l.qty === 'number' ? l.qty.toLocaleString('th-TH') : '—'}{l.unit ? <span className="text-gray-500"> {l.unit}</span> : null}</td>
                        <td className={TDR}>{baht(l.pricePerUnit)}</td>
                        {/* ส่วนลดต่อหน่วย — ท่อยังไม่ตั้งชื่อช่องนี้ ⇒ อ่านจากก้อนดิบ `discount` · ว่าง/0 ⇒ "-" แบบจอ ZORT */}
                        <td className={TDR}>{(() => {
                          const raw = l['ทุกช่องในบรรทัด']?.discount
                          const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN
                          if (raw === undefined || raw === null) return <span className="text-gray-300 cursor-help" title="ท่อยังไม่ส่งส่วนลดรายบรรทัดมา — ไม่ใช่ว่าไม่มี">—</span>
                          if (!Number.isFinite(n) && !(typeof raw === 'string' && raw.trim() === '')) return <span className="text-gray-300 cursor-help" title="ส่วนลดจากท่อเป็นชนิดที่อ่านไม่ได้ — ไม่ใช่ว่าไม่มี">—</span>
                          return Number.isFinite(n) && n !== 0 ? baht(n) : <span className="text-gray-400">-</span>
                        })()}</td>
                        <td className={TDR}>{baht(l.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
              </>)}

              {/* ก้อนดิบเก็บไว้ในส่วนพับ — ฝั่งท่อสั่งห้ามลบ เพราะเป็นตัวจับวัน ZORT เปลี่ยนชื่อช่อง
                  (ถ้าเหลือแต่ช่องที่ตั้งชื่อแล้ว วันนั้นยอดจะกลายเป็น 0 เงียบ ๆ โดยไม่มีใครเห็นว่ามีช่องใหม่โผล่มา) */}
              <details className={`mt-3 ${เหมือนZORT ? 'zort-note' : ''}`}>{/* 6 ธ.ค.: ส่วนไล่ปัญหาของเรา ZORT ไม่มี ⇒ โหมด ZORT อยู่หลัง ⓘ (ยังเปิดดูได้) */}
                <summary className="text-[12.5px] text-gray-500 cursor-pointer">ดูทุกช่องดิบที่ ZORT ส่งมา (ไว้ไล่ปัญหา)</summary>
                <div className="mt-2 space-y-2">
                  {named && money && Object.keys(money).length > 0 && (
                    <div className="bg-white rounded-md p-3">
                      <p className="text-[11.5px] text-gray-400 mb-1">ช่องเงินทั้งหมดของหัวใบ</p>
                      <dl className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
                        {Object.entries(money).map(([k, v]) => (
                          <div key={k}><dt className="inline text-gray-400 font-mono text-[10px]">{k}:</dt>{' '}
                            <dd className="inline text-gray-800 tabular-nums">{fmtVal(v)}</dd></div>
                        ))}
                      </dl>
                    </div>
                  )}
                  {(d.lines ?? []).map((l, i) => (
                    <div key={i} className="bg-white rounded-md p-3">
                      <dl className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
                        {Object.entries(l['ทุกช่องในบรรทัด'] ?? {}).map(([k, v]) => (
                          <div key={k}><dt className="inline text-gray-400 font-mono text-[10px]">{k}:</dt>{' '}
                            <dd className="inline text-gray-800">{fmtVal(v)}</dd></div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>
              </details>
            </>
          )}
          {/* 📐 โหมดเหมือน ZORT: ยอดเงินของใบอยู่ใต้ส่วนสินค้า แบบ ZORT — นอกเงื่อนไขบรรทัด (ใบที่ไม่มี/ไม่ส่งบรรทัด ยอดต้องยังขึ้น) */}
          {named && เหมือนZORT && !(d.lines && d.lines.length > 0) && (
            <div className={`mt-3 grid grid-cols-2 md:grid-cols-4 gap-3 ${DL_VALUE}`}>
              <div><p className={DL_LABEL}>ยอดใบ</p><span className="tabular-nums font-medium">{baht(d.amount)}</span></div>
              <div><p className={DL_LABEL}>ภาษี</p><span className="tabular-nums">{baht(d.vatAmount)}</span></div>
              <div><p className={DL_LABEL}>ส่วนลด</p><span className="tabular-nums">{baht(d.discountAmount)}</span></div>
              <div><p className={DL_LABEL}>ค่าส่ง</p><span className="tabular-nums">{baht(d.shippingAmount)}</span></div>
            </div>
          )}

          {/* ตรวจ 13:32 P3: โหมด ZORT พับรายชื่อช่องหัวใบไว้ (ยังเปิดดูได้ทุกใบ รวมใบไม่มีบรรทัด) · โหมดปกติโชว์ตรง ๆ */}
          {เหมือนZORT ? (
            <details className="mt-1 zort-note" data-zone-ink="ส่วนพับไล่ปัญหาของเรา">{/* 6 ธ.ค.: หลัง ⓘ */}
              <summary className="text-[11.5px] text-gray-400 cursor-pointer">ช่องหัวใบที่ ZORT ส่งมา</summary>
              <p className="text-[11.5px] text-gray-400 mt-1 font-mono">{(d.fields ?? []).join(', ') || 'ไม่ทราบ'}</p>
            </details>
          ) : (
            <p className="text-[11.5px] text-gray-400 mt-3">
              ช่องทั้งหมดที่ ZORT ส่งมากับหัวใบ: <span className="font-mono">{(d.fields ?? []).join(', ') || 'ไม่ทราบ'}</span>
            </p>
          )}
          <ZortChatCard ห่างบน={เหมือนZORT ? 89 : 45} แบบใบ={เหมือนZORT} ป้ายย่อ />{/* 6 ธ.ค.: ส่วนพับไล่ปัญหาย้ายหลัง ⓘ ⇒ ระยะการ์ดสินค้า→พูดคุย 90 ตามภาพ ZORT (เดิม 21 + ส่วนพับ) */}{/* ภาพ REA 1 ธ.ค.: การ์ดสินค้า→พูดคุย ห่าง ~110 รวมบรรทัดพับของเรา */}
          {เหมือนZORT && <div className="h-[19px]" aria-hidden />}{/* ภาพ ZORT: การ์ดพูดคุย→ท้ายเว็บ 94 · การ์ดพูดคุยเตี้ยลง 9 (6 ธ.ค.) ⇒ ชดเชย 19 */}
        </>
      )}
    </div>
    </>
  )
}

/** ตรวจ 13:32 P3: ไม่รู้ ≠ 0 — บรรทัดไหนจำนวนไม่ใช่ตัวเลข ยอดรวมเป็น '—' พร้อมเหตุ */
function ยอดจำนวน(lines: { qty?: unknown }[] | null) {
  /* ท่อไม่ส่งบรรทัดมาเลย = ไม่รู้ ไม่ใช่ 0 (ผู้ตรวจ 2149) */
  if (lines === null) return <span className="text-gray-300 cursor-help" title="ท่อไม่ส่งบรรทัดสินค้ามา — รวมจำนวนไม่ได้">—</span>
  let รวม = 0
  for (const l of lines) {
    const n = แปลงเลข(l.qty)
    if (!Number.isFinite(n)) return <span className="text-gray-300 cursor-help" title="มีบรรทัดที่ท่อไม่ส่งจำนวนมา — รวมไม่ได้">—</span>
    รวม += n
  }
  return รวม.toLocaleString('th-TH')
}
/** เงินของหัวใบ: ตัวเลข 0 = '-' แบบ ZORT · ไม่ใช่ตัวเลข = '—' ยังไม่รู้ */
function เงินหรือขีด(v: unknown) {
  if (typeof v !== 'number') return <span className="text-gray-300 cursor-help" title="ท่อไม่ส่งค่านี้มา — ไม่ใช่ว่าเป็น 0">—</span>
  return v !== 0 ? v.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '-'
}

export default function QuotationDetailPage() {
  // useSearchParams ต้องอยู่ใน Suspense (แพตเทิร์นเดียวกับ sales/detail)
  return <Suspense fallback={<div className="p-6"><LoadingState /></div>}><Inner /></Suspense>
}
