'use client'
// รายการขาย → ใบแพ็ค (ZORT `/Pickandpack/Details?tid=`) — ผังตามภาพ ZORT z21_ppd (21 ธ.ค. 2569 · VH900 · อ่านอย่างเดียว)
//
// ผัง ZORT (วัด DOM 21 ธ.ค.): จอเต็มไม่มีแถบข้าง · หัว = เลขที่ใบ Kanit 20/500 (y83)
//   ซ้าย 946: การ์ด 1 (p24 สูง 150) เลือกคลัง/สาขา · วันส่งสินค้า · เลือกสินค้า+จำนวน · ติ๊กบันทึกอัตโนมัติ
//             การ์ด 2 (p24) สองตาราง: สินค้าที่ยังไม่ได้แพ็ค / สินค้าที่แพ็คแล้ว (คอลัมน์ 30·135·45·135·90)
//             ปุ่ม แพ็คสินค้า · แพ็คสินค้า + Tracking No (ชิดขวา)
//   ขวา 300: การ์ด สถานะบันทึก
//
// 🔴 ของ ZORT จอนี้ **เขียนข้อมูล** (บันทึกสถานะแพ็ค · วันส่ง · Tracking · ตัดคลัง)
//    ของเราไม่เขียนอะไรกลับไปที่ไหนเลย ⇒ ปุ่มบันทึกปิดไว้ และคำเตือนต้องเห็นบนจอเสมอ
//    สิ่งที่ทำได้จริงบนจอนี้: ยิงรหัสสินค้า + จำนวน เพื่อย้ายของจากกอง "ยังไม่ได้แพ็ค" ไป "แพ็คแล้ว" (เช็คของในเครื่องเท่านั้น)
// ค่า: /api/web/core?order=<id> (ชุดเดียวกับหน้ารายละเอียดขาย) · ?no=<เลขที่ใบ> ค้นด้วย list=orders ก่อน (ต้องเจอใบเดียว)
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
import { fmtNum } from '@/lib/format'

interface Order { id?: string; number?: string; warehouse_code?: string | null; status?: string; ship_date?: string | null }
interface Item { line?: number; sku?: string; name?: string; qty?: number }
interface LineUnit { sku?: string | null; unit?: string | null }

const KANIT = "font-['Kanit',sans-serif]"
/** 'YYYY-MM-DD…' ⇒ 'DD/MM/พ.ศ.' แบบช่องวันที่ของ ZORT · ไม่รู้ = ว่าง */
const วันไทย = (v?: string | null) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v ?? '')
  return m ? `${m[3]}/${m[2]}/${Number(m[1]) + 543}` : ''
}
const TH = `${KANIT} text-[14px] leading-5 font-normal text-left px-2 py-3`
const TD = 'text-[14px] leading-5 text-[#3e3e3e] p-2 align-top break-all' // ภาพ z21_ppd: ชื่อสินค้าตัดกลางคำ (KINGKO|NG)

/* ไอคอนหัวตาราง: วงกลมฟ้าอ่อน + กล่องเส้น (วาดเอง ไม่ใช้ไอคอนของ ZORT) */
function HeadIcon({ open }: { open: boolean }) {
  return (
    <span className="relative inline-flex w-[35px] h-[28px] items-center justify-center shrink-0" aria-hidden>
      <span className="absolute w-[28px] h-[28px] rounded-full bg-[#d0daff]" />
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#4165ed" strokeWidth="1" className="relative">
        {open
          ? <><rect x="1.5" y="6.5" width="5" height="5" /><rect x="7.5" y="6.5" width="5" height="5" /><rect x="4.5" y="1.5" width="5" height="5" /></>
          : <><rect x="1.5" y="3.5" width="11" height="9" /><path d="M1.5 6.5h11M5.5 3.5v3M8.5 3.5v3" /></>}
      </svg>
    </span>
  )
}

/** คงเหลือต้องแพ็ค · null = ท่อไม่ส่งจำนวนสั่ง (ห้ามตีเป็น 0 — แถวจะหายเหมือนแพ็คครบแล้ว) */
const คงเหลือของ = (q: unknown, แพ็คแล้ว: number): number | null => (typeof q === 'number' && Number.isFinite(q) ? q - แพ็คแล้ว : null)

