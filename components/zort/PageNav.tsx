/* ไล่หน้าด้วย **เลขหน้า** — ของเดิมมีแค่ ← ก่อนหน้า / ถัดไป →
 *
 * 🔬 ทำไมต้องมี (วัดจอ ZORT จริง 16 ก.ย. 2569 · จอ `/Product/list`):
 *    ZORT ไล่หน้าด้วยเลขหน้าเสมอ (`1 2 3 … 73 74 … 143 144 145`) ⇒ คนที่ใช้ ZORT อยู่
 *    **กดข้ามไปหน้าที่ต้องการได้ในคลิกเดียว** และรู้ทันทีว่าทั้งชุดมีกี่หน้า
 *    ของเรามีแต่ปุ่มถัดไป ⇒ อยากดูหน้า 40 ต้องกด 39 ครั้ง = บังคับให้ลูกน้องปรับตัว (ผิดคำสั่งท่านประธาน)
 *
 * ⚠️ **ผังเลขหน้าของ ZORT ไม่ได้ลอกมาทั้งดุ้น** — ที่เห็นคือหน้าแรก (1-10 · กลาง 2 หน้า · ท้าย 3 หน้า)
 *    ยังไม่ได้ไปยืนยันว่าหน้าอื่นเรียงยังไง ⇒ **ห้ามเดาแล้วเขียนเหมือนพิสูจน์แล้ว**
 *    ตัวนี้ใช้ผังมาตรฐาน (หน้าแรก · หน้ารอบตัวเอง ±2 · หน้าสุดท้าย) ซึ่งกดข้ามได้เหมือนกัน
 *
 * 🔴 **สามสถานะของ "ทั้งชุดมีกี่ใบ"** — `total` เป็น `null`/`undefined` ได้ (ท่อบางเส้นไม่บอก)
 *    ⇒ ตอนนั้น **ห้ามคิดเลขหน้าสุดท้ายเอง** และห้ามเขียนว่า "หน้า 3 จาก 3"
 *       เหลือแค่ปุ่มก่อนหน้า/ถัดไป + เขียนตรง ๆ ว่ายังไม่รู้ว่ามีกี่หน้า
 */
'use client'
import { Fragment } from 'react'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

type Props = {
  /** แถวแรกของหน้านี้ (0 = หน้าแรก) */
  offset: number
  /** จำนวนแถวต่อหน้า — ต้องเป็นค่าที่ส่งไปที่ท่อจริง ๆ ไม่ใช่จำนวนแถวที่ได้กลับมา */
  perPage: number
  /** จำนวนทั้งชุดตามที่ท่อบอก · `null`/`undefined` = **ยังไม่รู้** (ห้ามแทนด้วย 0) */
  total?: number | null
  /** จำนวนแถวที่ได้จริงในหน้านี้ — ใช้ตัดสินว่ายังมีหน้าถัดไปไหมตอนไม่รู้ total */
  rowsOnPage: number
  onGo: (offset: number) => void
  /** มีตัวเลือก "จำนวนต่อหน้า" ด้วยไหม — ส่งมาเมื่อจอรองรับการเปลี่ยนจำนวนจริง ๆ เท่านั้น
   *  ⚠️ **เปลี่ยนแล้วต้องกลับหน้าแรกเสมอ** ไม่งั้น offset เดิมชี้กลางชุด แล้วคนงงว่าแถวหายไปไหน
   *     (จอที่เรียก onPerPage ต้องยิงใหม่ด้วย offset 0 พร้อมค่าใหม่ในรอบเดียวกัน —
   *      setState ไม่ทันในรอบเดียว จึงส่งค่าใหม่ไปกับคำสั่งโหลดตรง ๆ) */
  onPerPage?: (size: number) => void
  disabled?: boolean
}

/** ชุดจำนวนต่อหน้า — **ชุดเดียวกับ ZORT เป๊ะ** (อ่านจากจอจริง 16 ก.ย. 2569) */
export const PAGE_CHOICES = [10, 20, 50, 100]

