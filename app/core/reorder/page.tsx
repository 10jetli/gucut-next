'use client'
// วางแผนธุรกิจ → วางแผนสั่งซื้อซ้ำ — **ลอกผังจาก `zort-ui/37-zort-วางแผนสั่งซื้อซ้ำ.jpg`**
//
// ⚠️ **จอ ZORT ของจริงว่างเปล่า** (ไม่มีข้อมูล) เพราะร้านไม่เคยตั้งกลุ่ม Lead Time
//    คอลัมน์ของเขา (กลุ่ม Lead Time · คู่ค้า · จำนวนรอโอนเข้า · วันที่ควรสั่งซื้อ) จึงไม่มีค่าให้เลย
//    ⇒ ทำผังหัวจอตามเขา แต่ **คอลัมน์ใช้ของที่เรารู้จริง** และติดป้าย +เรา ให้ดูออก
//    (เกณฑ์เดียวกับจอการเงินที่เจ้าของร้านเลือกเก็บของเราไว้เพราะ ZORT ว่าง)
//
// 🔴 **ศัพท์ต้องตรงกับที่ร้านใช้** (`~/claude-shared/โซ่-สิ่งที่ยังไม่รู้.md`)
//    Cutter = **ฟัน** ← หน่วยที่ใช้นับทุกที่ · Drive Link = **ข้อต่อตาม** · Tie Strap = **ข้อต่อ**
//    ⚠️ ห้ามเขียน "ม้วน" เป็นหน่วยหลัก — คลังนับเป็นฟัน · จำนวนม้วนเป็นค่าที่หารมาให้ดูเฉย ๆ
//    ⚠️ ฟันต่อม้วนไม่ใช่ 820 เสมอ (3860 = 740 · 325 = 920) ⇒ อ่านจากท่อ ห้ามฝังเลข
//
// 🔴 **ห้ามยุบช่วงเป็นเลขเดียว** — ร้านคีย์ขายโซ่ตัดด้วย "รหัสม้วน + จำนวนฟัน"
//    ใบขายจึงรู้แค่ว่าตัดฟันไปเท่าไหร่ **ไม่รู้ว่าแตกเป็นกี่เส้น**
//    5,060 ฟัน = 169 เส้นถ้า 30T หรือ 107 เส้นถ้า 47T ⇒ ต่างกัน 62 เส้น
//    ⇒ ท่อส่งมาเป็นช่วง (chainsEstMin–Max) และจอต้องแสดงเป็นช่วง
//    ⚠️ `chainsCountable: false` แปลว่า **นับไม่ได้** ไม่ใช่ "ไม่มีการตัด" — ต้องเขียนให้ต่างกัน
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { fmtNum, TH_MONTHS } from '@/lib/format'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip } from '@/components/ui/ErrorBox'
import { TH_NO, PageHead, BtnGhost, TableWrap, TH, THR, TD, TDR, Pill, EmptyState } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import ExportButton from '@/components/zort/ExportButton'
import LinkStock from '@/components/zort/LinkStock'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/* ── ผัง ZORT /ReorderPoint (ภาพ 20261129/39 · จอ 1440×900) ─────────────────────
   📏 หัวจอ y97 · การ์ดขั้นตอน x230-1410 y140-292 (สูง 152) · หัวการ์ด 17 หนา y169
      วงไอคอน 46 กลาง y223 · ป้าย 14 เทา y265 · กลางคอลัมน์ x531/808/1096 · ลูกศร x675/940
      แถว "โกดัง" ห่างการ์ด 30 (กล่องเลือก x1260-1410 y322-362) · ปุ่ม AI x230-415 y382-424 กลมเต็ม
   🔑 ของเราที่ร้านใช้จริง (ตารางของจะหมดเมื่อไหร่ · ส่งออก · ข้อต่อ) **ไม่ลบ** — ย้ายไปส่วนล่าง
      ซ่อนหลัง ⓘ (.zort-note) และปุ่ม "วิเคราะห์ด้วย AI" กดแล้วกางส่วนนั้นพร้อมเลื่อนลงไปหา */
function ไอคอนขั้น({ k }: { k: 0 | 1 | 2 }) {
  const p = { fill: 'none', stroke: '#4165ed', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
      {k === 0 && <><circle cx="12" cy="12" r="9" {...p} /><path d="M12 7v5l3 2" {...p} /></>}
      {k === 1 && <><path d="M4 5h16v11H9l-5 4z" {...p} /><path d="M8 9h8M8 12h6" {...p} /></>}
      {k === 2 && <><path d="M6 3h8l4 4v14H6z" {...p} /><path d="M14 3v4h4" {...p} /><path d="M9 16c1.5-1 3-4 3-6s-1 1 0 3 3 3 4 3" {...p} /></>}
    </svg>
  )
}

