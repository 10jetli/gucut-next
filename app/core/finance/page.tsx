'use client'
// การเงิน — ตัวแทนเมนู "การเงิน" ของ ZORT
//
// ⚠️ กติกาของจอนี้: **โชว์เฉพาะตัวเลขที่เรารู้จริง** ห้ามเดา
//    · รายรับจากการขาย → คลังเงา (D1) เชื่อได้
//    · มูลค่าสต็อกที่ถืออยู่ → ภาพถ่ายสต็อก × ราคาขาย เชื่อได้แต่ต้องบอกว่าเป็นราคาขายไม่ใช่ทุน
//    · ค่าใช้จ่าย → บิลจาก Gmail **นับใบได้ แต่ยอดเงินเดาจากเนื้อความ** จึงไม่เอามารวมเป็นตัวเลข
//      (ดู lib/gmail.ts: amounts เป็น best-effort) เอาเลขเดามาวางในหน้าการเงิน = อันตรายกว่าไม่มี
//    · บัญชี/ภาษี/ใบกำกับ ตัวจริงอยู่ที่ PEAK — จอนี้ไม่แสร้งทำแทน
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { fmtMoney, fmtNum } from '@/lib/format'
import Card from '@/components/ui/Card'
import StatCard from '@/components/ui/StatCard'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { SKIP } from '@/components/ui/ErrorBox'
import { PageHead, thaiDate } from '@/components/zort'
import FinOverviewZ from '@/components/zort/FinOverviewZ'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

interface StockResp { total: number; value: number; outOfStock: number; day: string }
interface Bill { vendorId: string; vendorName: string; emoji: string; subject: string; date: string }

const thaiDay = (back = 0) =>
  new Date(Date.now() + 7 * 3600e3 - back * 864e5).toISOString().slice(0, 10)
const thisMonth = () => thaiDay(0).slice(0, 7)

const THAI_MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
/* ⚠️ **ห้ามสมมติว่ามีค่ามาเสมอ** — ตัวนี้ถูกเรียกในลูปวาดตาราง
   ถ้าท่อเปลี่ยนชื่อช่อง (เช่น ym → month) ค่าจะเป็น undefined ⇒ .split โยน error
   ⇒ React ทิ้งทั้งหน้า ⇒ **จอการเงินขาวสนิท ไม่มีข้อความอะไรเลย**
   (เจอจริงตอนป้อนข้อมูลปลอมที่ชื่อช่องไม่ตรง 6 ก.ย. 2569 — ชื่อช่องผิดตัวเดียว ล้มทั้งจอ)
   ⇒ ไม่รู้ก็เขียน "—" ไปตามตรง ดีกว่าล้มทั้งหน้า */
const monthLabel = (ym?: string) => {
  if (typeof ym !== 'string' || !ym.includes('-')) return '—'
  const [y, m] = ym.split('-')
  return `${THAI_MONTH[Number(m) - 1] ?? m} ${Number(y) + 543 - 2500}`
}

