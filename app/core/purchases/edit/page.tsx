'use client'
// รายการซื้อ → แก้ไข — ผังจาก ZORT `/Buy/Edit` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/bed.png)
// ผัง ZORT: ‹ กลับ · หัว "แก้ไขรายการซื้อ" · การ์ดสองคอลัมน์ [ข้อมูล: ประเภท · รายการ* · วันที่* · อ้างอิง · ประเภทภาษี |
//   ผู้ติดต่อ: ประเภทผู้เสียภาษี · ชื่อผู้ติดต่อ · รหัส · เบอร์โทร/มือถือ/โทรสาร · อีเมล · ที่อยู่]
//   การ์ด "สินค้า": # · [เลือก] · รหัส · ชื่อสินค้า* · จำนวน* · มูลค่าต่อหน่วย* · ส่วนลดต่อหน่วย · รวม · ✕ · + เพิ่มสินค้า
//   ล่าง: ช่องทางจัดส่ง · หมายเหตุ | ส่วนลด · ค่าส่ง · มูลค่ารวมก่อนภาษี · ภาษี (7%) · แถบเทา มูลค่ารวมสุทธิ
//   การ์ด "ข้อมูลการจัดส่งสินค้า": วันที่จัดส่ง · Tracking No. · ท้าย: กลับ · บันทึก
// ค่า: /api/web/core?purchase=&store= (ชุดเดียวกับหน้ารายละเอียด) — ช่องที่ท่อไม่ส่ง = ว่าง/“—” ไม่เดา
// 🔴 รายการซื้อเป็นของ ZORT — แก้ต้องเขียนกลับ ZORT (ดูอย่างเดียว) ⇒ ทุกช่องปิด + เตือนเห็นเสมอ
import ไอคอนZ from '@/components/zort/ZortIcon'
import { Fragment, Suspense, useEffect, useState, type ReactNode } from 'react'
import { วันที่ZORT } from '@/lib/zort-date'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const เหตุ = 'รายการซื้อเป็นของ ZORT — แก้จากจอนี้ไม่ได้ (ต้องแก้ที่ ZORT) · จอนี้ไม่ส่งอะไรเข้า ZORT'
const ช่อง = 'h-[40px] border border-[#adb5bd] rounded-[4px] bg-white px-3 text-[13px] text-[#3e3e3e] placeholder:text-[#adb5bd] cursor-not-allowed'
interface Line { sku?: string; name?: string; qty?: number; price?: number; unit?: string | null }
interface Resp { number?: string; vendor?: string | null; poDate?: string | null; note?: string | null; amount?: number; lines?: Line[]; error?: string; skip?: string; duplicate?: boolean }
const เงิน = (n?: number | null) => (typeof n === 'number' ? n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—')
const s = (v?: string | null) => (v == null ? '' : String(v))

/** DOM ZORT 6 ธ.ค. (ผังเดียวกับแก้ไขใบเสนอราคา): ป้าย 16px x265/x843 · ช่อง x453/x1030 กว้าง 315 สูง 40 · แถวห่าง 60 */
function แถว({ ป้าย, ต้องมี, children, กว้างป้าย = 188, สูง = 60, ป้ายบน = 0 }: { ป้ายบน?: number; ป้าย: ReactNode; ต้องมี?: boolean; children: ReactNode; กว้างป้าย?: number; สูง?: number }) {
  return (
    <div className="flex items-start" style={{ minHeight: สูง }}>
      <span className="shrink-0 pr-2 text-[16px] leading-[23px] font-medium text-[#3e3e3e]" style={{ width: กว้างป้าย, paddingTop: ป้ายบน }}>{ป้าย}{ต้องมี && <span className="text-[#ff7f7f] ml-[10px]">*</span>}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}
function หัว({ รูป, children, ขวา }: { รูป: string; children: string; ขวา?: ReactNode }) {
  return (
    <div className="flex items-center justify-between -mt-[3px] mb-[21px]">
      <p className="flex items-center gap-[10px] text-[20px] font-semibold text-[#3e3e3e]">
        <span aria-hidden className="w-[30px] h-[30px] rounded-full bg-[#e0e7fd] text-[#4165ed] text-[13px] flex items-center justify-center"><ไอคอนZ k={รูป} size={15} color="#4165ed" /></span>{children}{/* 9 ธ.ค.: เดิมพิมพ์อีโมจิดิบ (ขึ้นสีเข้มทึบ) ⇒ ไอคอนเส้นแบบ ZORT */}
      </p>{ขวา}
    </div>
  )
}
const ช่องวันที่ = (v: string, title: string) => (
  <span className="inline-flex">
    <input disabled readOnly value={v} title={title} className={`${ช่อง} w-[236px] !h-[34px] !rounded-r-none !bg-[#eeeeee]`} />
    <span className="w-[39px] h-[34px] border border-l-0 border-[#ced4da] flex items-center justify-center text-[#868e96]" aria-hidden>✖</span>
    <span className="w-[39px] h-[34px] border border-l-0 border-[#ced4da] rounded-r-[4px] flex items-center justify-center text-[#868e96]" aria-hidden>▦</span>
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
    <div className="pt-[22px] pl-[24px] pr-[39px] pb-10" title={เหตุ}>{/* 19 ธ.ค. 15:2x ภาพ ZORT (อ่านอย่างเดียว): การ์ดจบขวา x1395 (ของเรา 1410) ⇒ เว้นขวา 39 · เดิม 18 ธ.ค. วัดได้ 1409 */}
      <Link href={กลับ} className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[1px]">แก้ไขรายการซื้อ</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (คลาสคำเตือนอนุมัติล่วงหน้า CEO · 7 ธ.ค.)" className="text-[12px] text-amber-800">⚠️ {เหตุ} · <span className="text-gray-600">“—”/ว่าง = ท่อยังไม่ส่งค่านั้น (ไม่ใช่ว่าไม่มี)</span></p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านรายการซื้อไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      {d === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบรายการซื้อ “{no || '—'}”</p>}
      <div className="mt-[28px] bg-white rounded-[6px] pl-[50px] pr-[30px] pt-[22px] pb-[10px] grid xl:grid-cols-[585px_1fr] gap-y-6">{/* ภาพ ZORT 22:5x: ป้ายซ้ายเริ่ม x281 (ของเรา 266) ⇒ เยื้อง 50 · คอลัมน์ขวาคงที่ */}
        <div>
          <หัว รูป="📄">ข้อมูล</หัว>
          <div className="-mt-[8px]" />{/* ภาพ ZORT 8 ธ.ค. 04:27: แถวประเภทสูงกว่าเรา 8 · ช่องรายการต่ำกว่า 7 */}<แถว กว้างป้าย={175} ป้าย="ประเภท" สูง={55} ป้ายบน={7}><p className="pt-[7px] text-[16px] leading-[23px] text-[#3e3e3e]">ซื้อสินค้าเข้า</p></แถว>
          <แถว กว้างป้าย={175} ป้าย="รายการ" ต้องมี><input disabled readOnly value={s(d?.number)} title={เหตุ} className={`${ช่อง} w-full max-w-[320px]`} /></แถว>
          <แถว กว้างป้าย={175} ป้าย="วันที่" ต้องมี สูง={54}>{ช่องวันที่(วันที่ZORT(d?.poDate), เหตุ)}</แถว>
          <แถว กว้างป้าย={175} ป้าย="อ้างอิง"><input disabled readOnly value="" title="ท่อไม่ส่งเลขอ้างอิงของใบ" className={`${ช่อง} w-full max-w-[320px]`} /></แถว>
          <แถว กว้างป้าย={175} ป้าย="ประเภทภาษี"><select disabled title="ท่อไม่ส่งประเภทภาษีของใบ" className={`${ช่อง} w-full max-w-[320px] appearance-auto`}><option>—</option></select></แถว>
        </div>
        <div className="pt-[1px]">{/* 18 ธ.ค. shift.py: คอลัมน์ขวาของเราสูงกว่า ZORT 1 */}
          <หัว รูป="👤">ผู้ติดต่อ</หัว>
          <แถว กว้างป้าย={174} ป้าย="ประเภทผู้เสียภาษี" สูง={56}>
            <span className="flex flex-wrap gap-x-[17px] pt-[9px] text-[14px] leading-[23px] text-[#3e3e3e]" title="ท่อไม่ส่งประเภทผู้เสียภาษี — ไม่เลือกให้ (ไม่เดา)">
              {['ไม่ระบุ', 'บุคคลธรรมดา', 'นิติบุคคล'].map((t) => <label key={t} className="inline-flex items-center gap-1 cursor-not-allowed"><input type="radio" disabled className="w-[13px] h-[13px]" />{t}</label>)}
            </span>
          </แถว>
          <แถว กว้างป้าย={174} ป้าย="ชื่อผู้ติดต่อ"><input disabled readOnly value={s(d?.vendor)} placeholder="—" title={เหตุ} className={`${ช่อง} w-full max-w-[320px]`} /></แถว>
          {['รหัสผู้ติดต่อ', 'เบอร์โทรศัพท์ผู้ติดต่อ', 'เบอร์มือถือผู้ติดต่อ', 'เบอร์โทรสารผู้ติดต่อ', 'อีเมลผู้ติดต่อ'].map((t) => (
            <แถว key={t} ป้าย={t} กว้างป้าย={174}><input disabled readOnly value="" title="ท่อรายใบยังไม่ส่งช่องนี้" className={`${ช่อง} w-full max-w-[320px]`} /></แถว>
          ))}
          <แถว กว้างป้าย={174} ป้าย="ที่อยู่ผู้ติดต่อ" สูง={100}><textarea disabled readOnly value="" title="ท่อรายใบยังไม่ส่งที่อยู่ผู้ติดต่อ" className="w-full max-w-[320px] h-[90px] border border-[#ced4da] rounded-[4px] bg-white px-3 py-2 text-[13px] cursor-not-allowed" /></แถว>
        </div>
      </div>
      <div className="mt-[30px] bg-white rounded-[6px] px-[20px] pt-[23px] pb-[21px]">{/* 19 ธ.ค. ภาพ ZORT: หัวสินค้าลง 5 */}{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดบน 163–760 · การ์ดสินค้า 790–1351 · การ์ดจัดส่ง 1381–1565 */}
        <div className="pl-[3px]"><หัว รูป="📦" ขวา={<span title={เหตุ} className="h-[40px] px-4 inline-flex items-center border border-[#adb5bd] rounded-[4px] text-[14px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</span>}>สินค้า</หัว></div>
        <div className="overflow-x-auto -mt-[5px]">{/* ขอบล่างหัวยุบรวม ⇒ ค่าลบให้ตารางอยู่ที่เดิม */}
          <table className="w-full min-w-[1124px] text-[13px] text-[#3e3e3e]">
            <thead><tr className="bg-[#e9ecef] h-[36px] text-left font-semibold">{/* DOM ZORT 6 ธ.ค.: คอลัมน์ 24/78/177/253/111/131/142/163/45 (เหมือนแก้ไขใบเสนอราคา) */}
              <th className="w-[24px] text-center">#</th><th className="w-[78px]" aria-hidden /><th className="w-[177px] px-1">รหัส</th><th className="w-[253px] px-1">ชื่อสินค้า <span className="text-[#ff7f7f]">*</span></th>
              <th className="w-[111px] px-1 text-right">จำนวน <span className="text-[#ff7f7f]">*</span></th><th className="w-[131px] px-1 text-right">มูลค่าต่อหน่วย <span className="text-[#ff7f7f]">*</span></th>
              <th className="w-[142px] px-1 text-right">ส่วนลดต่อหน่วย</th><th className="w-[163px] px-1 text-right">รวม</th><th className="w-[45px]" aria-hidden />
            </tr></thead>
            <tbody>
              {บรรทัด.map((l, i) => (
                <Fragment key={i}>
                <tr className="align-middle h-[50px]">
                  <td className="text-center">{i + 1}</td>
                  <td className="pl-[17px]"><span className="h-[28px] px-2 inline-flex items-center border border-[#adb5bd] rounded-[3px] text-[12px] cursor-not-allowed" title={เหตุ}>เลือก</span></td>
                  <td className="px-1"><input disabled readOnly value={l.sku ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1"><input disabled readOnly value={l.name ?? ''} title={l.name ?? ''} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1"><input disabled readOnly value={typeof l.qty === 'number' ? l.qty.toLocaleString('th-TH', { minimumFractionDigits: 2 }) : '—'} title={เหตุ} className={`${ช่อง} w-full text-right`} /></td>
                  <td className="px-1"><input disabled readOnly value={เงิน(l.price)} title={เหตุ} className={`${ช่อง} w-full text-right`} /></td>
                  <td className="px-1"><input disabled readOnly value="—" title="ท่อไม่ส่งส่วนลดต่อหน่วยของใบซื้อ" className={`${ช่อง} w-full text-right`} /></td>
                  <td className="px-1 text-right pr-[8px]" title="จำนวน × มูลค่าต่อหน่วย (ไม่หักส่วนลด — ท่อไม่ส่ง)">{typeof l.qty === 'number' && typeof l.price === 'number' ? เงิน(l.qty * l.price) : '—'}</td>
                  <td className="text-center text-[#4165ed]" aria-hidden>✕</td>
                </tr>
                {/* ภาพ ZORT /Buy/Edit 22:53: หน่วยสินค้าใต้ช่องส่วนลด (ชิดขวา) · ท่อ lines[].unit — ไม่รู้ = ขีด */}
                <tr className="h-[22px] align-top"><td colSpan={6} /><td className="px-1 text-right text-[12px] leading-[16px] text-[#3e3e3e]">{typeof l.unit === 'string' && l.unit.trim() ? l.unit.trim() : <span className="text-gray-300" title="ท่อไม่ส่งหน่วยของบรรทัดนี้">—</span>}</td><td colSpan={2} /></tr>
                </Fragment>
              ))}
              {d && บรรทัด.length === 0 && <tr><td colSpan={9} className="py-6 text-center text-[#868e96]">{Array.isArray(d.lines) ? 'ใบนี้ไม่มีรายการสินค้า' : 'ท่อไม่ส่งรายการสินค้าของใบนี้ — ไม่ใช่ว่าไม่มีสินค้า'}</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-[14px] pl-[14px] text-[13px] text-[#868e96] cursor-not-allowed" title={เหตุ}>+ เพิ่มสินค้า</p>
        {/* DOM ZORT /Buy/Edit 6 ธ.ค. ส่วนล่าง (ผังเดียวกับแก้ไขใบเสนอราคา): ช่องทางจัดส่ง select 403×34 · ส่วนลด/ค่าส่ง ห่าง 60 ช่อง 259 · ก่อนภาษี/ภาษี ห่าง 34 · แถบสุทธิ */}
        <div className="mt-[40px] border-t border-[#e9ecef] pt-[20px] grid xl:grid-cols-[578px_1fr] gap-y-4 text-[16px] text-[#3e3e3e]">
          <div>
            <div className="flex items-start h-[60px]"><span className="w-[159px] shrink-0 font-medium leading-[23px]">ช่องทางจัดส่ง</span><select disabled title="ท่อไม่ส่งช่องทางจัดส่งของใบซื้อ" className={`${ช่อง} !h-[34px] w-full max-w-[403px] appearance-auto`}><option>—</option></select></div>
            <div className="flex items-start"><span className="w-[159px] shrink-0 font-medium leading-[23px]">หมายเหตุ</span><textarea disabled readOnly value={s(d?.note)} title={เหตุ} className="w-full max-w-[403px] h-[130px] border border-[#ced4da] rounded-[4px] bg-white px-3 py-2 text-[13px] cursor-not-allowed" /></div>
          </div>
          <div className="mr-[3px]">{/* 18 ธ.ค. shift.py: ฝั่งยอดรวมขวากว่า ZORT 3 */}
            <div className="flex items-start justify-end gap-[30px] h-[60px]"><span className="font-semibold leading-[23px]">ส่วนลด</span><input disabled readOnly value="—" title="ท่อรายใบยังไม่ส่งส่วนลดของใบซื้อ — ไม่ใช่ 0" className={`${ช่อง} w-[259px] text-right`} /></div>
            <div className="flex items-start justify-end gap-[30px] h-[68px]">
              <span className="text-right leading-[23px]"><b>ค่าส่ง</b> <span className="text-[14px] text-[#868e96]">(ที่ถูกเก็บจากผู้ติดต่อ)</span><br /><label className="inline-flex items-center gap-1 text-[14px] cursor-not-allowed"><input type="checkbox" disabled className="w-[12px] h-[12px]" />ภาษีมูลค่าเพิ่ม <span className="text-[#868e96]" title="ท่อไม่ส่งว่าค่าส่งคิด VAT ไหม — ช่องไม่ติ๊กไม่ได้แปลว่าไม่มี">(ไม่รู้)</span></label></span>
              <input disabled readOnly value="—" title="ท่อรายใบยังไม่ส่งค่าส่งของใบซื้อ — ไม่ใช่ 0" className={`${ช่อง} w-[259px] text-right`} />
            </div>
            {['มูลค่ารวมก่อนภาษี', 'ภาษีมูลค่าเพิ่ม (7%)'].map((t) => (
              <div key={t} className="flex justify-end gap-[30px] h-[34px] items-center"><span className="font-normal">{t}</span>{/* 6 ธ.ค. ภาพ ZORT: ป้ายสองแถวนี้ตัวปกติ */}<span className="w-[259px] text-right pr-3" title="ท่อรายใบยังไม่ส่งช่องนี้ · ใบซื้อไม่รู้ประเภทภาษี จึงไม่คิดเอง">—</span></div>
            ))}
            <div className="mt-[9px] ml-auto max-w-[572px] h-[56px] relative left-[5px] bg-[#e9ecef] flex items-center justify-end gap-[30px] pr-3">
              <span className="font-semibold">มูลค่ารวมสุทธิ</span><span className="w-[247px] text-right text-[24px] font-semibold">{เงิน(d?.amount)}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-[30px] bg-white rounded-[6px] pl-[34px] pr-[50px] pt-[22px] pb-[23px]">{/* 19 ธ.ค.: เนื้อขึ้น 3 ท้ายเท่าเดิม */}{/* 18 ธ.ค. shift.py: เนื้อการ์ดสูงกว่า ZORT 3 · ขวา 1 */}{/* 6 ธ.ค. ภาพ ZORT /Buy/Edit: การ์ดสูง 184 · ป้าย 'วันที่ส่งสินค้า' (เดิมเขียน 'วันที่จัดส่ง' ไม่ตรง ZORT) */}
        <div className="pl-[19px]"><หัว รูป="🚚">ข้อมูลการจัดส่งสินค้า</หัว></div>{/* ภาพ ZORT 8 ธ.ค. 04:27: หัวการ์ดนี้เริ่ม x284 ของเรา x265 */}
        <div className="pl-[16px] -mt-[3px]">{/* ภาพ ZORT 23:44: ป้ายการ์ดนี้อยู่ขวากว่าเรา 16 · ช่องตรงแล้ว */}
        <แถว ป้าย="วันที่ส่งสินค้า" กว้างป้าย={174} สูง={54} ป้ายบน={3}>{ช่องวันที่('', 'ท่อไม่ส่งวันที่จัดส่งของใบซื้อ')}</แถว>
        <แถว ป้าย="Tracking No." กว้างป้าย={174} สูง={40} ป้ายบน={3}><input disabled readOnly value="" title="ท่อไม่ส่งเลขพัสดุของใบซื้อ" className={`${ช่อง} w-full max-w-[320px]`} /></แถว></div>
      </div>
      <div className="mt-[30px] mb-[13px] flex justify-between items-center">
        <Link href={กลับ} className="pl-[30px] text-[14px] text-[#868e96] hover:underline">กลับ</Link>
        <button type="button" disabled title={เหตุ} className="w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
      </div>
    </div>
  )
}

export default function EditPurchase() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