/* 📏 วัดของจริง 16 ก.ย. 2569 บนแท็บเล็ต 820px: ปุ่มเลขหน้าเดิมสูง **27px**
   ร้านกดจากแท็บเล็ตที่เคาน์เตอร์ ⇒ เป้ากดควรใกล้ 40px (นิ้วคนกว้างกว่าเมาส์)
   ⚠️ ขยายด้วย padding ไม่ใช่ตัวอักษร — ตัวเลขใหญ่ขึ้นจะไม่เหมือน ZORT */
/* 📏 สี/ฟอนต์ตาม ZORT (วัด /Sell/list 17 ต.ค. 2569): Lato 12 #3e3e3e พื้นขาว ขอบ #adb5bd มุม 4
      หน้าปัจจุบัน = **พื้นเทา #dee2e6 ตัวหนังสือสีเดิม** — ZORT ไม่ใช้พื้นน้ำเงิน
   ✅ ตัดสินแล้ว 30 พ.ย. 2569 (CEO แทนท่านประธาน · ข้อ 3): จอ ≥1280 (xl) สูง 26–28 เหมือน ZORT (วัดภาพ /Buy/list 26) · จอแคบกว่า (แท็บเล็ตเคาน์เตอร์) คง ~35 เพื่อเป้ากดนิ้ว */
const BTN = "px-3 py-2.5 xl:px-2 xl:py-[7px] rounded border font-['Lato','Boon',sans-serif] text-[12px] leading-none disabled:opacity-40 disabled:cursor-not-allowed"
const PLAIN = `${BTN} bg-white border-[#adb5bd] text-[#3e3e3e] hover:bg-gray-50`
const HERE = `${BTN} xl:!px-[10px] bg-[#dee2e6] border-[#adb5bd] text-[#3e3e3e] disabled:!opacity-100` /* ZORT: ปุ่มหน้าปัจจุบันกว้างกว่าปุ่มอื่น 4px (DOM /Bundle/list 1 ธ.ค.: 1→230 · 2→263) */ // หน้าปัจจุบันกดไม่ได้แต่ต้องไม่จาง (ZORT ไม่จาง · วัดภาพ /Buy/list 30 พ.ย.)

/** หน้าที่จะโชว์: หน้าแรก · รอบตัวเอง ±2 · หน้าสุดท้าย (ที่เหลือเป็น …) */
function pagesToShow(cur: number, last: number): (number | '…')[] {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1)
  const near = [cur - 2, cur - 1, cur, cur + 1, cur + 2].filter((p) => p > 1 && p < last)
  const out: (number | '…')[] = [1]
  if (near[0] > 2) out.push('…')
  out.push(...near)
  if (near[near.length - 1] < last - 1) out.push('…')
  out.push(last)
  return out
}

/** 📏 ตัวแบ่งหน้าแบบ ZORT (อ่าน DOM 5 จอ 1 ธ.ค. 2569 ตอนอยู่หน้า 1):
 *  18 หน้า → 1–10 11 12 … 16 17 18 · 95 → 1–10 … 48 49 … 93–95 · 145 → 1–10 … 73 74 … 143–145
 *  614 → 1–10 … 308 309 … 612–614 · 1438 → 1–10 … 720 721 … 1436–1438 · 2–3 หน้า = ทุกหน้า
 *  ⇒ บล็อกแรก 10 หน้า + กลาง 2 หน้า (floor(n/2)+1 · ชนบล็อกแรกเลื่อนไปต่อท้าย) + ท้าย 3 หน้า
 *  ⚠️ ตอนอยู่หน้าอื่นยังไม่ได้วัด ZORT ⇒ บล็อก 10 หน้าเลื่อนตามหน้าปัจจุบัน (หน้าปัจจุบันต้องเห็นเสมอ) — วัดเมื่อมีโอกาส */