export default function CoreFinancePage() {
  /** ยอดรายเดือนที่ฐานข้อมูลรวมมาให้แล้ว — จอไม่ได้บวกเอง */
  const [months, setMonths] = useState<{ ym: string; orders: number; sales: number }[]>([])
  /** ท่อบอกว่าตัวเลขชุดนี้นับรวมกี่ร้าน (เช่น "ทั้ง 2 ร้าน") — เอาไปเขียนกำกับบนจอ */
  const [scope, setScope] = useState('')
  const [stock, setStock] = useState<StockResp | null>(null)
  /** ⚠️ **ผมเป็นคนทำให้เคสนี้เงียบลงเอง** (เจอตอนไล่อ่านซ้ำ 5 ก.ย. 2569)
   *  ก่อนแก้เป็น allSettled ถ้าเส้นสต็อกล้ม **ทั้งจอขึ้น error ให้เห็น**
   *  พอแยกให้ล้มแยกกัน มันกลายเป็นการ์ดขึ้น "—" เฉย ๆ ซึ่งอ่านว่า "ไม่มีค่านี้"
   *  ⇒ ความทนทานที่ได้มา แลกกับความเงียบ — ต้องจ่ายคืนด้วยการเขียนบอกว่าล้ม */
  const [stockFailed, setStockFailed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [bills, setBills] = useState<Bill[] | null>(null)
  const [billLoading, setBillLoading] = useState(false)
  const [billError, setBillError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setStockFailed(false)
    setError('')
    try {
      /* 🔴 **เดิมจอนี้ดึงออเดอร์ทั้ง 180 วันมาทีละ 200 ใบ แล้วบวกเองในเบราว์เซอร์**
         ~3,300 ใบ = 17 รอบเรียงกัน ⇒ จอไม่เคยโหลดจบเลย (รอ 30 วิ ยังขึ้น "กำลังโหลด…")
         และไม่ได้แค่ช้า — มี MAX_PAGES กันไว้ ⇒ ชนเพดานเมื่อไหร่ **ยอดรายเดือนจะน้อยกว่าจริง**
         ⇒ ตอนนี้ให้ฐานข้อมูล GROUP BY ให้ ยิงครั้งเดียวจบ ไม่มีทางตกหล่น

         📌 กฎที่ตกลงกับฝั่งท่อ (5 ก.ย. 2569) — สองข้อนี้เป็นด้านกลับของกันและกัน
            ค่าที่เดินตามเวลา (อายุ · เหลือกี่ชั่วโมง) → ท่อส่งเวลาดิบ **จอคิดเอง**
            ค่าที่ต้องเห็นข้อมูลทั้งชุด (ผลรวม · ผลนับ) → **ท่อคิดให้** จอห้ามดึงแถวมานับเอง
         จอนี้เคยตกอยู่ในข้อหลังแต่ทำแบบข้อแรก ⇒ ได้ทั้งช้าและเสี่ยงตกหล่น
         ⚠️ จอไหนมี while คู่กับ offset ให้สงสัยว่าเป็นโรคเดียวกันไว้ก่อน */
      /* 🔴 **สองเส้นนี้เคยยิงเรียงกัน ทั้งที่ไม่ได้ใช้ผลของกันและกัน** (แก้ 5 ก.ย. 2569)
         วัดของจริงวันนี้: monthly 1.0-1.2 วิ · list=stock&limit=1 1.8-2.6 วิ
         เรียงกัน = คนเปิดจอรอ ~3.5 วิ · ยิงพร้อมกัน = รอเท่าเส้นที่ช้าที่สุด ~2.6 วิ
         ⚠️ ของแบบนี้ชนะด้วยการ**ลดจำนวนรอบไปกลับ**และยิงพร้อมกัน ไม่ใช่เขียนโค้ดให้เร็วขึ้น
            (D1/Blobs อยู่ไกล หนึ่งรอบไปกลับราว 0.3-0.5 วิ — บทเรียนจาก /api/live ที่ช้า 25 วิ)
         ⚠️ ใช้ allSettled ไม่ใช่ all — สต็อกล้มไม่ควรลากยอดรายเดือนตายไปด้วย
            (เดิมเส้นสองอยู่หลัง await เส้นแรก ถ้าเส้นสองล้ม ทั้งจอขึ้น error ทั้งที่ยอดมาแล้ว) */
      const [mRes, sRes] = await Promise.allSettled([
        fetch('/api/web/core?monthly=1&months=6').then((r) => r.json().then((j) => ({ ok: r.ok, status: r.status, j }))),
        fetch('/api/web/core?list=stock&limit=1').then((r) => r.json()),
      ])

      if (mRes.status === 'rejected') throw new Error(String(mRes.reason))
      const { ok, status, j: d } = mRes.value
      if (!ok || d?.error) throw new Error(d?.error ?? `HTTP ${status}`)
      if (d?.skip) throw new Error(SKIP + d.skip)
      /* 🔴 ตอบ 200 แต่ **ไม่มีช่อง months** = ยังไม่รู้ ไม่ใช่ "รายได้ศูนย์บาท"
         เจอด้วยท่อปลอมโหมดตอบ {} (6 ก.ย. 2569): การ์ดขึ้น "รายรับเดือนนี้ 0 · 6 เดือน 0 · 0 ใบ"
         โดยไม่มีกล่องแดงเลย — เป็นตัวเลขเงิน คนเอาไปตัดสินใจได้ทันที */
      if (!('months' in d)) throw new Error('เซิร์ฟเวอร์ตอบมาไม่ครบ (ไม่มียอดรายเดือน) — ยังบอกตัวเลขรายรับไม่ได้')
      setMonths(Array.isArray(d.months) ? d.months : [])
      // ท่อบอกมาเองว่านับรวมกี่ร้าน — **ห้ามจอเดา** ชื่อช่องทางซ้ำกันข้ามร้านได้
      setScope(typeof d.store === 'string' ? d.store : '')

      // สต็อกเป็นของประกอบ — ล้มก็แค่ไม่โชว์การ์ดนั้น ไม่ล้มทั้งจอ
      const sd = sRes.status === 'fulfilled' ? sRes.value : null
      const stockBad = sRes.status === 'rejected' || Boolean(sd?.error)
      setStockFailed(stockBad)
      /* ⚠️ **ก้อน error เป็น object ⇒ `stock ? ...` ยังเป็นจริง** แล้วการ์ดจะไปอ่าน
         `stock.value` ที่ไม่มีอยู่ ⇒ ได้ค่าว่างที่ดูเหมือนตัวเลขจริงที่ยังไม่มา
         ต้องปัดเป็น null ให้ชัด ไม่ใช่ส่งก้อนที่ "จริงแต่ไม่มีเนื้อ" เข้าไป */
      setStock(stockBad || sd?.skip ? null : sd)
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
      setMonths([])
      setStock(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // บิลยิง Gmail ทีละหลายเจ้า ช้าได้เป็นสิบวินาที — ต้องกดเอง ไม่ยิงตอนเปิดหน้า
  async function loadBills() {
    setBillLoading(true)
    setBillError('')
    try {
      const res = await fetch(`/api/bills?month=${thisMonth()}`)
      const d = await res.json()
      if (!res.ok || d?.error) throw new Error(d?.error ?? `HTTP ${res.status}`)
      setBills(Array.isArray(d.bills) ? d.bills : [])
    } catch (e) {
      setBillError(String(e instanceof Error ? e.message : e))
      setBills(null)
    } finally {
      setBillLoading(false)
    }
  }

  // ⚠️ ตัวเลขทุกตัวมาจากท่อแล้ว — ที่เหลือคือรวมยอดของสิ่งที่ท่อรวมมาให้ ไม่ใช่การนับแถวเอง
  /* 🔴 **ด่านเดิมกันแค่ "ไม่มีช่อง months" แต่ไม่ได้กัน "มี months ที่ข้างในว่าง"**
     เจอด้วยท่อปลอมโหมด partialgood (14 ก.ย. 2569): ท่อตอบ `months: [{}]`
     ⇒ ก้อนถูกรูปทุกอย่าง แต่ไม่มีเลขสักตัว ⇒ จอขึ้น **"รายรับเดือนนี้ 0 · 6 เดือน 0 · 0 ใบ"**
        โดยไม่มีกล่องแดงเลย — เป็นตัวเลขเงิน คนเอาไปตัดสินใจได้ทันที
     ⚠️ นี่คือโรคเดิมของด่านนี้เป๊ะ ๆ แค่ลึกลงไปอีกชั้นหนึ่ง
        (รอบก่อนกันกรณี `{}` · รอบนี้คือ `{months:[{}]}`)
     ⇒ กติกา: **แถวที่ไม่มีช่อง sales เป็นตัวเลข = อ่านไม่ได้ ไม่ใช่ศูนย์บาท**
        ร้านที่ขายไม่ได้จริงจะมีแถวที่ sales เป็น 0 — ไม่ใช่แถวที่ไม่มีช่องนี้เลย */
  const readable = months.filter((m) => typeof m.sales === 'number')
  const unreadable = months.length - readable.length
  const allUnreadable = months.length > 0 && readable.length === 0
  const total6 = readable.reduce((s, m) => s + (Number(m.sales) || 0), 0)
  const thisRow = months.find((m) => m.ym === thisMonth())
  const thisM = typeof thisRow?.sales === 'number' ? thisRow.sales : null
  const orders6 = months.reduce((n, m) => n + (Number(m.orders) || 0), 0)
  const ordersKnown = months.some((m) => typeof m.orders === 'number')
  const maxMonth = Math.max(...months.map((m) => m.sales), 1)

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-5">
      <PageHead
        title={เหมือนZORT ? 'การเงินพื้นฐาน' : 'การเงิน'}
        summary={เหมือนZORT ? undefined : 'รายรับจากการขายและมูลค่าของในคลัง — อ่านจากคลังของเราเอง'}
        /* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — จอ ZORT /Fin/Report ไม่มี (ภาพที่เก็บไว้) */
      />

      {/* 📐 โหมด ZORT (5 ธ.ค. ภาพ ZORT /Fin/Report ถ่ายใหม่): ผังสองการ์ดของ ZORT ก่อน → ตัวเลขชุดของเราทั้งหมด (คำอธิบายที่มา · รายรับ · สต็อก · บิล) ย้ายเข้า ⓘ ด้านล่าง ไม่ลบ */}
      {เหมือนZORT && <FinOverviewZ />}
      {/* ตรวจ 19:13 P2: ข้อผิดพลาด/กำลังโหลด อยู่นอกกล่องพับ — เห็นเสมอ */}
      {error && <ErrorBox title="ดึงข้อมูลการเงินไม่ได้">{error}</ErrorBox>}
      {loading && months.length === 0 && <LoadingState />}
      <ZortLookFold tone="gray" สรุป="ⓘ ตัวเลขชุดของเรา (คนละชุดกับ ZORT โดยตั้งใจ): รายรับจากการขาย 6 เดือน · มูลค่าของในคลัง · บิลค่าใช้จ่าย">

      {/* 🔴 ตัดสินแล้ว (CEO · งานกระดาน t_mu1bkt53 · 14 ก.ย. 2569): **คนละชุดกับ "ภาพรวมการเงิน" ของ ZORT โดยตั้งใจ**
          เหตุผล: ZORT ไม่เปิดเส้นรายงาน/ยอดสรุปการเงิน — เอกสาร V4 โมดูล Finance มีแค่ Incomes · Expenses · MoneyTransfers
          และกวาด GET ไม่ใส่รหัส 10 โมดูล × 15 ชื่อ (GetReport · GetSummary · GetOverview · GetBalance · GetWallets · GetProfitLoss ฯลฯ)
          = 404 ครบ 150 คู่ · คุมบวก Finance/GetIncomes 200 · คุมลบ 404
          ⇒ เราไม่รู้ว่าจอ ZORT รวมตัวเลขจากอะไร (ไม่มีภาพจอ /Fin/Report เก็บไว้) ⇒ **ห้ามเขียนว่าตัวเลขนี้เท่ากับของ ZORT**
          ⇒ บอกที่มาของทุกตัวเลขบนจอแทน · ห้ามถอดกล่องนี้ */}
      <div className="text-[12.5px] text-blue-800 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 leading-relaxed">
        ℹ️ <b>ตัวเลขชุดนี้คนละชุดกับหน้า &quot;ภาพรวมการเงิน&quot; ของ ZORT โดยตั้งใจ</b> — เทียบกันตรง ๆ ไม่ได้
        <br />
        ที่มาของตัวเลขที่นี่: รายรับ = ยอดขายในคลังเงาของเรา (ออเดอร์ที่ซิงก์จาก ZORT + Shopee + TikTok) ·
        มูลค่าสต็อก = ภาพถ่ายสต็อก × ราคาขาย (ไม่ใช่ราคาทุน) · บิลค่าใช้จ่าย = นับใบจากอีเมล ไม่รวมเป็นยอดเงิน
        <br />
        ทำไมไม่ดึงจาก ZORT: ZORT ไม่เปิดเส้นรายงานหรือยอดสรุปการเงิน — ยิงตรวจชื่อเส้น 150 คู่ได้ 404 ครบ (14 ก.ย. 2569)
        · รายได้อื่น/รายจ่ายอื่นดึงได้ แต่ร้านมี 0 รายการ · <b>บัญชี ภาษี และใบกำกับตัวจริงอยู่ที่ PEAK</b> จอนี้ไม่ทำแทน
      </div>

      {!loading && !error && (
        <>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* ⚠️ อ่านไม่ได้ ⇒ "—" ห้ามเป็น "0" · ตัวเลขเงินที่ผิดคนเอาไปตัดสินใจทันที */}
            <StatCard icon="📅" tone="blue" label={`รายรับเดือนนี้ (${monthLabel(thisMonth())})`}
              value={thisM === null ? '—' : fmtMoney(thisM)}
              note={thisM === null
                ? (months.length ? 'ท่อส่งเดือนนี้มาแต่ไม่มีตัวเลข — ยังไม่รู้ ไม่ใช่ศูนย์บาท' : 'ยังไม่มีข้อมูลเดือนนี้')
                : undefined} />
            <StatCard icon="💰" tone="green" label="รายรับ 6 เดือน"
              value={allUnreadable ? '—' : fmtMoney(total6)}
              note={allUnreadable
                ? 'ท่อส่งแถวรายเดือนมาแต่ไม่มีตัวเลขสักแถว — ยังไม่รู้ ไม่ใช่ศูนย์บาท'
                : `${ordersKnown ? fmtNum(orders6) : '—'} ใบ${scope ? ` · ${scope}` : ''}`
                  + (unreadable ? ` · อ่านไม่ได้ ${unreadable} เดือน` : '')} />
            <StatCard icon="📦" tone="purple" label="มูลค่าของในคลัง"
              value={stock ? fmtMoney(stock.value) : '—'}
              note={stock ? `คิดที่ราคาขาย · ${fmtNum(stock.total)} SKU`
                : stockFailed ? 'ดึงสต็อกไม่สำเร็จ — ไม่ใช่ว่าไม่มีของ กดรีเฟรช' : undefined} />
            <StatCard icon="🚫" tone="red" label="SKU ที่ของหมด"
              value={stock ? fmtNum(stock.outOfStock) : '—'} unit="ตัว"
              note={stock ? `ภาพถ่าย ${thaiDate(stock.day)}`
                : stockFailed ? 'ดึงสต็อกไม่สำเร็จ — ไม่ใช่ว่าไม่มีของหมด' : undefined} />
          </div>

          <Card>
            <p className="text-[12.5px] font-semibold text-gray-700 mb-3">รายรับรายเดือน (6 เดือนล่าสุด)</p>
            {months.length === 0 && <p className="text-[12.5px] text-gray-400">ยังไม่มีข้อมูล</p>}
            <div className="space-y-2.5">
              {months.map((m) => (
                <div key={m.ym}>
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-[12.5px] font-medium text-gray-800">{monthLabel(m.ym)}</span>
                    <span className="text-[12.5px] text-gray-500">
                      {fmtNum(m.orders)} ใบ · <b className="text-gray-900">{fmtMoney(m.sales)}</b>
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.max((m.sales / maxMonth) * 100, 2)}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11.5px] text-gray-400 mt-3">
              ยอดนี้คือ<b>มูลค่าขาย</b>ตามที่บันทึกในออเดอร์ ยังไม่ได้หักค่าธรรมเนียมมาร์เก็ตเพลส
              ค่าส่ง หรือส่วนลดที่แพลตฟอร์มออกให้ — ตัวเลขที่หักครบต้องดูที่ PEAK
            </p>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <p className="text-[12.5px] font-semibold text-gray-700">🧾 บิลค่าใช้จ่ายเดือนนี้</p>
              <div className="flex items-center gap-2">
                <button onClick={loadBills} disabled={billLoading}
                  className="text-[12.5px] font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl px-3.5 py-2 hover:bg-gray-50 transition-colors disabled:opacity-50">
                  {billLoading ? '⏳ กำลังดึง…' : '📥 ดึงบิลเดือนนี้'}
                </button>
                <Link href="/bills" className="text-[11.5px] text-blue-600 font-medium hover:text-blue-700">
                  หน้ารวมบิล →
                </Link>
              </div>
            </div>
            {billError && <p className="text-[12.5px] text-red-500">{billError}</p>}
            {bills === null && !billError && (
              <p className="text-[12.5px] text-gray-400">
                กดปุ่มเพื่อดึง — ต้องค้นอีเมลหลายเจ้า ใช้เวลาสักครู่ จึงไม่ดึงเองตอนเปิดหน้า
              </p>
            )}
            {bills !== null && (
              <>
                <p className="text-[12.5px] text-gray-700 mb-2">
                  ได้รับบิล <b>{fmtNum(bills.length)}</b> ใบในเดือน {monthLabel(thisMonth())}
                </p>
                <div className="flex flex-wrap gap-2">
                  {Array.from(
                    bills.reduce((m, b) => m.set(b.vendorName, (m.get(b.vendorName) ?? 0) + 1), new Map<string, number>())
                  ).map(([name, n]) => (
                    <span key={name} className="text-[12.5px] border border-gray-200 rounded-xl px-3 py-1.5">
                      <b className="text-gray-800">{name}</b>
                      <span className="text-gray-500"> · {fmtNum(n)} ใบ</span>
                    </span>
                  ))}
                </div>
                <p className="text-[11.5px] text-gray-400 mt-3">
                  ⚠️ นับ<b>จำนวนใบ</b>อย่างเดียว ไม่รวมยอดเงิน — ยอดในบิลถูกเดาจากเนื้อความอีเมล
                  ยังเชื่อเป็นตัวเลขการเงินไม่ได้ ต้องเปิดไฟล์แนบดูเอง
                </p>
              </>
            )}
          </Card>
        </>
      )}
      </ZortLookFold>
    </div>
  )
}
