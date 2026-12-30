'use client'
/* QR + บาร์โค้ด ของรหัสสินค้า/รหัสชุด — ZORT มีคู่นี้มุมขวาบนของหน้ารายละเอียด
 *
 * 🔴 **สามสถานะของบาร์โค้ด ห้ามยุบเหลือสอง** (กฎเดิมของจอพิมพ์ฉลาก /core/stock/print)
 *   ① ZORT มีบาร์โค้ดของรายการนี้      ⇒ พิมพ์ "ค่าบาร์โค้ดจริง"
 *   ② ZORT บอกว่าไม่มีบาร์โค้ด (noBarcode) ⇒ วาดจาก **รหัสสินค้า** แต่ต้องเขียนกำกับให้เห็น
 *      ⚠️ **ห้ามเอารหัสไปพิมพ์แทนเงียบ ๆ** — ฉลากที่ติดของไปแล้วสแกนได้เลขที่ไม่มีในระบบ
 *   ③ ยังไม่รู้ (ท่อหาไม่เจอรายการนี้)   ⇒ เขียนว่า "ยังไม่รู้" **ไม่ใช่ "ไม่มี"**
 *      ของจริง: ชุด 00073-11.8-NW ท่อตอบ missing ขณะที่ 03409-3 ตอบ noBarcode (ยิงจริง 14 ก.ย. 2569)
 *
 * ⚠️ QR เข้ารหัส **รหัสสินค้า** ไม่ใช่ลิงก์ — เพราะยังไม่รู้ว่า ZORT ใส่อะไรไว้ใน QR ของเขา
 *    ⇒ เขียนบนจอว่า QR นี้คือรหัสอะไร ไม่ปล่อยให้คนเดา
 */
import { useEffect, useState } from 'react'
import { code128auto, code128b, code128Svg } from '@/lib/barcode128'
import { qrEncode } from '@/lib/qr'

type State = 'loading' | 'have' | 'none' | 'unknown' | 'error' | 'missing'

/** `ชนิด="ชุด"` สำหรับหน้าสินค้าเป็นชุด — เส้น productlabels ครอบเฉพาะสินค้าเดี่ยว ⇒ รหัสชุดตกกอง missing เสมอ
 *  (ยิงจริง 17 ต.ค. 2569: 00073-30-KK มีอยู่ใน ZORT แต่ได้ missing · หัวไฟล์นี้จดชุด 00073-11.8-NW ไว้แล้วตั้งแต่ 14 ก.ย.)
 *  ⇒ บนหน้าชุด missing แปลว่า "เส้นนี้ไม่ครอบชุด" **ไม่ใช่** "ZORT ไม่มีรหัสนี้" */
