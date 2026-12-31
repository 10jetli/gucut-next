'use client'
// Marketplace Dashboard — ลอกจาก ZORT `/Marketplace/Dashboard` (`zort-ui/32`)
//
// ผังของจริง: หัวข้อ "Marketplace Dashboard" · ปุ่มน้ำเงินขวาบน "จัดการการเชื่อมต่อ" ·
// การ์ด 3 ใบเรียงแนวนอน (Shopee · Lazada · TikTok) ใบละ: โลโก้ · ปุ่ม "จัดการร้าน" ·
// ชื่อร้าน · บรรทัด "จำนวนสินค้าที่เชื่อมต่อ" · เลขตัวใหญ่ชิดขวา
//
// ⚠️ **เลขบนจอนี้ตอบคนละคำถามกับของ ZORT — ห้ามลอกป้ายมาเฉย ๆ**
//    ZORT: "จำนวนสินค้าที่เชื่อมต่อ" = ของที่ผูกรหัสกันไว้ (ปิดการขายอยู่ก็นับ) → 1,926 / 1,988 / 54
//    เรา : รู้แต่ "กำลังลงขายอยู่จริง" (Shopee ถามเฉพาะสถานะ NORMAL)
//    วัดของจริง 5 ก.ย. 2569 ไล่ครบ 2,672 รหัส: shopee 76 · lazada 1,661 · เว็บร้าน 2,027
//    ต่างกัน 25 เท่าที่ Shopee **ไม่ใช่ของหาย** — ฝั่งท่อไล่นับแล้ว 4 ก.ย.
//    ลงขายจริง 37 สินค้า · 310 ตัวเลือก · กรอกรหัสครบทุกตัว
//    ⇒ จอนี้จึงเขียนป้ายว่า "ลงขายอยู่ตอนนี้" ไม่ใช่ "เชื่อมต่อ" และบอกเหตุที่ต่างไว้ในจอ
//
// ⚠️ **ห้ามเขียนเลขตายตัวลงจอนี้เด็ดขาด** ([[computed-now-goes-stale]])
//    ไม่มีค่าจากท่อ = ขึ้นขีดพร้อมเหตุผล · เลขที่วัดวันนี้อยู่ในคอมเมนต์เท่านั้น ไม่ได้อยู่ในหน้าจอ
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { fmtNum, thaiDate, thaiDayFromUtc, ageInThaiDays } from '@/lib/format'
import Card from '@/components/ui/Card'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import { PageHead, BtnGhost, thaiHm } from '@/components/zort'
import { HEAD_BTN } from '@/components/zort/headBtn'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** ตัวเลขรายช่องทางที่ขอฝั่งท่อไว้ (`?marketplacecounts=1`) — ยังไม่มาก็ไม่เป็นไร
 *  ⚠️ ทุกช่องเป็น optional โดยตั้งใจ: วันที่ท่อส่งมาครึ่งเดียว จอต้องขึ้นขีดเฉพาะช่องนั้น
 *     ไม่ใช่พังทั้งใบ (บทเรียน fmtNum(null) 5 ก.ย. 2569) */
interface Counts {
  /** จำนวนรหัสที่กำลังลงขายอยู่บนเจ้านั้น — null = ดึงได้ไม่ครบ ห้ามเดา */
  listed?: number | null
  /** จำนวน "ตัวเลือก" (variant) — Shopee/Lazada ขายที่ระดับนี้ */
  variants?: number | null
  /** ชื่อร้านบนแพลตฟอร์ม ถ้าท่อรู้ */
  store?: string | null
}

/* 🧺 ของที่ Shopee **ถอดจากหน้าร้าน (UNLIST)** แต่คลังเรายังมีของ — ท่อ `?shopeeunlisted=1`
   ⚠️ สามข้อที่ฝั่งท่อกำชับ และจอนี้ต้องทำตาม:
     ① **หน่วยไม่เหมือนกัน** — `items` = "สินค้า" (หน่วยเดียวกับเลข UNLIST บนจอ Shopee) ·
        `skus` = "ตัวเลือก" ⇒ ต้องเขียนหน่วยกำกับทุกเลข ห้ามเอาสองหน่วยมาเทียบกัน
     ② `itemsUnknown`/`skusUnknown` = **ยังไม่รู้ว่ามีของไหม** ห้ามรวมเข้ากอง "ไม่มีของ"
     ③ `stockDay`/`recipeAt` = เวลาที่ข้อมูลถูกเก็บ **ไม่ใช่เวลาเปิดจอ** ⇒ ต้องโชว์อายุข้อมูล */
interface Unlisted {
  declaredByShopee?: number | null
  sawAll?: boolean | null
  items?: number | null; itemsWithStock?: number | null; itemsNoStock?: number | null; itemsUnknown?: number | null
  skus?: number | null; skusWithStock?: number | null; skusNoStock?: number | null; skusUnknown?: number | null
  stockDay?: string | null; recipeAt?: string | null; recipeCheckedAt?: string | null
  /** วันไทยสำเร็จรูปของ `recipeAt` — ฝั่งท่อจะเพิ่มให้ (ยังไม่มีก็ได้ จอแปลงเองจาก UTC) */
  recipeDayTH?: string | null
  withStock?: { itemId?: number; name?: string }[] | null
  unknown?: { itemId?: number; name?: string; why?: string[] }[] | null
  note?: string | null
}

interface Data {
  checkedMarketplaces?: string[] | null
  unlisted?: Unlisted | null
  marketplacesFailed?: Record<string, string> | null
  marketplacesNotConnected?: Record<string, string> | null
  marketplacesUnreliable?: Record<string, string> | null
  marketplacesAt?: string | null
  /** เจ้าที่ล้มรอบนี้ ท่อยกข้อมูลรอบก่อนมาใช้ (≤6 ชม.) — at = เวลาของข้อมูลที่ยกมา (CEO 03:46) */
  marketplacesCarried?: Record<string, { at?: string | null; reason?: string | null }> | null
  marketplaceCounts?: Record<string, Counts> | null
}

