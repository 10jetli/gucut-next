'use client'
// ใบสั่งซื้อรายใบ — เปิดจากเลขที่ใบในจอรายการซื้อ (ตาม /Buy/Details ของ ZORT)
// gucut ทำแทน gucut2 (โควตาชน 89% · เจ้าของร้านสั่งให้หยุดที่ 80%)
//
// เส้น: /api/web/core?purchase=<เลขที่ใบ> — โครงจากซอร์สท่อจริง getPurchaseDetail:
//   { number, vendor, poDate, status, paymentStatus, warehouse, note,
//     amount, lineTotal, lines:[{line,sku,name,qty,price}], updatedAt, source }
//
// 🔴 **ต้องโชว์สองยอดคู่กันเสมอ ห้ามเลือกให้ค่าเดียว** (ท่อสั่งมาเอง):
//    amount    = ยอดหัวใบตามที่ ZORT ให้มา (รวมส่วนลด/ค่าส่ง/ภาษี)
//    lineTotal = ผลรวมบรรทัดที่เราคิดเอง (qty × price)
//    ⚠️ **ต่างกันได้เป็นปกติ ไม่ใช่ข้อมูลผิด** — กระจกไม่ได้เก็บส่วนลด/ค่าส่ง
//       ถ้าจอเลือกโชว์ค่าเดียว คนอ่านจะไม่มีวันรู้ว่ามีส่วนต่าง แล้วไล่บัญชีไม่ได้
//       (คลาสเดียวกับใบเสนอราคาที่ท่อจงใจส่งช่องเงินทุกช่อง)
// ⚠️ อ่านจาก **กระจก** ไม่ใช่ ZORT สด — ต้องเขียนบอกผู้ใช้ ไม่ปล่อยให้เข้าใจว่าสด
import { DETAIL_BTN_OFF } from '@/components/zort/headBtn'
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { PURCHASE_DETAIL_PAY_STATUS, PURCHASE_DETAIL_TRANSFER_STATUS, zortWord } from '@/lib/zort-words'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
import { storeLabel } from '@/components/zort/StorePicker'
import StoreEcho from '@/components/zort/StoreEcho'
import { PageHead, WriteResult, thaiDate, RowMenu, TH, TH_NO, THR, TD_NO, ROW_LINK, DL_CARD, DL_CARD_TITLE, DL_LABEL, DL_VALUE, toneOfStatus, PILL_ZORT_CLASS , DETAIL_BTN, ZORT_ICON_BG, ZORT_BLUE, ลูกศรลง, แปลงเลข, เลขZ } from '@/components/zort'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ไอคอนZ from '@/components/zort/ZortIcon'
import NavPrevNext from '@/components/zort/NavPrevNext'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { useSkuImages, pickImage } from '@/lib/sku-images'
import type { WriteResp } from '@/components/zort'
import { ส่งจริงได้, เหตุที่ยังไม่เปิด } from '@/lib/real-send'
import { เลขอ้างอิงเอกสาร, fmtMoney2 } from '@/lib/format'
import PrintSheet, { PrintBlocked } from '@/components/zort/PrintSheet'
import PillSend from '@/components/ui/PillSend'
import ZortChatCard from '@/components/zort/ZortChatCard'
import { ชื่อคลังจากคำตอบ } from '@/lib/warehouse-names'
import { เหตุปิดรับของ, ค้างรับ } from '@/lib/purchase-receive'

/* ── รับของ / ตรวจนับสินค้าเข้า (soon: stock-count · งานกระดาน t_mu0tx40g · 14 ก.ย. 2569) ──
   ท่อ (gucut-web): GET ?zortpo=<เลขที่ใบ> → id ของ ZORT (กระจกไม่มี id · เลขที่ใบซ้ำได้ ท่อไม่เดา)
                    POST ?poreceive=1 ขาเข้าจากจอ: {ref, id, warehouse?, date?, items?:[{sku, qty}]}
                      มี items = รับบางส่วนตามที่นับได้ · ไม่มี = รับครบทั้งใบ
   🔴 ยิงจริงแล้วสต็อกขยับทันที ถอยผ่าน API ไม่ได้ · 🔴 ยังไม่รู้ว่าจำนวนเป็น "ยอดรอบนี้" หรือ "ยอดสะสม"
   🔴 ปุ่มรับจริงปิดอยู่ (REAL_SEND_ENABLED) รอท่านประธานอนุมัติ — แบบเดียวกับจอเขียนอื่น */
/* ⚠️ ค่าอยู่ที่ `lib/real-send.ts` ที่เดียว — **ห้ามเขียนค่าตายตรงนี้**
   เพราะค่านี้คือ *สถานะการอนุมัติของท่านประธาน* ไม่ใช่ค่าคงที่ของโค้ด
   (เขียนซ้ำหลายที่มาแล้ว 12 ไฟล์ ⇒ จอรายการซื้อพูดเท็จอยู่ 5 วัน · ใบ S4 19 ก.ย. 2569) */
const REAL_SEND_ENABLED = ส่งจริงได้('purchases/detail')
interface ZortPo { id: number; number: string; status: string | null; warehousecode: string | null }
interface ZortPoResp { ok?: boolean; found?: boolean; purchaseOrder?: ZortPo; error?: string; unknown?: boolean; duplicate?: boolean; ids?: number[]; fallthrough?: boolean }

/* 🔴 **กล่องรับของต้องรู้ว่าใบนี้เป็นของร้านไหน** (ฝั่งท่อจับได้จากโค้ด 15 ก.ย. 2569)
   เดิมรับมาแต่ `number` แล้วยิง `?zortpo=<เลขที่ใบ>` โดย**ไม่บอกร้าน**
   และท่อฝั่งเขียน (zortpo/poreceive) ใช้รหัส ZORT ของ **ร้าน z1 อย่างเดียว**
   ⇒ เปิดใบของ z2 แล้วกล่องนี้จะไปหาเลขเดียวกันใน z1 · เลขที่ใบซ้ำข้ามร้านได้จริง
     ⇒ อาจได้ **ใบคนละใบของอีกร้าน** แล้วจอขึ้นว่า "ใบนี้ใน ZORT: id ___"
     ⇒ วันที่เปิดปุ่มส่งจริง = **รับของเข้าผิดร้าน** โดยจอดูปกติทุกประการ
   ⚠️ ตอนนี้ยังไม่เกิดความเสียหายเพราะปุ่มส่งจริงปิดอยู่ — แก้ก่อนเปิดปุ่ม */