function เปิดส่วนของเรา() {
  document.body.classList.add('show-notes')
  requestAnimationFrame(() => document.getElementById('reorder-ours')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}

function ผังZORT() {
  const ขั้น = ['ตั้งค่า Lead Time', 'วางแผนซื้อซ้ำ', 'ส่งไฟล์ให้ผู้จัดจำหน่าย']
  return (
    <>
      <PageHead title="วางแผนสั่งซื้อซ้ำ" />
      {/* r63/r65 วัด2: การ์ดเราเริ่ม y128 · ZORT y140 ⇒ ห่างหัวจอ 28 (mt-3 เดิมยุบรวมกับ mb-4 ของ PageHead ไม่ขยับ จึงใช้ mt-7) */}
      <div className="mt-7 bg-white rounded-[4px] pt-[18px] pb-[17px] px-4" data-zone="การ์ดขั้นตอนวางแผนซื้อซ้ำ (ผัง ZORT)">
        <p className="text-center text-[17px] leading-[24px] font-semibold text-[#3e3e3e]">ขั้นตอนวางแผนซื้อซ้ำ</p>
        <div className="flex items-start justify-center gap-x-[86px] gap-y-3 flex-wrap mt-[18px]">
          {ขั้น.map((t, i) => (
            <div key={t} className="contents">
              {i > 0 && <span className="w-4 text-center text-[#c4c4c4] text-[18px] leading-none mt-[16px]" aria-hidden>→</span>}
              <div className="flex flex-col items-center">
                {/* ขั้นแรกพาไปจอกลุ่ม Lead Time ของเราที่มีอยู่จริง · ขั้นที่ 2-3 เป็นป้ายเฉย ๆ แบบ ZORT */}
                {i === 0
                  ? <Link href="/core/leadtime" className="inline-flex w-[46px] h-[46px] rounded-full bg-[#d0daff] items-center justify-center" title="ไปที่กลุ่ม Lead Time"><ไอคอนขั้น k={0} /></Link>
                  : <span className="inline-flex w-[46px] h-[46px] rounded-full bg-[#d0daff] items-center justify-center"><ไอคอนขั้น k={i as 1 | 2} /></span>}
                <p className="font-[Kanit,sans-serif] text-[14px] leading-[20px] text-[#868e96] mt-[9px] whitespace-nowrap">{t}</p>{/* 31 ธ.ค. c7 แถว 53 (ตาส้ม s2200 ป้ายจางกว่า): ป้ายขั้น Kanit แบบ ZORT (กว้าง 95/74/120 vs ZORT 96/73/120) · ช่องห่าง 90→86 ให้วงกลมตรงที่เดิม (x509/785/1073) */}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap mt-[30px]">
        {/* ZORT เขียนชื่อคลังที่เลือก · ของเราสต็อกรวมทุกคลัง (API ZORT ไม่แยกรายคลัง) ⇒ เขียนตามจริง */}
        <h2 className="text-[24px] leading-[32px] font-semibold text-[#3e3e3e]">ทุกคลัง</h2>
        <label className="flex items-center gap-[10px]">
          <span className="text-[14px] font-semibold text-[#3e3e3e]">คลังสินค้า/สาขา</span>
          {/* 🔴 ไม่ทำกล่องเลือกที่กดได้ — เปลี่ยนคลังแล้วตัวเลขไม่เปลี่ยน = ของหลอก (ดูคอมเมนต์ ?zortwarehouse ข้างล่าง) */}
          <select disabled title="แยกรายคลังไม่ได้ — API ของ ZORT ไม่ส่งจำนวนสินค้ารายคลัง ตัวเลขจอนี้คือทุกคลังรวมกัน"
            className="w-[150px] h-10 border border-[#ced4da] rounded-[3px] px-3 text-[13px] text-[#495057] bg-white opacity-100 cursor-not-allowed">
            <option>ทุกคลัง</option>
          </select>
        </label>
      </div>

      <button type="button" onClick={เปิดส่วนของเรา}
        title="เปิดผลวิเคราะห์ของเรา — คิดจากยอดขายจริงว่าอะไรจะหมดเมื่อไหร่ (อยู่ส่วนล่างของจอ)"
        className="mt-5 inline-flex items-center gap-1.5 h-[42px] w-[185px] justify-center rounded-full bg-[#4165ed] text-white text-[15px] font-medium hover:brightness-105">
        <svg width="20" height="18" viewBox="0 0 20 18" aria-hidden fill="currentColor">
          <rect x="3" y="5" width="14" height="11" rx="2" /><rect x="9" y="1" width="2" height="4" /><circle cx="10" cy="1.5" r="1.5" />
          <rect x="0" y="8" width="2" height="5" rx="1" /><rect x="18" y="8" width="2" height="5" rx="1" />
          <circle cx="7.5" cy="10" r="1.4" fill="#4165ed" /><circle cx="12.5" cy="10" r="1.4" fill="#4165ed" />
        </svg>
        วิเคราะห์ด้วย AI
      </button>
      {/* r63 วัด2: Copyright ของเรา y480 (หลังเลื่อน 12 = y492) · ZORT y509 ⇒ เว้นใต้ปุ่มเพิ่ม 17 */}
      <div className="h-[17px]" aria-hidden />
    </>
  )
}

interface Row {
  sku: string
  name?: string
  /** คงเหลือหน่วย "ฟัน" — ไม่ใช่ม้วน */
  teeth?: number
  /** ฟันต่อม้วนของตระกูลนี้ (820 · 740 · 920) — null = ไม่ใช่ม้วนโซ่ */
  teethPerRoll?: number | null
  rolls?: number | null
  listings?: number
  teethUsed?: number
  teethPerDay?: number
  /** จำนวนเส้นที่ตัดไป — **นับได้ก็ต่อเมื่อใบขายบอกความยาว ซึ่งร้านไม่ได้คีย์** */
  chainsCountable?: boolean
  chainsEstMin?: number
  chainsEstMax?: number
  ladderTeethMin?: number
  ladderTeethMax?: number
  daysLeft?: number | null
}
interface Resp {
  skip?: string
  from?: string; to?: string; days?: number
  parents?: number; neverSold?: number
  scope?: string
  rows?: Row[]
}

const DAYS = [30, 90, 180]

/** วันที่แบบ ZORT — "5 กันยายน 2569" · คิดเป็นเวลาไทยเสมอ (UTC ตรง ๆ จะได้เมื่อวานตอนเช้ามืด) */
function todayThai() {
  const t = new Date(Date.now() + 7 * 3600e3)
  return `${t.getUTCDate()} ${TH_MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear() + 543}`
}

/** สีตามความด่วน — เกณฑ์เดียวกับที่ใช้ทั้งระบบ: แดง = ต้องทำวันนี้ */
function DaysPill({ d }: { d?: number | null }) {
  if (d === null || d === undefined) return <span className="text-gray-300">—</span>
  if (d <= 0) return <Pill tone="red">หมดแล้ว</Pill>
  if (d <= 7) return <Pill tone="red">{d < 1 ? 'ไม่ถึง 1 วัน' : `${fmtNum(Math.round(d))} วัน`}</Pill>
  if (d <= 30) return <Pill tone="orange">{fmtNum(Math.round(d))} วัน</Pill>
  return <span className="text-gray-600">{fmtNum(Math.round(d))} วัน</span>
}

export default function ReorderPage() {
  const [days, setDays] = useState(90)
  const [d, setD] = useState<Resp | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [onlyChain, setOnlyChain] = useState(true)

  const load = useCallback(async (n = days) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/web/core?reorder=1&days=${n}`)
      const j = await res.json()
      if (!res.ok || j?.error) throw new Error(j?.error ?? `HTTP ${res.status}`)
      /* 🔴 **สามสถานะ ไม่ใช่สอง** (ฝั่งท่อยืนยันสัญญา 6 ก.ย. 2569)
         ① มี `skip` = ทำต่อไม่ได้ (D1 ยังไม่ตั้งค่า · ยังไม่มีภาพถ่ายสต็อก) — **ไม่ใช่ error**
            ⇒ ปล่อยผ่าน แล้วให้จอขึ้นเหตุผลของ skip (ท่อจะไม่ส่งช่องข้อมูลมาด้วยในกรณีนี้)
         ② ไม่มี skip แต่ไม่มีช่องข้อมูล = ตอบมาไม่ครบ ⇒ แดง
         ③ มีช่องแต่ว่าง = ไม่มีข้อมูลจริง ๆ ⇒ ข้อความว่างเปล่าตามปกติ
         ⚠️ เรียงผิดลำดับ = จอขึ้นแดงทุกครั้งที่คลังเงายังไม่พร้อม ทั้งที่เป็นสถานะปกติของช่วงนี้ */
      if (!j?.skip && (!j || !('rows' in j))) {
        throw new Error('เซิร์ฟเวอร์ตอบมาไม่ครบ (ไม่มีรายการสินค้า) — ยังสรุปไม่ได้ว่าต้องสั่งอะไร')
      }
      setD(j)
      setDays(n)
    } catch (e) {
      setD(null)
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [days])
  useEffect(() => { load(90) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const all = d?.rows ?? []
  // ⚠️ กรองด้วย "มีฟันต่อม้วนไหม" ซึ่งเป็นข้อมูล ไม่ใช่ดูจากชื่อว่ามีคำว่าโซ่
  const rows = onlyChain ? all.filter((r) => r.teethPerRoll) : all
  const urgent = rows.filter((r) => typeof r.daysLeft === 'number' && (r.daysLeft as number) <= 7).length

  const ส่วนของเรา = (
    <>
      <PageHead
        title={เหมือนZORT ? <span className="text-[22px]">ของจะหมดเมื่อไหร่ — คิดจากยอดขายจริง</span> : 'วางแผนสั่งซื้อซ้ำ'}
        summary={
          <>
            {/* 🔴 ล้มเหลวแล้วห้ามค้างที่ "กำลังโหลด…" (แก้ 6 ก.ย. 2569) */}
            {error ? (isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' : 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง')
              /* ⚠️ มี skip = ท่อยังทำต่อไม่ได้ ⇒ **ห้ามเขียน "เฝ้าดู 0 รายการ"**
                 ศูนย์ตรงนี้อ่านได้ว่า "ไม่มีอะไรต้องสั่ง" ซึ่งคนละเรื่องกับ "ยังดูให้ไม่ได้" */
              : d?.skip ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง'
              : d ? <>เฝ้าดู {fmtNum(rows.length)} รายการ · ต้องสั่งภายใน 7 วัน <b className="text-red-600">{fmtNum(urgent)}</b></> : 'กำลังโหลด…'}
            {' | '}
            {/* ⚠️ ZORT จอนี้ว่างเปล่าจริง ต้องเขียนบอก ไม่งั้นคนนึกว่าเราลอกไม่ครบ */}
            <span className="text-gray-400">จอนี้ของเราเอง — ของ ZORT ว่างเปล่าเพราะร้านไม่เคยตั้งกลุ่ม Lead Time</span>
          </>
        }
        actions={
          <>
            <select
              value={days}
              onChange={(e) => load(Number(e.target.value))}
              className="font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2.5 py-1 bg-white"
            >
              {DAYS.map((n) => <option key={n} value={n}>คิดยอดใช้จาก {n} วันล่าสุด</option>)}
            </select>
            <BtnGhost onClick={() => load()} disabled={loading}>{loading ? 'กำลังโหลด…' : 'รีเฟรช'}</BtnGhost>
            {/* 📤 ปุ่มส่งออก (เติม 18 ก.ย. 2569 · งานยืน)
                ⚠️ **ตรวจแล้วว่า ZORT ไม่มีปุ่มนี้ที่จอ `/ReorderPoint` ของเขา** (เปิดดูจริง 18 ก.ย. 2569)
                   ⇒ อันนี้ **ไม่ใช่การทำตาม ZORT** แต่เป็นของที่เราเพิ่มเพราะคนซื้อของเอาไปคุยกับโรงงานจริง
                   (ZORT มีปุ่มส่งออกที่จอสินค้า · เอกสาร · ใบเสนอราคา · ขนส่ง · Marketplace — แต่ไม่มีที่จอนี้)
                🔑 จอนี้ดึงมาทั้งชุดในคำขอเดียว (ไม่มีการแบ่งหน้า) ⇒ ไฟล์ = ของที่เห็นบนจอทั้งหมดจริง
                   ไม่ต้องไล่หน้า และไม่ต้องเขียนคำเตือนเรื่อง "ได้แค่หน้านี้"
                ⚠️ ต้องเขียนช่วงวันที่ใช้คิดยอดลงไฟล์ ไม่งั้นเปิดไฟล์ทีหลังจะไม่รู้ว่านับจากกี่วัน
                ⚠️ ช่องที่ท่อไม่ส่ง คืน null ให้เว้นว่าง **ห้ามใส่ขีด** (ขีดในไฟล์ Excel กลายเป็นข้อความ) */}
            <ExportButton
              disabled={loading || rows.length === 0}
              spec={{
                filename: 'วางแผนสั่งซื้อซ้ำ',
                scope: `คิดยอดใช้จาก ${days} วันล่าสุด${onlyChain ? ' · เฉพาะโซ่' : ''}`,
                title: 'วางแผนสั่งซื้อซ้ำ',
                filters: [
                  ['คิดยอดใช้จาก', `${days} วันล่าสุด`],
                  ['ตัวกรองบนจอ', onlyChain ? 'เฉพาะโซ่ (มีฟันต่อม้วน)' : 'ทุกสินค้า'],
                  ['จำนวนแถวในไฟล์', `${rows.length} แถว (เท่ากับที่เห็นบนจอ — จอนี้ดึงมาทั้งชุดในครั้งเดียว)`],
                ],
                /* ตัวส่งออกของเราออกแบบให้ไล่หน้าเสมอ — จอนี้ไม่มีการแบ่งหน้า
                   ⇒ คืนทั้งชุดในรอบเดียวแล้วบอก `total` เท่ากับจำนวนแถว ⇒ มันจะหยุดเองหลังรอบแรก
                   🔑 ยิงใหม่จากท่อ (ไม่ใช้ของที่ค้างบนจอ) เพื่อให้ไฟล์เป็นของสดตอนกดส่งออก
                   ⚠️ ต้องกรองด้วยเงื่อนไขเดียวกับจอ (`onlyChain`) ไม่งั้นไฟล์กับจอจะคนละชุด */
                fetchPage: async () => {
                  const res = await fetch(`/api/web/core?reorder=1&days=${days}`)
                  const d = await res.json()
                  if (!res.ok || d?.error) throw new Error(d?.error ?? `HTTP ${res.status}`)
                  if (typeof d?.skip === 'string' && d.skip) throw new Error(d.skip)
                  const ทั้งหมด: Row[] = Array.isArray(d.rows) ? d.rows : []
                  const เอา = onlyChain ? ทั้งหมด.filter((r) => r.teethPerRoll) : ทั้งหมด
                  return { rows: เอา, total: เอา.length }
                },
                header: ['รหัสสินค้า', 'ชื่อสินค้า', 'คงเหลือ (ฟัน)', 'ฟันต่อม้วน', 'คงเหลือ (ม้วน)',
                  'ใช้ไปต่อวัน (ฟัน)', 'ของจะหมดในกี่วัน', 'ตัดไปกี่เส้น (ต่ำสุด)', 'ตัดไปกี่เส้น (สูงสุด)', 'จำนวนที่ลงขาย'],
                toRow: (r: Row) => [
                  r.sku, r.name ?? null,
                  typeof r.teeth === 'number' ? r.teeth : null,
                  typeof r.teethPerRoll === 'number' ? r.teethPerRoll : null,
                  typeof r.rolls === 'number' ? r.rolls : null,
                  typeof r.teethPerDay === 'number' ? r.teethPerDay : null,
                  typeof r.daysLeft === 'number' ? r.daysLeft : null,
                  typeof r.ladderTeethMin === 'number' ? r.ladderTeethMin : null,
                  typeof r.ladderTeethMax === 'number' ? r.ladderTeethMax : null,
                  typeof r.listings === 'number' ? r.listings : null,
                ],
              }}
            />
          </>
        }
      />

      {error && <ErrorBox title="ดึงข้อมูลวางแผนสั่งซื้อไม่ได้">{error}</ErrorBox>}
      {loading && !d && <LoadingState />}
      {d?.skip && <p className="text-[12.5px] text-gray-500">⏳ {d.skip}</p>}

      {d && !d.skip && (
        <>
          {/* ── ผัง ZORT ①: แถบ "ขั้นตอนวางแผนซื้อซ้ำ" 3 ขั้น (ภาพ 37) ──
              ⚠️ ข้อความในขั้นตอนเขียนตามที่ **ระบบเราทำได้จริง** ไม่ได้ลอกคำของ ZORT ทั้งดุ้น
                 ZORT ขั้นแรกคือ "ตั้งค่า Lead Time" ซึ่งร้านไม่เคยตั้ง ⇒ เขียนตรง ๆ ว่ายังไม่มี
              โหมดเหมือน ZORT: การ์ดขั้นตอนแบบ ZORT อยู่บนสุดของจอแล้ว ⇒ อันนี้ไม่วาดซ้ำ */}
          {!เหมือนZORT && <div className="bg-white border border-gray-200 rounded-md px-4 py-3.5 mb-3">
            <p className="text-center text-[12.5px] font-semibold text-gray-700 mb-3">ขั้นตอนวางแผนซื้อซ้ำ</p>
            <div className="flex items-start justify-center gap-4 flex-wrap">
              {[
                { i: '⏱', t: 'ตั้งค่า Lead Time', n: 'ยังไม่ได้ตั้ง — จอนี้จึงคิดจากยอดขายจริงแทน' },
                { i: '📋', t: 'ดูว่าอะไรจะหมดก่อน', n: `คิดจากยอดขาย ${days} วันล่าสุด` },
                { i: '🏭', t: 'สั่งกับโรงงาน', n: 'ทำที่เมนู รายการซื้อ → สั่งของกับโรงงาน' },
              ].map((s2, i2) => (
                <div key={s2.t} className="flex items-start gap-4">
                  {i2 > 0 && <span className="text-gray-300 text-[15px] mt-3">→</span>}
                  <div className="text-center w-[170px]">
                    <span className="inline-flex w-9 h-9 rounded-full bg-[#eef1fa] items-center justify-center text-[16px]">{s2.i}</span>
                    <p className="text-[12.5px] text-gray-700 mt-1.5">{s2.t}</p>
                    <p className="text-[11.5px] text-gray-400 leading-relaxed">{s2.n}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>}

          {/* ── ผัง ZORT ②: หัวการ์ด "โกดัง" + ตัวเลือกคลัง/สาขาชิดขวา ──
              🔴 **ไม่ทำเป็นกล่องเลือกที่กดได้** — คลังเงาเก็บสต็อกรวมทั้งร้าน ไม่ได้แยกรายคลัง
                 กล่องที่กดแล้วตัวเลขไม่เปลี่ยน = ของหลอก · เขียนบอกตรง ๆ ดีกว่า

              ✅ **ปิดคำถามนี้แล้ว 5 ก.ย. 2569 — ยิงถาม ZORT ของจริงแล้ว ไม่ใช่เดา**
                 ฝั่งท่อทำตัวสำรวจ `?zortwarehouse=1` ยิง GetProducts หลายท่า
                 (เปล่า · warehouseid=1 · ชื่อพารามิเตอร์แบบอื่น) แล้วเทียบผลทีละท่า
                 คำตัดสิน: **"ทุกท่าคืนข้อมูลชุดเดิม — ZORT น่าจะเมินพารามิเตอร์"**
                 ช่องที่เกี่ยวกับสต็อกในคำตอบมีแค่ `stock` กับ `availablestock` ไม่มีช่องรายคลังซ่อนอยู่
                 ⚠️ ที่สำคัญ **ทุกท่าตอบ 200 หมด** — ถ้าดูแค่ status จะสรุปว่า "ใช้ได้" ทันที
                    ตัวที่ตัดสินคือ **เปลี่ยนคลังแล้วตัวเลขต้องเปลี่ยน** ซึ่งไม่เปลี่ยนเลย
                 ⇒ **ห้ามกลับมาทำเป็น dropdown จนกว่า ZORT จะเปิดช่องทางนี้จริง**
                    และถ้าจะลองใหม่ ให้ยิง `?zortwarehouse=1` ดูก่อน อย่าเชื่อว่า 200 = ได้ */}
          {/* 🔴 **ตัวเลขคงเหลือในจอนี้คือของ "ทุกคลังรวมกัน"** (ฝั่งท่อชี้ 6 ก.ย.)
              ⚠️ **ไม่ใช่ "สองสาขา" — ของจริงมี 3 คลัง** ยิงตรวจแล้ว 6 ก.ย. 2569:
                 โกดัง NEW (ไม่ใช่จุดขาย) + KLD + ANJ (จุดขาย 2 แห่ง)
                 เกือบเขียนผิดเป็น "สองสาขา" ตามที่คุยกันปากเปล่า — ไปดูของจริงก่อนถึงรู้
                 ⇒ **เลขในคำเตือนก็ต้องยิงตรวจเหมือนเลขบนจอ** ไม่ใช่พิมพ์ตามที่จำได้
              🔴 **และคำว่า "ทำไม่ได้" ก็ต้องผ่านเกณฑ์เดียวกัน** (แก้รอบสอง 6 ก.ย.)
                 การกวาด "ชื่อเส้น" ไม่ตอบคำถามระดับ **พารามิเตอร์** ได้เลย
                 ✅ ตอนนี้ตอบแล้วทั้งสองระดับ (ดูคอมเมนต์ ?zortwarehouse ด้านบน)
                 ⇒ ข้อความบนจอจึงเขียน "ทำไม่ได้ — ข้อจำกัดของ ZORT" ได้เต็มปาก
                 (เดิมเขียนได้แค่ "ยังไม่พบทาง" — แล้วข้อความจอเคยค้างที่เวอร์ชันนั้น
                 ทั้งที่คอมเมนต์ข้างบนปิดคำถามไปแล้ว · เจอ 11 ก.ย. ตอนกวาดคลาส stale-state)
              ต้องเขียนให้เห็นชัด ไม่ใช่ซ่อนในบรรทัดสีเทา — คนอ่านเลข "เหลือ 12"
              แล้วเดินไปหยิบที่สาขาตัวเอง จะไม่เจอของ เพราะ 12 นั้นอาจอยู่ในโกดังทั้งก้อน
              ⚠️ นี่คือ **ความเข้าใจผิดที่ทำให้สั่งของผิดจริง** ไม่ใช่แค่รายละเอียดทางเทคนิค */}
          <ZortLookFold tone="amber" สรุป="⚠️ ตัวเลขคงเหลือบนจอนี้รวมทุกคลัง ไม่ได้แยกตามคลังแบบ ZORT">
          <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
            ⚠️ <b>ตัวเลขคงเหลือทุกตัวในจอนี้คือของทุกคลังรวมกัน</b> (โกดัง + จุดขาย 2 แห่ง) —
            ของที่ &ldquo;เหลืออยู่&rdquo; อาจอยู่ในโกดังทั้งก้อน ไม่ได้อยู่ที่หน้าร้าน ·
            แยกดูรายคลัง<b>ทำไม่ได้ — ติดที่ API ของ ZORT ไม่ใช่ที่ตัวจอ ZORT</b>:
            {' '}<b>จอ /ReorderPoint ของ ZORT เองมีกล่องเลือกคลัง (โกดัง · KLD · ANJ) ใช้ได้จริง</b>
            {' '}(กดดูเองเช้า 16 ก.ย. 2569 — <b>แต่ตอนสายวันเดียวกันจอนั้นของ ZORT เปิดไม่ขึ้นแล้ว</b>:
            {' '}เปิดจากลิงก์ที่เมนู ZORT ใช้เอง 3 รอบ ได้หน้าข้อผิดพลาดของ ZORT ทุกรอบ ·
            {' '}ยังไม่รู้สาเหตุ ไม่เดาแทนเขา) แต่ฝั่ง API กวาดชื่อเส้น 30+ ชื่อไม่พบ
            และตรวจระดับพารามิเตอร์แล้ว (5 ก.ย. 2569: ส่ง warehouseid เข้าเส้นเดิม
            ตัวเลขไม่เปลี่ยนสักท่า — ZORT เมินตัวกรองคลัง) ·{' '}
            <Link href="/core/branches" className="underline">ดูรายชื่อคลัง</Link>
          </div>
          </ZortLookFold>

          <div className="bg-white border border-gray-200 rounded-md px-4 py-3 mb-3 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-[14px] font-semibold text-gray-800">ทุกคลัง</p>
            <p className="text-[12.5px] text-gray-500">
              คลังสินค้า/สาขา: <b className="text-gray-700">ทุกคลังรวมกัน</b>
              {/* 🔴 **แก้คำ 6 ก.ย. 2569 — ข้อสรุปเดิมถูก แต่คำเดิมกว้างเกินหลักฐาน**
                  เดิมเขียนว่า "ZORT ไม่เปิดช่องทาง...(ยิงมาแล้วไม่ผ่านทุกทาง)"
                  ของจริง: **โมดูล Warehouse มีอยู่จริง** — ดึงรายชื่อคลังได้ (`Warehouse/GetWarehouses`)
                  และเพิ่มคลังได้ (`Warehouse/AddWarehouse`)
                  ที่ยังไม่พบคือ **สต็อกแยกรายคลัง** — กวาด 30+ ชื่อหลายโมดูล (6 ก.ย.) → 404 หมด
                  และโมดูล Stock/Inventory ไม่มีตัวตนเลย
                  ⚠️ คลาสเดียวกับที่เจอในจอกระเป๋าเงินวันเดียวกัน: ข้อสรุปถูก แต่เหตุผลกว้างเกินจริง
                     ⇒ คนอ่านรอบหน้าจะไม่ลองสิ่งที่จริง ๆ แล้วทำได้ (เช่น ทำ dropdown ชื่อคลัง) */}
              <span className="text-gray-400">
                {/* 🔴 **แก้คำ 16 ก.ย. 2569** — ประโยคเดิม "ดึงได้แค่รายชื่อคลัง" แคบกว่าของจริงไปแล้ว
                    ตอนนี้ `list=warehouses` ส่ง **มูลค่าคงเหลือรายคลัง** มาด้วย (ใช้ในจอรายงานสินค้า)
                    ที่ยังไม่ได้คือ **จำนวนรายสินค้าต่อคลัง** ⇒ เขียนให้ตรงระดับนั้น */}
                {' '}— ZORT <b>ไม่เปิดเส้นดึงจำนวนสินค้าแยกรายคลัง</b> (กวาด 27 ชื่อ 4 โมดูล 6 ก.ย. 2569 → 404 หมด ·
                โมดูล Stock/Inventory ไม่มีตัวตน) · ได้<b>รายชื่อคลังและมูลค่าคงเหลือรายคลัง</b>
                {' '}แต่<b>ไม่ได้จำนวนของสินค้าแต่ละตัวในแต่ละคลัง</b>
              </span>
            </p>
          </div>

          {/* ── ผัง ZORT ③: แถบวันที่คั่นก่อนตาราง ── */}
          <div className="bg-white border border-gray-200 border-b-0 rounded-t-md px-4 py-2.5 flex items-center gap-2">
            <span className="text-[15px]">📅</span>
            <span className="text-[12.5px] font-semibold text-gray-800">{todayThai()}</span>
          </div>

          {/* 🔴 ขอบเขตของตัวเลขต้องอยู่บนจอ ไม่ใช่ในคอมเมนต์ */}
          {d.scope && (
            <ZortLookFold tone="gray" สรุป="ⓘ ยอดใช้คิดจากช่วงไหนและหน่วยอะไร">
            <p className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
              {d.scope}
            </p>
            </ZortLookFold>
          )}

          {/* 🔴 ข้อจำกัดถาวรของระบบ — ต้องเขียนบอก ไม่ใช่ปล่อยให้คนเข้าใจว่าตัวเลขนับได้ครบ */}
          <ZortLookFold tone="amber" สรุป="⚠️ ช่องตัดได้กี่เส้นเป็นช่วง ไม่ใช่เลขเดียว">
          <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
            ⚠️ <b>ช่อง “ตัดไปกี่เส้น” เป็นช่วง ไม่ใช่เลขเดียว และจะเป็นแบบนี้ตลอดไป</b> —
            ร้านคีย์ขายโซ่ตัดด้วย<b>รหัสม้วนกับจำนวนฟัน</b> ไม่ได้คีย์รหัสความยาว
            {' '}⇒ ใบขายรู้แค่ว่า<b>ตัดฟันไปเท่าไหร่</b> ไม่รู้ว่าแตกเป็นกี่เส้น
            {' '}(5,060 ฟัน เป็นได้ทั้ง 169 เส้นถ้าเป็น 30 ฟัน และ 107 เส้นถ้าเป็น 47 ฟัน)
            {' '}<b>นับไม่ได้ ไม่ได้แปลว่าไม่มีการตัด</b>
          </p>
          </ZortLookFold>

          {/* 🔴 ข้อต่อมาก่อนม้วน — ม้วนเต็มแต่ไม่มีข้อต่อก็ตัดขายไม่ได้อยู่ดี
              ถ้าวางไว้ล่างตาราง คนจะเห็นแต่ "ม้วนยังเหลือเยอะ" แล้วนึกว่าไม่ต้องสั่งอะไร */}
          <LinkStock days={days} />

          <div className="flex items-center gap-2 mb-3">
            <button
              onClick={() => setOnlyChain(true)}
              className={`text-[12.5px] rounded-full px-3 py-1.5 border ${onlyChain ? 'bg-[#4165ed] text-white border-[#4165ed]' : 'bg-white text-gray-600 border-gray-300'}`} aria-pressed={onlyChain}
            >
              เฉพาะม้วนโซ่ ({fmtNum(all.filter((r) => r.teethPerRoll).length)})
            </button>
            <button
              onClick={() => setOnlyChain(false)}
              className={`text-[12.5px] rounded-full px-3 py-1.5 border ${!onlyChain ? 'bg-[#4165ed] text-white border-[#4165ed]' : 'bg-white text-gray-600 border-gray-300'}`} aria-pressed={!onlyChain}
            >
              ทุกสินค้าที่ขายใน {days} วัน ({fmtNum(all.length)})
            </button>
          </div>

          {/* ต่อจากแถบวันที่ด้านบน — ให้ดูเป็นการ์ดเดียวกันแบบ ZORT */}
          <TableWrap>
            <table className="w-full min-w-[1180px]">
              <thead className="bg-white border-b border-gray-200">
                {/* 🔴 **ลำดับคอลัมน์ลอกจาก ZORT เป๊ะ** (ภาพ 37) — คนที่ใช้ ZORT ทุกวันจะกวาดตาหาที่เดิมเจอ
                    คอลัมน์ที่ ZORT มีแต่เราไม่มีข้อมูล **ยังต้องมีอยู่** แล้วเขียนว่าทำไมถึงว่าง
                    (ห้ามลบคอลัมน์ทิ้ง — คนไล่เทียบกับภาพจะนึกว่าตัวเองอ่านผิด) */}
                <tr>
                  <th className={TH_NO} style={{ width: 44 }}>#</th>
                  <th className={TH}>ชื่อสินค้า</th>
                  <th className={TH}>กลุ่ม Lead Time</th>
                  <th className={TH}>คู่ค้า</th>
                  <th className={THR}>คงเหลือ</th>
                  <th className={THR}>จำนวนรอโอนเข้า</th>
                  <th className={TH}>สั่งซื้อล่าสุด</th>
                  {/* ZORT ทำสองคอลัมน์นี้เป็นสีแดง — สีคือข้อมูล ไม่ใช่การตกแต่ง */}
                  <th className={THR} style={{ color: '#dc2626' }}>ของจะหมดเมื่อไหร่</th>
                  <th className={THR} style={{ color: '#dc2626' }}>
                    ตัดไปกี่เส้น
                    <span className="ml-1 text-[10px] font-normal text-amber-600" title="ช่วง — ใบขายไม่ได้บอกความยาว จึงคำนวณเป็นช่วงจากความยาวที่ร้านลงขายจริง">≈</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <EmptyState cols={9} icon="📦" title="ไม่มีรายการในเงื่อนไขนี้"
                    detail="ลองสลับไปดูทุกสินค้า หรือขยายช่วงวันที่ใช้คิดยอดขาย" />
                )}
                {rows.map((r, i) => (
                  <tr key={r.sku} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]">
                    <td className={`${TD} text-gray-400`}>{i + 1}</td>
                    <td className={TD}>
                      {/* ⚠️ ห้ามตัดชื่อสั้นจนส่วนที่ต่างกันหาย — "(แบบตัด)" กับ "(แบบซอย)" อยู่ท้ายชื่อ
                          และเป็นคนละสินค้ากันคนละกองฟัน (ฝั่งท่อเกือบสรุปผิดเพราะเรื่องนี้) */}
                      <Link href={`/core/stock/${encodeURIComponent(r.sku)}`} className="text-[12.5px] text-[#457ab2] hover:underline">
                        {r.name || r.sku}
                      </Link>
                      <span className="block text-[11.5px] text-gray-400">
                        {r.sku}
                        {typeof r.listings === 'number' && r.listings > 0 && <> · ลงขาย {fmtNum(r.listings)} ความยาว</>}
                        {r.ladderTeethMin && r.ladderTeethMax && <> ({fmtNum(r.ladderTeethMin)}–{fmtNum(r.ladderTeethMax)} ฟัน)</>}
                      </span>
                    </td>
                    {/* ZORT มีสองคอลัมน์นี้ ของเราไม่มีข้อมูล — ขีดไว้ ไม่ใช่ลบทิ้ง */}
                    <td className={`${TD} text-gray-300`} title="ร้านไม่เคยตั้งกลุ่ม Lead Time ใน ZORT ⇒ ไม่มีค่าให้ดึง">—</td>
                    <td className={`${TD} text-gray-300`} title="ใบซื้อมีคู่ค้า แต่ยังไม่ได้ผูกกับสินค้ารายตัว">—</td>
                    <td className={`${TDR} ${Number(r.teeth) < 0 ? 'text-red-600 font-semibold' : ''}`}>
                      {/* ⚠️ ท่อไม่ส่งจำนวนฟันมา ≠ เหลือศูนย์ฟัน — คอลัมน์นี้คือตัวตัดสินว่าต้องสั่งของ
                          เขียน 0 ทั้งที่ไม่รู้ = ชวนให้สั่งของที่ยังไม่ต้องสั่ง (หรือกลับกัน) */}
                      {typeof r.teeth === 'number' ? fmtNum(r.teeth) : <span className="text-gray-300">—</span>}
                      <span className="block text-[11.5px] text-gray-400">
                        {/* หน่วยคือ "ฟัน" ไม่ใช่ม้วน — ม้วนเป็นค่าที่หารมาให้ดูเฉย ๆ */}
                        ฟัน{r.teethPerRoll ? ` · ≈ ${Number(r.rolls ?? 0).toFixed(2)} ม้วน` : ''}
                      </span>
                    </td>
                    <td className={`${TDR} text-gray-300`} title="ยังไม่มีระบบใบโอนระหว่างคลังที่ผูกกับสินค้ารายตัว">—</td>
                    <td className={`${TD} text-gray-300`} title="ท่อใบซื้อยังไม่ส่งวันสั่งล่าสุดรายสินค้ามา">—</td>
                    <td className={TDR}>
                      <DaysPill d={r.daysLeft} />
                      <span className="block text-[11.5px] text-gray-400 mt-0.5">
                        {typeof r.teethPerDay === 'number'
                          ? <>ใช้ {r.teethPerDay.toFixed(2)} ฟัน/วัน</>
                          : <>ไม่รู้อัตราการใช้</>}
                      </span>
                    </td>
                    <td className={`${TDR} text-gray-600`}>
                      {/* นับไม่ได้ ≠ ไม่มีการตัด — เขียนให้ต่างกันชัด ๆ */}
                      {r.chainsCountable === false
                        ? (typeof r.chainsEstMin === 'number' && typeof r.chainsEstMax === 'number'
                          ? <span title="นับตรง ๆ ไม่ได้ เพราะใบขายไม่ได้บอกความยาว — ช่วงนี้คำนวณจากความยาวที่ร้านลงขายจริง">
                              {fmtNum(r.chainsEstMin)}–{fmtNum(r.chainsEstMax)}
                            </span>
                          : <span className="text-gray-300" title="ยังไม่มีข้อมูลพอจะประมาณ">—</span>)
                        : fmtNum(r.chainsEstMin)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>

          {typeof d.neverSold === 'number' && d.neverSold > 0 && (
            <p className="text-[12.5px] text-gray-500 mt-2">
              มีอีก {fmtNum(d.neverSold)} รายการที่ไม่มีการขายเลยในช่วงนี้ — คำนวณ “พอขายอีกกี่วัน” ไม่ได้
              {' '}<b>ไม่ได้แปลว่าของหมดหรือขายไม่ออก</b> แปลว่ายังไม่มียอดให้คิด
            </p>
          )}
        </>
      )}
    </>
  )

  if (!เหมือนZORT) return <div className="p-4 md:p-6">{ส่วนของเรา}</div>
  return (
    <div className="p-4 md:p-6">
      <ผังZORT />
      {/* ส่วนล่าง: ของที่ร้านใช้จริง — ซ่อนหลัง ⓘ / ปุ่ม "วิเคราะห์ด้วย AI" · ไม่ได้ลบ */}
      <div id="reorder-ours" className="zort-note mt-8 scroll-mt-4" data-zone="ส่วนของเรา (ของจะหมดเมื่อไหร่) — ซ่อนหลัง ⓘ">
        {ส่วนของเรา}
      </div>
    </div>
  )
}