/** อายุของข้อมูลเป็น "จำนวนวัน" นับตามวันไทย — คืน null เมื่ออ่านวันไม่ออก (ห้ามเดาเป็น 0)
 *  🔴 เลขที่คัดมาจากรอบเก็บข้อมูล **ต้องบอกอายุตัวเอง** ไม่งั้นอีกสองสัปดาห์จอยังยืนยันเลขของวันนี้
 *     (กติกาเดียวกับจอกระเป๋าเงินที่ใช้ CHECKED_AT + STALE_DAYS) */
/* 📍 `อายุวัน` ย้ายไป lib/format.ts ในชื่อ `ageInThaiDays` (18 ก.ย. 2569 — จอโฆษณาต้องใช้ตัวเดียวกัน) */
const อายุวัน = ageInThaiDays

/* 📍 ย้าย `วันไทยจาก_UTC` ไปไว้ที่ `lib/format.ts` ในชื่อ `thaiDayFromUtc` (18 ก.ย. 2569)
   เหตุผล: วันเดียวกันเจอท่าเดียวกันพังอีก 3 จอ (missing-sku · zort-claims · stock รายตัว)
   ⇒ ตรรกะเดียวกันอยู่คนละไฟล์ = แก้จอหนึ่งแล้วอีกจอยังผิด (กติกาข้อ 3 ของ CLAUDE.md) */
const วันไทยจาก_UTC = thaiDayFromUtc

/** เรียงตามผัง ZORT เป๊ะ — Shopee · Lazada · TikTok
 *  ⚠️ ห้ามซ่อนเจ้าที่ยังไม่ได้เชื่อม คนที่ชิน ZORT จะหาแล้วไม่เจอ แล้วนึกว่าระบบเราทำไม่ได้ */
const PLATFORMS = [
  /* logo = ขนาดกรอบโลโก้ในโหมด ZORT ตามรูปโลโก้ของ ZORT จริง (ภาพ z2812c/z43): Shopee/Lazada สูง 31 · TikTok สูง 22 (กว้าง 57)
     (รูป TikTok เตี้ยกว่า ⇒ แถวหัวการ์ดสูงเท่าปุ่ม 28 ชื่อร้าน/ป้าย/เลขในการ์ด TikTok ของ ZORT จึงสูงกว่าใบอื่น 3px) */
  { id: 'shopee', name: 'Shopee', emoji: '🛒', tone: 'text-orange-600', logo: 'w-[100px] h-[31px]' },
  { id: 'lazada', name: 'Lazada', emoji: '🔵', tone: 'text-blue-600', logo: 'w-[100px] h-[31px]' },
  { id: 'tiktok', name: 'TikTok Shop', emoji: '🎵', tone: 'text-gray-900', logo: 'w-[100px] h-[22px] relative left-px top-px' }, // 30 ธ.ค.: รูป TikTok ZORT อยู่ x1057 y169 (ของเรา 1056,168 · Shopee/Lazada ตรงเป๊ะ) ⇒ เลื่อนขวา/ลง 1
]