function ReceiveBox({ number, store, lines, status }: { number: string; store?: string | null; lines: Line[]; status?: string | null }) {
  /* 🔴 **ปิดไว้ก่อนเมื่อไม่รู้ร้าน (fail-closed)** — แก้ 15 ก.ย. 2569 ตามที่ฝั่งท่อทัก
     รุ่นแรกเขียนว่า `!store || store === 'z1'` = ไม่รู้ร้านก็เปิดกล่องให้ (fail-open)
     วันนี้ยังไม่มีรู เพราะ `?purchase=` ส่ง `store` มาทุกครั้งที่สำเร็จ (ตั้งแต่ท่อ 0932fac)
     แต่ถ้าวันไหนคำตอบไม่มี `store` กล่องจะโผล่ และ**ด่านของท่อจับไม่ได้**
     เพราะ "ไม่ส่ง store" ฝั่งท่อแปลว่า z1 ⇒ มันจะยอมให้เขียน
     ⇒ ของที่เดิมพันเป็น "ของเข้าผิดร้าน" ต้องปิดไว้ก่อนเมื่อยังไม่รู้ ไม่ใช่เปิดไว้ก่อน */
  const writable = store === 'z1'
  const storeUnknown = !store
  const [po, setPo] = useState<ZortPo | null>(null)
  const [poErr, setPoErr] = useState('')
  const [poLoading, setPoLoading] = useState(true)
  const [mode, setMode] = useState<'partial' | 'all'>('partial')
  /* 31 ธ.ค. แถว 67 (ตรวจ5): รับบางส่วน ⇒ ค่าเริ่ม = จำนวนที่ยังค้างรับ (ไม่ใช่ทั้งใบ) · ไม่รู้ยอดรับแล้ว ⇒ ช่องว่าง (ไม่เดา) */
  const [counts, setCounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(lines.filter((l) => l.sku).map((l) => {
      const ค้าง = ค้างรับ(l.qty, l.received)
      return [String(l.sku), ค้าง != null && ค้าง > 0 ? String(ค้าง) : '']
    })))
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [res, setRes] = useState<WriteResp | null>(null)
  const [okDry, setOkDry] = useState('')
  const [ref, setRef] = useState('')
  useEffect(() => { setRef(เลขอ้างอิงเอกสาร('RCV')) }, [])

  const findPo = useCallback(async () => {
    setPoLoading(true); setPoErr(''); setPo(null)
    try {
      /* 🏬 ส่งร้านไปด้วยเสมอ — ถ้าท่อรุ่นใหม่จะได้ตอบ 400 ตรง ๆ เมื่อร้านไม่ใช่ z1
         แทนที่จะถอยไปหาใบของ z1 เงียบ ๆ (ฝั่งท่อกำลังใส่ด่านนี้) */
      const r = await fetch(`/api/web/core?zortpo=${encodeURIComponent(number)}${store ? `&store=${encodeURIComponent(store)}` : ''}`)
      const j: ZortPoResp = await r.json().catch(() => ({}))
      if (j.fallthrough) { setPoErr('ท่อยังไม่มีเส้น zortpo (ท่อรุ่นเก่า) — รอขึ้นระบบ'); return }
      if (j.duplicate) { setPoErr(`เลขที่ใบนี้ซ้ำกัน ${j.ids?.length ?? '?'} ใบใน ZORT (id ${j.ids?.join(', ')}) — รับของจากจอนี้ไม่ได้ ต้องไปทำใน ZORT`); return }
      if (!r.ok || j.ok === false) { setPoErr(`ถาม ZORT ไม่สำเร็จ — ยังไม่รู้ว่ามีใบนี้ไหม · ${j.error ?? `HTTP ${r.status}`}`); return }
      if (!j.found || !j.purchaseOrder) { setPoErr(`ZORT ตอบว่าไม่มีใบสั่งซื้อเลขที่ ${number} ตรงตัว`); return }
      setPo(j.purchaseOrder)
    } catch (e) { setPoErr(String(e instanceof Error ? e.message : e)) } finally { setPoLoading(false) }
  }, [number, store])
  useEffect(() => { if (writable) findPo() }, [findPo, writable])

  /* 🔴 31 ธ.ค. แถว 67 (ตรวจ5): ใบ "สำเร็จ" = รับครบแล้ว ⇒ ปิดทั้งปุ่มทดลองและปุ่มจริง กันรับซ้ำสต็อกเบิ้ล
     ตัดสินจากสถานะกระจก + สถานะที่ถามสด ZORT · ทางไหนบอกปิด ⇒ ปิด (lib/purchase-receive.ts · เทสต์ scripts/tests/purchase-receive.test.mjs) */
  const ปิดรับ = เหตุปิดรับของ(status, po?.status)
  /** มีบรรทัดที่รับไปแล้วบางส่วน ⇒ "รับครบทั้งใบ" (ไม่ส่ง items) จะรับซ้ำส่วนที่รับแล้ว */
  const รับไปบางส่วน = lines.some((l) => typeof l.received === 'number' && l.received > 0)
  const items = useMemo(() => Object.entries(counts)
    .map(([sku, v]) => ({ sku, qty: Number(v.trim()) }))
    .filter((x) => x.qty > 0 && Number.isFinite(x.qty)), [counts])
  const sig = useMemo(() => JSON.stringify({ mode, items, date }), [mode, items, date])
  const dryOk = okDry !== '' && okDry === sig

  const send = useCallback(async (confirm: boolean) => {
    setErr(''); setRes(null)
    if (!po) return
    if (ปิดรับ) { setErr(ปิดรับ.เหตุ); return }
    if (mode === 'all' && รับไปบางส่วน) { setErr('ใบนี้รับไปแล้วบางส่วน — รับครบทั้งใบจะรับซ้ำ ให้ใส่จำนวนที่ค้างรับแทน'); return }
    if (mode === 'partial' && !items.length) { setErr('ใส่จำนวนที่นับได้อย่างน้อย 1 รหัส (หรือเลือกรับครบทั้งใบ)'); return }
    const bad = Object.entries(counts).filter(([, v]) => v.trim() !== '' && (!Number.isFinite(Number(v)) || Number(v) < 0))
    if (bad.length) { setErr(`จำนวนไม่ถูกต้อง: ${bad.map(([s]) => s).join(', ')}`); return }
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) { setErr('วันที่รับของต้องเป็นรูป ปปปป-ดด-วว'); return }
    setBusy(true)
    try {
      const r: WriteResp = await fetch('/api/web/core?poreceive=1', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ref, id: po.id,
          /* 🏬 บอกร้านไปกับคำสั่งเขียนด้วย — ท่อจะได้ปฏิเสธชัด ๆ ถ้าไม่ใช่ร้านที่เขียนได้ */
          ...(store ? { store } : {}),
          ...(po.warehousecode ? { warehouse: po.warehousecode } : {}),
          ...(date ? { date } : {}),
          ...(mode === 'partial' ? { items } : {}),
          ...(confirm ? { confirm: true } : {}),
        }),
      }).then((x) => x.json())
      setRes(r)
      if (!confirm && r?.dryRun && r?.ok !== false) setOkDry(sig)
      if (confirm && r?.ok) setOkDry('')
    } catch (e) { setErr(String(e instanceof Error ? e.message : e)) } finally { setBusy(false) }
  }, [po, mode, items, counts, date, ref, sig, store, ปิดรับ, รับไปบางส่วน])

  /* 🔴 **ใบของร้านที่เขียนเข้า ZORT ไม่ได้ ⇒ ไม่แสดงกล่องนี้เลย**
     แสดงแล้วปิดปุ่มไม่พอ — คนจะกรอกจำนวนจนเสร็จแล้วค่อยรู้ว่าส่งไม่ได้
     และที่แย่กว่านั้นคือ ถ้าเผลอปล่อยให้ยิง มันจะไปหาใบเลขเดียวกันในร้าน z1 */
  if (!writable) {
    return (
      <section className="mt-4 rounded border-2 border-gray-200 bg-gray-50 p-3">
        <h2 className="mb-1 text-[14px] font-semibold">📦 รับของ / ตรวจนับสินค้าเข้า</h2>
        <p className="text-[12.5px] text-gray-700 leading-relaxed">
          {storeUnknown ? (
            <>
              ⛔ <b>ยังไม่รู้ว่าใบนี้เป็นของร้านไหน — จึงยังไม่เปิดให้รับของจากจอนี้</b>
              <br />คำตอบของท่อรอบนี้ไม่มีช่องบอกร้านมาด้วย ⇒ ถ้าปล่อยให้กด ระบบจะถือว่าเป็น
              {' '}{storeLabel('z1')} โดยอัตโนมัติ ซึ่ง<b>อาจเป็นคนละร้านกับใบจริง</b>
              <br />⇒ กดรีเฟรชอีกครั้ง · ถ้ายังไม่มีร้านมาให้แจ้งทีม · ระหว่างนี้รับของใน ZORT โดยตรง
            </>
          ) : (
            <>
          ⛔ <b>ใบนี้เป็นของ{storeLabel(store === 'z2' ? 'z2' : 'z1')} — รับของผ่านระบบเรายังไม่รองรับ</b>
          <br />ท่อฝั่งเขียนต่อกับ ZORT ได้<b>เฉพาะ{storeLabel('z1')}</b>เท่านั้น
          {' '}⇒ ถ้าปล่อยให้กดจากใบนี้ ระบบจะไปหา<b>เลขที่ใบเดียวกันในอีกร้าน</b>
          {' '}ซึ่งเป็นคนละใบได้ (เลขที่ใบซ้ำข้ามร้านได้จริง) ⇒ <b>ของจะเข้าผิดร้าน</b>
          <br />⇒ ระหว่างนี้ให้รับของใบนี้<b>ใน ZORT โดยตรง</b>
            </>
          )}
        </p>
      </section>
    )
  }

  return (
    <section className="mt-4 rounded border-2 border-amber-200 bg-amber-50/40 p-3">
      <h2 className="mb-1 text-[14px] font-semibold">📦 รับของ / ตรวจนับสินค้าเข้า (ส่งเข้า ZORT)</h2>
      {/* ⚠️ เห็นเสมอ (ไม่พับ ไม่รอถาม ZORT) — ใบที่รับครบ/ยกเลิกแล้ว ห้ามรับซ้ำ */}
      {ปิดรับ && (
        <p role="alert" className="mb-2 text-[13px] text-red-900 bg-red-50 border border-red-300 rounded px-3 py-2">
          ⚠️ <b>{ปิดรับ.ป้าย}</b> — {ปิดรับ.เหตุ}
        </p>
      )}
      <p className="text-[12.5px] text-amber-900 leading-relaxed">
        {/* 🔴 ถ้อยคำเดิมอ่านได้สองทาง: "ยิงจริงแล้ว(เคยทดลอง)" กับ "ถ้ายิงจริง"
            ⇒ ทางแรกคือการอ้างหลักฐานที่ไม่มีอยู่ · ปุ่มส่งจริงของจอนี้ยังปิดอยู่
               แปลว่ายังไม่เคยมีใครยิงจากจอนี้เลยสักครั้ง (ตรวจจากโค้ด 14 ก.ย. 2569)
            ⚠️ คำเตือนที่อ้างหลักฐานเกินจริงอันตรายพอ ๆ กับคำเตือนที่อ่อนเกินไป
               เพราะพอวันหนึ่งมีคนพบว่าไม่เคยทดสอบ เขาจะเลิกเชื่อคำเตือนอันอื่นด้วย */}
        🔴 <b>นี่คือการเขียนจริง — ยิงแล้วสต็อกใน ZORT ขยับ และถอยผ่านระบบเราไม่ได้</b>
        {' '}· 🔴 <b>ยังไม่เคยยิงจริงจากจอนี้สักครั้ง</b> (ปุ่มส่งจริงยังปิด · ตรวจจากโค้ด 14 ก.ย. 2569)
        {' '}⇒ <b>ยังไม่รู้</b>ว่า ZORT นับจำนวนที่ส่งเป็น
        &ldquo;ยอดรอบนี้&rdquo; หรือ &ldquo;ยอดสะสม&rdquo; — ใบแรกต้องดูสต็อกก่อน/หลังด้วยตา
        {!REAL_SEND_ENABLED && <> · <b>ตอนนี้ยังรับจริงไม่ได้</b> — {เหตุที่ยังไม่เปิด('purchases/detail')} (ทดลองใช้ได้)</>}
      </p>

      {poLoading && <p className="mt-2 text-[12.5px] text-gray-500">กำลังถาม ZORT ว่าใบนี้คือ id ไหน…</p>}
      {poErr && (
        <p className="mt-2 text-[12.5px] text-red-800 bg-red-50 border border-red-200 rounded px-3 py-2">
          {poErr} <button onClick={findPo} className="underline">ลองใหม่</button>
        </p>
      )}
      {po && (
        <>
          <p className="mt-2 text-[12.5px] text-gray-600">
            ใบนี้ใน ZORT: id <b>{po.id}</b> · สถานะการโอนสินค้า <b>{po.status ? zortWord(PURCHASE_DETAIL_TRANSFER_STATUS, po.status).text : '—'}</b> · คลัง <b>{po.warehousecode ?? 'ค่าเริ่มต้นของร้าน'}</b>
            {' '}<span className="text-gray-400">(ถามสดจาก ZORT · ไม่ใช่กระจก)</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-4 text-[12.5px]">
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={mode === 'partial'} onChange={() => setMode('partial')} /> รับตามจำนวนที่นับได้
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={mode === 'all'} onChange={() => setMode('all')}
                disabled={รับไปบางส่วน} title={รับไปบางส่วน ? 'ใบนี้รับไปแล้วบางส่วน — รับครบทั้งใบจะรับซ้ำ' : undefined} /> รับครบทั้งใบ
            </label>
            <label className="flex items-center gap-1.5">
              วันที่รับ <input value={date} onChange={(e) => setDate(e.target.value)} placeholder="ปปปป-ดด-วว (ไม่ใส่ = วันนี้)"
                className="border border-gray-300 rounded px-2 py-1 text-[12.5px] w-[190px]" />
            </label>
          </div>
          {mode === 'partial' && (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-[14px] text-[#3e3e3e]">
                <thead>
                  <tr className="border-b border-gray-200 text-left">
                    <th className={TH}>รหัส</th>
                    <th className={TH}>ชื่อสินค้า</th>
                    <th className={THR}>สั่งไว้ (กระจก)</th>
                    <th className={THR}>ค้างรับ</th>
                    <th className={THR} style={{ width: 130 }}>นับได้</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.filter((l) => l.sku).map((l) => (
                    <tr key={String(l.sku)} className="border-b border-gray-100 last:border-0">
                      <td className="py-1 pr-2 font-mono text-[12.5px]">{l.sku}</td>
                      <td className="py-1 pr-2">{l.name || '—'}</td>
                      <td className="py-1 pr-2 text-right tabular-nums">{baht(l.qty)}</td>
                      {(() => { const ค้าง = ค้างรับ(l.qty, l.received); return ค้าง != null
                        ? <td className="py-1 pr-2 text-right tabular-nums">{baht(ค้าง)}</td>
                        : <td className="py-1 pr-2 text-right text-gray-300 cursor-help" title="ยังไม่รู้ว่ารับไปแล้วเท่าไร (ท่อ ?purchase= ยังไม่ส่งจำนวนที่รับแล้วรายบรรทัด) — ไม่ใช่ว่ายังไม่รับ">—</td> })()}
                      <td className="py-1 text-right">
                        <input value={counts[String(l.sku)] ?? ''} inputMode="decimal"
                          onChange={(e) => setCounts((c) => ({ ...c, [String(l.sku)]: e.target.value }))}
                          className="w-full border border-gray-300 rounded px-2 py-1 text-[12.5px] text-right" placeholder="0" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {err && <p className="mt-2 text-[12.5px] text-red-800 bg-red-50 border border-red-200 rounded px-3 py-2">{err}</p>}
          <WriteResult r={res} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button onClick={() => send(false)} disabled={busy || !ref || !!ปิดรับ} title={ปิดรับ ? ปิดรับ.เหตุ : undefined}
              className="text-[14px] font-semibold text-gray-800 bg-white border-2 border-gray-300 rounded-full px-6 py-2 disabled:opacity-50">
              {busy ? 'กำลังส่ง…' : '🧪 ทดลองรับของ (ยังไม่เข้า ZORT)'}
            </button>
            <PillSend พร้อมส่งจริง={!!ref && dryOk && REAL_SEND_ENABLED && !ปิดรับ} กำลังส่ง={busy} title={ปิดรับ ? ปิดรับ.เหตุ : undefined}
              onClick={() => send(true)}>รับของเข้า ZORT จริง</PillSend>
            {ปิดรับ && <span className="text-[12.5px] text-red-800">ปิดทั้งสองปุ่ม — {ปิดรับ.ป้าย}</span>}
            {!ปิดรับ && REAL_SEND_ENABLED && !dryOk && <span className="text-[12.5px] text-gray-500">{okDry === '' ? 'ต้องกดทดลองให้ผ่านก่อน' : 'จำนวนเปลี่ยนหลังทดลอง — ต้องทดลองใหม่'}</span>}
          </div>
        </>
      )}
    </section>
  )
}

/** "2026-09-03 00:40:08" → "3 ก.ย. 2569 00:40:08" — แปลงเฉพาะส่วนวัน คงเวลาไว้ทั้งหมด
 *  ⚠️ ค่านี้ท่อส่งมาแบบไม่มีโซนเวลาติด ⇒ **ห้ามเอาไปคิดโซน** จะเลื่อนวันโดยไม่รู้ตัว
 *     (ต่างจากกำหนดส่งของจอใบสั่งผลิตที่มี Z ติดมา ⇒ อันนั้นต้องแปลง) */
function mirrorAt(v?: string | null): string | null | undefined {
  const s = String(v ?? '').trim()
  const m = /^(\d{4}-\d{2}-\d{2})[ T](.+)$/.exec(s)
  return m ? `${thaiDate(m[1])} ${m[2]}` : v
}

interface Line { line?: number; sku?: string; name?: string; qty?: number; price?: number; unit?: string | null
  /** จำนวนที่รับแล้วของบรรทัด — ท่อยังไม่ส่ง (31 ธ.ค. 2569) · ไม่มี = ไม่รู้ ⇒ ช่องค้างรับขึ้น — ห้ามเดาเป็น 0 */
  received?: number | null }
interface Resp {
  number?: string; vendor?: string | null; poDate?: string | null
  status?: string | null; paymentStatus?: string | null; warehouse?: string | null
  note?: string | null; amount?: number; lineTotal?: number
  lines?: Line[]; updatedAt?: string | null; source?: string
  /** 💳 รายการชำระ อ่านสดจาก ZORT (ท่อ c9 29 ธ.ค. 2569) · null/ไม่มีช่อง = ไม่รู้ ⇒ '—' · [] = ZORT ไม่มีรายการ · ห้ามแต่ง */
  payments?: { name: string | null; amount: number | null; date: string | null }[] | null; paymentsNote?: string
  /** 👤 ผู้สร้างรายการ อ่านสดจาก ZORT (createusername) · null/ไม่มี = ไม่รู้ ⇒ '—' */
  createUser?: string | null
  /** 🧾 ภาษีของใบ + ส่วนลดรายบรรทัด อ่านสดจาก ZORT (ท่อ c9 29 ธ.ค. 2569 · ชื่อช่องตาม ZORT) · null/ไม่มี = ไม่รู้ ⇒ '—' ห้ามคิดแทน */
  vatAmount?: number | null; amountPretax?: number | null
  lineDiscounts?: { sku: string | null; discount: string | null; discountAmount: number | null }[] | null
  error?: string; skip?: string
  /** 🏬 ร้านของใบนี้ตามที่ท่อตอบ (ไม่ใช่ที่จอเดา) + id ของใบ (กุญแจจริง เลขที่ใบซ้ำได้) */
  store?: string | null; id?: number | string | null
  /** เลขที่ใบซ้ำกันในร้านเดียวกัน ⇒ ท่อไม่เลือกให้ ส่งรายการ id มาให้จอบอกคน */
  duplicate?: boolean; ids?: Array<number | string>
}

const baht = (n?: number) =>
  typeof n === 'number' ? n.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—'

/** รวมรายบรรทัด = จำนวน × ราคา − ส่วนลด (คุณ1 ตัดสิน 31 ธ.ค. 2569) · ใช้ทั้งตารางและใบพิมพ์
 *  หักเฉพาะ discountAmount ที่เป็นตัวเลข · จับคู่บรรทัดด้วย sku ที่ไม่ซ้ำ (กฎเดียวกับคอลัมน์ส่วนลด)
 *  discountAmount = ยอดลดรวมทั้งบรรทัดเป็นบาท (ZORT V4 PurchaseOrderProduct · c9 ยืนยัน 31 ธ.ค.) ⇒ ส่วนลดตั้งเป็น % ก็หักได้
 *  ไม่มี lineDiscounts / จับคู่ไม่ได้ / discountAmount เป็น null ⇒ ค่า null (จอขึ้น — พร้อมเหตุ) ไม่เดา */
function รวมบรรทัด(l: Line, lds: Resp['lineDiscounts']): { ค่า: number | null; เหตุ: string } {
  if (typeof l.qty !== 'number' || typeof l.price !== 'number') return { ค่า: null, เหตุ: 'ท่อไม่ส่งจำนวนหรือราคาของบรรทัดนี้ — รวมไม่ได้' }
  const คู่ = l.sku && Array.isArray(lds) ? lds.filter((x) => x.sku === l.sku) : []
  const ส = คู่.length === 1 ? คู่[0] : null
  if (!ส) return { ค่า: null, เหตุ: 'ยังไม่รู้ส่วนลดของบรรทัดนี้ (ท่อไม่ส่ง หรือจับคู่บรรทัดกับ ZORT ไม่ได้) — ยังรวมไม่ได้' }
  if (typeof ส.discountAmount !== 'number' || !Number.isFinite(ส.discountAmount)) return { ค่า: null, เหตุ: 'ท่อไม่ส่งจำนวนเงินส่วนลดของบรรทัดนี้ — ยังรวมไม่ได้' }
  return { ค่า: l.qty * l.price - ส.discountAmount, เหตุ: 'จำนวน × ราคา − ส่วนลด (discountAmount จาก ZORT)' }
}

/* 1 ม.ค. c4 แถว67 (ส้ม · วัด3 ภาพ s0700/z67): ไอคอนหัวการ์ดที่ ZORT ต่างจากของเรา ⇒ วาดเอง ไม่ลอกลาย ZORT
   กล่องลัง = ลายทีมเดียวกับ sales/detail (c4 แถว100) และ quotations/detail (c5 แถว98) · ธนบัตร = การ์ดค่าใช้จ่ายอื่น */
const ไอคอนเฉพาะหน้า: Record<string, (px: number, color: string) => React.ReactNode> = {
  กล่องลัง: (px, color) => (
    <svg aria-hidden width={px} height={px} viewBox="4 4 16 16" fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 9.5h15v10h-15zM6 4.5h12l1.5 5h-15zM12 4.5v5" />
    </svg>
  ),
  ธนบัตร: (px, color) => (
    <svg aria-hidden width={px} height={px} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="6" width="19" height="12" rx="1.5" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9.5v5M18 9.5v5" />
    </svg>
  ),
}
const รูปการ์ด = (k: string, px: number, color: string) => ไอคอนเฉพาะหน้า[k] ? ไอคอนเฉพาะหน้า[k](px, color) : <ไอคอนZ k={k} size={px} color={color} />

function Inner() {
  const sp = useSearchParams()
  /** โหมด ZORT (CEO 13:17): เครื่องมือรับของ/ตรวจนับ = ปุ่ม 'รับสินค้า' ในแถวปุ่มหัวใบ เปิดแผ่นลอยเต็ม ๆ (ไม่ใช่กล่องกลางจอ · ไม่ซ่อนใน ⓘ) */
  const [เปิดรับ, setเปิดรับ] = useState(false)
  /* ตรวจ 13:32 P2: เปิดครั้งแรกแล้วคงเครื่องมือไว้ (ปิด = ซ่อน ไม่ถอด) — จำนวนที่นับค้าง/ผลการส่งไม่หาย ไม่ชวนส่งซ้ำ */
  const [เคยเปิดรับ, setเคยเปิดรับ] = useState(false)
  const no = sp.get('no') ?? ''
  /* ตรวจ 17:57 P2: เปลี่ยนใบในหน้าเดิม = ปิด+ถอดแผ่นรับของ (คู่กับ key ที่แผ่น) — นับค้างของใบเก่าไม่ไหลไปใบใหม่ */
  useEffect(() => { setเปิดรับ(false); setเคยเปิดรับ(false) }, [no, sp])
  /* 🏬 **ร้านต้องพกมากับลิงก์** (ท่อ gucut-web 0932fac · 15 ก.ย. 2569)
     🔴 พิสูจน์ของจริงแล้วว่าจำเป็น: ยิง `?purchase=<เลขที่ใบของ z2>` **โดยไม่ส่ง store**
        ได้ใบของ **z1 คนละ id** กลับมา (id ต่างกันจริง) และคำตอบก็ดู "ปกติทุกประการ"
        ⇒ คนกดใบของหน้าร้าน แล้วอ่านใบของร้านออนไลน์แทน **โดยไม่มีอะไรฟ้อง**
     ⇒ จอรายการซื้อแนบ `&store=` มาให้ · ถ้าไม่มีก็ไม่ส่ง (ท่อคืน z1 และบอกว่า storeDefaulted) */
  const store = (() => { const v = sp.get('store') ?? ''; return v === 'z1' || v === 'z2' ? v : '' })()
  const [d, setD] = useState<Resp | null>(null)
  const imgOf = useSkuImages()
  /* 🏬 ชื่อคลังแทนรหัสดิบ (`NEW` ⇒ `โกดัง`) — ZORT `/Buy/Details` เขียน "โอนเข้า โกดัง" (อ่าน 16 ต.ค. 2569)
     ตัวแปลงเดียวกับจอรายการซื้อ/ขาย/รับคืน · อ่านไม่ได้ ⇒ เขียนว่าเป็นรหัส ไม่ปล่อยให้อ่านเป็นชื่อ */
  const [ชื่อคลัง, setชื่อคลัง] = useState<{ names: Record<string, string>; อ่านไม่ได้: boolean } | null>(null)
  useEffect(() => {
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null)
      .then((j) => setชื่อคลัง(ชื่อคลังจากคำตอบ(j)))
  }, [])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!no) { setError('ไม่ได้ระบุใบ (ต้องเปิดจากจอรายการซื้อ)'); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const res = await fetch(`/api/web/core?purchase=${encodeURIComponent(no)}${store ? `&store=${store}` : ''}`)
      const j = (await res.json().catch(() => null)) as Resp | null
      if (j === null) throw new Error(`อ่านคำตอบไม่ออก (HTTP ${res.status})`)
      if (typeof j.skip === 'string') throw new Error(SKIP + j.skip)
      if (!res.ok || j.error) throw new Error(j.error || `ท่อตอบ ${res.status}`)
      setD(j)
    } catch (e) { setError(String(e instanceof Error ? e.message : e)) } finally { setLoading(false) }
  }, [no, store])
  useEffect(() => { load() }, [load])

  // ส่วนต่างหัวใบ vs บรรทัด — คำนวณเพื่อ "ชี้ให้ดู" ไม่ใช่เพื่อตัดสินว่าใครผิด
  const diff =
    typeof d?.amount === 'number' && typeof d?.lineTotal === 'number'
      ? Math.round((d.amount - d.lineTotal) * 100) / 100
      : null

  /* ย้าย `Field` ออกไประดับโมดูลแล้ว 18 ก.ย. 2569 — ห้ามประกาศ component ซ้อนในอีก
     (จอนี้ไม่มีช่องกรอก จึงไม่เคยแสดงอาการ แต่รูปแบบเดียวกันทำให้จออื่นพิมพ์ไม่ได้) */

  /** กล่องพับ ข้อมูลเพิ่มของเรา — ตัวเดียว วางสองที่: โหมดปกติใต้กล่องข้อมูล · โหมดเหมือน ZORT ท้ายจอ
   *  (ใต้กล่องข้อมูลดันการ์ดสินค้าลง ~24 จาก ZORT /Buy/Details · 21 ต.ค. 2569 · ยังเห็นบนจอ ไม่ถอด) */
  /* ซ่อน = ใส่ ซ่อนได้ (ไปอยู่หลัง ⓘ) — ใช้เฉพาะตอนยอดหัวใบ = ผลรวมบรรทัดพอดี (ไม่มีส่วนต่างให้เตือน เหลือแค่ข้อมูลประกอบ) */
  const พับข้อมูลเพิ่ม = (d: Resp, ซ่อน = false) => (
    <>
          <ZortLookFold tone="gray" ซ่อนได้={ซ่อน} สรุป={<>ข้อมูลเพิ่มของเรา — คลังปลายทาง · โน้ต · อัปเดตกระจก · ยอดหัวใบเทียบผลรวมบรรทัด</>}>
          <div className="mb-4 grid gap-3 md:grid-cols-2">
            <section className={DL_CARD}>
              <h2 className={`mb-2 ${DL_CARD_TITLE}`}>ข้อมูล</h2>
              <div className="grid gap-1">
                <Field k="รายการ" v={d.number || no} />
                {/* 📐 ZORT `/Buy/Details`: ประเภทรายการ = ซื้อสินค้าเข้า (อ่าน 16 ต.ค. 2569) */}
                <Field k="ประเภทรายการ" v="ซื้อสินค้าเข้า" />
                {/* ป้ายตาม ZORT คือ "ผู้ติดต่อ" (ค่าเป็นผู้ขาย) */}
                <Field k="ผู้ติดต่อ" v={d.vendor} />
                {/* 🔴 เดิมโชว์ค่าดิบ "2026-03-10" — ทั้งร้านอ่านปี พ.ศ. และจออื่นแปลงหมดแล้ว
                    จอเดียวที่ไม่แปลง = คนเทียบข้ามจอแล้วสะดุด และเสี่ยงอ่านปีผิดไป 543 ปี
                    (เจอกับของจริงตอนเปิดใบ PO-202603001 · 14 ก.ย. 2569) */}
                <Field k="วันที่" v={d.poDate ? thaiDate(d.poDate, เหมือนZORT ? 'เต็ม' : 'ย่อ') : d.poDate} />
                {/* 🔴 **เดิมโชว์ค่าดิบภาษาอังกฤษ** — ยิงของจริง 16 ก.ย. 2569 ได้ `status: "Voided"`
                    และ `paymentStatus: "Voided"` ⇒ จอนี้ขึ้นคำว่า **Voided** ให้คนอ่าน
                    นี่คือโรคเดียวกับที่ท่านประธานทักเรื่อง "Pending" บนจอขาย (ใบ t_mu23dljn)
                    รอบกวาดครั้งนั้นไม่เจอไฟล์นี้เพราะที่นี่ **ไม่มีแผนที่คำเลย** (ส่งค่าดิบตรง ๆ)
                    ⇒ กวาดคลาสนี้ต้องหา "ค่าที่ไหลจากท่อไปหน้าจอโดยไม่ผ่านตัวแปล" ไม่ใช่หาชื่อตัวแปร
                 📖 ป้ายและคำ **ลอกจากจอ `/Buy/Details` ของ ZORT จริง** (กดดูเอง 16 ก.ย. 2569):
                    ป้ายคือ "สถานะการโอนสินค้า" · "สถานะการชำระเงิน"
                    และค่า Voided ของใบซื้อคือ "ถูกยกเลิก" / "ยกเลิก" — **ไม่เหมือนจอใบขาย** */}
                {/* โหมดเหมือน ZORT: สองสถานะนี้อยู่ในการ์ดสถานะข้างบนแล้ว */}
                {!เหมือนZORT && <Field k="สถานะการโอนสินค้า" v={d.status ? zortWord(PURCHASE_DETAIL_TRANSFER_STATUS, d.status).text : d.status} />}
                {!เหมือนZORT && <Field k="สถานะการชำระเงิน" v={d.paymentStatus ? zortWord(PURCHASE_DETAIL_PAY_STATUS, d.paymentStatus).text : d.paymentStatus} />}
                <Field k="คลังปลายทาง" v={d.warehouse
                  ? (ชื่อคลัง && !ชื่อคลัง.อ่านไม่ได้ && ชื่อคลัง.names[d.warehouse] ? ชื่อคลัง.names[d.warehouse] : `รหัสคลัง ${d.warehouse}`)
                  : d.warehouse} />
                <Field k="โน้ต" v={d.note} />
                {/* ⚠️ ค่านี้เป็น "เวลา" ไม่ใช่ "วันที่" ⇒ แปลงเฉพาะส่วนวัน แล้วคงเวลาไว้
                    ห้ามตัดเวลาทิ้ง — คนใช้ดูว่ากระจกอัปเดตล่าสุดกี่โมงเพื่อตัดสินว่าข้อมูลเก่าไหม */}
                <Field k="อัปเดตกระจก" v={mirrorAt(d.updatedAt)} />
              </div>
            </section>

            <section className={DL_CARD}>
              <h2 className={`mb-2 ${DL_CARD_TITLE}`}>ยอดเงิน</h2>
              {/* 🔴 สองยอดคู่กันเสมอ — ท่อส่งมาทั้งคู่โดยตั้งใจ */}
              <div className="grid gap-1 text-[12.5px]">
                <div className="flex justify-between">
                  <span className="text-gray-500">ยอดหัวใบ (ตาม ZORT)</span>
                  <b className="tabular-nums">{baht(d.amount)}</b>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">ผลรวมบรรทัด (คิดเอง)</span>
                  <b className="tabular-nums">{baht(d.lineTotal)}</b>
                </div>
              </div>
              {diff !== null && diff !== 0 && (
                /* ⚠️ ไม่ใช่กล่องแดง — ส่วนต่างเป็นเรื่องปกติ ไม่ใช่ข้อผิดพลาด */
                <p className="mt-2 rounded bg-gray-50 p-2 text-[12.5px] text-gray-600">
                  ต่างกัน <b className="tabular-nums">{baht(diff)}</b> บาท{' — '}
                  {/* 🔴 **คำอธิบายเดิมครอบไม่ถึงส่วนต่างที่เป็นลบ** (เจอกับใบจริง 14 ก.ย. 2569)
                      ส่วนลดทำให้หัวใบ**น้อยกว่า** · ค่าส่งกับภาษีทำให้**มากกว่า**
                      ⇒ ไม่มีอันไหนอธิบายกรณี "ผลรวมบรรทัดมากกว่าหัวใบ" ได้ตรง ๆ
                      ของจริง PO-202301001: หัวใบ 300,000 · บรรทัด 300,058.5 (ต่าง −58.5)
                        = 69,700 ฟัน × 4.305 บาท ทั้งที่ 300,000 ÷ 69,700 = 4.30416…
                        ⇒ **ราคาต่อหน่วยถูกปัดเศษที่ต้นทาง** แล้วคูณจำนวนมาก ๆ ส่วนต่างเลยโผล่
                      ⚠️ เขียนเป็น "สาเหตุที่เป็นไปได้" ไม่ใช่ชี้ว่าใบนี้เกิดจากอะไร
                         เพราะจอไม่มีทางรู้ — มีแค่สองตัวเลขเท่านั้น */}
                  สาเหตุที่เป็นไปได้: <b>ส่วนลด / ค่าส่ง / ภาษี</b> ที่กระจกไม่ได้เก็บแยกไว้
                  {diff < 0 && <>, หรือ<b>การปัดเศษราคาต่อหน่วย</b>ที่ต้นทาง (ส่วนต่างติดลบเกิดจากส่วนลดหรือค่าส่งไม่ได้)</>}
                  {diff > 0 && <> หรือการปัดเศษราคาต่อหน่วย</>}
                  <b> ไม่ใช่ข้อมูลผิด</b> · ถ้าต้องใช้ตัวเลขทางบัญชี ให้ยึดยอดหัวใบ
                </p>
              )}
            </section>
          </div>
          </ZortLookFold>
    </>
  )

  return (
    <>
    {!(d && Array.isArray(d.lines)) && <PrintBlocked เหตุ={loading ? 'กำลังอ่านใบ' : !d ? 'อ่านใบไม่สำเร็จ' : 'ท่อไม่ส่งบรรทัดสินค้ามา (ไม่รู้ ≠ ไม่มีสินค้า)'} />}
    {d && Array.isArray(d.lines) && (
      <PrintSheet title="ใบสั่งซื้อ" number={d.number ?? no ?? ''} date={d.poDate ? thaiDate(d.poDate, 'เต็ม') : ''}
        สถานะ={d.status ? zortWord(PURCHASE_DETAIL_TRANSFER_STATUS, d.status).text || d.status : ''} ยกเลิก={String(d.status ?? '').trim().toLowerCase() === 'voided'}
        party={[['ผู้ขาย', d.vendor ?? ''], ['คลัง', d.warehouse ?? '']]} money note={d.note ?? null}
        rows={d.lines.map((l) => ({ sku: l.sku ?? null, name: l.name ?? null, unit: l.unit ?? null,
          qty: typeof l.qty === 'number' ? l.qty.toLocaleString('th-TH') : '—', price: fmtMoney2(l.price ?? null),
          total: (() => { const ร = รวมบรรทัด(l, d.lineDiscounts); return ร.ค่า !== null ? fmtMoney2(ร.ค่า) : '—' })() }))}
        totals={[['มูลค่ารวมสุทธิ', fmtMoney2(typeof d.amount === 'number' ? d.amount : null)]]} />
    )}
    <div className={`p-4 md:p-6 print:hidden ${เหมือนZORT ? 'md:pr-[39px]' : 'max-w-[900px]'}`}>{/* 📏 20 ธ.ค. ภาพ ZORT bdi_z2: การ์ดทุกใบจบขวา 1395 (ห่างขอบ 45 = มีแถบเลื่อน 15) · ของเราจบ 1410 ⇒ ขวา 39 + main 6 */}
      {/* 📐 โหมดเหมือน ZORT — วัด DOM /Buy/Details 19 ต.ค. 2569: ลิงก์กลับ Kanit 14 #337ab7 · จอกว้างเต็ม (การ์ดสถานะสองใบเต็มแถว) */}
      <p className={เหมือนZORT ? "font-['Kanit',sans-serif] text-[14px] mb-1" : 'text-[12.5px] mb-2'}>
        <Link href="/core/purchases" className="text-[#337ab7] hover:underline">‹ รายการซื้อ</Link>
      </p>
      <PageHead title="รายละเอียดรายการซื้อ" /* ตาม ZORT /Buy/Details (16 ต.ค. 2569) · เลขที่ใบอยู่ในช่อง "รายการ" */
        /* 1 ม.ค. c4 แถว67 (ส้ม · วัด3 ภาพ s0700/z67 เปิดลิงก์ตรง): ZORT ขึ้น "N จาก T ‹ ›" มุมขวาบน ⇒ ใส่กลับ (แทนคำตัดสิน 29 ธ.ค. จากภาพ zc1h)
           ลำดับ = ลำดับของจอรายการซื้อ (ร้านเดียวกับใบ) · ดึงไม่ครบทั้งชุด = ไม่วาด (กติกาใน NavPrevNext) */
        actions={เหมือนZORT && no ? (
          /* ภาพ s0700/z67: ลูกศร ZORT y93–101 จบขวา x1385 · ของเรา (ตำแหน่ง actions ปกติ) y115–124 x1382 ⇒ ยกขึ้น 22 ขวา 3 */
          <span className="relative -top-[22px] left-[3px]"><NavPrevNext ลิสต์URL={`/api/web/core?list=purchases&limit=200${store ? `&store=${store}` : ''}`} คีย์="number" ปัจจุบัน={no}
            ลิงก์={(k) => `/core/purchases/detail?no=${encodeURIComponent(k)}${store ? `&store=${store}` : ''}`} /></span>
        ) : undefined}
        /* 29 ธ.ค. วัด3 (ส้ม · ภาพ ZORT zc1h/z67): ขวาบนของ ZORT /Buy/Details ไม่มีตัวเลื่อนใบก่อน/ถัดไป ⇒ เอาออก */
        summary={เหมือนZORT ? (
          /* โหมดเหมือน ZORT: ZORT ไม่มีบรรทัดใต้หัวจอ ⇒ ที่มา/ร้าน/id เข้า ⓘ · ลิงก์ไม่บอกร้าน (ท่อเลือกให้) ยังขึ้นบนจอ */
          <>
            {/* 📏 แนบไฟล์ใต้หัวจอแบบ ZORT (Kanit 12 #868e96) · ยังแนบไม่ได้ (เขียนกลับ ZORT) ⇒ กดไม่ได้ เหตุใน title */}
            {/* 29 ธ.ค. วัด3: ZORT มีไอคอนไฟล์มีบวก (เส้นเทา ~10×13) หน้าคำว่าแนบไฟล์ · อีโมจิ 📎 ของตัวกลางไม่ขึ้นในจอ ZORT-mode
                ⇒ วาดไอคอนเองเฉพาะจอนี้ (ตัวกลาง AttachLinkOff ใช้ร่วม 4 จอ ไม่แตะ) · ยังกดไม่ได้เหมือนเดิม เหตุใน title */}
            <span aria-disabled="true" title="ยังทำไม่ได้ — แนบไฟล์เข้าใบใน ZORT = เขียนกลับ"
              className="inline-flex items-center gap-[4px] font-['Kanit',sans-serif] text-[12px] text-[#868e96] cursor-not-allowed mr-3">
              <svg aria-hidden width="10" height="13" viewBox="0 0 10 13" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
                <path d="M.5.5h6l3 3v9h-9z" /><path d="M6.5.5v3h3" /><path d="M5 6v4.5M2.75 8.25h4.5" />
              </svg>แนบไฟล์</span>
            <span className="text-gray-400 cursor-help text-[14px]" title={[d?.source || 'อ่านจากคลังเงา', d?.store ? `ร้าน: ${storeLabel(d.store === 'z2' ? 'z2' : 'z1')}` : '', d?.id != null ? `id ${String(d.id)}` : ''].filter(Boolean).join(' · ')}>ⓘ</span>
            {d?.store && !store && <span className="zort-note-inline text-amber-700 text-[12.5px]">{/* 1 ม.ค. c5 s0700/z67: ZORT ไม่มีบรรทัดนี้ ⇒ พับเข้า ⓘ */}{' 🏬 '}{storeLabel(d.store === 'z2' ? 'z2' : 'z1')} (ลิงก์ไม่ได้บอกร้าน — ท่อเลือกให้)</span>}
          </>
        ) : <>
          <span className="text-gray-400">{d?.source || 'อ่านจากคลังเงา'}</span>
          {/* 🏬 ร้านของใบนี้ — **ค่ามาจากช่อง `store` ที่ท่อตอบ ไม่ใช่ที่จอเดาจาก URL**
                 (ยิงดูแล้ว เส้น `?purchase=` ส่ง `store` มาจริง แต่ **ไม่ส่ง `storeScope`**
                  ⇒ ตรงนี้ประกอบประโยคเอง ต่างจากจอรายการที่ใช้ข้อความของท่อ)
                 ⚠️ ถ้าลิงก์ไม่ได้บอกร้านมา ท่อจะเลือก z1 ให้ ⇒ **ต้องเขียนออกมา ไม่ใช่เงียบ**
                    เพราะเลขที่ใบของสองร้านซ้ำกันได้ คนจะไม่รู้ว่ากำลังอ่านใบของร้านไหน */}
          {d?.store && (
            <span className="text-amber-800">
              {' · 🏬 '}{storeLabel(d.store === 'z2' ? 'z2' : 'z1')}
              {!store && <span className="text-amber-700">{' (ลิงก์ไม่ได้บอกร้าน — ท่อเลือกให้)'}</span>}
            </span>
          )}
          {d?.id != null && <span className="text-gray-300"> · id {String(d.id)}</span>}
        </>}
        /* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — ZORT /Buy/Details ไม่มี · แถบปุ่มแบบ ZORT อยู่ใต้หัวจอ */ />

      {/* 🔴 หัวจอข้างบนโชว์ร้าน "ที่ท่อตอบ" ซึ่งถูกแล้ว — แต่ยังไม่ได้บอกว่า **ตรงกับที่ลิงก์ขอไหม**
          ลิงก์บอก z2 แล้วท่อตอบ z1 ⇒ คนอ่านเห็นแค่ z1 เฉย ๆ โดยไม่รู้ว่ากำลังอ่านใบผิดร้าน
          ⚠️ เลขที่ใบของสองร้านซ้ำกันได้ ⇒ อ่านผิดร้านแล้วไม่มีอะไรดูผิดเลย */}
      <StoreEcho ขอ={store} ได้={d?.store} />

      {/* 🧰 แถบปุ่มแบบ ZORT /Buy/Details (อ่านปุ่ม+รายการเมนูจาก HTML 16 ต.ค. 2569 · ไม่ได้กด)
          ลำดับ: คำสั่ง ▾ · พิมพ์เอกสาร ▾ · Accounting ▾ · (ขวา) ดูกิจกรรมของรายการ
          ⚠️ ของเรายังไม่มีหน้าพิมพ์ใบสั่งซื้อ และทุกคำสั่งต้องเขียนกลับ ZORT ⇒ สีเทาทั้งหมดพร้อมเหตุ (ไม่ซ่อน — คนจาก ZORT จะมองหา) */}
      {d && (
        <div className={`flex flex-wrap items-center gap-2 mb-4 ${เหมือนZORT ? 'mt-[25px]' : ''}`} /* 📐 โหมดเหมือน ZORT: แถบปุ่มที่ y=194 เท่า ZORT (วัด DOM 19 ต.ค. 2569 · margin ยุบรวมกับ mb หัวจอ ⇒ ใส่ระยะเต็ม) */>
          <RowMenu label="คำสั่ง" items={([
            ['คืนสินค้าออก', 'ยังทำไม่ได้ — สร้างใบคืนสินค้าให้ผู้ขายต้องเขียนกลับ ZORT'],
            ['คัดลอก', 'ยังทำไม่ได้ — สร้างใบสั่งซื้อใหม่จากใบนี้ยังไม่มี (สร้างใหม่ได้ที่ปุ่ม "สร้าง" ของจอรายการซื้อ)'],
            ['เพิ่ม Tag', 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT'],
            ['ซ่อน', 'ยังทำไม่ได้ — ซ่อนใบต้องเขียนกลับ ZORT'],
            ['ยกเลิกรายการ', 'ยังทำไม่ได้ — ยกเลิกใบต้องทำใน ZORT (ย้อนไม่ได้)'],
          ] as const).map(([label, disabled]) => ({ label, disabled }))
            /* 6 ธ.ค.: แก้ไข (ลำดับตาม ZORT ต่อจาก คัดลอก) → หน้าแก้ไขแบบ ZORT · ช่องปิด+เตือน */
            .flatMap((it) => it.label === 'คัดลอก' ? [it, { label: 'แก้ไข', onClick: () => { window.location.href = `/core/purchases/edit?no=${encodeURIComponent(no)}${store ? `&store=${store}` : ''}` } }] : [it])
            /* 8 ธ.ค. 22:5x: ปุ่ม 📦 รับสินค้า (ของเสริมเรา) พับเข้าเมนูคำสั่งแบบ ZORT — แถบปุ่ม ZORT ไม่มีปุ่มนี้ (กติกา CEO: ของเสริมพับเข้าองค์ประกอบ ZORT) */
            .concat(เหมือนZORT && (d.number || no) ? [{ label: '📦 รับสินค้า', onClick: () => { setเปิดรับ(true); setเคยเปิดรับ(true) } }] : [])} />
          {/* 📏 20 ธ.ค. bdi_z2: ZORT ใช้ไอคอนเส้นเครื่องพิมพ์ 15px (ไม่ใช่อีโมจิสี) ห่างข้อความ 5 · ไอคอนวาดเอง (ZortIcon) */}
          <RowMenu label={เหมือนZORT ? <><span className="inline-block align-[-2px] mr-[5px]"><ไอคอนZ k="🖨" size={15} /></span>พิมพ์เอกสาร</> : '🖨 พิมพ์เอกสาร'} items={([
            /* 🖨 8 ธ.ค. (แบบเดียวกับใบเสนอราคา/ใบโอน · CEO ใบ 1208-004802): พิมพ์จากข้อมูลที่จออ่านแล้ว */
            ['พิมพ์เอกสาร', !d ? 'ยังอ่านใบไม่สำเร็จ — พิมพ์ไม่ได้' : !Array.isArray(d.lines) ? 'ท่อไม่ส่งบรรทัดสินค้ามา — พิมพ์ไม่ได้ (ไม่รู้ ≠ ไม่มีสินค้า)' : null, () => window.print()],
            ['พิมพ์ใบแปะจดหมาย/กล่อง', 'ยังทำไม่ได้ — ของเรายังไม่มีหน้าพิมพ์ใบสั่งซื้อ', undefined],
            ['พิมพ์เอกสาร + จัดเก็บ', 'ยังทำไม่ได้ — จัดเก็บไฟล์ไว้ในระบบไฟล์ของ ZORT = เขียนกลับ', undefined],
          ] as const).map(([label, disabled, onClick]) => ({ label, disabled: disabled ?? undefined, onClick }))} />
          {/* 29 ธ.ค. วัด3 (ส้ม): ZORT ปุ่ม 3-4 ไม่เทา ⇒ โหมด ZORT เป็นปุ่มกดได้แบบ 1-2 (เปิดเมนู) · ของที่ยังทำไม่ได้เทาอยู่ในเมนูพร้อมเหตุ ไม่ซ่อน */}
          {เหมือนZORT
            ? <RowMenu label="Accounting" items={[{ label: 'ส่งเอกสารเข้า PEAK', disabled: 'ยังทำไม่ได้ — ส่งเอกสารเข้า PEAK รายใบ ของเรายังไม่มีทาง (รอตัดสินคู่กับแผนเลิกใช้ ZORT)' }]} />
            : <span aria-disabled="true" title="ยังทำไม่ได้ — ส่งเอกสารเข้า PEAK รายใบ ของเรายังไม่มีทาง (รอตัดสินคู่กับแผนเลิกใช้ ZORT)"
              className={DETAIL_BTN_OFF}>Accounting<ลูกศรลง /></span>}
          {!เหมือนZORT && <span aria-disabled="true" title="ยังทำไม่ได้ — แนบไฟล์เข้าใบใน ZORT = เขียนกลับ"
            className="text-[12.5px] text-gray-300 cursor-not-allowed">📎 แนบไฟล์</span>}
          {/* 📐 โหมดเหมือน ZORT: ภาพ /Buy/Details 20 ต.ค. 2569 ปุ่มนี้อยู่ติดกับ Accounting (ไม่ได้ชิดขวาอย่างที่จดไว้ 16 ต.ค.) */}
          {เหมือนZORT
            ? <ปุ่มบอกเหตุ label="ดูกิจกรรมของรายการ" เหตุ="ยังดูที่นี่ไม่ได้ — ประวัติการแก้ใบเก็บอยู่ที่ ZORT (/User/activitylog) กระจกไม่ได้เก็บ" />
            : <span aria-disabled="true" title="ยังทำไม่ได้ — ประวัติการแก้ใบเก็บอยู่ที่ ZORT (/User/activitylog) กระจกไม่ได้เก็บ"
              className={`ml-auto ${DETAIL_BTN_OFF}`}>ดูกิจกรรมของรายการ</span>}
        </div>
      )}

      {error && <ErrorBox title={isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้' : 'ดึงใบสั่งซื้อไม่ได้'}>{error}</ErrorBox>}
      {/* 🔴 **เลขที่ใบซ้ำกันในร้านเดียวกันได้จริง** — ท่อจะไม่เลือกใบให้ (ตั้งใจ) แต่ส่ง id มาให้
             ⇒ จอต้องบอกว่าซ้ำและมีกี่ใบ **ห้ามหยิบใบแรกมาโชว์เงียบ ๆ**
                (คนจะอ่านใบผิดแล้วจ่ายเงินตามใบผิด โดยจอดูปกติทุกประการ) */}
      {!loading && d?.duplicate && (
        <ErrorBox title="เลขที่ใบนี้ซ้ำกันในร้านเดียวกัน">
          ระบบไม่เลือกใบให้ เพราะเลือกผิดแปลว่าอ่านใบผิด
          {Array.isArray(d.ids) && d.ids.length > 0 && (
            <> — มีทั้งหมด <b>{d.ids.length}</b> ใบ (id: {d.ids.map(String).join(' · ')})</>
          )}
          <br />⇒ เปิดจากจอรายการซื้อโดยกดที่แถวของใบที่ต้องการ หรือแจ้งทีมให้เปิดด้วย id
        </ErrorBox>
      )}
      {loading && <LoadingState />}

      {!loading && !error && d && (
        <>
          {/* 📐 โหมดเหมือน ZORT — การ์ดสถานะสองใบ (วัด DOM /Buy/Details 19 ต.ค. 2569):
              กล่องขาว ขอบมน 6 ช่องใน 20 · ซ้ายวงไอคอน 48 สี #d0daff ไอคอน #4165ed (วาดเอง ไม่ใช้ไอคอนของเขา)
              · ขวาป้ายหัว Boon 14 w500 #868e96 + ป้ายสถานะใหญ่ (สูง 32) · สองแถวนี้จึงไม่ซ้ำในการ์ดข้อมูล */}
          {เหมือนZORT && (
            /* 📏 การ์ดสถานะต่ำกว่าแถวปุ่ม 30 แบบ ZORT (ของเรา 20 · ภาพ 20 ต.ค. 2569) ⇒ padding บน 8 (margin ยุบ) */
            <div className="mb-[30px] pt-2 grid gap-[30px] md:grid-cols-2">
              {([
                ['สถานะการชำระเงิน', d.paymentStatus ? zortWord(PURCHASE_DETAIL_PAY_STATUS, d.paymentStatus).text : null, '฿'],
                ['สถานะการโอนสินค้า', d.status ? zortWord(PURCHASE_DETAIL_TRANSFER_STATUS, d.status).text : null, '▤'],
              ] as const).map(([หัว, ค่า, รูป]) => (
                <div key={หัว} className="bg-white rounded-[6px] px-5 py-[17px] flex items-center justify-between">{/* 6 ธ.ค. วัดภาพ ZORT: การ์ดสถานะสูง 95 */}
                  <span aria-hidden className="w-[47px] h-[47px] ml-[7px] rounded-full grid place-items-center text-[22px] font-semibold" style={{ background: ZORT_ICON_BG, color: ZORT_BLUE }}>{เหมือนZORT && รูป === '▤' ? รูปการ์ด('กล่องลัง', 24, 'currentColor') : <ไอคอนZ k={รูป} size={24} />}</span>
                  <div className="text-right">
                    {/* ⚠️ ต้องระบุ Boon เอง — h2 รับ Kanit จากหัวเรื่องร่วม (ป้ายของ ZORT คือ Boon 14 #868e96) */}
                    <h2 className="font-['Boon',sans-serif] text-[14px] font-medium text-[#868e96] m-0">{หัว}</h2>
                    <div className="mt-2">
                      {ค่า
                        ? <span className={`inline-block rounded-[24px] px-[13px] py-1 text-[18px] font-medium leading-6 ${PILL_ZORT_CLASS(toneOfStatus(ค่า))}`}>{ค่า}</span>
                        : <span className="text-gray-300" title="ท่อไม่ได้ส่งสถานะนี้มา">—</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {/* 📐 โหมดเหมือน ZORT (ภาพ /Buy/Details PO-202603001 20 ต.ค. 2569): กล่องเดียวสองคอลัมน์ ข้อมูล | ผู้ติดต่อ
                หัว Kanit 20 มีวงไอคอน · แถวสูง 23 ห่าง 31 · ZORT ข้อมูลมีแค่ รายการ · ประเภทรายการ · วันที่
                ⇒ กล่องเดิมสองใบของเรา (คลัง · โน้ต · อัปเดตกระจก · ยอดเงิน) พับไว้ใต้กล่องนี้ ไม่ลบ */}
          {เหมือนZORT && (
            <section className="mb-[30px] bg-white rounded-[6px] px-5 pt-[29px] pb-[23px] md:grid md:grid-cols-2 md:gap-x-[29px]">{/* 📏 20 ธ.ค. bdi_z2: คอลัมน์ขวาเริ่ม 827 (ป้าย 828 · ไอคอน 831) · เนื้อในลง 1 */}{/* ภาพ ZORT 8 ธ.ค. 07:27: เนื้อในต่ำกว่าเรา 8 · ขอบการ์ดคงที่ */}{/* 6 ธ.ค.: การ์ดข้อมูลสูง 193 ตาม ZORT (เดิม 181) */}
              {([
                ['📄', 'ข้อมูล', [['รายการ', d.number || no], ['ประเภทรายการ', 'ซื้อสินค้าเข้า'], ['วันที่', d.poDate ? thaiDate(d.poDate, 'เต็ม') : '—']]],
                ['👤', 'ผู้ติดต่อ', [
                  /* 🔴 แก้เหตุ 20 ต.ค. 22:3x (CTO วัด): จอนี้อ่านจาก **กระจก** ตาราง purchase_orders_v2 ซึ่งไม่มีคอลัมน์ผู้สร้าง
                        ยังไม่รู้ว่า ZORT API ส่งชื่อผู้สร้างของใบซื้อไหม ⇒ ห้ามเขียนว่า "ZORT ไม่ส่ง" (เกินสิ่งที่รู้) */
                  /* 29 ธ.ค. 2569: ท่ออ่าน createusername สดจาก ZORT แล้ว (createUser) · ไม่มี/ท่อเก่า ⇒ '—' เหมือนเดิม */
                  ['ผู้สร้างรายการ', d.createUser || <span key="c" className="text-gray-300 cursor-help" title="ยังไม่รู้ชื่อผู้สร้างรายการของใบนี้ (ท่อยังไม่ส่ง หรือ ZORT ไม่ส่งช่องนี้) — ดูได้ที่จอ ZORT">—</span>],
                  ...(d.vendor ? [['ชื่อผู้ติดต่อ', d.vendor]] : []),
                ]],
              ] as const).map(([รูป, หัว, แถว], ลำดับ) => (
                /* 📏 คอลัมน์ขวา: ZORT ป้ายเริ่มที่กึ่งกลางการ์ดพอดี (x499/998 · DOM /Buy/Details 21 ต.ค. 2569) ของเรา x528 ⇒ ตัดช่องในซ้าย 30 ของคอลัมน์ขวา */
                <div key={หัว} className="mt-4 md:mt-0">
                  <div className={`flex items-center gap-3 mb-4 min-h-[32px] ${ลำดับ === 1 ? '' : 'pl-[30px]'}`}>
                    <span aria-hidden className={`w-[27px] h-[27px] ml-[4px] ${ลำดับ === 1 ? 'mr-0' : 'mr-[6px]'} relative top-[2.5px] shrink-0 rounded-full grid place-items-center text-[14px]`} style={{ background: ZORT_ICON_BG }}><ไอคอนZ k={รูป} size={17} color="#4165ed" /></span>
                    <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">{หัว}</h2>
                  </div>
                  {(แถว as ReadonlyArray<readonly [string, React.ReactNode]>).map(([k, v]) => (
                    <div key={k} className={`grid grid-cols-[1fr_2fr] py-1 ${ลำดับ === 1 ? 'md:pr-[45px]' : 'md:pr-[14px] pl-[15px]'}`}>{/* bdi_z2: ค่าซ้ายเริ่ม 453 · ค่าขวา 1020 */}
                      <span className={`font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#868e96] pr-[15px] ${ลำดับ === 1 ? '' : 'pl-[15px]'}`}>{k}</span>
                      <span className="font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#3e3e3e] px-[15px] break-words">{v}</span>
                    </div>
                  ))}
                </div>
              ))}
            </section>
          )}
          {!เหมือนZORT && พับข้อมูลเพิ่ม(d)}

          <section className={`${DL_CARD} ${เหมือนZORT ? (d.lines?.length ? 'pb-[25px]' : 'pb-[35px]') : ''}`}>{/* ตรวจ 07:35 P3: pb 26 ชดเชยช่องหมายเหตุ/กล่องสุทธิ ซึ่งมีเฉพาะใบที่มีบรรทัด — ใบไม่มีบรรทัดคง 35 เดิม */}{/* ZORT: การ์ดสินค้าเว้นท้ายมากกว่า · 6 ธ.ค. สูง 314 */}
            {/* 📐 โหมดเหมือน ZORT: หัว "สินค้า" Kanit 20 มีวงไอคอน (ภาพ /Buy/Details 20 ต.ค. 2569) · จำนวนบรรทัดอยู่ใน title */}
            {เหมือนZORT ? (
              <div className="flex items-center gap-3 mb-3 min-h-[32px]" title={d.lines?.length ? `${d.lines.length} บรรทัด` : undefined}>
                <span aria-hidden className="w-[27px] h-[27px] ml-[4px] mr-[6px] relative top-[2.5px] shrink-0 rounded-full grid place-items-center text-[14px]" style={{ background: ZORT_ICON_BG }}>{เหมือนZORT ? รูปการ์ด('กล่องลัง', 15, '#4165ed') : <ไอคอนZ k="📦" size={17} color="#4165ed" />}</span>
                <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">สินค้า</h2>
              </div>
            ) : (
            <h2 className={`mb-2 ${DL_CARD_TITLE}`}>
              รายการสินค้า {d.lines?.length ? `(${d.lines.length} บรรทัด)` : ''}
            </h2>
            )}
            {/* 🔬 เทียบกับจอ `/Buy/Details` ของ ZORT ทีละชิ้น 16 ก.ย. 2569 (อ่านอย่างเดียว)
                ZORT มีหัวข้อ: รายละเอียดรายการซื้อ · สถานะการชำระเงิน · **สถานะการโอนสินค้า** ·
                ข้อมูล · ผู้ติดต่อ · การชำระเงิน · **ค่าใช้จ่ายอื่น** · การโอนสินค้า · **พูดคุย**
                และบรรทัดสินค้าของเขามี **ส่วนลดต่อหน่วย** เพิ่มมาอีกคอลัมน์
                ⇒ เขียนบอกตรง ๆ ว่าอะไรยังไม่มีและเพราะอะไร ดีกว่าให้คนเทียบสองจอแล้วนึกว่าข้อมูลหาย

                🔄 **เพิ่ม 4 ต.ค. 2569 — ปุ่มที่รายการเดิมตกไป: `Accounting`**
                อ่าน DOM สด `/Buy/Details` รอบนี้ได้ปุ่ม: คำสั่ง · พิมพ์เอกสาร · **Accounting**
                ⇒ ส่ง**ใบซื้อใบนี้**เข้า PEAK ได้เป็นรายใบ (ไม่ใช่เฉพาะรอบกลางคืน ~03:04)
                   ยืนยันจากอีกทาง: `/Log/accountinglog` ของ ZORT มีทั้ง `Create Invoice`/`Receive Invoice`
                   และ `Create Receipt`/`Receive Receipt` ⇒ ครอบทั้งฝั่งขายและฝั่งซื้อ
                ⚠️ **ไม่ได้กด** — เขียนเข้าสมุดบัญชีจริง (กฎ `zort-readonly`)
                🔑 มีผลกับแผนตัด ZORT: ของเราไม่มีทางส่งรายใบ ⇒ ถ้าสับสวิตช์กลางวัน
                   ใบที่ถูกกดส่งไปแล้วด้วยมือจะถูกส่งซ้ำโดยสะพานของเรา */}
            {/* 📐 กล่องพับ ที่จอ ZORT มีแต่จอนี้ยังไม่มี — โหมดปกติอยู่เหนือตาราง · โหมดเหมือน ZORT ย้ายไปท้ายการ์ด (22 ต.ค. 2569: เหนือตารางดันตารางลง ~30 จาก ZORT · ยังเห็นบนจอ) */}
            {!เหมือนZORT && ยังขาดจากZORT}
            {!d.lines?.length ? (
              /* สามสถานะ: ใบนี้ไม่มีบรรทัดจริง ≠ ดึงไม่สำเร็จ (ถ้าดึงพลาดจะไปที่ ErrorBox แล้ว) */
              <p className="text-[12.5px] text-gray-500">
                ใบนี้ไม่มีบรรทัดสินค้าในกระจก — ใบเก่าบางใบ ZORT ไม่ได้ส่งบรรทัดมาให้
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[14px] text-[#3e3e3e]">
                  <thead>
                    <tr className={เหมือนZORT ? 'bg-[#e9ecef] text-left text-[#3e3e3e]' : 'border-b border-gray-200 text-left text-gray-500'}>
                      {/* 📏 20 ธ.ค. ภาพ ZORT bdi_z2: # Lato 12 เทา กว้าง 28 · รหัส 89 · มูลค่าต่อหน่วย 158 · ส่วนลด 174 · รวม 97 (ขวาสุดเว้น 8 ทั้งหัวและแถว) */}
                      <th className={เหมือนZORT ? TH_NO : TH} style={เหมือนZORT ? { width: 31 } : undefined}>#</th>{/* 1 ม.ค. c8 (ภาพ s0700/z67 ตัวปิดล่าสุด): # กลาง x264.5 · รหัส x288 · ชื่อ x382 · ขอบขวา จำนวน 912 · มูลค่า 1079 · ส่วนลด 1262 · รวม 1366 ⇒ # 31 · รหัส 94 · 168/183/104 (รวม 104 = ขอบขวาทับ ZORT เป๊ะ วัด dev 1 ม.ค. · ลอง 196/91 ของ c5 ⇒ ส่วนลดเลื่อนขวา 12px) (ตัวปิดเปลี่ยน ตาราง ZORT ไหลตาม) */}{/* 31 ธ.ค. c10 (ภาพ s2200/z67 ตัวปิดเฉพาะข้อมูล หัวตารางอ่านได้): # กลาง x286 · รหัส x331 ⇒ ช่อง # 73 (เดิม 28 จากภาพที่หัวถูกปิด) */}
                      <th className={TH} style={เหมือนZORT ? { width: 94 } : undefined}>รหัส</th>
                      <th className={TH}>ชื่อสินค้า</th>
                      <th className={THR}>จำนวน</th>
                      <th className={THR} style={เหมือนZORT ? { width: 168 } : undefined}>มูลค่าต่อหน่วย</th>
                      <th className={THR} style={เหมือนZORT ? { width: 183 } : undefined}>ส่วนลดต่อหน่วย</th>
                      <th className={THR} style={เหมือนZORT ? { width: 104 } : undefined}>รวม</th>{/* 31 ธ.ค. c10 s2200/z67: ขอบขวาข้อความ จำนวน 943 · มูลค่า 1101 · ส่วนลด 1274 · รวม 1365 ⇒ 158/173/91 */}{/* 29 ธ.ค. c3-tblnum ภาพ ZORT ตัวปิด c1 priv/v2120/z67: ขอบขวาคอลัมน์ จำนวน 983 · มูลค่า 1140 · ส่วนลด 1257 · รวม 1375 ⇒ 157/117/118 (เดิม 158/174/97 จาก bdi_z2 ที่ยังไม่ปิด — ตาราง ZORT กว้างตามเนื้อ ตัวปิดทำคอลัมน์ไหล) ⇒ จำนวนเยื้องซ้าย 37 หายไป */}
                    </tr>
                  </thead>
                  <tbody>
                    {d.lines.map((l, i) => (
                      <tr key={`${l.sku ?? i}-${l.line ?? i}`} className={`border-b ${เหมือนZORT ? 'border-[#e9ecef] [&>td]:py-[10px] [&>td]:align-top' : 'border-gray-100 last:border-0'}`}>{/* 1 ม.ค. c5 s0700/z67: ZORT มีเส้นใต้แถวสุดท้าย */}
                        <td className={TD_NO}>{l.line ?? i + 1}</td>{/* z67: ช่อง # ZORT ตัดเป็น •… ในกว้าง 28 (ของเราล้นทับรหัส) */}
                        <td className={เหมือนZORT ? 'py-1 px-2 text-[14px]' : 'py-1 pr-2 font-mono text-[12.5px]'}>{/* z67: รหัสในแถว ZORT ตรงหัวคอลัมน์ x287 (ของเรา 279 เพราะไม่มีช่องในซ้าย) */}
                          {/* เลขรหัสสินค้าเข้าจอสินค้าได้ — แบบแผน "ทุกตัวระบุตัวตนต้องกดได้" */}
                          {l.sku
                            ? <Link href={`/core/stock?q=${encodeURIComponent(l.sku)}`} className={ROW_LINK}>{l.sku}</Link>
                            : '—'}
                        </td>
                        <td className="py-1 pr-2">{เหมือนZORT && l.sku && pickImage(imgOf(l.sku), null, 128, false) ? (
                          /* ภาพ ZORT /Buy/Details 19 ธ.ค. (อ่านอย่างเดียว): รูปสินค้า 50px หน้าชื่อ ชื่อชิดบน · ไม่มีรูป ⇒ ไม่วาดกล่อง */
                          <span className="flex items-start gap-[16px]">{/* 29 ธ.ค. c3-tblnum z67: ชื่อสินค้า ZORT x434 ห่างรูป 10 · รูปของเราเลื่อนขวา 6 ด้วย relative (ไม่ดันชื่อ) ⇒ ช่องห่าง 16 */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={pickImage(imgOf(l.sku), null, 128, false) as string} alt="" loading="lazy" className={`w-[50px] h-[50px] object-cover bg-white shrink-0 ${เหมือนZORT ? 'relative left-[6px] -top-[2px]' : ''}`} />{/* 29 ธ.ค. วัด3: ZORT กล่องรูปอยู่ขวากว่าเรา 6 และสูงกว่า 2 ⇒ ขวา 6 ขึ้น 2 (ชื่อไม่ขยับ) */}
                            <span>{l.name ? <Link href={`/core/stock?q=${encodeURIComponent(l.sku)}`} className={ROW_LINK}>{l.name}</Link> : '—'}</span>
                          </span>
                        ) : เหมือนZORT && l.sku && l.name ? <Link href={`/core/stock?q=${encodeURIComponent(l.sku)}`} className={ROW_LINK}>{l.name}</Link> : (l.name || '—')}</td>
                        {/* หน่วยจากท่อ lines[].unit — ไม่ใช่สตริงหรือว่าง = ไม่รู้ ⇒ ไม่เดาหน่วย · ZORT ขึ้น '1 PCS' */}
                        <td className={`py-1 pr-2 text-right tabular-nums ${เลขZ}`}>{baht(l.qty)}{typeof l.unit === 'string' && l.unit.trim() ? ` ${l.unit.trim()}` : ''}</td>
                        <td className={`py-1 pr-2 text-right tabular-nums ${เลขZ}`}>{baht(l.price)}</td>
                        {/* ZORT มีคอลัมน์นี้ · ท่อเส้น ?purchase= ยังไม่ส่งส่วนลดรายบรรทัด ⇒ ไม่รู้ ไม่ใช่ 0 (ดูกล่องเหลืองข้างบน) */}
                        {/* 29 ธ.ค. วัด3: ท่ออ่านส่วนลดรายบรรทัดสดจาก ZORT (lineDiscounts) · จับคู่ด้วย sku ที่ซ้ำไม่ได้ (ซ้ำ/ไม่เจอ ⇒ ไม่รู้) · ไม่แต่ง */}
                        {(() => {
                          const คู่ = l.sku && Array.isArray(d.lineDiscounts) ? d.lineDiscounts.filter((x) => x.sku === l.sku) : []
                          const ส = คู่.length === 1 ? คู่[0] : null
                          /* 1 ม.ค. c4 แถว67 (ส้ม · วัด3 s0700/z67): ZORT ขึ้น "-" เมื่อบรรทัดไม่มีส่วนลด (discount ว่าง + discountAmount 0 · ยิงท่อจริง PO-202603001) ⇒ โหมด ZORT ขึ้น "-" · null = ไม่รู้ คง — */
                          const ค่า = ส ? (ส.discount && ส.discount.trim() ? ส.discount.trim() : เหมือนZORT && ส.discountAmount === 0 ? '-' : typeof ส.discountAmount === 'number' ? baht(ส.discountAmount) : null) : null
                          return ค่า != null
                            ? <td className={`py-1 pr-2 text-right tabular-nums ${เลขZ}`}>{ค่า}</td>
                            : <td className="py-1 pr-2 text-right text-gray-300" title="ยังไม่รู้ส่วนลดของบรรทัดนี้ (ท่อยังไม่ส่ง หรือจับคู่บรรทัดกับ ZORT ไม่ได้)">—</td>
                        })()}
                        {(() => {
                          const ร = รวมบรรทัด(l, d.lineDiscounts)
                          return ร.ค่า !== null
                            ? <td className={`py-1 pr-2 text-right tabular-nums ${เลขZ}`} title={ร.เหตุ}>{baht(ร.ค่า)}</td>
                            : <td className="py-1 pr-2 text-right text-gray-300 cursor-help" title={ร.เหตุ}>—</td>
                        })()}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {/* 📐 โหมด ZORT (REA ev_b5fc89a6 · /Buy/Details 1 ธ.ค.): ใต้ตาราง หมายเหตุ (ซ้าย) + จำนวนทั้งหมด/มูลค่ารวมสุทธิ (ขวา แถบเทา) */}
            {เหมือนZORT && !!d.lines?.length && (
              <div className="mt-5 grid md:grid-cols-2 gap-4 font-['Boon',sans-serif]">
                <div className="pt-[14px]">{/* ภาพ ZORT 8 ธ.ค. 07:27: หมายเหตุ/กล่องสุทธิต่ำกว่าเรา 14 */}
                  <p className="text-[14px] text-[#868e96]">หมายเหตุ</p>
                  {d.note === undefined
                    ? <p className="text-[14px] text-gray-300 cursor-help" title="ท่อไม่ส่งหมายเหตุของใบมา — ไม่ใช่ว่าไม่มี">—</p>
                    : <p className="text-[14px] text-[#3e3e3e] whitespace-pre-wrap break-words">{d.note || '-'}</p>}
                </div>
                <div className="text-[16px] text-[#3e3e3e]">
                  <div className="flex justify-end gap-10 py-[15px]"><span>จำนวนทั้งหมด</span><span className="w-[250px] text-right">{d.lines.some((l) => !Number.isFinite(แปลงเลข(l.qty)))
                    ? <span className="text-gray-300 cursor-help" title="มีบรรทัดที่ท่อไม่ส่งจำนวนมา — รวมไม่ได้">—</span>
                    : d.lines.reduce((a, l) => a + แปลงเลข(l.qty), 0).toLocaleString('th-TH')}</span></div>
                  {/* 29 ธ.ค. วัด3: ZORT มีค่า ⇒ ท่ออ่านสด amount_pretax / vatamount ตามชื่อช่อง ZORT (ไม่คิดแทน) · ไม่รู้ ⇒ '—' เหมือนเดิม */}
                  {([['มูลค่ารวมก่อนภาษี', 'pt-[15px]', d.amountPretax], ['ภาษีมูลค่าเพิ่ม (7%)', 'pt-[13px]', d.vatAmount]] as const).map(([ป้าย, ระยะ, ค่า]) => (
                    <div key={ป้าย} className={`flex justify-end gap-10 ${ระยะ}`}><span>{ป้าย}</span>{typeof ค่า === 'number' && Number.isFinite(ค่า)
                      ? <span className="w-[250px] text-right">{fmtMoney2(ค่า)}</span>
                      : <span className="w-[250px] text-right text-gray-300 cursor-help" title="ยังไม่รู้ยอดก่อนภาษี/ภาษีของใบนี้ (ท่อยังไม่ส่ง หรือ ZORT ไม่ส่งช่องนี้) — ไม่ใช่ 0">—</span>}</div>
                  ))}
                  {/* 📏 20 ธ.ค. ภาพ ZORT bdi_z2: กล่องสุทธิสูง 53 (เรา 49) ลงกว่า 3 · ป้าย 16 กึ่งกลาง · ตัวเลข 22 · ป้ายจบห่างขวา 292 */}
                  <div className="flex items-center justify-end gap-10 py-[10px] px-[15px] mt-[18px] bg-[#e9ecef] font-semibold text-[16px]"><span>มูลค่ารวมสุทธิ</span><span className="w-[237px] text-right text-[22px] leading-[33px]">{typeof d.amount === 'number' ? d.amount.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—'}</span></div>
                </div>
              </div>
            )}
          </section>

          {/* 📐 โหมด ZORT: การ์ด การชำระเงิน | ค่าใช้จ่ายอื่น · การโอนสินค้า (ผัง /Buy/Details) — ค่าใช้จ่ายอื่นท่อยังไม่ส่ง ⇒ ขีด+เหตุ */}
          {เหมือนZORT && (
            <>
              <section className={`${DL_CARD} mt-[30px] pb-[40px] md:grid md:grid-cols-2 gap-[31px]`}>{/* 📏 20 ธ.ค. bdi_z2: คอลัมน์ขวาเริ่ม x828 (gap 31) */}{/* 6 ธ.ค.: สูง 169 ตาม ZORT */}{/* ZORT เว้นระหว่างการ์ด 30 */}
                {[['การชำระเงิน', '฿'], ['ค่าใช้จ่ายอื่น', 'ธนบัตร']].map(([หัว, รูป]) => (
                  <div key={หัว} className={หัว === 'การชำระเงิน' ? 'pl-[29px]' : ''}>{/* ภาพ ZORT 8 ธ.ค. 22:51: หัวการชำระเงิน/การโอนสินค้า เยื้องขวา 15 */}
                    <div className="relative -top-[5px] flex items-center gap-3 mb-3 min-h-[32px]">{/* 📏 bdi1_8: หัวต่ำกว่า ZORT 5 */}
                      <span aria-hidden className="w-[27px] h-[27px] ml-[4px] mr-[1px] relative top-[2.5px] shrink-0 rounded-full grid place-items-center" style={{ background: ZORT_ICON_BG }}>{รูปการ์ด(รูป, 17, '#4165ed')}</span>
                      <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">{หัว}</h2>
                    </div>
                    {หัว === 'การชำระเงิน'
                      ? <div className="font-['Boon',sans-serif] text-[14px] text-[#3e3e3e]">
                          <div className="mt-[15px] mb-[19px]">{/* 31 ธ.ค. c10 s2200/z67: ป้ายสถานะต่ำกว่าเรา 2 · ป้าย จำนวนเงินที่ชำระ ต่ำกว่า 8 */}{/* 📏 bdi_z2: ป้ายสถานะขนาดตาม ZORT */}{(d.paymentStatus ? <span className={`inline-block rounded-[24px] px-2 py-1 text-[16px] leading-6 ${PILL_ZORT_CLASS(toneOfStatus(zortWord(PURCHASE_DETAIL_PAY_STATUS, d.paymentStatus).text))}`}>{zortWord(PURCHASE_DETAIL_PAY_STATUS, d.paymentStatus).text}</span> : <span className="text-gray-300">—</span>)}</div>
                          <p className="flex justify-between max-w-[488px] mb-[13px] text-[16px]">{/* 29 ธ.ค. zc1h: กล่องชำระเริ่ม y1214 ห่างล่างการ์ด 40 */}{/* bdi1_8: กล่องชำระต่ำลง 4 ⇒ การ์ดสูง 318 เท่า ZORT */}<span>จำนวนเงินที่ชำระ</span><span className="text-[16px]">{/* คุณ1 31 ธ.ค.: รวมจาก payments (เห็นยอดจ่ายบางส่วนด้วย) · ไม่มี payments / มีรายการที่ไม่มียอด ⇒ — ไม่เดา */}{(() => {
                            const ps = Array.isArray(d.payments) ? d.payments : null
                            if (!ps || ps.length === 0) return <span className="text-gray-300 cursor-help" title={ps ? 'ZORT ไม่มีรายการชำระของใบนี้' : 'ท่อไม่ส่งรายการชำระ — ยังไม่รู้ยอดที่ชำระ'}>—</span>
                            if (ps.some((p) => typeof p.amount !== 'number' || !Number.isFinite(p.amount))) return <span className="text-gray-300 cursor-help" title="มีรายการชำระที่ท่อไม่ส่งยอดมา — รวมไม่ได้">—</span>
                            return ps.reduce((a, p) => a + (p.amount as number), 0).toLocaleString('th-TH', { maximumFractionDigits: 2 })
                          })()}</span></p>
                          {/* กล่องประวัติการชำระ (ZORT: ชำระเงินแล้ว N รายการ · ช่องทาง · ยอด · วันที่ · พิมพ์|ลบ)
                              29 ธ.ค. 2569: ท่ออ่านสดจาก ZORT (payments) · ไม่รู้ (null/ท่อเก่าไม่ส่ง) หรือ ZORT ไม่มีรายการ ⇒ '—' ห้ามแต่ง
                              พิมพ์|ลบ = งานของ ZORT (ลบ = เขียนกลับ) ⇒ ตัวจาง กดไม่ได้ */}
                          <div className="max-w-[488px] border border-[#1fd6a3] border-l-[5px] rounded-[6px] p-[12px]">{/* 29 ธ.ค. DOM ZORT (zc1h/dom67): กล่อง 488×123 p12 ขอบซ้าย 5 > table 458 > thead th colspan3 สูง 44 (p 12/8 · 14px) + tbody td 160/164/133 สูง 53 (p8) · พิมพ์|ลบ ชิดขวา */}
                            <table className="w-full border-collapse text-[14px] leading-[20px]">
                              <thead><tr><th colSpan={3} className="bg-[#e9ecef] h-[44px] px-2 py-[12px] text-left font-['Kanit',sans-serif] font-medium">{`${d.paymentStatus === 'Paid' ? 'ชำระเงินแล้ว' : 'รายการชำระเงิน'}${Array.isArray(d.payments) && d.payments.length > 0 ? ` ${d.payments.length.toLocaleString('th-TH')} รายการ` : ''}`}</th></tr></thead>
                              <tbody>
                            {Array.isArray(d.payments) && d.payments.length > 0
                              ? d.payments.map((p, i) => (
                                <tr key={i} className="align-top">
                                  <td className="w-[160px] p-[8px]">
                                    {p.name || <span className="text-gray-300" title="ZORT ไม่ส่งชื่อช่องทาง">—</span>}
                                    <div className="text-[12px] leading-[17px] text-[#868e96]">{p.date && /^\d{4}-\d{2}-\d{2}/.test(p.date) ? thaiDate(p.date.slice(0, 10)) : '—'}</div>
                                  </td>
                                  <td className="w-[164px] p-[8px] text-right">{typeof p.amount === 'number' ? `${p.amount.toLocaleString('th-TH', { maximumFractionDigits: 2 })} บาท` : <span className="text-gray-300" title="ZORT ไม่ส่งยอดของรายการนี้">—</span>}</td>
                                  <td className="p-[8px] text-right">{/* 1 ม.ค. c8 แถว 67 (วัด3 l67 · ภาพ s0700/z67 กล่องชำระ): ZORT "พิมพ์ | ลบ" สีลิงก์ #337ab7 เราเคยเทา ⇒ โหมด ZORT สีเดียวกับ ZORT · ยังทำไม่ได้ กดแล้วบอกเหตุตรง ๆ (แบบปุ่มพิมพ์ใบโอน) */}<span aria-disabled="true" role="button" tabIndex={0} onClick={() => window.alert('พิมพ์/ลบรายการชำระ ยังทำในจอนี้ไม่ได้ — ของเรายังไม่มีหน้าพิมพ์ใบชำระ และลบ = เขียนกลับ ZORT (ทำได้ใน ZORT)')} className={`${เหมือนZORT ? 'text-[#337ab7]' : 'text-[#adb5bd]'} cursor-not-allowed`} title="พิมพ์/ลบรายการชำระ ยังทำในจอนี้ไม่ได้ (ลบ = เขียนกลับ ZORT) — ทำที่ ZORT">พิมพ์ | ลบ</span></td>
                                </tr>))
                              : <tr><td colSpan={3} className="h-[46px] px-2 pt-[10px] align-top text-gray-300 cursor-help" title={Array.isArray(d.payments) ? 'ZORT ไม่มีรายการชำระของใบนี้' : `ยังไม่รู้รายการชำระของใบนี้${d.paymentsNote ? ` — ${d.paymentsNote}` : ' (ท่อยังไม่ส่ง)'}`}>—</td></tr>}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      : <div className="font-['Boon',sans-serif] text-[14px] text-[#3e3e3e]">{/* ผัง ZORT: ป้าย + กล่องรายการ (ZORT ว่าง = 'ไม่มี') · ของเรา: ท่อไม่ส่ง = '—' ไม่ใช่ 'ไม่มี' */}
                          {/* 📏 bdi_z2: แถวป้าย 16 + ปุ่ม "+ เพิ่มค่าใช้จ่ายอื่น" 111×28 ชิดขวา · กล่องลง 15 · ปุ่มเป็นการเขียนกลับ ZORT ⇒ ตัวจาง กดไม่ได้ */}
                          <div className="mt-[14px] mb-[20px] flex items-center justify-between">
                            <span className="text-[16px] leading-6">ค่าใช้จ่ายอื่น</span>
                            {/* 31 ธ.ค. c10 s2200/z67: ปุ่ม ZORT สีปกติ (ตัว #3e3e3e ขอบ #adb5bd) ⇒ วาดสีปกติ · กดแล้วบอกตรง ๆ ว่าทำที่นี่ไม่ได้ ไม่ยิงอะไร */}<button type="button" title="เพิ่มค่าใช้จ่ายอื่นต้องทำใน ZORT — ระบบเรายังเขียนกลับ ZORT ไม่ได้" onClick={() => window.alert('ยังเพิ่มค่าใช้จ่ายอื่นจากระบบเราไม่ได้ — ต้องทำใน ZORT (ระบบเรายังเขียนกลับ ZORT ไม่ได้)')} className="inline-flex items-center h-[28px] px-[9px] font-['Kanit',sans-serif] text-[13px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded">+ เพิ่มค่าใช้จ่ายอื่น</button>
                          </div>
                          <div className="h-[38px] border border-[#dee2e6] rounded-[6px] grid place-items-center text-gray-300 cursor-help" title="ท่อเส้น ?purchase= ยังไม่ส่งค่าใช้จ่ายอื่นของใบ — ไม่ใช่ว่าไม่มี">—</div>
                        </div>}
                  </div>
                ))}
              </section>
              <section className={`${DL_CARD} mt-[30px] pb-[20px] px-[50px]`}>{/* 6 ธ.ค.: สูง 132 ตาม ZORT · 📏 20 ธ.ค. bdi_z2: กล่องโอนจบขวา 1344 = เว้นขวา 50 เท่าซ้าย */}
                <div className="relative -top-[4px] flex items-center gap-3 mb-3 min-h-[32px]">{/* bdi_z2: หัวการ์ดสูงกว่าเรา 4 · ชิดไอคอน 5 */}
                  <span aria-hidden className="w-[27px] h-[27px] ml-[4px] mr-[1px] relative top-[2.5px] shrink-0 rounded-full grid place-items-center" style={{ background: ZORT_ICON_BG }}><ไอคอนZ k="⇄" size={17} color="#4165ed" /></span>
                  <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">การโอนสินค้า</h2>
                </div>
                <div className={`flex items-center font-['Boon',sans-serif] ${เหมือนZORT ? 'gap-[17px] text-[16px] relative top-[5px] -mb-[2px]' : 'gap-3 text-[14px]'}`}>
                  {d.status ? <span className={`inline-block rounded-[24px] ${เหมือนZORT ? 'px-2 py-1 leading-6' : 'px-3 py-1'} ${PILL_ZORT_CLASS(toneOfStatus(zortWord(PURCHASE_DETAIL_TRANSFER_STATUS, d.status).text))}`}>{zortWord(PURCHASE_DETAIL_TRANSFER_STATUS, d.status).text}</span> : <span className="text-gray-300">—</span>}
                  {d.warehouse && <span>{เหมือนZORT ? 'โอนเข้า' : 'คลัง/สาขา'} <Link href={`/core/branches/${encodeURIComponent(d.warehouse)}`} className="text-[#337ab7] hover:underline">{ชื่อคลัง && !ชื่อคลัง.อ่านไม่ได้ && ชื่อคลัง.names[d.warehouse] ? ชื่อคลัง.names[d.warehouse] : d.warehouse}</Link></span>}{/* 29 ธ.ค. ส้ม-ZORT: ZORT "โอนเข้า คลัง" เป็นลิงก์ <a> ไปหน้าคลัง ⇒ ของเราเป็นลิงก์จริงไปหน้าคลังนั้น (/core/branches/[code]) */}
                </div>
                {/* กล่องประวัติการโอน (ZORT: โอนสินค้าแล้ว · โอนเข้า : คลัง (วันที่)) — ท่อไม่ส่งวันที่โอน ⇒ — */}
                <div className="mt-[18px] border border-[#1fd6a3] border-l-[4px] rounded-[6px] pl-[13px] pr-[13px] pt-[10px] pb-[12px] font-['Boon',sans-serif] text-[14px] text-[#3e3e3e]">
                  <p className="font-['Kanit',sans-serif] font-medium mb-[8px]">{d.status === 'Success' ? 'โอนสินค้าแล้ว' : 'การโอน'}</p>
                  <table className="w-full border-collapse text-[14px]">{/* 29 ธ.ค. DOM ZORT (zc1h/dom67): แถบโอน = table 1035 > thead > tr สูง 52 > th 785 (ข้อความโอนเข้า) + th 250 (ปุ่มพิมพ์ 50×28 ชิดขวา) · p 12/8 */}
                    <thead><tr className="bg-[#e9ecef] h-[52px]"><th className="px-2 py-[12px] text-left font-['Kanit',sans-serif] font-normal">{/* 1 ม.ค. c4 แถว67 (ส้ม · วัด3 s0700/z67): ZORT "โอนเข้า : โกดัง (10 มีนาคม 2569) ⌄" · ท่อไม่ส่งวันที่โอน (ยิงจริง: มีแค่ poDate ซึ่งเป็นวันที่ใบ ไม่ใช่วันโอน) ⇒ ห้ามเติมเดา เอาวงเล็บว่างออก เหตุอยู่ที่ title
                        ⌄ ของ ZORT กางรายการสินค้าที่โอน · ท่อยังไม่ส่งรายการโอน ⇒ กดแล้วบอกตรง ๆ ไม่แต่งรายการ */}
                      <span className="cursor-help" title="ท่อไม่ส่งวันที่โอนสินค้า — ZORT เขียนวันที่ในวงเล็บต่อท้าย ของเรายังไม่รู้ จึงไม่ใส่">โอนเข้า : {d.warehouse ? (ชื่อคลัง && !ชื่อคลัง.อ่านไม่ได้ && ชื่อคลัง.names[d.warehouse] ? ชื่อคลัง.names[d.warehouse] : d.warehouse) : '—'}</span>
                      <button type="button" aria-label="รายการสินค้าที่โอน" title="รายการสินค้าที่โอนรอบนี้ ท่อยังไม่ส่ง — ดูได้ใน ZORT" onClick={() => window.alert('รายการสินค้าที่โอนรอบนี้ ท่อยังไม่ส่งมา — ดูได้ใน ZORT')} className="ml-[3px] inline-grid place-items-center align-[1px] text-[#3e3e3e]">
                        <svg aria-hidden width="9" height="6" viewBox="0 0 9 6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M1 1l3.5 3.5L8 1" /></svg>
                      </button></th>
                      <th className="w-[250px] px-2 py-[12px] text-right font-normal">{/* bdi_z2: ปุ่ม "พิมพ์" 50×28 · พิมพ์ใบโอนของ ZORT = ยังไม่มี ⇒ จาง กดไม่ได้ */}<button type="button" title="ของเรายังไม่มีหน้าพิมพ์ใบโอนสินค้าของใบนี้" onClick={() => window.alert('ยังพิมพ์ใบโอนสินค้าจากระบบเราไม่ได้ — ของเรายังไม่มีหน้าพิมพ์ใบโอน (พิมพ์ได้ใน ZORT)')} className="inline-flex items-center h-[28px] px-[11px] text-[13px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded">พิมพ์</button></th></tr></thead>
                  </table>
                </div>
              </section>
              <div className="mt-3">{ยังขาดจากZORT}</div>
            </>
          )}

          {/* รับของ/ตรวจนับ — เปิดได้เฉพาะใบที่มีเลขที่ใบ (ท่อหา id ของ ZORT จากเลขนี้) */}
          {/* 🏬 ส่งร้านของใบ (ค่าที่ท่อตอบ) เข้าไปด้วย — ไม่ใช่ค่าที่อ่านจาก URL */}
          {!เหมือนZORT && (d.number || no) && <ReceiveBox number={d.number || no} store={d.store} lines={d.lines ?? []} status={d.status} />}
          {เหมือนZORT && เคยเปิดรับ && (d.number || no) && (
            <div key={`${d.store ?? ''}|${d.number || no}`} className={`fixed inset-0 z-50 bg-black/30 justify-end ${เปิดรับ ? 'flex' : 'hidden'}`} aria-hidden={!เปิดรับ} onClick={() => setเปิดรับ(false)} role="dialog" aria-modal="true" aria-label="รับสินค้า / ตรวจนับสินค้าเข้า">
              <div className="h-full w-full max-w-[760px] bg-[#eef1f8] overflow-y-auto p-4 md:p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">รับสินค้า · {d.number || no}</h2>
                  <button type="button" onClick={() => setเปิดรับ(false)} aria-label="ปิด" className="text-[22px] leading-none text-gray-500 hover:text-gray-800">×</button>
                </div>
                <ReceiveBox number={d.number || no} store={d.store} lines={d.lines ?? []} status={d.status} />
              </div>
            </div>
          )}
          <ZortChatCard ห่างบน={เหมือนZORT ? 90 : 45} แบบใบ={เหมือนZORT} />{/* ZORT /Buy/Details: การ์ดโอน→พูดคุย ห่าง 90 (มีบรรทัด mt-3 คั่น) */}
          {เหมือนZORT && <div className={diff === 0 ? 'min-h-[25px] -mb-[6px]' : 'mt-4 -mb-[6px]'}>{พับข้อมูลเพิ่ม(d, diff === 0)}</div>}{/* 📏 20 ธ.ค. bdi_z2: ZORT ไม่มีบรรทัดนี้ ⇒ ยอดตรงกัน (ส่วนต่าง 0) ย้ายเข้า ⓘ · ช่องว่างคงเดิม (16+17+3 = mb การ์ด 16 + 25 − 5) · มีส่วนต่างยังขึ้นบนจอ */}{/* ภาพ ZORT 8 ธ.ค.: การ์ดพูดคุย→ท้ายเว็บ ห่างน้อยกว่าเรา 5 */}
        </>
      )}
    </div>
    </>
  )
}

/** แถวข้อมูลหนึ่งบรรทัด — **ระดับโมดูลเท่านั้น** (ห้ามย้ายเข้าไปในคอมโพเนนต์)
 *  เหตุผลอยู่ในคอมเมนต์ที่จุดเรียก · ย้ายมา 18 ก.ย. 2569 */
function Field({ k, v }: { k: string; v?: string | null }) {
  if (!v) return null
  return (
    <div className="flex gap-2">
      <span className={`${DL_LABEL} min-w-[150px]`}>{k}</span>
      <span className={`${DL_VALUE} break-words`}>{v}</span>
    </div>
  )
}

/** ปุ่มแถบบนที่หน้าตาเหมือนปุ่มกดได้ของ ZORT แต่ของเรายังทำไม่ได้ — กดแล้วบอกเหตุใต้ปุ่ม (ไม่หลอกว่าทำงาน ไม่ซ่อน)
 *  29 ธ.ค. วัด3: ZORT "ดูกิจกรรมของรายการ" ไม่เทา · ระดับโมดูลเท่านั้น */
function ปุ่มบอกเหตุ({ label, เหตุ }: { label: string; เหตุ: string }) {
  const [เปิด, setเปิด] = useState(false)
  return (
    <span className="relative inline-block">
      <button type="button" aria-expanded={เปิด} title={เหตุ} onClick={() => setเปิด((v) => !v)} onBlur={() => setเปิด(false)}
        className={DETAIL_BTN}>{label}</button>
      {เปิด && (
        <span role="status" className="absolute left-0 top-full mt-1 z-20 w-[280px] bg-white border border-[#adb5bd] rounded shadow px-3 py-2 text-[12.5px] text-[#3e3e3e]">{เหตุ}</span>
      )}
    </span>
  )
}

/** ที่จอ ZORT /Buy/Details มีแต่จอนี้ยังไม่มี — ใช้สองที่ (เหนือตารางโหมดปกติ · ท้ายการ์ดโหมดเหมือน ZORT) */
const ยังขาดจากZORT = (
  <ZortLookFold ซ่อนได้ สรุป={<>⚠️ ที่จอ ZORT มีแต่จอนี้ยังไม่มี: ส่วนลดต่อหน่วย · ค่าใช้จ่ายอื่น · ประวัติการโอนสินค้า · คอมเมนต์ในใบ (API ไม่ส่ง)</>}>
  <p className="mb-2 text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
    ⚠️ <b>ที่จอ ZORT มีแต่จอนี้ยังไม่มี</b> — <b>ค่า</b>ในคอลัมน์ส่วนลดต่อหน่วย (คอลัมน์มีแล้ว ขึ้น — = ยังไม่รู้) ·
    <b>ค่าใช้จ่ายอื่น</b>{เหมือนZORT ? ' (กล่องมีแล้ว ขึ้น — )' : ''} · ประวัติ<b>การโอนสินค้า</b> · <b>คอมเมนต์ในใบ</b>{เหมือนZORT ? ' (การ์ดพูดคุยมีแล้ว ปิดพร้อมเหตุ)' : ''}
    {' '}· ปุ่ม Accounting มีแล้วในแถบบน แต่คำสั่งในเมนูเป็นสีเทา (ส่งใบนี้เข้า PEAK รายใบ — วัดจอเขา 4 ต.ค. 2569)
    <span className="block mt-0.5 text-gray-600">
      เหตุ: เส้น <code>?purchase=</code> ของท่อส่งมาแค่ เลขที่ใบ · ผู้ขาย · วันที่ · สถานะ ·
      สถานะชำระเงิน · คลัง · หมายเหตุ · และบรรทัด (รหัส · ชื่อ · จำนวน · ราคา/หน่วย)
      — <b>ยังไม่มีช่องส่วนลดรายบรรทัดและค่าใช้จ่ายอื่น</b> · ขอฝั่งท่อไว้แล้ว ·
      ส่วนคอมเมนต์ ZORT API ไม่ส่งมา และการพิมพ์เป็นการ<b>เขียนกลับ</b>ที่ ZORT ซึ่งเรายังทำไม่ได้
    </span>
  </p>
  </ZortLookFold>
)

export default function Page() {
  return <Suspense fallback={<LoadingState />}><Inner /></Suspense>
}
