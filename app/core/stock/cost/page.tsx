'use client'
// สินค้า → ปรับต้นทุนสินค้าหลายรายการ (soon: product-cost) — งานกระดาน t_mu10s2ns
//
// ท่อที่ใช้ (gucut-web netlify/functions/core.mjs · ขึ้นระบบแล้ว 14 ก.ย. 2569):
//   GET  /api/core?zortproduct=<sku>   → {found, product:{id, sku, name, purchaseprice, ...}} · ถามไม่สำเร็จ = 502 + unknown
//   POST /api/core?updateproduct=1     ขาเข้าจากจอ: {ref, id, sku, cost, confirm?}
//        ⇒ ขาออกไป ZORT: Product/UpdateProduct?id=<id> {purchaseprice: String} (ท่อแปลงเอง)
//
// 🔴 ปุ่มส่งจริงปิด (REAL_SEND_ENABLED) — แก้ของจริงใน ZORT หลายรายการพร้อมกัน ต้องให้ท่านประธานอนุมัติจอนี้โดยเฉพาะ
// ⚠️ ZORT มีแค่ "ราคาซื้อที่ตั้งไว้" (purchaseprice) ไม่ใช่ต้นทุนเฉลี่ย — เขียนบอกบนจอ ห้ามเรียกว่า "ต้นทุนจริง"
// ⚠️ แก้ระบุด้วย id ของ ZORT ไม่ใช่ sku ⇒ ถาม ?zortproduct ก่อนทุกแถว · ตอนส่งจริงท่อยืนยัน id↔sku อีกรอบ
// ⚠️ สามสถานะแยกเสมอ: ถาม ZORT ไม่สำเร็จ (ไม่รู้) · ZORT ไม่มีรหัสนี้ · ทดลองไม่ผ่าน — ห้ามยุบรวมเป็น "ผิด"
// ⚠️ ผลทดลองผูกกับเนื้อหาที่วาง — แก้ข้อความแล้วต้องทดลองใหม่ (กันทดลองชุด A แล้วส่งจริงชุด B)
// ⚠️ เส้นทาง /core/stock/cost ชนะ /core/stock/[sku] เสมอ (Next.js ให้เส้นคงที่มาก่อน) — สินค้ารหัส "cost" จะเปิดหน้าสินค้าตรง ๆ ไม่ได้ (เหมือน "new")
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { PageHead, SearchRow, TableWrap, TH, TD } from '@/components/zort'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { ส่งจริงได้, เหตุที่ยังไม่เปิด } from '@/lib/real-send'
import { เลขอ้างอิงเอกสาร } from '@/lib/format'
import PillSend from '@/components/ui/PillSend'
import PageNav from '@/components/zort/PageNav'

/** 🔴 ห้ามเปิดจนกว่าท่านประธานอนุมัติจอนี้โดยเฉพาะ */
/* ⚠️ ค่าอยู่ที่ `lib/real-send.ts` ที่เดียว — **ห้ามเขียนค่าตายตรงนี้**
   เพราะค่านี้คือ *สถานะการอนุมัติของท่านประธาน* ไม่ใช่ค่าคงที่ของโค้ด
   (เขียนซ้ำหลายที่มาแล้ว 12 ไฟล์ ⇒ จอรายการซื้อพูดเท็จอยู่ 5 วัน · ใบ S4 19 ก.ย. 2569) */
const REAL_SEND_ENABLED = ส่งจริงได้('stock/cost')
const MAX_ROWS = 100
const CONCURRENCY = 3

type Line = { line: number; sku: string; cost: number }
type Problem = { line: number; text: string; error: string }
type State = 'wait' | 'running' | 'dry-ok' | 'same' | 'not-found' | 'unknown' | 'failed' | 'sent' | 'duplicate'
/** แถวตารางโหมด ZORT — สินค้าจริงจาก list=zortproducts · ไม่ใช่บรรทัดใบรับ/โอนแบบ ZORT */
type ZRow = { key: string; sku: string; name: string; onhand: number | null; buy: number | null }
type Row = Line & { state: State; message: string; id?: number; name?: string; current?: number | null }