function pagesZORT(cur: number, last: number): (number | '…')[] {
  if (last <= 12) return Array.from({ length: last }, (_, i) => i + 1)
  const s0 = cur <= 5 ? 1 : Math.min(cur - 4, Math.max(1, last - 9))
  const first = Array.from({ length: Math.min(10, last) }, (_, i) => s0 + i)
  let m = Math.floor(last / 2) + 1
  if (m <= first[first.length - 1]) m = first[first.length - 1] + 1
  /* หน้า 1 อยู่ในชุดเสมอ (ผู้ตรวจ 08:07 P1 — อยู่หน้าลึก ๆ แล้วต้องกลับหน้าแรกได้ในคลิกเดียว) */
  const set = new Set<number>([1, ...first, m, m + 1, last - 2, last - 1, last].filter((p) => p >= 1 && p <= last))
  const ps = Array.from(set).sort((a, b) => a - b)
  const out: (number | '…')[] = []
  ps.forEach((p, i) => { if (i > 0 && p - ps[i - 1] > 1) out.push('…'); out.push(p) })
  return out
}

/** 📏 ตัวแบ่งหน้าการ์ดตารางในจอรายงาน ZORT (/Dashboard/*Report · ภาพปล่อย POST 7 ธ.ค. หน้า 1):
 *  47 หน้า (465 แถว) → 1–5 … 23 24 … 45–47 · 79 หน้า → 1–5 … 39 40 … 77–79 · 192 หน้า → 1–5 … 95 96 … 190–192
 *  ⇒ บล็อกแรก 5 หน้า + กลาง floor(แถว/(2×ต่อหน้า)) กับหน้าถัดไป + ท้าย 3 หน้า (กลางคิดจากจำนวนแถว ไม่ใช่จำนวนหน้า — 192 หน้าได้ 95 ไม่ใช่ 96)
 *  ⚠️ ตอนอยู่หน้าอื่นยังไม่ได้วัด ⇒ บล็อก 5 หน้าเลื่อนตามหน้าปัจจุบัน (หน้าปัจจุบันต้องเห็นเสมอ) */
function pagesรายงาน(cur: number, last: number, total: number, perPage: number): (number | '…')[] {
  if (last <= 8) return Array.from({ length: last }, (_, i) => i + 1)
  const s0 = cur <= 3 ? 1 : Math.min(cur - 2, Math.max(1, last - 4))
  const m = Math.max(1, Math.floor(total / (perPage * 2)))
  /* หน้า 79 ของ 79 (ภาพ 7 ธ.ค. 11:54): กลางเป็น 38 39 (หน้าแรกเป็น 39 40) ⇒ อยู่เลยกลางไปแล้ว = คู่กลางขยับลงหนึ่ง */
  const [g1, g2] = cur > m ? [m - 1, m] : [m, m + 1]
  const set = new Set<number>([1, ...Array.from({ length: 5 }, (_, i) => s0 + i), g1, g2, last - 2, last - 1, last].filter((p) => p >= 1 && p <= last))
  const ps = Array.from(set).sort((a, b) => a - b)
  const out: (number | '…')[] = []
  ps.forEach((p, i) => { if (i > 0 && p - ps[i - 1] > 1) out.push('…'); out.push(p) })
  return out
}