export default function SkuCodes({ sku, ชนิด = 'สินค้า', แบบZORT = false, บาร์โค้ด = { w: 155, h: 27 }, โน้ตข้าง = false, โน้ตพับ = false, ยืดบาร์โค้ด = false, ห่างบาร์โค้ด }: {
  sku: string; ชนิด?: 'สินค้า' | 'ชุด'
  /** ขนาดบาร์โค้ดในโหมด แบบZORT — ZORT ใช้ไม่เท่ากันต่อจอ (วัด DOM 19 ต.ค. 2569): ชุด 155×27 · สินค้า 158×50
   *  ⚠️ วัดซ้ำ 20 ต.ค. 2569 ที่จอ 1280 CSS (dpr 1.25 แบบเครื่องวัด): ชุด 219×38 — ขนาดเปลี่ยนตามความกว้างจอ ⇒ จอชุดส่ง 219×38 เอง */
  บาร์โค้ด?: { w: number; h: number }
  /** ผังแบบ ZORT /Bundle/Details (อ่าน DOM 19 ต.ค. 2569): QR 150px ไม่มีหัว · บาร์โค้ด 155×27 ใต้ QR
   *  ⚠️ ที่มาของเลขบาร์โค้ด (กอง none/unknown/missing) ยังขึ้นครบ — ย่อเป็นบรรทัดเล็ก ไม่ตัดทิ้ง
   *  เพราะคนพิมพ์ฉลากต้องรู้ว่าสแกนแล้วได้รหัสสินค้า ไม่ใช่เลขบาร์โค้ด */
  แบบZORT?: boolean
  /** วางคำเตือนที่มาของบาร์โค้ดไว้ซ้ายของ QR (ที่ว่างตามจอ ZORT) แทนใต้บาร์โค้ด — ไม่ดันตารางข้างล่างลง · ยังเห็นเสมอ ไม่ซ่อน */
  โน้ตข้าง?: boolean
  /** (ใช้คู่ โน้ตข้าง · ไม่ส่ง = เหมือนเดิมทุกหน้า) คำเตือนที่มาบาร์โค้ดเหลือบรรทัดหัว ⚠️ + ⓘ ที่เห็นเสมอ กดแล้วเห็นข้อความเต็ม
   *  — แถว 65 /Bundle/Details (คุณ1 30 ธ.ค.): ZORT ไม่มีข้อความตรงนี้ ⇒ ย่อเข้า ⓘ ห้ามลบ ห้ามซ่อนหัวคำเตือน */
  โน้ตพับ?: boolean
  /** ยืดบาร์โค้ดเต็มกรอบ w×h (ไม่รักษาสัดส่วน) — ZORT /Bundle/Details วาดเต็ม 263 กว้างเท่ากรอบ (วัดภาพ 18 ธ.ค.) */
  ยืดบาร์โค้ด?: boolean
  /** ระยะ QR→บาร์โค้ด (px) โหมดแบบZORT · ไม่ส่ง = 12 เดิม */
  ห่างบาร์โค้ด?: number
}) {
  const [barcode, setBarcode] = useState<string | null>(null)
  const [state, setState] = useState<State>('loading')
  const [เปิดโน้ต, setเปิดโน้ต] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    let alive = true
    setState('loading'); setErr('')
    /* ⚠️ **ห้าม `.then(r => r.json())` ตรง ๆ** — ท่อตอบหน้า HTML ได้ (502/กำแพงล็อกอิน)
       แล้ว `json()` จะโยน `SyntaxError: Unexpected token '<'` ซึ่ง **ไม่ได้บอกอะไรกับคนขายของเลย**
       และอ่านเหมือนจอเราพัง ทั้งที่ฝั่งที่ล้มคือท่อ (ของจริง 5 ต.ค. 2569: `?productlabels=` ตอบ 502
       ทุกรูปของค่า 3 รอบติด ขณะที่ `list=bundles` ตอบ 200 JSON ⇒ ล้มเฉพาะเส้นนี้) */
    fetch(`/api/web/core?productlabels=${encodeURIComponent(sku)}`)
      .then(async (r) => {
        const ชนิด = r.headers.get('content-type') || ''
        if (!ชนิด.includes('json')) {
          throw new Error(`ท่อตอบเป็นหน้าเว็บ ไม่ใช่ข้อมูล (HTTP ${r.status})`)
        }
        if (!r.ok) throw new Error(`ท่อตอบว่าไม่สำเร็จ (HTTP ${r.status})`)
        return r.json()
      })
      .then((d) => {
        if (!alive) return
        if (d?.error) { setState('error'); setErr(String(d.error)); return }
        const row = Array.isArray(d?.rows) ? d.rows.find((x: { sku?: string }) => x?.sku === sku) : null
        /* 16 ต.ค. 2569 ท่อประกาศ (หลังแก้บั๊ก 502): missing = ZORT ตอบว่าไม่มีรหัสนี้ = **คำตอบ** · failed = ถามไม่สำเร็จ = ยังไม่รู้
           ⇒ แยกสองอย่างนี้ออกจากกัน · รหัสที่ failed ห้ามพิมพ์ฉลาก (ข้อความ unknown บอกอยู่แล้ว) */
        if (!row) {
          const ใน = (k: string) => Array.isArray(d?.[k]) && d[k].some((x: unknown) => (typeof x === 'string' ? x : (x as { sku?: string })?.sku) === sku)
          setState(ชนิด === 'สินค้า' && ใน('missing') && !ใน('failed') ? 'missing' : 'unknown'); return
        }
        if (typeof row.barcode === 'string' && row.barcode.trim()) { setBarcode(row.barcode.trim()); setState('have'); return }
        setState(row.noBarcode ? 'none' : 'unknown')
      })
      .catch((e) => { if (alive) { setState('error'); setErr(String(e)) } })
    return () => { alive = false }
  }, [sku])

  /* ค่าที่เอาไปวาดบาร์โค้ด: ค่าจริงถ้ามี · ไม่มีก็ใช้รหัสสินค้า **แล้วบอกว่าใช้รหัส** */
  const value = state === 'have' && barcode ? barcode : sku
  /* หัวคำเตือนสั้น (โน้ตพับ) — เฉพาะสถานะที่เป็นคำเตือน · loading/have สั้นอยู่แล้วไม่พับ */
  const หัวพับ = state === 'none' ? '⚠️ ZORT ไม่มีบาร์โค้ดของรายการนี้'
    : state === 'missing' ? '⚠️ ZORT ไม่มีรหัสนี้ในระบบ'
    : state === 'unknown' ? '⚠️ ยังไม่รู้ว่า ZORT มีบาร์โค้ดนี้ไหม'
    : state === 'error' ? '⚠️ ถามบาร์โค้ดไม่ได้ อย่าเพิ่งพิมพ์ฉลาก'
    : null
  const พับ = โน้ตข้าง && โน้ตพับ && หัวพับ !== null
  const bc = แบบZORT ? code128auto(value) : code128b(value)
  const qr = qrEncode(sku)

  return (
    <div className={แบบZORT ? `flex flex-col items-start gap-3${โน้ตข้าง ? ' relative' : ''}` : 'flex flex-wrap items-start gap-5'} style={แบบZORT ? { width: Math.max(150, บาร์โค้ด.w), ...(ห่างบาร์โค้ด != null ? { rowGap: ห่างบาร์โค้ด } : {}) } : undefined}>
      <div>
        {!แบบZORT && <p className="text-[11.5px] text-gray-500 mb-1">QR ของรหัสสินค้า</p>}
        {qr
          ? (
            <svg viewBox={/* แบบZORT: ตัดขอบขาวออก — canvas ของ ZORT 150px ไม่มีขอบ (มีขอบแล้วตัวรหัสเล็กกว่า ZORT) */ แบบZORT ? `2 2 ${qr.size} ${qr.size}` : `0 0 ${qr.size + 4} ${qr.size + 4}`} width={แบบZORT ? 150 : 104} height={แบบZORT ? 150 : 104}
              shapeRendering="crispEdges" className={แบบZORT ? 'bg-white' : 'border border-gray-200 rounded bg-white'}
              data-zone={แบบZORT && ชนิด === 'ชุด' ? 'ลาย QR — ข้อมูล (เนื้อใน QR ของ ZORT ไม่รู้ · CEO ใบ 1206-215158)' : undefined}>
              {/* ขอบขาว 2 โมดูลรอบนอก — ไม่มีขอบ เครื่องอ่านหาไม่เจอ (เหมือน quiet zone ของบาร์โค้ด) */}
              <rect x="0" y="0" width={qr.size + 4} height={qr.size + 4} fill="#fff" />
              {qr.modules.map((row, r) => row.map((v, c) => (v
                ? <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width="1" height="1" fill="#000" />
                : null)))}
            </svg>
          )
          : (
            <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1.5 max-w-[180px] leading-relaxed">
              รหัสนี้ยาวเกินกว่าจะทำ QR ได้ (เกิน 62 ไบต์) — ไม่วาดรูปหลอก
            </p>
          )}
        {!แบบZORT && <p className="text-[11.5px] text-gray-400 mt-1 max-w-[110px] break-all">{sku}</p>}
      </div>

      <div className={แบบZORT ? '' : 'min-w-[240px]'} style={แบบZORT ? { width: บาร์โค้ด.w } : undefined}>
        {!แบบZORT && <p className="text-[11.5px] text-gray-500 mb-1">บาร์โค้ด (Code 128)</p>}
        {bc.error
          ? (
            <p className="text-[12.5px] text-red-800 bg-red-50 border border-red-200 rounded px-2 py-1.5 leading-relaxed">
              วาดบาร์โค้ดไม่ได้: {bc.error} — <b>ห้ามพิมพ์ฉลากใบนี้</b>
            </p>
          )
          : (
            <>
              <div className={แบบZORT ? `bg-white${ยืดบาร์โค้ด ? ' [&>svg]:w-full [&>svg]:h-full' : ''}` : 'w-[240px] h-[52px] bg-white border border-gray-200 rounded px-1'}
                style={แบบZORT ? { width: บาร์โค้ด.w, height: บาร์โค้ด.h } : undefined}
                // eslint-disable-next-line react/no-danger
                dangerouslySetInnerHTML={{ __html: ยืดบาร์โค้ด ? code128Svg(bc, 30, แบบZORT ? 1 : undefined).replace('<svg ', '<svg preserveAspectRatio="none" ') : code128Svg(bc, 30) }} />
              <p className={แบบZORT ? 'text-[11px] text-gray-700 text-center' : 'text-[12.5px] text-gray-700 mt-1 font-mono break-all'}>{value}</p>
            </>
          )}

        {/* 🔴 ที่มาของเลขที่พิมพ์ — ส่วนที่ห้ามเงียบ */}
        <div className={โน้ตข้าง ? 'absolute right-full mr-5 top-[90px] w-[230px]' : ''} data-zone={โน้ตข้าง ? 'คำเตือนที่มาบาร์โค้ด (ZORT ไม่มี · ชั้นอนุมัติล่วงหน้า · 6 ธ.ค.)' : undefined}>
        {พับ && (
          <button type="button" onClick={() => setเปิดโน้ต((v) => !v)} aria-expanded={เปิดโน้ต}
            title={เปิดโน้ต ? 'กดเพื่อย่อ' : 'กดเพื่ออ่านที่มาของเลขบนบาร์โค้ดแบบเต็ม'}
            className={`text-left text-[11.5px] leading-[16px] mt-1 ${state === 'error' ? 'text-red-700' : state === 'unknown' ? 'text-gray-600' : 'text-amber-800'}`}>
            {หัวพับ} <span className="text-[#5a7ff8]">ⓘ</span>
          </button>
        )}
        {(!พับ || เปิดโน้ต) && <>
        {state === 'loading' && <p className="text-[11.5px] text-gray-400 mt-1">กำลังถามว่า ZORT มีบาร์โค้ดของรายการนี้ไหม…</p>}
        {state === 'have' && <p className="text-[11.5px] text-emerald-700 mt-1">✅ เลขนี้คือบาร์โค้ดที่ตั้งไว้ใน ZORT</p>}
        {state === 'none' && (
          <p className="text-[11.5px] text-amber-800 mt-1 leading-relaxed">
            ⚠️ <b>ZORT ไม่มีบาร์โค้ดของรายการนี้</b> — รูปข้างบนวาดจาก<b>รหัสสินค้า</b>
            {' '}สแกนแล้วจะได้ <span className="font-mono">{sku}</span> ไม่ใช่เลขบาร์โค้ด
          </p>
        )}
        {state === 'missing' && (
          <p className="text-[11.5px] text-amber-800 mt-1 leading-relaxed">
            ⚠️ <b>ZORT ตอบว่าไม่มีรหัสนี้ในระบบ</b> จึงไม่มีบาร์โค้ด — รูปข้างบนวาดจาก<b>รหัสสินค้า</b>
            {' '}สแกนแล้วจะได้ <span className="font-mono">{sku}</span>
          </p>
        )}
        {state === 'unknown' && (
          <p className="text-[11.5px] text-gray-600 mt-1 leading-relaxed">
            ⚠️ <b>ยังไม่รู้ว่า ZORT มีบาร์โค้ดของรายการนี้หรือไม่</b> {ชนิด === 'ชุด' ? '(ระบบดึงบาร์โค้ดได้เฉพาะสินค้าเดี่ยว ยังไม่ครอบสินค้าเป็นชุด)' : '(ท่อไม่พบรายการนี้ในชุดฉลาก)'}
            {' '}— <b>ไม่ได้แปลว่าไม่มี</b> · รูปข้างบนวาดจากรหัสสินค้า
          </p>
        )}
        {/* 🔴 ล้มแล้วต้องบอก **ผลที่ตามมา** ไม่ใช่แค่ชื่อข้อผิดพลาด
            รูปข้างบนยังวาดอยู่ (จากรหัสสินค้า) ⇒ ถ้าไม่เขียนตรงนี้ คนจะพิมพ์ฉลากไปติดของ
            แล้วสแกนได้เลขที่ไม่ใช่บาร์โค้ด — คลาสเดียวกับสถานะ ② ในหัวไฟล์ */}
        {state === 'error' && (
          <p className="text-[11.5px] text-red-700 mt-1 leading-relaxed">
            ⚠️ <b>ถามบาร์โค้ดจาก ZORT ไม่ได้</b> — {err}
            {' '}⇒ <b>ยังไม่รู้ว่ามีบาร์โค้ดหรือไม่</b> (ไม่ได้แปลว่าไม่มี) ·
            {' '}รูปข้างบนวาดจาก<b>รหัสสินค้า</b> สแกนแล้วได้ <span className="font-mono">{sku}</span>
            {' '}⇒ <b>อย่าเพิ่งพิมพ์ฉลากจากรูปนี้</b>
          </p>
        )}
        </>}
        </div>
      </div>
    </div>
  )
}