/** แยกบรรทัดที่วางมาจาก Excel (แท็บ) หรือพิมพ์เอง (จุลภาค/ช่องว่าง) — คอลัมน์แรก = รหัส · คอลัมน์สุดท้าย = ต้นทุน */
function parse(text: string): { lines: Line[]; problems: Problem[] } {
  const lines: Line[] = []
  const problems: Problem[] = []
  const seen = new Map<string, number>()
  text.split(/\r?\n/).forEach((raw, i) => {
    const t = raw.trim()
    if (!t) return
    const n = i + 1
    /* 🔴 มีแท็บ (วางจาก Excel) = แยกด้วยแท็บอย่างเดียว — ห้ามแยกด้วยจุลภาค
          ไม่งั้น "1,290.50" ถูกหั่นเป็น 1 กับ 290.50 แล้วต้นทุนผิดเงียบ ๆ (เจอก่อน commit 14 ก.ย. 2569)
       ไม่มีแท็บ = รหัส + (จุลภาคหรือช่องว่าง) + ตัวเลขท้ายบรรทัด (ตัวเลขมีจุลภาคหลักพันได้) */
    let sku = ''
    let costRaw = ''
    if (t.includes('\t')) {
      const cols = t.split('\t').map((s) => s.trim()).filter(Boolean)
      if (cols.length >= 2) { sku = cols[0]; costRaw = cols[cols.length - 1] }
    } else {
      const m = t.match(/^(\S.*?)(?:\s*,\s*|\s+)(-?[\d,]*\.?\d+)$/)
      if (m) { sku = m[1].trim(); costRaw = m[2] }
    }
    if (!sku || !costRaw) {
      /* หัวตารางที่ติดมาจาก Excel — ข้ามเงียบ ๆ ได้เฉพาะบรรทัดแรก */
      if (n === 1 && t.includes('\t')) return
      problems.push({ line: n, text: t, error: 'ต้องมีรหัสสินค้าและต้นทุนในบรรทัดเดียวกัน' }); return
    }
    const costText = costRaw.replace(/,/g, '')
    /* หัวตารางที่ติดมาจาก Excel — ข้ามเงียบ ๆ ได้เฉพาะบรรทัดแรก */
    if (n === 1 && !/^[\d.]+$/.test(costText)) return
    if (!/^\d+(\.\d+)?$/.test(costText)) { problems.push({ line: n, text: t, error: 'ต้นทุนต้องเป็นตัวเลขไม่ติดลบ' }); return }
    if (seen.has(sku)) { problems.push({ line: n, text: t, error: `รหัส ${sku} ซ้ำกับบรรทัด ${seen.get(sku)} — ไม่รู้ว่าจะใช้ค่าไหน` }); return }
    seen.set(sku, n)
    lines.push({ line: n, sku, cost: Number(costText) })
  })
  return { lines, problems }
}

const STATE_TEXT: Record<State, [string, string]> = {
  wait: ['ยังไม่ได้ตรวจ', 'text-gray-400'],
  running: ['กำลังตรวจ…', 'text-gray-500'],
  'dry-ok': ['ผ่าน (ทดลอง — ยังไม่เข้า ZORT)', 'text-emerald-700'],
  same: ['เท่าเดิม — ไม่ส่ง', 'text-gray-500'],
  'not-found': ['ZORT ไม่มีรหัสนี้', 'text-amber-700'],
  unknown: ['ไม่รู้ผล — ถาม ZORT ไม่สำเร็จ', 'text-amber-700'],
  failed: ['ไม่ผ่าน', 'text-red-700'],
  sent: ['บันทึกแล้ว', 'text-emerald-700'],
  duplicate: ['เคยบันทึกแล้ว — ไม่ได้ส่งซ้ำ', 'text-gray-600'],
}