export default function PageNav({ offset, perPage, total, rowsOnPage, onGo, onPerPage, disabled, ผังZORT, ผังรายงาน, ไม่มีคำว่าจำนวน, โครงZORT, จุดชิดZORT }: Props & { /** 1 ม.ค. c22 (แถว 27 วัด3): เลขจำนวนแยก span 10px ชิด ⇒ จุดตัวปิดยาว ~23px แบบ ZORT (เดิม ~39px) — เลือกใช้ทีละจอ */ จุดชิดZORT?: boolean } & { /** โครงแถบเลขหน้าแบบ ZORT ตรงตัว (DOM /Sell/list zc1f/dom21 29 ธ.ค.): ปุ่ม inline-block ขวา 4 ล่าง 4 คั่นด้วยช่องว่างจริง · ... เป็นข้อความเปล่า · ป้ายขวาหดขึ้นบรรทัดใหม่ — เลือกใช้ทีละจอ */ โครงZORT?: boolean } & { /** ZORT บางจอ (/FileUpload/list ภาพ 19 ธ.ค.) ขึ้น N รายการ | จำนวนต่อหน้า ไม่มีคำว่า จำนวน นำหน้า */ ไม่มีคำว่าจำนวน?: boolean } & { /** การ์ดตารางในจอรายงาน ZORT: บล็อกแรก 5 หน้า · ไม่มีบรรทัด จำนวน N รายการ | จำนวนต่อหน้า */ ผังรายงาน?: boolean } & { /** โหมด ZORT แบบเต็ม: เลขหน้าซ้าย (ไม่มีลูกศร) · ขวา 'จำนวน N รายการ | จำนวนต่อหน้า [ ]' (วัด /Buy/list 30 พ.ย.) — เลือกใช้ทีละจอ */ ผังZORT?: boolean }) {
  const cur = Math.floor(offset / perPage) + 1
  const รู้จำนวนทั้งชุด = typeof total === 'number'
  const last = รู้จำนวนทั้งชุด ? Math.max(1, Math.ceil((total as number) / perPage)) : null
  /* ไม่รู้ total ⇒ เดาไม่ได้ว่าหน้านี้เป็นหน้าสุดท้ายไหม
     ใช้หลักฐานที่มี: ได้แถวเต็มหน้า = น่าจะยังมีต่อ · ไม่เต็ม = จบแล้ว */
  const มีหน้าถัดไป = รู้จำนวนทั้งชุด ? cur < (last as number) : rowsOnPage >= perPage

  /* 📏 29 ธ.ค. DOM ZORT /Sell/list (zc1f/dom21): กล่องเลขหน้า block nowrap ฟอนต์ 16 · ปุ่ม b/a inline-block
        margin 0 4 4 0 · padding 4 8 (หน้าปัจจุบันก็ 8) · ระหว่างปุ่มมีช่องว่างจริง ⇒ ระยะปุ่ม = กว้าง+4+ช่องว่าง
        "..." เป็นข้อความเปล่าคั่นด้วยช่องว่าง (ไม่ใช่ปุ่ม) · กล่องขวา span 'จำนวน N รายการ |' + label + select (ห่างซ้าย 5)
        กล่องเลขหน้าไม่หด ⇒ เลขหน้ายาว ป้ายขวาหดขึ้นบรรทัดใหม่ ('จำนวนต่อหน้า [ ]' ลงบรรทัดสอง) */
  if (เหมือนZORT && ผังZORT && โครงZORT && !ผังรายงาน) {
    const IB = 'inline-block mr-[4px] mb-[4px]'
    const HERE8 = `${BTN} bg-[#dee2e6] border-[#adb5bd] text-[#3e3e3e] disabled:!opacity-100`
    return (
      <div className="flex w-full items-start">
        <div className="shrink-0">
          <div className="overflow-hidden whitespace-nowrap text-[16px]">
            {/* "..." ของ ZORT ติดปุ่มทั้งสองข้าง ไม่มีช่องว่าง (ระยะปุ่มข้าม ... = 101 = กว้าง 53 + ขวา 4 + ข้อความ 44) */}
            {last !== null && total !== 0 && pagesZORT(cur, last).map((p, i, all) => (
              p === '…'
                ? <Fragment key={`gap${i}`}>...</Fragment>
                : <Fragment key={p}><button type="button" className={`${p === cur ? HERE8 : PLAIN} ${IB}`} aria-current={p === cur ? 'page' : undefined}
                    disabled={disabled || p === cur} onClick={() => onGo((p - 1) * perPage)}>{p}</button>{all[i + 1] === '…' ? null : ' '}</Fragment>
            ))}
            {last === null && <>
              <button type="button" className={`${PLAIN} ${IB}`} disabled={disabled || cur === 1} onClick={() => onGo(Math.max(0, offset - perPage))} aria-label="หน้าก่อนหน้า">‹</button>{' '}
              <button type="button" className={`${HERE8} ${IB}`} disabled aria-current="page">{cur.toLocaleString('th-TH')}</button>{' '}
              <button type="button" className={`${PLAIN} ${IB}`} disabled={disabled || !มีหน้าถัดไป} onClick={() => onGo(offset + perPage)} aria-label="หน้าถัดไป">›</button>
            </>}
          </div>
        </div>
        <div className="min-w-0 font-['Kanit','Boon',sans-serif] text-[14px] font-light text-[#868e96]">
          <span>{`${ไม่มีคำว่าจำนวน ? '' : 'จำนวน '}${รู้จำนวนทั้งชุด ? (total as number).toLocaleString('th-TH') : '—'} รายการ |`}</span>{' '}
          <span className="inline-block whitespace-nowrap">จำนวนต่อหน้า
            {onPerPage && (
              <select value={perPage} disabled={disabled} aria-label="จำนวนต่อหน้า" onChange={(e) => onPerPage(Number(e.target.value))}
                className="ml-[5px] font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2 py-1 bg-white">
                {PAGE_CHOICES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            )}
          </span>
        </div>
      </div>
    )
  }

  if (เหมือนZORT && ผังZORT) return (
    <div className="flex w-full items-center justify-between gap-3">
      {/* ผังรายงาน (ภาพ ZORT 7 ธ.ค.): ปุ่มห่าง 9 · ... ห่างข้างละ 11 · ปุ่มกว้าง 25 สูง 29 */}
      <div className={`flex flex-wrap items-center ${ผังรายงาน ? '' : 'shrink-0'} ${ผังรายงาน ? 'gap-[7px] [&>button]:!px-[8.5px] [&>button]:!py-[8px] [&>span]:px-[3px] [&>span]:!text-[13px] [&>span]:font-semibold' : 'gap-1'}`}>
        {/* ZORT: 0 รายการ = ไม่มีปุ่มเลขหน้าเลย (จอ /ZDocument/list · /MarketplaceProduct ว่าง 1 ธ.ค.) */}
        {last !== null && total !== 0 && (ผังรายงาน ? pagesรายงาน(cur, last, total as number, perPage) : pagesZORT(cur, last)).map((p, i) => (
          p === '…'
            ? <span key={`gap${i}`} className="font-['Lato','Boon',sans-serif] text-[12px] text-[#3e3e3e] select-none">...</span>
            : <button key={p} type="button" className={p === cur ? HERE : PLAIN} aria-current={p === cur ? 'page' : undefined}
                disabled={disabled || p === cur} onClick={() => onGo((p - 1) * perPage)}>{/* 18 ธ.ค. ภาพ ZORT /Contact/list: เลขหน้าไม่มีจุลภาค (1441 ไม่ใช่ 1,441) */}{p}</button>
        ))}
        {/* ไม่รู้จำนวนทั้งชุด ⇒ ทำปุ่มเลขทุกหน้าไม่ได้ แต่ต้องย้อนกลับได้ (ผู้ตรวจ GPT ชี้ 15:51) ⇒ ‹ หน้าปัจจุบัน › */}
        {last === null && <>
          <button type="button" className={PLAIN} disabled={disabled || cur === 1} onClick={() => onGo(Math.max(0, offset - perPage))} aria-label="หน้าก่อนหน้า">‹</button>
          <button type="button" className={HERE} disabled aria-current="page">{cur.toLocaleString('th-TH')}</button>
          <button type="button" className={PLAIN} disabled={disabled || !มีหน้าถัดไป} onClick={() => onGo(offset + perPage)} aria-label="หน้าถัดไป">›</button>
        </>}
      </div>
      {!ผังรายงาน && <span className="flex min-w-0 items-center gap-2 font-['Kanit','Boon',sans-serif] text-[14px] font-light text-[#868e96]">{/* ZORT: Kanit 14/300 (DOM /ZDocument/list 1 ธ.ค.) · 29 ธ.ค. zc1f/z21: ZORT แถบเลขหน้าไม่หด ป้ายนี้หดแทน (เลขหน้ายาว ⇒ ป้ายขึ้นสองบรรทัด · สั้นแบบ /Contact/list ⇒ บรรทัดเดียว) */}
        {จุดชิดZORT
          ? <span>{ไม่มีคำว่าจำนวน ? '' : 'จำนวน '}<span className="text-[10px] tracking-[-0.5px]">{รู้จำนวนทั้งชุด ? (total as number).toLocaleString('th-TH') : '—'}</span>{' รายการ | จำนวนต่อหน้า'}</span>
          : `${ไม่มีคำว่าจำนวน ? '' : 'จำนวน '}${รู้จำนวนทั้งชุด ? (total as number).toLocaleString('th-TH') : '—'} รายการ | จำนวนต่อหน้า`}{/* 29 ธ.ค. แถว 44: ข้อความก้อนเดียวแบบ DOM ZORT (เดิมเลขแยกโหนด ⇒ ตัวปิดภาพเห็นเลขเดี่ยวแล้วปิด ZORT ไม่ปิด) */}
        {onPerPage && (
          <select value={perPage} disabled={disabled} aria-label="จำนวนต่อหน้า" onChange={(e) => onPerPage(Number(e.target.value))}
            className="font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2 py-1 bg-white">
            {PAGE_CHOICES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        )}
      </span>}
    </div>
  )

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {/* 📐 โหมดเหมือน ZORT: ZORT ไม่เขียน 'หน้า x จาก y' (ปุ่มเลขหน้าบอกอยู่แล้ว) · ไม่รู้จำนวน = ยังเตือนเหมือนเดิม */}
      {!(เหมือนZORT && รู้จำนวนทั้งชุด) && <span className="text-[12.5px] text-gray-500 mr-1">
        {รู้จำนวนทั้งชุด
          ? <>หน้า {cur.toLocaleString('th-TH')} จาก {(last as number).toLocaleString('th-TH')}</>
          : <span className="text-amber-800">หน้า {cur.toLocaleString('th-TH')} · ยังไม่รู้ว่าทั้งชุดมีกี่หน้า (ท่อไม่ได้บอกจำนวนทั้งหมด)</span>}
      </span>}

      <button type="button" className={PLAIN} disabled={disabled || cur === 1}
        onClick={() => onGo(Math.max(0, offset - perPage))} aria-label="หน้าก่อนหน้า">{เหมือนZORT ? '‹' : '← ก่อนหน้า'}</button>

      {last !== null && pagesToShow(cur, last).map((p, i) => (
        p === '…'
          ? <span key={`gap${i}`} className="px-1 text-gray-400 select-none">…</span>
          : (
            <button key={p} type="button" className={p === cur ? HERE : PLAIN}
              /* 🔴 **หน้าที่กำลังอยู่เคยบอกด้วยสี + `disabled` เท่านั้น** (4 ต.ค. 2569)
                 `disabled` บอกได้แค่ว่า "กดไม่ได้" ไม่ได้บอกว่า "เพราะนี่คือหน้าปัจจุบัน"
                 ⇒ `aria-current="page"` คือคำตอบมาตรฐานของคำถามนั้น */
              aria-current={p === cur ? 'page' : undefined}
              disabled={disabled || p === cur} onClick={() => onGo((p - 1) * perPage)}>
              {p.toLocaleString('th-TH')}
            </button>
          )
      ))}

      <button type="button" className={PLAIN} disabled={disabled || !มีหน้าถัดไป}
        onClick={() => onGo(offset + perPage)} aria-label="หน้าถัดไป">{เหมือนZORT ? '›' : 'ถัดไป →'}</button>

      {onPerPage && (
        <>
          <span className="text-[12.5px] text-gray-500 ml-1">จำนวนต่อหน้า</span>
          <select value={perPage} disabled={disabled} aria-label="จำนวนต่อหน้า"
            onChange={(e) => onPerPage(Number(e.target.value))}
            className="font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2 py-1 bg-white">
            {PAGE_CHOICES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </>
      )}
    </div>
  )
}