function PackTable({ rows, empty }: { rows: { sku?: string; name?: string; qty: number | null; unit?: string | null }[]; empty: string }) {
  return (
    <table className="w-full table-fixed bg-white">
      <colgroup><col className="w-[30px]" /><col className="w-[135px]" /><col className="w-[45px]" /><col className="w-[135px]" /><col className="w-[90px]" /></colgroup>
      <thead className="bg-[#efefef] text-[#3e3e3e]">
        <tr className="h-[44px]">
          <th className={`${TH} rounded-l-[4.8px]`} /><th className={TH}>รหัส</th><th className={TH} /><th className={TH}>ชื่อสินค้า</th><th className={`${TH} rounded-r-[4.8px]`}>จำนวน</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0
          ? <tr><td colSpan={5} className={`${TD} text-center`}>{empty}</td></tr>
          : rows.map((r, i) => (
            <tr key={`${r.sku}-${i}`}>
              <td className={TD} /><td className={TD}>{r.sku || '—'}</td><td className={TD} /><td className={TD}>{r.name || '—'}</td>
              <td className={TD} title={r.qty === null ? 'จำนวนสั่งของบรรทัดนี้ท่อไม่ส่งมา — แพ็คด้วยสแกนไม่ได้' : r.unit ? undefined : 'หน่วยนับ (เช่น PCS) ท่อไม่ส่งมาสำหรับบรรทัดนี้ — แสดงเฉพาะจำนวน'}>{r.qty === null ? '—' : fmtNum(r.qty)}{r.unit ? ` ${r.unit}` : ''}</td>
            </tr>
          ))}
      </tbody>
    </table>
  )
}