export default function MarketplaceDashboardPage() {
  const [data, setData] = useState<Data | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      /* ⚠️ `marketplaces=1` ต้องส่ง ไม่งั้นท่อไม่ไปถามแพลตฟอร์มเลย แล้วทุกช่องว่างแบบเงียบ ๆ
         `limit=1` เพราะจอนี้ไม่ได้ใช้ตัวแถว ใช้แต่ค่าสรุปหัวก้อน — ไม่ต้องลากมา 200 แถวฟรี ๆ */
      const r = await fetch('/api/web/core?list=stock&marketplaces=1&limit=1').then((x) => x.json())
      if (r?.error) throw new Error(r.error)
      /* ยิงแยกก้อน: ถ้าเส้นนี้ยังไม่มีหรือช้า **ห้ามทำให้จอหลักพัง** ⇒ catch แล้วปล่อยเป็น null (= ยังไม่รู้) */
      const u = await fetch('/api/web/core?shopeeunlisted=1')
        .then((x) => x.json()).catch(() => null)
      /* ชื่อร้านกับจำนวนลิสติ้งอยู่ในเส้น connections (ฝั่งท่อเพิ่ม 29 พ.ย. 2569) · null = ไม่รู้ ห้ามโชว์ 0 */
      const c = await fetch('/api/web/core?connections=1').then((x) => x.json()).catch(() => null)
      const counts: Record<string, Counts> = { ...(r.marketplaceCounts ?? {}) }
      for (const m of (c?.groups?.marketplace ?? []) as { name?: string; shopName?: string | null; zortName?: string | null; listedCount?: number | null }[]) {
        const id = String(m.name ?? '').toLowerCase().split(' ')[0]
        counts[id] = { ...counts[id], store: (เหมือนZORT && typeof m.zortName === 'string' && m.zortName.trim() ? m.zortName : null) ?? m.shopName ?? counts[id]?.store ?? null, /* โหมด ZORT: ชื่อการเชื่อมต่อตามที่ตั้งใน ZORT (ท่อ zortName) */ listed: typeof m.listedCount === 'number' ? m.listedCount : counts[id]?.listed ?? null }
      }
      setData({ ...r, marketplaceCounts: counts, unlisted: (u && !u.error && u.unlisted) ? u.unlisted : null })
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const checked = Array.isArray(data?.checkedMarketplaces) ? data!.checkedMarketplaces! : []
  const isChecked = (id: string) => checked.some((c) => String(c).toLowerCase() === id)
  /* 🔴 เลขที่ยกมาจากรอบก่อน ต้องบอกบนการ์ดโดยไม่ต้องกด (กติกา ⓘ: คำเตือนห้ามซ่อน)
     เวลาใช้ at ของ marketplacesCarried ไม่ใช่ marketplacesAt (นั่นคือเวลาถามรอบนี้ ซึ่งล้ม) */
  const carried = (id: string) => {
    const m = data?.marketplacesCarried
    if (!m || typeof m !== 'object') return null
    const k = Object.keys(m).find((t) => t.toLowerCase() === id)
    return k ? m[k] : null
  }
  const ป้ายยก = (id: string) => {
    const y = carried(id)
    if (!y) return null
    const hm = thaiHm(y.at ?? undefined)
    return (
      <p className="text-[11.5px] mt-2 text-amber-700" title={y.reason || undefined}>
        ⚠️ ใช้ค่าเมื่อ {hm ? `${hm} น.` : '(ไม่ทราบเวลา)'}{y.reason ? ` (${/E0901|limit/i.test(y.reason) ? 'แพลตฟอร์มจำกัดความเร็ว' : 'รอบนี้ถามไม่สำเร็จ'})` : ''}
      </p>
    )
  }
  const whyRaw = (id: string) =>
    (data?.marketplacesFailed?.[id] ?? data?.marketplacesNotConnected?.[id] ?? '').trim()
  /* 🔴 ข้อความที่ออกจอต้องเป็นภาษาไทย — 18 ต.ค. 2569 ท่อตอบ error ดิบของ Node
     ("Cannot find module '/var/task/netlify/functions/shopee.mjs' …") ขึ้นการ์ดทั้งดุ้น
     ⇒ แปลเป็นไทยว่าพังที่ไหน · ข้อความดิบเก็บใน title ให้ฝั่งท่อตามต่อได้ */
  const why = (id: string): React.ReactNode => {
    const r = whyRaw(id)
    if (!r) return ''
    if (/Cannot find module/i.test(r)) return (
      <span title={r}><b>ระบบฝั่งท่อหาไฟล์ที่ใช้ถาม{' '}{id}{' '}ไม่เจอ</b> (ท่อพัง ไม่ใช่ร้านหลุดการเชื่อมต่อ) — ชี้เพื่อดูข้อความเดิม</span>
    )
    return r
  }
  const d_unlisted = data?.unlisted ?? null
  const countOf = (id: string): Counts | null => {
    const c = data?.marketplaceCounts
    if (!c || typeof c !== 'object') return null
    const v = c[id]
    return v && typeof v === 'object' ? v : null
  }

  /* 🧺 โหมด ZORT: กล่องของค้างคลังย้ายเป็นปุ่ม 'ⓘ N' บนบรรทัดหัวจอ — เลขเห็นเสมอโดยไม่ต้องกด (CEO 01:31 ค) · กดแล้วเปิดกล่องเต็มเหมือนเดิม */
  const [ดูของค้าง, setดูของค้าง] = useState(false)
  /** 30 ธ.ค. (คุณ1-ZORT อนุมัติ · แบบแถว 32): โหมด ZORT การ์ดที่เช็คไม่ได้ — กด ⓘ กางเหตุเต็มลอยใต้การ์ด (ไม่ดันความสูง) */
  const [เปิดเหตุ, setเปิดเหตุ] = useState<string | null>(null)
  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-5">
      <PageHead
        title="Marketplace Dashboard"
        summary={เหมือนZORT ? (
          /* 📐 โหมดเหมือน ZORT: จอเขามีแต่หัวข้อ ไม่มีบรรทัดอธิบาย ⇒ เหลือเวลาที่ถามแพลตฟอร์ม + ⓘ */
          <>{thaiHm(data?.marketplacesAt)
            ? <span className="zort-note-inline text-[12.5px] text-gray-500" title="ร้านที่ผูกไว้กับแต่ละแพลตฟอร์ม และจำนวนสินค้าที่เรามองเห็นบนเจ้านั้น">
                ถามแพลตฟอร์มล่าสุด {thaiHm(data?.marketplacesAt)} น. (เวลาไทย) ⓘ</span>
            : null}
</>
        ) : (
          <>
            ร้านที่ผูกไว้กับแต่ละแพลตฟอร์ม และจำนวนสินค้าที่เรามองเห็นบนเจ้านั้น
            {thaiHm(data?.marketplacesAt) && (
              <> {' | '} ถามแพลตฟอร์มล่าสุด <b>{thaiHm(data?.marketplacesAt)} น.</b>
                <span className="text-gray-400"> (เวลาไทย)</span></>
            )}
          </>
        )}
        actions={
          <>
            {/* 🧺 ของค้างคลัง Shopee — ปุ่ม 'ⓘ N' บนแถวหัวจอ (เลขเห็นเสมอ · CEO 01:31 ค) · วางแถวปุ่ม ไม่ใช่บรรทัดใต้หัว (ไม่ดันการ์ดลง) */}
            {/* เลข 0/ยังไม่รู้ ก็ยังกดเปิดดูกอง 'ยังไม่รู้' และอายุข้อมูลได้ (ผู้ตรวจ 02:01 P2) */}
            {เหมือนZORT && d_unlisted && (
              <button type="button" onClick={() => setดูของค้าง((v) => !v)} aria-expanded={ดูของค้าง} data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37"
                title="Shopee ถอดจากหน้าร้านแล้ว แต่คลังเรายังมีของ — กดดูรายละเอียด"
                className={`mr-3 text-[12.5px] font-semibold hover:underline ${typeof d_unlisted.itemsWithStock === 'number' && d_unlisted.itemsWithStock > 0 ? 'text-amber-700' : 'text-gray-500'}`}>ⓘ {typeof d_unlisted.itemsWithStock === 'number' ? fmtNum(d_unlisted.itemsWithStock) : '?'} ของค้างคลัง{/* คุณ1 31 ธ.ค. (audit ข): การ์ดพับอยู่ ⇒ คำเตือนข้อมูลต้องเห็นเสมอ */}{d_unlisted.sawAll === false ? ' · ⚠️ ดึงไม่ครบ' : ''}{(ageInThaiDays(d_unlisted.stockDay) ?? 0) >= 1 ? ` · ⏳ ยอดเก่า ${ageInThaiDays(d_unlisted.stockDay)} วัน` : ''}</button>
            )}
            {/* โหมดเหมือน ZORT ซ่อนปุ่มรีเฟรช (ZORT ไม่มี · รีโหลดหน้าได้ผลเดียวกัน) — แบบเดียวกับจอสินค้าเป็นชุด */}
            {!เหมือนZORT && <BtnGhost onClick={load} disabled={loading}>{loading ? 'กำลังโหลด…' : 'รีเฟรช'}</BtnGhost>}
            {/* ผัง ZORT มีปุ่มน้ำเงิน "จัดการการเชื่อมต่อ" มุมขวาบน — ของเราชี้ไปจอช่องทางขาย · 29 ธ.ค.: ใช้ HEAD_BTN ร่วม (ZORT ขอบใน 30 กว้างตามข้อความ) แทน min-w 184 */}
            <Link href="/core/channels"
              className={เหมือนZORT ? `${HEAD_BTN} bg-[#4165ed] inline-flex justify-center`
                : 'text-[12.5px] font-semibold text-white bg-blue-600 rounded-md px-3.5 py-1.5 hover:bg-blue-700'}>
              จัดการการเชื่อมต่อ
            </Link>
          </>
        }
      />

      {error && <ErrorBox title="ดึงข้อมูลแพลตฟอร์มไม่ได้">{error}</ErrorBox>}
      {loading && !data && <LoadingState />}

      {data && !error && (
        <>
          {/* 🔴 เจ้าที่ "ตอบมาแล้วแต่เลขยังผิด" อันตรายที่สุด เพราะการ์ดวาดตัวเลขตามปกติทุกประการ */}
          {Object.entries(data.marketplacesUnreliable ?? {}).map(([k, reason]) => (
            <div key={k} className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 leading-relaxed">
              🔴 <b>เลขของ {k} เชื่อไม่ได้ตอนนี้</b> — {reason}{' '}
              <b>อย่าใช้ตัวเลขในการ์ด {k} ตัดสินใจจนกว่าจะแก้เสร็จ</b>
            </div>
          ))}

          <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${เหมือนZORT ? "gap-[29px] pt-[4px] pb-[13px] font-['Kanit','Boon',sans-serif]" : 'gap-4'}`}>
            {PLATFORMS.map((p) => {
              const ok = isChecked(p.id)
              const c = countOf(p.id)
              const listed = c?.listed
              const hasNumber = typeof listed === 'number'
              /* 📐 โหมด ZORT: การ์ดตาม DOM ZORT /Marketplace/Dashboard (1 ธ.ค. 01:35) — กว้าง 374 สูง ~150 ช่องใน 20 · โลโก้ 100×31
                 ปุ่มจัดการร้านขอบมน 70×28 ตัว 12 · ชื่อร้าน 18/500 · ป้าย 14 #868e96 · เลข 18/600 ชิดขวา
                 ⚠️ ป้ายของเรา 'จำนวนสินค้าที่ลงขาย' ไม่ใช่ 'ที่เชื่อมต่อ' โดยตั้งใจ (นับคนละอย่าง — ห้ามเปลี่ยนให้ตรงคำ ZORT) */
              if (เหมือนZORT) return (
                <div key={p.id} className="relative bg-white rounded-[4px] p-5 min-h-[150px] flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    {/* 30 ธ.ค.: ชื่อยาว (TikTok Shop) ที่ 16px ล้นกรอบโลโก้ 100 ไป ~12px ⇒ ใช้ 14px ให้อยู่ในกรอบ เท่ารูปโลโก้ ZORT · ไม่ตัดข้อความ · กรอบตาม p.logo (TikTok สูง 22) */}
                    <span data-zone="กรอบโลโก้แพลตฟอร์ม (ZORT ใช้รูปโลโก้ · เราไม่ดึงรูป/เครื่องหมายการค้า — CEO 01:31 ก)" className={`inline-flex items-center ${p.logo} ${p.name.length > 8 ? 'text-[14px]' : 'text-[16px]'} font-bold whitespace-nowrap ${p.tone}`}>{p.emoji} {p.name}</span>
                    {/* 30 ธ.ค.: กว้างตามข้อความ + ช่องใน 8 แบบ ZORT (ZORT ไม่ล็อกกว้าง 70 — กว้าง 70 มาจากข้อความ) · 29 ธ.ค. (ส้มเลือก ข): ZORT เป็นปุ่มจริง ⇒ ของเราเป็น <button disabled> หน้าตาเดิม · เดิมเป็น span ไม่มีทางกดไปไหน (ไม่ได้ตัดทางใดทิ้ง) */}
                    <button type="button" disabled title="กดไม่ได้: ZORT มีจอจัดการรายร้าน — ของเรายังไม่มี (ยังไม่ได้ทำ ไม่ใช่ทำไม่ได้)"
                      className="inline-flex items-center justify-center px-[8px] h-[28px] rounded-full border border-[#adb5bd] bg-white text-[12px] text-[#3e3e3e] cursor-not-allowed shrink-0">จัดการร้าน</button>
                  </div>
                  <div className="flex items-end justify-between gap-2 mt-[20px]" title={typeof c?.variants === 'number' ? `คิดเป็น ${fmtNum(c.variants)} ตัวเลือก (แพลตฟอร์มขายที่ระดับตัวเลือก)` : undefined}>
                    <span className="min-w-0">
                      <h2 className="block text-[18px] leading-[20px] font-medium text-[#3e3e3e] truncate"><span className="block w-[260px] truncate" data-zone-ink="1" data-zone="ชื่อร้านในการ์ด (ข้อมูลบัญชี — CEO 01:31 ข · ตรวจสไตล์แทน)">{c?.store || '—' /* audit-c6 31 ธ.ค.: ท่อไม่ส่งชื่อร้าน — ไม่เอาชื่อแพลตฟอร์มมาแทน */}</span></h2>
                      <span className="block mt-[4px] text-[14px] leading-[20px] text-[#868e96]" title="จำนวนลิสติ้งที่ลงขายจริง — ZORT นับสินค้าที่เชื่อมต่อไว้ (รวมที่ปิดขาย) จึงมากกว่า">จำนวนสินค้าที่ลงขาย</span>
                    </span>
                    <span data-zone-ink="1" data-zone="ตัวเลขจำนวนสินค้า (ข้อมูลสด นับคนละอย่างโดยตั้งใจ — CEO 01:31 ข · ตรวจสไตล์แทน)" className="text-[18px] leading-[18px] font-semibold text-[#3e3e3e] shrink-0 min-w-[70px] text-right font-['Lato','Kanit',sans-serif]">{hasNumber ? fmtNum(listed) : '—'}</span>
                  </div>
                  {carried(p.id) && <div className="absolute left-5 right-5 bottom-[3px] [&>p]:!mt-0 [&>p]:truncate [&>p]:leading-[16px]">{ป้ายยก(p.id)}</div>}{/* ป้ายใช้ค่าเก่า: บรรทัดเดียวชิดล่างเหมือนเหตุข้างล่าง (การ์ดคงสูง 150) */}
                  {/* 29 ธ.ค. ภาพ ZORT z43: การ์ดสูง 150 เท่ากันทุกใบ · ข้อความเหตุ 2 บรรทัดเคยดันการ์ด Lazada เป็น 178 ⇒ Copyright เลื่อนลง 28 (ก้อน 2.07/1.95/1.07)
                      ⇒ เหตุยังเห็นบนจอเสมอ แต่เป็นบรรทัดเดียวชิดขอบล่างการ์ด (ในช่องใน 20) · ข้อความเต็มชี้ดูได้ (title) — ไม่ซ่อน ไม่ลบ */}
                  {!hasNumber && !ok && (
                    /* 30 ธ.ค. (คุณ1-ZORT อนุมัติ แบบแถว 32 /Bundle/list 7ee13248): บรรทัดเดียว '⚠️ ยังเช็คไม่ได้ ⓘ' ยังเห็นบนจอเสมอ (การ์ดนี้คือเจ้านั้นอยู่แล้ว)
                       · ชี้ดูข้อความเต็มได้ (title) · กด ⓘ กางเหตุเต็มจากระบบลอยใต้การ์ด ไม่แต่งเพิ่ม ไม่ตัดทิ้ง */
                    <div className="absolute left-5 right-5 bottom-[3px]">
                      <p className="text-[11.5px] leading-[16px] text-amber-700 truncate" title={`ยังเช็คเจ้านี้ไม่ได้${whyRaw(p.id) ? ` — ${whyRaw(p.id)}` : ''}`}>⚠️ ยังเช็คไม่ได้ <button type="button" onClick={() => setเปิดเหตุ((v) => (v === p.id ? null : p.id))} aria-expanded={เปิดเหตุ === p.id} aria-label="ดูเหตุที่ยังเช็คไม่ได้" className="text-amber-700 hover:underline">ⓘ</button></p>
                      {เปิดเหตุ === p.id && (
                        <div role="note" className="absolute left-0 right-0 top-full mt-[6px] z-20 rounded-[4px] border border-amber-200 bg-white p-2 text-[12px] leading-[18px] text-amber-800 shadow">
                          ยังเช็คเจ้านี้ไม่ได้{why(p.id) ? <> — {why(p.id)}</> : null}
                        </div>
                      )}
                    </div>
                  )}
                  {!hasNumber && ok && <p className="absolute left-5 right-5 bottom-[3px] text-[11.5px] leading-[16px] text-amber-700 truncate" title="เชื่อมแล้ว แต่ท่อยังไม่ส่งตัวเลขรวมของเจ้านี้มา">เชื่อมแล้ว แต่ท่อยังไม่ส่งตัวเลขรวมของเจ้านี้มา</p>}{/* 29 ธ.ค. ส้มอนุมัติ: โหมด ZORT ย่อเหลือป้ายเตือนสั้น (ยังเห็นบนจอเสมอ) เหตุเต็มอยู่ใน title · ปิดโหมด = ข้อความเต็มเดิม */}
                </div>
              )
              return (
                <Card key={p.id} className="flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className={`text-[15px] font-bold ${p.tone}`}>{p.emoji} {p.name}</span>
                    {/* ZORT มีปุ่ม "จัดการร้าน" ต่อแพลตฟอร์ม — ของเราไม่มีจอจัดการรายร้าน
                        ⇒ โชว์ตามผังแต่ล็อกไว้พร้อมเหตุผล ปุ่มที่กดแล้วไม่เกิดอะไรคือปุ่มหลอก */}
                    <span aria-disabled="true" title="ZORT มีจอจัดการรายร้าน — ของเรายังไม่มี (ยังไม่ได้ทำ ไม่ใช่ทำไม่ได้)"
                      className="text-[11.5px] px-2 py-0.5 rounded border border-gray-300 bg-gray-100 text-gray-500 shrink-0">
                      จัดการร้าน
                    </span>
                  </div>

                  {เหมือนZORT ? (
                    /* 📐 ผังการ์ด ZORT: ชื่อร้านตัวหนา + ป้ายจำนวนใต้ชื่อ (ซ้าย) · ตัวเลขชิดขวาแถวเดียวกัน (ภาพ /Marketplace/Dashboard 29 พ.ย. 2569) */
                    <div className="flex items-end justify-between gap-2 mt-2">
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold text-[#3e3e3e] truncate">{c?.store || '—' /* audit-c6 31 ธ.ค.: ท่อไม่ส่งชื่อร้าน — ไม่เอาชื่อแพลตฟอร์มมาแทน */}</span>
                        <span className="block text-[12.5px] text-gray-500" title="จำนวนลิสติ้งที่ลงขายจริง — ZORT นับสินค้าที่เชื่อมต่อไว้ ซึ่งไม่เปิดให้ดึง">จำนวนสินค้าที่ลงขาย</span>
                      </span>
                      <span className="text-[18px] font-semibold text-[#3e3e3e] leading-none shrink-0">{hasNumber ? fmtNum(listed) : '—'}</span>
                    </div>
                  ) : <>
                  <p className="text-[12.5px] text-gray-500">
                    {c?.store || <span className="text-gray-400">ท่อยังไม่ส่งชื่อร้านมา</span>}
                  </p>

                  <div className="flex items-end justify-between gap-2 mt-3 pt-3 border-t border-gray-100">
                    <span className="text-[12.5px] text-gray-600 leading-snug" title="จำนวนลิสติ้งที่ลงขายจริง — ZORT นับสินค้าที่เชื่อมต่อไว้ ซึ่งไม่เปิดให้ดึง">
                      {เหมือนZORT ? 'จำนวนสินค้าที่ลงขาย' : 'ลงขายอยู่ตอนนี้'}
                      <span className={`block text-[11.5px] text-gray-400 ${เหมือนZORT ? 'zort-note' : ''}`}>
                        นับเฉพาะที่เปิดขายจริง — ZORT นับ &ldquo;ที่เชื่อมต่อไว้&rdquo; จึงมากกว่า
                      </span>
                    </span>
                    <span className="text-[26px] font-bold text-gray-900 leading-none shrink-0">
                      {hasNumber ? fmtNum(listed) : '—'}
                    </span>
                  </div>
                  </>}
                  {ป้ายยก(p.id)}

                  {typeof c?.variants === 'number' && (
                    <p className="text-[11.5px] text-gray-500 mt-1.5">
                      คิดเป็น <b>{fmtNum(c.variants)}</b> ตัวเลือก (แพลตฟอร์มขายที่ระดับตัวเลือก)
                    </p>
                  )}

                  {/* ⚠️ ไม่มีเลข ต้องแยกให้ชัดว่า "ยังไม่ได้เชื่อม" กับ "เชื่อมแล้วแต่ท่อยังไม่ส่งเลข"
                      สองอย่างนี้คนละงานคนละคน — เขียนรวมกันว่า "ไม่มีข้อมูล" คนอ่านเลิกตามทั้งคู่ */}
                  {!hasNumber && (
                    <p className="text-[11.5px] mt-2 leading-relaxed">
                      {ok
                        ? <span className="text-amber-700">
                            เชื่อมแล้วและถามได้ แต่ <b>ท่อยังไม่ส่งตัวเลขรวมของเจ้านี้มา</b> —
                            ตอนนี้ดูรายตัวได้ที่คอลัมน์ Marketplace ในจอสินค้า
                          </span>
                        : <span className="text-gray-500">
                            <b className="text-amber-700">ยังเช็คเจ้านี้ไม่ได้</b>
                            {why(p.id) ? <> — {why(p.id)}</> : null}
                          </span>}
                    </p>
                  )}
                </Card>
              )
            })}
          </div>

          {/* 🔴 **เลิกเทียบกับเลขของ ZORT บนจอนี้ — 18 ก.ย. 2569**
              เดิมการ์ดนี้ชื่อ "ทำไมเลขไม่เท่าจอเดียวกันของ ZORT" แล้วอธิบายว่า
              "ZORT นับสินค้าที่เชื่อมต่อ · เรานับที่ลงขายจริง" ⇒ **นั่นเป็นคำอธิบายที่เราเดาเอง ยังพิสูจน์ไม่ได้**
              ไล่หาตัวนับของ ZORT วันนี้แล้วไม่มีให้วัด: `/Integration/Main` มีแต่รายชื่อช่องทาง+สัดส่วนกระจายสินค้า ·
              `/Integration/Detail` รายช่องทางมีแต่รายการงานซิงก์กับวันที่ · `/Product/list` ไม่มีตัวกรองตามช่องทาง
              ⇒ **เทียบกับเลขที่เราไม่รู้ขอบเขต = สร้างส่วนต่างที่ไม่มีใครอธิบายได้** (เพิ่งโดนมาแล้วกับใบโอน 194 ใบ
                 ที่คำอธิบายเดาไว้ว่า "API ไม่ส่ง" แล้วค้างเป็นปริศนา 15 วัน)
              ⇒ จอนี้จึงบอก **ที่มาของเลขตัวเอง** แทนการเทียบ · ถ้าวันหนึ่งวัดเลข "ที่เชื่อมต่อ" ของ ZORT ได้จริง ค่อยเอากลับมาเทียบ */}
          {/* 🧺 **ของที่ถูกถอดจากหน้าร้าน Shopee แต่คลังยังมีของ** — เงินจมที่มองไม่เห็นจากจอไหนเลย
              เขียนตามกติกาสามข้อของฝั่งท่อ: หน่วยกำกับทุกเลข · "ยังไม่รู้" แยกกอง · โชว์อายุข้อมูล */}
          {d_unlisted && (!เหมือนZORT || ดูของค้าง) && (
            /* 📐 โหมดเหมือน ZORT: จอเขาไม่มีกล่องนี้ ⇒ พับไว้ แต่ **เลขหลักยังอยู่บนบรรทัดสรุป** (เงินจมที่ต้องเห็น) */
            <ZortLookFold เปิดไว้={เหมือนZORT && ดูของค้าง} สรุป={<>Shopee · ถอดจากหน้าร้านแล้วแต่คลังยังมีของ{typeof d_unlisted.itemsWithStock === 'number' ? <> <b>{fmtNum(d_unlisted.itemsWithStock)}</b> สินค้า</> : null}</>}>
            <Card>
              <p className="text-[12.5px] font-semibold text-gray-700 mb-1">
                Shopee · ถอดจากหน้าร้านแล้ว แต่คลังเรายังมีของ
              </p>
              {/* 🔴 **ประตูต้องถามทีละกอง ไม่ใช่กองแรกกองเดียว** — ของเดิมคุมทั้งใบด้วย `itemsWithStock`
                  ⇒ วันที่ท่อส่งเลข "ตัวเลือก" มาแต่ไม่ส่งเลข "สินค้า" การ์ดจะซ่อนของที่มีอยู่จริงทั้งหมด
                  เป็นบั๊กคลาสเดียวกับที่เพิ่งแก้ให้จอลูกค้ารายคนคืนนี้ (`92e77be`) และรอดมาในโค้ดของตัวเอง
                  [[empty-state-must-ask-every-group-in-the-table]] */}
              {typeof d_unlisted.itemsWithStock === 'number' && (
                <>
                  <p className="text-[12.5px] text-gray-700 leading-relaxed">
                    <b className="text-[20px] text-amber-700">{fmtNum(d_unlisted.itemsWithStock)}</b>
                    {' '}<b>สินค้า</b> ที่ Shopee ถอดจากหน้าร้านแล้ว แต่<b>คลังเรายังมีของ</b>
                    {typeof d_unlisted.items === 'number' && <> · จากที่ถูกถอดทั้งหมด <b>{fmtNum(d_unlisted.items)}</b> สินค้า</>}
                  </p>
                  <p className="text-[12.5px] text-gray-500 mt-1 leading-relaxed">
                    ไม่มีของในคลัง <b>{fmtNum(d_unlisted.itemsNoStock)}</b> สินค้า ·
                    {' '}<b className="text-amber-700">ยังไม่รู้ว่ามีของไหม {fmtNum(d_unlisted.itemsUnknown)}</b> สินค้า
                    {' '}<span className="text-gray-400">(ส่วนใหญ่เพราะไม่ได้กรอกรหัสสินค้าไว้บน Shopee — “ยังไม่รู้” ไม่ใช่ “ไม่มี”)</span>
                  </p>
                </>
              )}

              {/* หน่วยที่สองต้องเขียนแยกให้ชัด ห้ามเอาไปปนกับเลขสินค้า · และมีประตูของตัวเอง */}
              {typeof d_unlisted.skus === 'number' && (
                    <p className="text-[12.5px] text-gray-500 mt-1 leading-relaxed">
                      นับเป็น<b>ตัวเลือก</b> (คนละหน่วยกับ “สินค้า” ข้างบน): ทั้งหมด {fmtNum(d_unlisted.skus)} ·
                      {' '}มีของ {fmtNum(d_unlisted.skusWithStock)} · ไม่มีของ {fmtNum(d_unlisted.skusNoStock)} ·
                      {' '}ยังไม่รู้ {fmtNum(d_unlisted.skusUnknown)}
                    </p>
              )}

              <p className="text-[11.5px] text-gray-400 mt-1.5 leading-relaxed">
                    เลข UNLIST ที่ Shopee ประกาศเอง {fmtNum(d_unlisted.declaredByShopee)} สินค้า
                    {d_unlisted.sawAll === false && <b className="text-amber-700"> · ⚠️ ดึงมาได้ไม่ครบ</b>}
                    {/* 🗓️ ค่าดิบเก็บไว้ใน title ให้ตรวจย้อนได้ — จอโชว์วันไทยเสมอ (ด่าน check-thai-date จับได้ตอน build) */}
                    {d_unlisted.stockDay && (
                      <> · ยอดคงเหลือ ณ วันที่ <span title={`ค่าที่ท่อส่งมา: ${d_unlisted.stockDay}`}>{thaiDate(d_unlisted.stockDay)}</span></>
                    )}
                    {d_unlisted.recipeAt && (
                      <> · สูตรสินค้าชุดเก็บเมื่อ <span title={`ค่าที่ท่อส่งมา: ${d_unlisted.recipeAt} (UTC)`}>
                        {thaiDate(d_unlisted.recipeDayTH || วันไทยจาก_UTC(d_unlisted.recipeAt))}</span></>
                    )}
                    {' '}— <b>ไม่ใช่เวลาที่เปิดจอนี้</b>
                  </p>
                  {/* ⏳ เตือนเมื่อข้อมูลเริ่มเก่า — คิดตอนเรนเดอร์ ⇒ **หายเองเมื่อข้อมูลสด**
                      (คำเตือนที่ผูกกับข้อมูลจริงไม่เน่า ต่างจากคำเตือนที่ฝังไว้ตายตัว) */}
                  {(() => {
                    const อายุสต็อก = อายุวัน(d_unlisted.stockDay)
                    /* ใช้วันไทยสำเร็จรูปจากท่อก่อนถ้ามี (ท่อรู้เขตเวลาของค่าตัวเอง จอไม่ควรต้องเดา)
                       ยังไม่มีก็แปลงเอง โดยบอกว่าค่าเดิมเป็น UTC */
                    const อายุสูตร = d_unlisted.recipeDayTH
                      ? อายุวัน(d_unlisted.recipeDayTH)
                      : อายุวัน(d_unlisted.recipeAt, true)
                    const เตือน: string[] = []
                    if (อายุสต็อก !== null && อายุสต็อก >= 1) เตือน.push(`ยอดคงเหลือเก่า ${อายุสต็อก} วัน`)
                    if (อายุสูตร !== null && อายุสูตร >= 14) เตือน.push(`สูตรสินค้าชุดเก็บมา ${อายุสูตร} วันแล้ว`)
                    if (!เตือน.length) return null
                    return (
                      <p className="text-[11.5px] text-amber-800 mt-1">
                        ⏳ <b>{เตือน.join(' · ')}</b> — ของอาจขายออกหรือรับเข้าไปแล้วหลังจากนั้น
                        {' '}⇒ ใช้เป็นรายการตั้งต้นให้ไปเช็คของจริง ไม่ใช่ยอดสด
                      </p>
                    )
                  })()}
                  {Array.isArray(d_unlisted.withStock) && d_unlisted.withStock.length > 0 && (
                    <details className="mt-2">
                      <summary className="text-[12.5px] text-blue-600 cursor-pointer">ดูรายชื่อสินค้าที่ยังมีของ</summary>
                      <ul className="mt-1 text-[12.5px] text-gray-600 list-disc pl-5 space-y-0.5">
                        {d_unlisted.withStock.slice(0, 12).map((x, i) => (
                          <li key={`${x.itemId ?? i}`}>{x.name ?? '—'}</li>
                        ))}
                      </ul>
                      {/* 🔴 **ห้ามใช้ความยาวของรายการเป็น "ทั้งหมด"** — รายการอาจถูกท่อตัดมา
                          ตัวเลขที่เชื่อได้คือ `itemsWithStock` ซึ่งท่อนับจากทั้งชุด
                          (คลาสเดียวกับที่เจอทั้งคืน: เลขจากลิสต์ที่ถูก cap ห้ามเอาไปใช้เป็นยอดรวม) */}
                      {(() => {
                        const แสดง = Math.min(12, d_unlisted.withStock!.length)
                        const ทั้งหมด = typeof d_unlisted.itemsWithStock === 'number' ? d_unlisted.itemsWithStock : null
                        const ส่งมา = d_unlisted.withStock!.length
                        if (ทั้งหมด === null) {
                          return ส่งมา > แสดง
                            ? <p className="text-[11.5px] text-gray-400 mt-1">แสดง {แสดง} จาก {fmtNum(ส่งมา)} ที่ท่อส่งมา (ยังไม่รู้ยอดทั้งชุด)</p>
                            : null
                        }
                        return (
                          <p className="text-[11.5px] text-gray-400 mt-1">
                            แสดง {แสดง} จากทั้งหมด {fmtNum(ทั้งหมด)} สินค้า
                            {ส่งมา < ทั้งหมด && (
                              <b className="text-amber-700"> · ท่อส่งรายชื่อมาแค่ {fmtNum(ส่งมา)} ⇒ รายชื่อนี้ยังไม่ครบ</b>
                            )}
                          </p>
                        )
                      })()}
                    </details>
                  )}
              {/* ข้อความ "ยังไม่รู้" ขึ้นเฉพาะตอน **ไม่มีสักกองเลย** ไม่ใช่ตอนกองใดกองหนึ่งหาย */}
              {typeof d_unlisted.itemsWithStock !== 'number' && typeof d_unlisted.skus !== 'number' && (
                <p className="text-[12.5px] text-gray-500">ท่อยังไม่ส่งตัวเลขกลุ่มนี้มา — <b>ยังไม่รู้</b> ไม่ใช่ว่าไม่มี</p>
              )}
              <p className="text-[11.5px] text-gray-400 mt-2">
                🚫 ตอนนี้มีเฉพาะ <b>Shopee</b> — Lazada/TikTok ยังไม่มีเส้นแบบนี้ ⇒ <b>ห้ามอ่านว่าเป็นภาพรวมทุกเจ้า</b>
              </p>
            </Card>
            </ZortLookFold>
          )}

          <ZortLookFold tone="gray" ซ่อนได้ สรุป="เลขบนจอนี้มาจากไหน">
          <Card>
            <p className="text-[12.5px] font-semibold text-gray-700 mb-2">เลขบนจอนี้มาจากไหน</p>
            <ul className="text-[12.5px] text-gray-600 space-y-1.5 leading-relaxed list-disc pl-4">
              <li>
                ถามจาก <b>API ของแต่ละแพลตฟอร์มโดยตรง</b> (ด้วยรหัสของร้านเราเอง) ⇒ คือ
                {' '}<b>สินค้าที่ลงขายอยู่จริง ณ เวลาที่เปิดจอ</b> ไม่ใช่ทะเบียนที่ผูกรหัสไว้
              </li>
              <li>
                ไม่ได้ผ่าน ZORT ⇒ วันที่ ZORT มีปัญหา เลขนี้ยังใช้ได้ (ไล่นับของจริง 4 ก.ย. 2569 — ครบทุกรหัส ไม่ตกหล่น)
              </li>
              <li className="text-gray-500">
                🚫 <b>จอนี้ไม่เทียบกับเลขในจอ ZORT โดยตั้งใจ</b> — ยังวัดไม่ได้ว่าเลขของเขานับอะไรบ้าง
                {' '}(ตรวจ 18 ก.ย. 2569: จอเชื่อมต่อของเขาไม่มีตัวนับสินค้า) ·
                {' '}เทียบกับเลขที่ไม่รู้ขอบเขตจะได้ส่วนต่างที่อธิบายไม่ได้
              </li>
            </ul>
          </Card>

          <p className="text-[11.5px] text-gray-400 leading-relaxed">
            จอนี้อ่านค่าจากท่อล้วน ๆ ไม่มีตัวเลขไหนเขียนตายตัวไว้ในหน้าจอ —
            วันที่แพลตฟอร์มตอบไม่ได้ การ์ดจะขึ้นขีดพร้อมเหตุผล ไม่ใช่เลขเก่าค้างจอ
          </p>
          </ZortLookFold>
        </>
      )}
    </div>
  )
}