export default function ProductCostPage() {
  const [text, setText] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [ranFor, setRanFor] = useState('')
  const [busy, setBusy] = useState(false)
  const [runErr, setRunErr] = useState('')
  /* เลขอ้างอิงฐานสร้างฝั่งเบราว์เซอร์ครั้งเดียวต่อการเปิดหน้า (กันส่งซ้ำ · กัน hydration ไม่ตรง — ดูเหตุผลใน stock/new) */
  const [baseRef, setBaseRef] = useState('')
  useEffect(() => {
    setBaseRef(เลขอ้างอิงเอกสาร('PC'))
  }, [])

  const parsed = useMemo(() => parse(text), [text])
  const tooMany = parsed.lines.length > MAX_ROWS
  const fresh = ranFor !== '' && ranFor === text

  const runRow = useCallback(async (l: Line, confirm: boolean): Promise<Row> => {
    try {
      const f = await fetch(`/api/web/core?zortproduct=${encodeURIComponent(l.sku)}`)
      const j = await f.json().catch(() => null)
      if (!j || j.fallthrough) return { ...l, state: 'unknown', message: j?.fallthrough ? 'ท่อยังไม่มีเส้น zortproduct (ท่อรุ่นเก่า)' : `ท่อตอบอ่านไม่ออก (HTTP ${f.status})` }
      if (!f.ok || j.ok === false) return { ...l, state: 'unknown', message: j.error || `HTTP ${f.status}` }
      if (!j.found || !j.product) return { ...l, state: 'not-found', message: 'ไม่มีสินค้ารหัสนี้ตรงตัวใน ZORT' }
      const p = j.product
      const current = p.purchaseprice === null || p.purchaseprice === undefined ? null : Number(p.purchaseprice)
      const base = { ...l, id: Number(p.id), name: String(p.name ?? ''), current }
      if (current !== null && current === l.cost) return { ...base, state: 'same', message: '' }
      const u = await fetch('/api/web/core?updateproduct=1', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ref: `${baseRef}-${l.sku}`, id: base.id, sku: l.sku, cost: l.cost, ...(confirm ? { confirm: true } : {}) }),
      })
      const r = await u.json().catch(() => null)
      if (!r) return { ...base, state: 'unknown', message: `ท่อตอบอ่านไม่ออก (HTTP ${u.status}) — ห้ามส่งซ้ำจนกว่าจะเช็คใน ZORT` }
      if (r.unknown) return { ...base, state: 'unknown', message: `${r.error ?? ''} — ห้ามส่งซ้ำจนกว่าจะเช็คใน ZORT` }
      if (r.duplicate) return { ...base, state: 'duplicate', message: '' }
      if (r.ok && r.dryRun) return { ...base, state: 'dry-ok', message: '' }
      if (r.ok) return { ...base, state: 'sent', message: r.message ?? '' }
      return { ...base, state: 'failed', message: r.error ?? 'ไม่ผ่าน' }
    } catch (e) {
      return { ...l, state: 'unknown', message: `ส่งไม่สำเร็จ — ${String(e instanceof Error ? e.message : e)}` }
    }
  }, [baseRef])

  const run = useCallback(async (confirm: boolean) => {
    if (!parsed.lines.length || tooMany || !baseRef) return
    setBusy(true); setRunErr('')
    const snapshot = text
    const out: Row[] = parsed.lines.map((l) => ({ ...l, state: 'wait', message: '' }))
    setRows([...out])
    try {
      let next = 0
      const worker = async () => {
        while (next < out.length) {
          const i = next++
          out[i] = { ...out[i], state: 'running' }
          setRows([...out])
          out[i] = await runRow(parsed.lines[i], confirm)
          setRows([...out])
        }
      }
      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, out.length) }, worker))
      if (!confirm) setRanFor(snapshot)
      else setRanFor('')
    } catch (e) {
      setRunErr(String(e instanceof Error ? e.message : e))
    } finally { setBusy(false) }
  }, [parsed, tooMany, baseRef, text, runRow])

  const count = (s: State) => rows.filter((r) => r.state === s).length
  const blocking = count('failed') + count('unknown') + count('not-found')
  const canSend = fresh && count('dry-ok') > 0 && blocking === 0 && parsed.problems.length === 0

  /* 📐 โหมด ZORT (REA ev_07f42dc5 · /Product/GetEditCostProduct 1 ธ.ค. · CEO 12:51):
     ZORT แก้ต้นทุน **รายบรรทัดใบรับ/โอน (TF-)** — ZORT Open API ไม่มีเส้นแก้ต้นทุนรายใบ ⇒ ปุ่มบันทึกปิดพร้อมเหตุ
     CEO 12:52: **ติดข้อจำกัด API** — ต้นทุนรายใบ TF ไม่มีทั้งในกระจก (transfers เก็บแค่หัวใบ · stock_moves 0 แถว) และใน ZORT Open API
     ⇒ มติ 5 ก.ย. เดียวกับกระเป๋าเงิน: **ไม่ทำตารางเปล่า** · ทำแค่หัว/ปุ่ม/ระยะให้ตรง ZORT
     เครื่องมือวาง Excel → ราคาซื้อตั้งต้น (purchaseprice · API ทางการ · ของจริงที่ใช้ได้) คงไว้ใต้หัว — **ไม่ได้เปลี่ยนต้นทุนรายใบใน ZORT** */
  /* 20 ธ.ค. ค่ำ c2 (คุณ1 511c8927 · เกณฑ์ผังก่อน): ปุ่ม 3 ปุ่มตามภาพ z20_gec — ขอบ x1051–1183 · 1200–1318 · 1336–1382 · บน y180 สูง 28
     ห่าง 17 · ขวาเข้าจากขอบตาราง 13 · ตัวอักษรเข้ม #3e3e3e (ของเดิม px10 เทา ห่าง 8 ⇒ กว้างเกิน/เลยขวา) */
  const ปุ่มZ = "font-['Kanit',sans-serif] text-[12px] h-[28px] px-[8px] border border-[#adb5bd] rounded-[4px] bg-white text-[#3e3e3e] cursor-not-allowed"
  const เหตุบันทึก = 'ปิดไว้ — ต้นทุนรายใบรับ/โอนไม่มีใน ZORT Open API และในกระจกของเรา (ห้ามเขียนผ่านเส้นภายในของ ZORT) · แก้ราคาซื้อตั้งต้นได้ด้วยเครื่องมือวาง Excel ข้างล่าง'
  /* 📐 20 ธ.ค. ค่ำ c2 (คุณ1 511c8927 · เกณฑ์ผังก่อน "เอาหน้าตาเหมือนก่อน"): ZORT = ตาราง 100 แถว + ช่องราคา/หน่วยทุกแถว
     ⇒ โหมด ZORT ทำผังตาราง โดยเติมแถวด้วย **สินค้าจริง** จาก list=zortproducts (เส้นเดิมของจอรายการสินค้า · GET อ่านอย่างเดียว)
     ⚠️ ไม่ใช่ข้อมูลชุดเดียวกับ ZORT: แถวเขาคือบรรทัดใบรับ/โอน (TF-…) ซึ่งเราไม่มี (CEO 12:52) ⇒ ช่อง "รายการ" เป็น — พร้อมเหตุ
        · "จำนวน" = คงเหลือรอบซิงก์สินค้าล่าสุด · ช่องราคา/หน่วยว่างเหมือน ZORT และอ่านอย่างเดียว (ราคาซื้อตั้งต้นปัจจุบันอยู่ใน title)
        · ไม่เพิ่มการบันทึกใด ๆ — ปุ่มยังปิดพร้อมเหตุเดิม · ไม่แตะ SKU ใด (แสดงอย่างเดียว)
     เครื่องมือวาง Excel เดิม **ไม่ลบ** — ย้ายไปหลังปุ่ม "เครื่องมือวาง Excel" มุมขวาของหัวจอ กดแล้วเปิดใต้แถวปุ่ม
     ระยะจากภาพ z20_gec (VH4738): หัวจอหมึก y82–114 · ช่องค้น y122–158 · ปุ่ม y180–208 · ตาราง x230–1395 เริ่ม y232
        หัวตาราง 44 · แถวละ 42 · คอลัมน์เริ่ม 230/350/550/950/1051 · ช่องราคา 168×26 ขอบ #767676 ห่างบนแถว 8
        ของเดิม (vh_gec): หัวจอ y90 · ช่องค้น y140 · ปุ่ม y212 ⇒ ยกขึ้น 8/18/32 */
  const [zq, setZq] = useState('')
  const [zRows, setZRows] = useState<ZRow[]>([])
  const [zLoading, setZLoading] = useState(false)
  const [zErr, setZErr] = useState('')
  const [zOff, setZOff] = useState(0)
  const [zTotal, setZTotal] = useState<number | null>(null)
  const [zqUsed, setZqUsed] = useState('') // คำค้นที่โหลดสำเร็จล่าสุด — ปุ่มเลขหน้าใช้คำนี้ ไม่ใช่คำที่พิมพ์ค้างยังไม่กด Enter
  const zSeq = useRef(0) // ทิ้งผลที่ตอบกลับช้ากว่าคำขอใหม่
  const [เปิดExcel, setเปิดExcel] = useState(false)
  const loadZ = useCallback(async (qText: string, off = 0) => {
    const my = ++zSeq.current
    setZLoading(true); setZErr('')
    try {
      const qs = new URLSearchParams({ list: 'zortproducts', limit: '100', offset: String(off) })
      if (qText.trim()) qs.set('q', qText.trim())
      const r = await fetch(`/api/web/core?${qs}`)
      const j = await r.json().catch(() => null)
      if (my !== zSeq.current) return
      if (!r.ok || !j || j.error || !Array.isArray(j.rows)) throw new Error(j?.error ?? `HTTP ${r.status}`)
      setZRows(j.rows.map((x: Record<string, unknown>, k: number) => ({
        key: String(x.zortId ?? `${x.sku ?? ''}-${k}`),
        sku: x.sku == null ? '' : String(x.sku), name: String(x.name ?? ''),
        onhand: typeof x.onhand === 'number' ? x.onhand : null,
        buy: typeof x.purchasePrice === 'number' ? x.purchasePrice : null,
      })))
      setZOff(off)
      setZqUsed(qText)
      setZTotal(typeof j.total === 'number' ? j.total : null)
    } catch (e) {
      if (my === zSeq.current) { setZErr(String(e instanceof Error ? e.message : e)); setZRows([]) }
    } finally { if (my === zSeq.current) setZLoading(false) }
  }, [])
  useEffect(() => { if (เหมือนZORT) void loadZ('') }, [loadZ])

  const หัวZORT = เหมือนZORT ? (
    <div className="pl-[24px] pr-[39px] pt-[16px]">
      <div className="flex items-start justify-between gap-3">
        {/* 📐 z96 (dep0600 VH4738): หมึกหัวจอ ZORT x232–425 y82–114 (กว้าง 193) · ของเรา 28px ได้ 232–412 y82–112 ⇒ 30px (180×30/28≈193) · top 1px ให้ขอบบนคง 82 */}
        <h1 className="font-['Kanit',sans-serif] text-[30px] font-medium text-[#3e3e3e] leading-[42px] relative top-[1px]">ปรับต้นทุนสินค้า</h1>
        <button type="button" onClick={() => setเปิดExcel((v) => !v)} aria-expanded={เปิดExcel}
          title="เครื่องมือของเรา: แก้ราคาซื้อตั้งต้นจาก Excel หลายรายการ (ไม่ใช่ต้นทุนรายใบ)"
          className="zort-note-inline mt-[12px] text-[12px] text-[#337ab7] hover:underline">{/* 1 ม.ค. c15: ZORT ไม่มีลิงก์นี้ (ตัวปิด c2c ต้องตรงทุกคำ · ภาพ s2200 หมึก x1302–1394 y81 ฝั่งเราเดียว) ⇒ ไว้หลังปุ่ม ⓘ แบบหมายเหตุอื่น ไม่ลบเครื่องมือ */}{เปิดExcel ? 'ปิดเครื่องมือวาง Excel' : 'เครื่องมือวาง Excel'}</button>
      </div>
      <SearchRow value={zq} onChange={setZq} onSubmit={() => void loadZ(zq, 0)} zortPlaceholder="ค้นหา" placeholder="ค้นรหัสหรือชื่อสินค้า (กด Enter)" />
      {/* 31 ธ.ค. c15 (ภาพทางการ dep0600/z96 · lshot2k VH4738): ขอบปุ่ม ZORT x1051–1183 · 1200–1318 · 1336–1382 — ของเรา 1049–1180 · 1198–1317 · 1335–1381
          ⇒ ขวาเข้า 12 · ปุ่ม 1 กว้าง 133 · ปุ่ม 2 กว้าง 119 ห่างปุ่ม 1 16 (ตัวอักษร/ข้อความเดิม ไม่ย่อ) */}
      <div className="flex justify-end gap-[17px] mr-[12px] mb-[24px]">
        <button type="button" disabled title={เหตุบันทึก} className={`${ปุ่มZ} w-[133px] !px-0`}>ใช้ราคาซื้อตั้งต้นทั้งหมด</button>
        <button type="button" disabled title={เหตุบันทึก} className={`${ปุ่มZ} w-[119px] !px-0 -ml-px`}>ใช้ราคาทุนสินค้าเฉลี่ย</button>
        <button type="button" disabled title={เหตุบันทึก} className={ปุ่มZ}>บันทึก</button>
      </div>
    </div>
  ) : null
  const ตารางZORT = เหมือนZORT ? (
    <div className="pl-[24px] pr-[39px] pb-[24px]">
      <TableWrap แถว38={false}>
        <table className="w-full table-fixed">
          <thead><tr>
            <th className={TH} style={{ width: 120 }}>รายการ</th>
            <th className={TH} style={{ width: 200 }}>รหัสสินค้า</th>
            <th className={TH} style={{ width: 400 }}>ชื่อสินค้า</th>
            <th className={TH} style={{ width: 101 }}>จำนวน</th>{/* 1 ม.ค. c15: กลับเป็น 101 — ZORT ตารางกว้างตามเนื้อหา ภาพ m1610 (ตัวปิด c1 แทนหัวเป็น •••••) หัวแคบลงจึงได้ 96 · ภาพ s2200 ตัวปิด c2c โชว์หัวจริง จำนวน 959→ราคา/หน่วย 1060 = 101 ตรงค่าเดิม */}
            <th className={TH}>ราคา/หน่วย</th>
          </tr></thead>
          <tbody>
            {zRows.map((r) => (
              <tr key={r.key} style={{ height: 42 }}>
                <td className={`${TD} text-[#adb5bd]`} title="เลขใบรับ/โอนรายบรรทัดไม่มีในข้อมูลของเรา (ZORT Open API ไม่ให้)">—</td>
                {/* 20 ธ.ค. ค่ำ c2 (วัด1 round39 สูงต่าง 949): ชื่อยาวตัดเป็น 2 บรรทัด ⇒ แถว 56–62 แทน 42 · ZORT ทุกแถว 42
                    ⇒ บรรทัดเดียว ตัดท้ายด้วย … ชื่อเต็มอยู่ใน title (ไม่ทิ้งข้อมูล) */}
                <td className={`${TD} whitespace-nowrap overflow-hidden text-ellipsis`} title={r.sku}>{r.sku || <span className="text-[#adb5bd]">ไม่มีรหัส</span>}</td>
                <td className={`${TD} whitespace-nowrap overflow-hidden text-ellipsis`} title={r.name}>{r.name}</td>
                <td className={`${TD} whitespace-nowrap`} title="คงเหลือ (รอบซิงก์สินค้าล่าสุด)">{r.onhand === null ? '—' : r.onhand.toLocaleString('en-US')}</td>
                <td className={TD}>
                  <input type="text" readOnly value="" aria-label={`ราคา/หน่วย ${r.sku}`}
                    title={`${เหตุบันทึก}${r.buy === null ? '' : ` · ราคาซื้อตั้งต้นปัจจุบัน ${r.buy.toLocaleString('en-US')}`}`}
                    className="block w-[168px] h-[26px] px-1 border border-[#767676] rounded-[1.5px] bg-white text-[14px] cursor-not-allowed" />{/* 31 ธ.ค. c15: มุมช่อง ZORT ตัดมุม 1 จุด (ภาพ z96) · ลองบน dev 0/1/1.25/1.5/2/3px — 1.5px พิกเซลต่าง (เกณฑ์ 40) ในคอลัมน์ช่องน้อยสุด 390→197 */}
                </td>
              </tr>
            ))}
            {!zRows.length && (
              <tr style={{ height: 42 }}><td colSpan={5} className={`${TD} text-center text-[#868e96]`}>
                {zLoading ? 'กำลังโหลดสินค้า…' : zErr ? `โหลดรายการสินค้าไม่สำเร็จ — ${zErr}` : 'ไม่พบสินค้า'}
              </td></tr>
            )}
          </tbody>
        </table>
      </TableWrap>
      {/* 20 ธ.ค. ค่ำ c2: ZORT มีแถบเลขหน้าใต้ตาราง (ภาพ z20_gec ปุ่มเลข y4496–4523 · ห่างตาราง 20 · ไม่มีข้อความจำนวนรายการด้านขวา)
          ⇒ ใช้ PageNav ผังZORT เลขหน้าจริงจาก total ของท่อ (กดไปหน้าอื่นได้จริง) · ซ่อนข้อความขวา · เว้นล่าง 28 ให้ท้ายหน้าตรง ZORT */}
      {/* 28 ธ.ค. c5: ระยะปุ่มเลขหน้าตามภาพ ZORT r2112/z96 — ปุ่มกว้าง 25 (หน้าปัจจุบันก็ 25 ไม่กว้างกว่า) · ปุ่มถัดไปทุก 33.33px (ห่าง ~8.33) · ... กินที่ 25 ระหว่างปุ่ม (ของเดิมห่าง 4 ปุ่มแรก 29) */}
      <div className="mt-[20px] mb-[28px] min-h-[28px] [&>div>span]:hidden [&>div>div:first-child]:!gap-[8.33px] xl:[&>div>div:first-child>button]:!px-2 [&>div>div:first-child>span]:px-[0.67px]">
        <PageNav ผังZORT offset={zOff} perPage={100} total={zTotal} rowsOnPage={zRows.length} disabled={zLoading}
          onGo={(off) => void loadZ(zqUsed, off)} />
      </div>
    </div>
  ) : null

  return (
    <>
    {หัวZORT}
    {(!เหมือนZORT || เปิดExcel) && (
    <div className={เหมือนZORT ? 'px-4 md:px-6 pb-6 max-w-[1000px]' : 'p-4 md:p-6 max-w-[1000px]'}>
      <PageHead
        title={เหมือนZORT ? <span className="text-[16px]">แก้ราคาซื้อตั้งต้นจาก Excel (เครื่องมือของเรา — ไม่ใช่ต้นทุนรายใบ)</span> : "ปรับต้นทุนสินค้า"}
        summary={<>แก้ราคาซื้อที่ตั้งไว้ใน ZORT หลายรายการพร้อมกัน{' | '}<span className="text-gray-400">ครั้งละไม่เกิน {MAX_ROWS} รายการ</span></>}
        actions={<Link href="/core/stock" className="text-[12.5px] text-[#337ab7] hover:underline">← กลับหน้าคลังสินค้า</Link>}
      />

      <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
        ⚠️ ZORT มีแค่ <b>ราคาซื้อที่ตั้งไว้</b> ไม่ใช่ต้นทุนเฉลี่ยจากการรับของจริง · แก้แล้วมีผลกับกำไรที่คำนวณจากราคาซื้อนี้
        · ส่งเฉพาะรายการที่ต้นทุนเปลี่ยน · ตอนส่งจริงท่อจะถาม ZORT อีกรอบว่า id ยังเป็นรหัสเดิม ไม่ตรงจะไม่แก้
      </div>

      {/* 🔬 **เทียบกับจอ ZORT ตัวจริง** — ใบงานยืน t_mu2u9mym · อ่านอย่างเดียว 16 ก.ย. 2569
          `/Product/GetEditCostProduct` (เข้าจากลิงก์ "ปรับต้นทุนสินค้า" ในจอรายการสินค้าของ ZORT)
          วัดมาได้: ตาราง 100 แถว · ทุกแถวมีช่องแก้ราคา 1 ช่อง (`TxtPurchasePrice`) · มีช่องค้นหาเร็ว
          หัวคอลัมน์: รายการ · รหัสสินค้า · ชื่อสินค้า · **จำนวน** · **ราคา/หน่วย**
          ✅ **18 ก.ย. 2569 พิสูจน์แล้วว่า "คนละการกระทำ" จริง** (อ่านโค้ดจอเขา ไม่ได้กดปุ่มใด ๆ)
             · แต่ละแถวของ ZORT คือ **บรรทัดการเคลื่อนไหวสต็อก ไม่ใช่ตัวสินค้า** — แถวแรกที่เห็นคือใบ `TF-2022…`
               จำนวน 5 และช่องราคามี `data-id` เป็น **stockmovementid** (`data-pid` แยกเป็นรหัสสินค้าอีกช่อง)
             · ปุ่มบันทึกของเขาเรียก `SavePurchasePrice()` ⇒ POST `/Product/EditCostProduct`
               ส่งเป็น `{ id, totalprice }` = **ราคารวมของบรรทัดนั้น** ไม่ใช่ราคาต่อหน่วยของสินค้า
             · ปุ่ม "คัดลอกราคาเฉลี่ย" เรียก `/Product/dogetCalculateProductCostByStockMovements`
               พร้อม `stockmovementids` ⇒ **ต้นทุนเฉลี่ยของเขาคำนวณจากการเคลื่อนไหวสต็อก**
             ⇒ ท่อของเราเขียน `purchaseprice` ของตัวสินค้า ⇒ **คนละการกระทำกับจอ ZORT แน่นอนแล้ว**
                ไม่ใช่ "ยังไม่รู้" อีกต่อไป · เหตุผลที่ยังปิดปุ่มส่งจริงจึงหนักแน่นขึ้น ต้องให้ท่านประธานตัดสินว่าต้องการอันไหน */}
      <div className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
        <b>จอนี้ทำงานไม่เหมือนจอ ZORT — ตั้งใจให้ต่าง</b> (เทียบของจริง 16 ก.ย. 2569)
        <ul className="list-disc ml-5 mt-1 space-y-0.5">
          <li>ZORT: ตาราง <b>100 แถว</b> แก้ราคาทีละช่องในแถว + ช่องค้นหาเร็ว — <b>วางจาก Excel ไม่ได้</b></li>
          <li>ของเรา: วางรายการทีเดียวได้ถึง {MAX_ROWS} รายการ · <b>ต้องทดลองก่อนทุกครั้ง</b> · ตอนส่งจริงยืนยันรหัสกับ ZORT อีกรอบ</li>
          <li>
            🔴 <b>สองจอนี้ทำคนละอย่างกัน — พิสูจน์แล้ว 18 ก.ย. 2569</b> (อ่านโค้ดจอ ZORT ไม่ได้กดปุ่ม):
            {' '}แต่ละแถวของ ZORT คือ<b>บรรทัดการเคลื่อนไหวสต็อก</b> (เช่นใบโอน TF-…) และสิ่งที่เขาบันทึกคือ
            {' '}<b>ราคารวมของบรรทัดนั้น</b> ส่วนปุ่มคัดลอกราคาเฉลี่ยของเขาคิดจาก<b>การเคลื่อนไหวสต็อก</b>
            {' '}· จอนี้แก้ <b>ราคาซื้อของตัวสินค้า</b> ⇒ ผลลัพธ์ไม่เหมือนกัน
            {' '}<b>ปุ่มส่งจริงจึงยังปิดอยู่ จนกว่าท่านประธานจะบอกว่าต้องการแบบไหน</b>
          </li>
        </ul>
      </div>

      <div className="bg-white border border-gray-200 rounded-md p-4 mb-3">
        <label className="block">
          <span className="text-[12.5px] text-gray-700">วางจาก Excel ได้เลย — <b>คอลัมน์แรกรหัสสินค้า · คอลัมน์สุดท้ายต้นทุน</b> บรรทัดละ 1 รายการ</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8}
            placeholder={'00313\t450\n00627\t1290.50\n02779, 85'}
            className="w-full border border-gray-300 rounded px-3 py-2 text-[12.5px] font-mono mt-2" />
        </label>
        <p className="text-[12.5px] text-gray-600 mt-1">
          อ่านได้ <b>{parsed.lines.length}</b> รายการ
          {parsed.problems.length > 0 && <> · บรรทัดผิด <b className="text-red-700">{parsed.problems.length}</b></>}
          {tooMany && <b className="text-red-700"> · เกิน {MAX_ROWS} รายการ — แบ่งวางหลายรอบ</b>}
        </p>
        {parsed.problems.length > 0 && (
          <ul className="text-[12.5px] text-red-800 mt-2 space-y-0.5">
            {parsed.problems.slice(0, 30).map((p) => <li key={p.line}>บรรทัด {p.line}: {p.error} <span className="text-gray-400 font-mono">({p.text.slice(0, 40)})</span></li>)}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-3">
        <button onClick={() => run(false)} disabled={busy || !parsed.lines.length || tooMany || !baseRef}
          className="text-[14px] font-semibold text-gray-800 bg-white border-2 border-gray-300 rounded-full px-6 py-2 disabled:opacity-50 hover:bg-gray-50">
          {busy ? 'กำลังตรวจกับ ZORT…' : `🧪 ตรวจ + ทดลองแก้ ${parsed.lines.length} รายการ (ยังไม่เข้า ZORT)`}
        </button>
        <PillSend พร้อมส่งจริง={canSend && REAL_SEND_ENABLED} กำลังส่ง={busy}
          onClick={() => run(true)}>บันทึกต้นทุนเข้า ZORT</PillSend>
        {!REAL_SEND_ENABLED
          ? <span className="text-[12.5px] text-amber-800"><b>ยังไม่เปิดให้แก้จริง</b> — {เหตุที่ยังไม่เปิด('stock/cost')}</span>
          : !canSend && rows.length > 0 && <span className="text-[12.5px] text-gray-500">
            {!fresh ? 'ข้อความเปลี่ยนหลังทดลอง — ต้องทดลองใหม่' : 'ต้องไม่มีรายการที่ไม่ผ่าน/ไม่รู้ผล/ไม่มีใน ZORT และไม่มีบรรทัดผิด'}
          </span>}
      </div>

      {runErr && <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-3">หยุดกลางทาง — {runErr} · รายการที่ขึ้นว่า &ldquo;ยังไม่ได้ตรวจ&rdquo; ยังไม่ถูกส่ง</div>}

      {rows.length > 0 && (
        <>
          <p className="text-[12.5px] text-gray-700 mb-2">
            ผ่าน <b className="text-emerald-700">{count('dry-ok') + count('sent')}</b> · เท่าเดิม <b>{count('same')}</b>
            {' · '}ไม่มีใน ZORT <b className="text-amber-700">{count('not-found')}</b> · ไม่รู้ผล <b className="text-amber-700">{count('unknown')}</b>
            {' · '}ไม่ผ่าน <b className="text-red-700">{count('failed')}</b>{count('duplicate') > 0 && <> · เคยบันทึกแล้ว <b>{count('duplicate')}</b></>}
          </p>
          <div className="bg-white border border-gray-200 rounded-md overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead><tr className="text-left text-gray-500 border-b border-gray-200">
                <th className="px-3 py-1.5 font-medium">บรรทัด</th>
                <th className="px-3 py-1.5 font-medium">รหัส · ชื่อ</th>
                <th className="px-3 py-1.5 font-medium text-right">ราคาซื้อเดิม</th>
                <th className="px-3 py-1.5 font-medium text-right">ใหม่</th>
                <th className="px-3 py-1.5 font-medium">ผล</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => {
                  const [label, cls] = STATE_TEXT[r.state]
                  return (
                    <tr key={r.line} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-1 text-gray-400 tabular-nums">{r.line}</td>
                      <td className="px-3 py-1">
                        <Link href={`/core/stock/${encodeURIComponent(r.sku)}`} className="font-mono text-[#337ab7] hover:underline">{r.sku}</Link>
                        {r.name && <span className="text-gray-600"> · {r.name}</span>}
                      </td>
                      <td className="px-3 py-1 text-right tabular-nums">{r.current === undefined ? '—' : r.current === null ? <span className="text-gray-400">ไม่ได้ตั้ง</span> : r.current.toLocaleString('th-TH')}</td>
                      <td className="px-3 py-1 text-right tabular-nums font-semibold">{r.cost.toLocaleString('th-TH')}</td>
                      <td className={`px-3 py-1 ${cls}`}>{label}{r.message && <span className="text-gray-500"> — {r.message}</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
    )}
    {ตารางZORT}
    </>
  )
}