function PackDetails() {
  const sp = useSearchParams()
  const idParam = sp.get('id') ?? sp.get('tid') ?? ''
  const noParam = sp.get('no') ?? ''
  const [order, setOrder] = useState<Order | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  /* ของที่ยิงแล้ว (ในเครื่องนี้เท่านั้น ไม่บันทึกที่ไหน) — คีย์ = ลำดับบรรทัด */
  const [packed, setPacked] = useState<Record<number, number>>({})
  const [code, setCode] = useState('')
  const [qty, setQty] = useState(1)
  const [scanMsg, setScanMsg] = useState('')
  /* ชื่อคลังจากทะเบียนคลัง (list=warehouses) — ZORT ขึ้นชื่อ (โกดัง) ไม่ใช่รหัส (NEW) · ดึงไม่ได้ = ถอยไปแสดงรหัส */
  const [ชื่อคลัง, setชื่อคลัง] = useState<Record<string, string>>({})
  /* หน่วยนับรายบรรทัด (แถว 90 · ท่อ ?order=&units=1 อ่าน ZORT GetOrderDetail list[].unittext) — ไม่รู้ = ไม่มีหน่วย ไม่เดา PCS */
  const [หน่วย, setหน่วย] = useState<(string | null)[]>([])

  /* 🔴 ตรวจ3 28 ธ.ค.: dev เรียก effect สองรอบ (StrictMode) — รอบแรกท่อหมดเวลา (500 ตัวว่าง) มาทีหลังรอบที่สำเร็จ
     ⇒ จอขึ้นใบครบ แต่มีกล่องแดง "เปิดใบไม่ได้" ค้าง · ผลของรอบเก่าต้องทิ้ง ให้รอบล่าสุดเป็นคนตัดสิน */
  const รอบ = useRef(0)
  const load = useCallback(async () => {
    const ของฉัน = ++รอบ.current
    const เก่า = () => ของฉัน !== รอบ.current
    setLoading(true); setError('')
    try {
      let id = idParam
      if (!id && noParam) {
        const to = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
        const from = new Date(Date.now() - 120 * 86400e3).toISOString().slice(0, 10)
        const r = await fetch(`/api/web/core?list=orders&q=${encodeURIComponent(noParam)}&from=${from}&to=${to}&limit=10`)
        const d = await r.json().catch(() => null) /* 500 ตัวว่าง = บอกรหัสท่อ ไม่ใช่ "Unexpected end of JSON input" */
        if (เก่า()) return
        if (!r.ok || !d || d?.error) throw new Error(d?.error || `ท่อตอบ ${r.status}`)
        if (typeof d?.skip === 'string') throw new Error(SKIP + d.skip)
        const hit = Array.isArray(d?.rows) ? d.rows.filter((x: Order) => x?.number === noParam && x?.id) : []
        /* เลขที่ใบซ้ำข้ามร้านได้จริง (พิสูจน์ 15 ก.ย.) ⇒ ไม่เดาใบแรก */
        if (hit.length !== 1) throw new Error(hit.length ? `เลขที่ใบ "${noParam}" ตรง ${hit.length} ใบ — เปิดจากหน้ารายการขายแทน (จอไม่เดาให้)` : `ไม่พบใบ "${noParam}" ใน 120 วันหลังสุด`)
        id = String(hit[0].id)
      }
      if (!id) throw new Error('ไม่ได้ระบุใบ — เปิดจากหน้ารายการขาย (ต้องมี ?id=)')
      const res = await fetch(`/api/web/core?order=${encodeURIComponent(id)}`)
      const d = await res.json().catch(() => null)
      if (เก่า()) return
      if (!res.ok || !d || d?.error) throw new Error(d?.error || `ท่อตอบ ${res.status}`)
      if (typeof d?.skip === 'string') throw new Error(SKIP + d.skip)
      if (!d?.order || !Array.isArray(d?.items)) throw new Error('เซิร์ฟเวอร์ตอบมาไม่ครบ (ไม่มี order/items)')
      setOrder(d.order); setItems(d.items); setPacked({}); setหน่วย([])
      const its = d.items as Item[]
      fetch(`/api/web/core?order=${encodeURIComponent(id)}&units=1`).then((r) => (r.ok ? r.json() : null)).then((u) => {
        if (เก่า()) return
        const lu: LineUnit[] = Array.isArray(u?.lineUnits) ? u.lineUnits : []
        /* จับคู่ตามลำดับเมื่อจำนวนบรรทัดและรหัสตรงกันทุกบรรทัด · ไม่ตรง = จับด้วยรหัสที่มีบรรทัดเดียว · ที่เหลือ = ไม่มีหน่วย */
        const ตรงลำดับ = lu.length === its.length && lu.every((x, i) => (x?.sku ?? '') === (its[i]?.sku ?? ''))
        const นับ = new Map<string, number>()
        for (const x of lu) if (x?.sku) นับ.set(x.sku, (นับ.get(x.sku) || 0) + 1)
        const ตามรหัส = new Map<string, string | null>()
        for (const x of lu) if (x?.sku && นับ.get(x.sku) === 1) ตามรหัส.set(x.sku, x.unit ?? null)
        setหน่วย(its.map((it, i) => (ตรงลำดับ ? lu[i]?.unit ?? null : (it.sku && ตามรหัส.get(it.sku)) || null)))
      }).catch(() => { /* ไม่มีหน่วย = แสดงจำนวนอย่างเดียว */ })
      if (d.order?.warehouse_code) {
        fetch('/api/web/core?list=warehouses').then((r) => (r.ok ? r.json() : null)).then((w) => {
          const m: Record<string, string> = {}
          for (const x of (Array.isArray(w?.warehouses) ? w.warehouses : []) as { code?: string; name?: string }[]) if (x?.code && x?.name) m[x.code] = x.name
          setชื่อคลัง(m)
        }).catch(() => { /* ไม่มีชื่อ = แสดงรหัสต่อ */ })
      }
    } catch (e) {
      if (!เก่า()) setError(String(e instanceof Error ? e.message : e))
    } finally { if (!เก่า()) setLoading(false) }
  }, [idParam, noParam])
  useEffect(() => { load() }, [load])

  /** คงเหลือต้องแพ็ค · null = ท่อไม่ส่งจำนวนสั่ง (ยังโชว์แถวไว้ด้วย "—" ห้ามหายไปเหมือนแพ็คครบแล้ว) */
  const left = useMemo(() => items.map((it, i) => ({ sku: it.sku, name: it.name, unit: หน่วย[i] ?? null, qty: คงเหลือของ(it.qty, packed[i] || 0) })).filter((r) => r.qty === null || r.qty > 0), [items, packed, หน่วย])
  const done = useMemo(() => items.map((it, i) => ({ sku: it.sku, name: it.name, unit: หน่วย[i] ?? null, qty: packed[i] || 0 })).filter((r) => r.qty > 0), [items, packed, หน่วย])

  const scan = () => {
    const c = code.trim()
    if (!c) return
    const i = items.findIndex((it, k) => (it.sku ?? '').trim() === c && (คงเหลือของ(it.qty, packed[k] || 0) ?? 0) > 0)
    if (i < 0 && items.some((it, k) => (it.sku ?? '').trim() === c && คงเหลือของ(it.qty, packed[k] || 0) === null)) { setScanMsg(`รหัส ${c} ท่อไม่ส่งจำนวนสั่งมา — แพ็คด้วยสแกนไม่ได้`); return }
    if (i < 0) { setScanMsg(items.some((it) => (it.sku ?? '').trim() === c) ? `รหัส ${c} แพ็คครบแล้ว` : `ใบนี้ไม่มีรหัส ${c}`); return }
    const remain = คงเหลือของ(items[i].qty, packed[i] || 0) ?? 0
    setPacked((p) => ({ ...p, [i]: (p[i] || 0) + Math.min(Math.max(qty, 0), remain) }))
    setCode(''); setQty(1); setScanMsg('')
  }

  return (
    /* AppShell จอเต็มกรอบ 1141 · ZORT จอนี้กว้าง 1270 (x85–1355) และหัวอยู่ y83 ⇒ ขยายออกข้างละ 64.5 ขึ้น 17 */
    <div className="relative md:-mx-[64.5px] -mt-[17px] pb-10 text-[#3e3e3e]">
      {/* โซนตัวสลับภาษา ZORT: ธงชิดขอบขวากรอบเนื้อหา — จอนี้กรอบกว้าง 1270 ⇒ ธงอยู่ x1291–1354 y87–101 (ภาพ z21_ppd)
          ไม่ใช่ 1226–1289 แบบจอแพ็ค/รับสินค้า (กรอบ 1141) · กล่องว่างขนาดเดียวกับโซนใน AppShell แค่ชิดขอบกรอบของจอนี้ · ไม่ใส่ธงหลอก */}
      <span aria-hidden data-zone="ตัวสลับภาษาของ ZORT (เรายังไม่มีภาษาอังกฤษ — ไม่ใส่ธงหลอก · CEO 1206-081300 · 6 ธ.ค.)" className="hidden md:block absolute right-0 top-[-5px] w-[69px] h-[30px] pointer-events-none" />
      <h2 className={`${KANIT} text-[20px] leading-[22px] font-medium mb-5`}>{order?.number || noParam || ' '}</h2>
      {error && <div className="mb-3"><ErrorBox title={isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้' : 'เปิดใบนี้ไม่ได้'}>{error}</ErrorBox></div>}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        <div className="w-full md:w-[946px] shrink-0">
          <div className="bg-white rounded-[6px] p-6 mb-3">
            <div className="grid md:grid-cols-3 gap-x-[30px] gap-y-3">
              <div>
                <label className="block text-[16px] leading-[23px] font-medium mb-2">เลือกคลัง/สาขา</label>
                <select disabled value={order?.warehouse_code ?? ''} title={order?.warehouse_code ? `คลังของใบนี้ รหัส ${order.warehouse_code} (จอนี้ไม่ตัดคลัง)` : 'ท่อไม่ส่งคลังของใบนี้ — ไม่รู้ ไม่ใช่ไม่มีคลัง'}
                  className="w-full h-10 text-[14px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded px-3 disabled:opacity-100">
                  <option value={order?.warehouse_code ?? ''}>{(order?.warehouse_code && ชื่อคลัง[order.warehouse_code]) || order?.warehouse_code || '—'}</option>
                </select>
                <label className="flex items-center mt-2 text-[16px] leading-[23px] font-medium" title="บันทึกเข้า ZORT — จอนี้ไม่บันทึก">
                  <input type="checkbox" disabled className="mr-2 w-[13px] h-[13px]" />บันทึกอัตโนมัติเมื่อแพ็คครบ
                </label>
              </div>
              <div>
                <label className="block text-[16px] leading-[23px] font-medium mb-2">วันส่งสินค้า</label>
                {/* วันส่งของใบนี้จากท่อ (ship_date มีแต่วัน ไม่มีเวลา ⇒ ไม่เติมเวลาเอง) · จอนี้ไม่บันทึกวันส่ง */}
                <div className="flex h-[34px] text-[14px] text-[#555]" title={`วันส่งของใบนี้${order?.ship_date ? '' : ' (ท่อไม่ส่งมา)'} · ท่อส่งแต่วัน ไม่มีเวลา · บันทึกวันส่งเข้า ZORT — จอนี้ไม่บันทึก`}>
                  {/* ช่องนี้แสดงอย่างเดียว (จอนี้ไม่บันทึกวันส่ง) ⇒ เป็นกล่องข้อความ ไม่ใช่ช่องกรอก */}
                  <div role="textbox" aria-readonly aria-label="วันส่งสินค้า" className="w-[200px] h-full bg-[#eee] border border-[#ccc] rounded-l px-3 text-[#555] flex items-center cursor-not-allowed">{วันไทย(order?.ship_date)}</div>
                  <span className="w-10 h-full bg-[#eee] border border-l-0 border-[#ccc] flex items-center justify-center" aria-hidden>
                    <svg width="12" height="12" viewBox="0 0 12 12" stroke="#333" strokeWidth="3" strokeLinecap="round"><path d="M2 2l8 8M10 2l-8 8" /></svg>
                  </span>
                  <span className="w-[39px] h-full bg-[#eee] border border-l-0 border-[#ccc] rounded-r flex items-center justify-center" aria-hidden>
                    <svg width="13" height="14" viewBox="0 0 13 14" fill="#333"><rect x="0" y="2" width="13" height="12" rx="1" /><path d="M0 5.2h13M0 8.2h13M0 11.2h13M3.25 5.2v9M6.5 5.2v9M9.75 5.2v9" stroke="#eee" strokeWidth="0.9" /><rect x="2.5" y="0" width="2" height="3.5" /><rect x="8.5" y="0" width="2" height="3.5" /></svg>
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-[16px] leading-[23px] font-medium mb-2">เลือกสินค้า</label>
                {/* ฟอร์มมีช่องกรอกสองช่อง (รหัส + จำนวน) และไม่มีปุ่ม submit ⇒ เบราว์เซอร์ไม่ส่งฟอร์มตอนกด Enter (กฎ implicit submission)
                    ⇒ ยิงบาร์โค้ด/กด Enter แล้วเงียบ (ตรวจ3 21 ธ.ค.) · จับ Enter ที่ช่องเองแทน */}
                <form className="flex items-start gap-3" onSubmit={(e) => { e.preventDefault(); scan() }}
                  onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); scan() } }}>
                  <input value={code} onChange={(e) => setCode(e.target.value)} autoFocus placeholder="กรอก รหัสสินค้า หรือ บาร์โค้ด" aria-label="รหัสสินค้า"
                    className="w-[180px] h-10 text-[14px] border border-[#ccc] rounded pl-3 pr-[26px] outline-none focus:border-[#66afe9] placeholder:text-[#999]" />
                  <div className="flex">
                    <input type="number" min={0} value={qty} onChange={(e) => setQty(Number(e.target.value) || 0)} aria-label="จำนวน"
                      className="w-[70px] h-10 text-[14px] text-right text-[#555] border border-[#ccc] rounded-l px-3 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
                    <div className="flex flex-col w-[17px]">
                      <button type="button" onClick={() => setQty((q) => q + 1)} aria-label="เพิ่ม" className="h-[20px] border border-l-0 border-[#ccc] rounded-tr bg-white text-[10px] text-[#222] leading-none"><svg aria-hidden width="9" height="5" viewBox="0 0 9 5" className="mx-auto relative -top-[2px]"><path d="M0 5L4.5 0 9 5z" fill="#222" /></svg></button>
                      <button type="button" onClick={() => setQty((q) => Math.max(0, q - 1))} aria-label="ลด" className="h-[20px] border border-l-0 border-t-0 border-[#ccc] rounded-br bg-white text-[10px] text-[#222] leading-none"><svg aria-hidden width="9" height="5" viewBox="0 0 9 5" className="mx-auto relative -top-[2px]"><path d="M0 0h9L4.5 5z" fill="#222" /></svg></button>
                    </div>
                  </div>
                </form>
                {scanMsg && <p className="text-[12px] text-amber-700 mt-1">{scanMsg}</p>}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[6px] p-6 mb-3 md:mb-[30px]">
            <div className="grid md:grid-cols-2 gap-x-[30px] gap-y-6">
              <div>
                <h2 className={`${KANIT} flex items-center gap-2 text-[20px] leading-[22px] font-medium mb-5 h-[28px]`}><HeadIcon open />สินค้าที่ยังไม่ได้แพ็ค</h2>
                <PackTable rows={loading ? [] : left} empty={loading ? 'กำลังโหลด…' : items.length ? 'แพ็คครบแล้ว' : 'ใบนี้ไม่มีรายการสินค้า'} />
              </div>
              <div>
                <h2 className={`${KANIT} flex items-center gap-2 text-[20px] leading-[22px] font-medium mb-5 h-[28px]`}><HeadIcon open={false} />สินค้าที่แพ็คแล้ว</h2>
                <PackTable rows={done} empty="ยังไม่มีสินค้าในกล่อง" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-[9px]">
            {/* ⚠️ คำเตือนบังคับย้ายไปการ์ด สถานะบันทึก (ยังเห็นบนจอเสมอ · ZORT ไม่มีบรรทัดใต้การ์ดตรงนี้) */}
            <button type="button" disabled title="บันทึกเข้า ZORT — จอนี้ทำไม่ได้" className={`${KANIT} h-[42px] px-[30px] rounded-[24px] border border-[#adb5bd] bg-white text-[16px] leading-6 cursor-not-allowed`}>แพ็คสินค้า</button>
            <button type="button" disabled title="บันทึกเข้า ZORT — จอนี้ทำไม่ได้" className={`${KANIT} h-[42px] px-[30px] rounded-[24px] border border-[#4165ed] bg-[#4165ed] text-white text-[16px] leading-6 cursor-not-allowed`}>แพ็คสินค้า + Tracking No</button>
          </div>
        </div>

        <div className="w-full md:w-[300px] bg-white rounded-[6px] p-3">
          <h2 className={`${KANIT} text-[20px] leading-[22px] font-medium mb-3`}>สถานะบันทึก</h2>
          {/* จริง: จอนี้ไม่เคยบันทึก ⇒ ไม่มีรายการเสมอ */}
          <div className="text-[14px] leading-5 text-[#868e96]">ยังไม่มีรายการ</div>
          {/* ⚠️ คำเตือนบังคับ: ต้องเห็นบนจอเสมอ (ปุ่มสองปุ่มของ ZORT คือการบันทึกเข้าระบบ) */}
          <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (คลาสคำเตือนอนุมัติล่วงหน้า CEO · คุณ1 ตัดสินแถว 90 31 ธ.ค.)" className="mt-2 text-[12px] leading-[18px] text-amber-700 cursor-help" title="จอนี้เช็คของเท่านั้น ไม่บันทึกสถานะแพ็ค วันส่ง หรือเลขพัสดุ — ปิดกล่องแล้วต้องไปกดแพ็คที่ ZORT">⚠️ จอนี้ไม่บันทึกเข้า ZORT ⓘ</p>
        </div>
      </div>
    </div>
  )
}

export default function PackDetailsPage() {
  // useSearchParams ต้องอยู่ใน Suspense ไม่งั้น build ของ Next ตก
  return <Suspense fallback={null}><PackDetails /></Suspense>
}
