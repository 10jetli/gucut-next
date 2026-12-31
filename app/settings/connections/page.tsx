'use client'
// ตั้งค่า → การเชื่อมต่อ — **ลอกจาก `zort-ui/20-ตั้งค่า-การเชื่อมต่อ-หน้าสำคัญสุด.jpg`**
// ผัง ZORT: หัวจอ "การเชื่อมต่อ" + "จำนวน N รายการ | ตั้งค่าการกระจายสินค้า | API Reference"
//   · ปุ่ม "เพิ่มการเชื่อมต่อ" มุมขวาบน
//   · ตารางแบ่งเป็นกลุ่ม แต่ละกลุ่มมีแถวหัวสีเทา: Marketplace · Website · Social · Accounting
//     (สองกลุ่มแรกมีคอลัมน์ "การกระจายสินค้า" เป็น %) แล้วต่อด้วยตาราง API (Store name · API Key)
//
// 🔴 **ทุกบรรทัดในจอนี้ต้องมาจากการวัดจริง ห้ามเขียนตายตัวสักบรรทัด**
//    สถานะการเชื่อมต่อเปลี่ยนได้ทุกวันโดยไม่มีใครมาแก้จอ — จอที่เขียนตายตัวจะกลายเป็นตัวโกหก
//    (บทเรียนเดียวกับหน้าสถานะระบบฝั่งหน้าร้าน 19 ส.ค. 2569 ที่ขึ้นเขียวทั้งที่ของจริงล่ม)
//    ⇒ ข้อมูลมาจาก `GET /api/core?connections=1` ซึ่งยิงของจริงทุกเจ้าแล้วตอบกลับมา
//
// 🔴 **สี่สถานะ ต้องแยกให้ขาด — นี่คือหัวใจของจอนี้**
//    ✅ เชื่อมแล้ว        (connected: true)   ยิงแล้วผ่านจริง
//    ⬜ ยังไม่ได้เชื่อม    (connected: false)  ยิงแล้วไม่ผ่าน/ยังไม่ได้ขอสิทธิ์
//    ❓ ยังไม่มีตัวตรวจ    (connected: null)   **เราไม่รู้ ไม่ใช่ไม่ได้เชื่อม**
//    🚫 เลิกใช้แล้ว       (retired: true)     เช่น Shopify ที่ปิดถาวรไปแล้ว
//    ⚠️ ยุบ null รวมกับ false เมื่อไหร่ = จอบอกว่า "ไม่ได้เชื่อม" ทั้งที่ความจริงคือ "ยังไม่ได้ตรวจ"
//       และไม่มีอะไรมาบังคับให้เห็นว่าตัวตรวจไหนยังขาด
import ZortPopupLink from '@/components/zort/ZortPopupLink'
import { HEAD_BTN } from '@/components/zort/headBtn'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { SKIP } from '@/components/ui/ErrorBox'
import { PageHead, BtnGhost, TableWrap, TH, TD, EmptyState } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { อ่านสถานะดันสต็อก, type ผลดันสต็อก } from '@/lib/stock-push-state'
import { parseUtc, thaiDayTime } from '@/components/zort/DataFreshness'

interface Conn {
  name: string
  /** true = ยิงผ่าน · false = ยิงไม่ผ่าน/ยังไม่มีสิทธิ์ · null = ยังไม่มีตัวตรวจ */
  connected: boolean | null
  detail?: string
  lastChecked?: string
  /** เลิกใช้ถาวรแล้ว — คนละความหมายกับ "ยังไม่ได้เชื่อม" */
  retired?: boolean
  /** % การกระจายสินค้า ถ้ามี (ZORT โชว์คอลัมน์นี้ในกลุ่ม Marketplace/Website) */
  spread?: number | null
  /** เวลาที่ใช้ยิงตรวจ — **ช้าไม่ใช่พัง เป็นคนละสถานะ** */
  ms?: number
  /** true = ตรวจไม่ทันในงบเวลา ปลายทางช้า — **ไม่ได้แปลว่าไม่ได้เชื่อม** */
  timedOut?: boolean
  /* ── วันหมดอายุ token (UTC) — ขอไว้ 4 ก.ย. 2569 · **ท่อส่งมาแล้ว** (ยิงเช็ค 17 ก.ย. 2569: ทุกแถวมาร์เก็ตเพลสมีช่องนี้)
     ⚠️ อย่าสับกับ `tokenRefresh.result[*].hoursLeft` — นั่นคือภาพของ **รอบต่ออายุเมื่อคืน** แต่ชั่วโมงคิดเทียบ "ตอนนี้"
        ⇒ Shopee ขึ้น expired:true · hoursLeft -13 ทั้งที่ token ปัจจุบันยังเหลือ 3 ชม. · ใช้ช่องรายแถวข้างล่างเท่านั้น ──
     ทำไมต้องมี: token ของ Lazada อายุ 7 วัน · ต่ออายุอัตโนมัติมีแล้ว (วิ่งตี 3 ครึ่ง)
     แต่ **วันที่มันหลุดจริง อาการจะเหมือน "API พัง" ทุกประการ** ⇒ คนจะไล่หาผิดที่
     ⚠️ ตอนนี้เลขวันมาในข้อความ `detail` ("token เหลือ 6 วัน") ซึ่งจอ **ไม่แกะ**
        แกะตัวเลขจากประโยค = พังเงียบทันทีที่ฝั่งท่อแก้คำ ⇒ รอฟิลด์จริงดีกว่า
     จอเตรียมช่องไว้แล้ว พอท่อส่งมาก็ขึ้นเอง ไม่ต้องแก้จอ */
  tokenExpiresAtUtc?: string | null
  /** ชื่อการเชื่อมต่อตามที่ตั้งใน ZORT (ท่อคัดจากจอ ZORT · CEO 10:28) — โหมด ZORT ใช้ชื่อนี้ ไม่มีคีย์ใช้ name */
  zortName?: string | null
  /** คำตอบตรง ๆ จากท่อว่าหมดอายุหรือยัง — **null = ไม่รู้ ไม่ใช่ยังไม่หมด**
   *  ⚠️ ห้ามคำนวณจากชั่วโมงที่ปัดแล้ว (tokenHoursLeft) เด็ดขาด */
  tokenExpired?: boolean | null
}
interface Resp {
  skip?: string
  checkedAt?: string
  /** ตัวนับจากเซิร์ฟเวอร์ — **ใช้ของเขา ไม่นับเอง** จะได้ไม่มีวันขัดกันเองบนจอเดียว */
  connected?: number
  notConnected?: number
  unchecked?: number
  /** จำนวนช่องที่ตรวจไม่ทัน (คนละกองกับ unchecked) */
  timedOut?: number
  /** งบเวลาที่ท่อใช้ตัดจบ — โชว์ไว้ให้รู้ว่าเลขนี้วัดจากอะไร */
  budgetMs?: number
  /** ชีพจรของตัวต่ออายุ token (วิ่งวันละครั้ง 03:30 น. เวลาไทย) — `atUtc` เป็น UTC */
  /* 🆕 `resultError` — ท่อเติม 28 ก.ย. 2569 (ใบ t_mul8dqjv ข้อ ④)
     🔴 เดิมถ้าอ่านค่าที่ตัวต่ออายุจดไว้ไม่ได้ ท่อคืน `result: null` เงียบ ๆ
        ⇒ การ์ดหน้าตาเหมือน **"ตัวต่ออายุยังไม่เคยรัน"** ทั้งที่มันรันแล้วและจดไว้แล้ว
        ⇒ คนไล่ปัญหาจะไปหาสาเหตุที่ตัวต่ออายุ ทั้งที่ของเสียคือ **ค่าในแถว**
     ⚠️ จอ **ไม่อ่าน `result`** โดยตั้งใจ (ก้อนนั้นเป็นภาพของรอบเมื่อคืน ไม่ใช่สถานะสด)
        แต่ต้องอ่าน `resultError` เพราะมันบอกว่า "ของที่จดไว้พัง" ซึ่งไม่มีทางรู้จากที่อื่น */
  tokenRefresh?: { atUtc?: string | null; note?: string; resultError?: string | null }
  retired?: number
  note?: string
  groups?: Record<string, Conn[]>
}

// ชื่อกลุ่มตาม ZORT — เขาใช้ภาษาอังกฤษในแถวหัวกลุ่มจริง ๆ จึงใช้ตาม
// ⚠️ **กลุ่มที่ไม่มีในรายการนี้ต้องยังถูกวาด** (เช่น warehouse ที่ ZORT ไม่มี แต่เรามี ZORT 2 ร้าน)
//    รายการตายตัวที่ "กรองทิ้งของที่ไม่รู้จัก" คือวิธีทำข้อมูลหายแบบเงียบที่สุด —
//    เพิ่มกลุ่มใหม่ฝั่งเซิร์ฟเวอร์แล้วจอไม่ขึ้น และไม่มีอะไรฟ้องสักอย่าง
const GROUPS: { key: string; label: string; spread?: boolean }[] = [
  { key: 'marketplace', label: 'Marketplace', spread: true },
  { key: 'website', label: 'Website', spread: true },
  { key: 'social', label: 'Social' },
  { key: 'accounting', label: 'Accounting' },
  { key: 'warehouse', label: 'Warehouse (คลังต้นทาง)' },
]
/** ช้ากว่านี้ถือว่า "ช้า" — เกณฑ์เดียวกับหน้าสถานะระบบฝั่งหน้าร้าน */
const SLOW_MS = 2500
/** 📏 โหมด ZORT: ความกว้างคอลัมน์รายกลุ่ม [ชื่อ, การกระจาย, ⋮] ตาม DOM ZORT /Integration/Main 1 ธ.ค. (กลุ่มไม่มีการกระจาย = 0) */
const กว้างกลุ่มZ: Record<string, [number, number, number]> = {
  marketplace: [524, 479, 162], website: [411, 564, 191], social: [961, 0, 204], accounting: [813, 0, 352], warehouse: [813, 0, 352],
}

/** วันหมดอายุ token — เตือนแรงขึ้นเมื่อใกล้หมด
 *  ⚠️ **หมดอายุแล้ว ≠ พัง** — ตัวต่ออายุอัตโนมัติวิ่งตี 3 ครึ่งทุกวัน
 *     แต่ถ้ามันตายเงียบ token จะหลุดจริง และอาการจะเหมือน "API พัง" ทุกประการ
 *     ⇒ โชว์วันที่ไว้เสมอ ไม่ต้องรอให้ใกล้หมดถึงค่อยขึ้น */
function TokenExpiry({ at, expired }: { at?: string | null; expired?: boolean | null }) {
  const d = parseUtc(at)
  if (!d) return null
  /* 🔴 **ห้ามปัดเศษก่อนตัดสินว่าหมดอายุหรือยัง** (แก้ 5 ก.ย. 2569)
     ของเดิม: hours = Math.round(...) แล้วเช็ค hours <= 0
     ⇒ เหลือจริง 17 นาที ปัดได้ 0 ⇒ จอเขียนว่า **หมดอายุแล้ว** ทั้งที่ยังไม่หมด
     แล้วประโยคเดียวกันยังบอกเวลาหมดเป็นอนาคตอีก 17 นาทีข้างหน้าต่อท้าย
     ⇒ **ประโยคเดียวขัดกันเอง** ฝั่งท่อเปิดจอตรวจตอนตี 1:26 น. แล้วเจอ
     **0 ที่มาจากการปัด กับ 0 ที่เป็นค่าจริง หน้าตาเหมือนกันเป๊ะ**
     ⇒ ตัดสินจากมิลลิวินาทีจริง · ปัดเศษเฉพาะตอนเอาไปแสดงเท่านั้น */
  const msLeft = d.getTime() - Date.now()
  // ท่อส่งคำตอบตรง ๆ มาก็ใช้ของท่อ (ไม่รู้ = null ⇒ ถอยไปคิดจากเวลาจริง)
  const gone = typeof expired === 'boolean' ? expired : msLeft <= 0
  const mins = Math.max(0, Math.round(msLeft / 60000))
  const hours = msLeft / 3600e3
  const soon = hours <= 48

  /** เหลือน้อยกว่าชั่วโมง ต้องบอกเป็นนาที — "เหลือ 0 ชม." อ่านแล้วเหมือนหมดแล้ว */
  const left = mins < 60
    ? `เหลือ ${mins.toLocaleString('th-TH')} นาที`
    : hours < 48
      ? `เหลือ ${Math.floor(hours).toLocaleString('th-TH')} ชม.`
      : `เหลือ ${Math.round(hours / 24).toLocaleString('th-TH')} วัน`

  return (
    <span
      className={`block text-[11.5px] mt-0.5 ${gone ? 'text-red-700 font-medium' : soon ? 'text-amber-700' : 'text-gray-400'}`}
      title={'ต่ออายุอัตโนมัติวิ่งทุกวันตี 3 ครึ่ง — เลขนี้บอกว่าถ้าตัวต่ออายุหยุดทำงาน จะเหลือเวลาอีกเท่าไหร่'}
    >
      🔑 token {gone ? <b>หมดอายุแล้ว</b> : left}
      {' '}· ถึง {thaiDayTime(d)} (เวลาไทย)
    </span>
  )
}

function StatusPill({ c }: { c: Conn }) {
  /* 🔴 **ตรวจไม่ทัน ≠ ยังไม่มีตัวตรวจ** (เพิ่ม 5 ก.ย. 2569)
     timedOut = มีตัวตรวจแล้ว แต่ปลายทางช้าจนตัดจบก่อน ⇒ **เป็นปัญหาที่ต้องดู**
     ยังไม่มีตัวตรวจ = งานฝั่งเราที่ยังไม่ได้ทำ ⇒ เป็นรายการงาน คนละเรื่องกัน
     ทั้งคู่ส่ง connected: null มาเหมือนกัน ⇒ **ห้ามจอเดาเอาจาก null เฉย ๆ**
     ต้องอ่านธง timedOut ที่ท่อส่งมาแยกต่างหาก */
  if (c.timedOut) {
    return <span className="text-[11.5px] font-semibold text-orange-800 bg-orange-100 rounded px-2 py-0.5">ตรวจไม่ทัน</span>
  }
  if (c.retired) {
    return <span className="text-[11.5px] font-semibold text-gray-600 bg-gray-100 rounded px-2 py-0.5">เลิกใช้แล้ว</span>
  }
  if (c.connected === true) {
    return <span className="text-[11.5px] font-semibold text-emerald-800 bg-emerald-100 rounded px-2 py-0.5">เชื่อมแล้ว</span>
  }
  /* 🔴 22 ต.ค. 2569 Lazada: เคยเชื่อมแล้ว token ตาย 16 วัน ⇒ ท่อส่ง connected:false + tokenExpired:true
     "ยังไม่ได้เชื่อม" สีเทาอ่านเหมือนงานที่ยังไม่เริ่ม ทั้งที่คือของที่หลุด ⇒ ต้องแดง ต้องบอกว่าหลุด */
  if (c.connected === false && c.tokenExpired === true) {
    return <span className="text-[11.5px] font-semibold text-red-800 bg-red-100 rounded px-2 py-0.5">หลุด · token หมดอายุ</span>
  }
  if (c.connected === false) {
    return <span className="text-[11.5px] font-semibold text-gray-700 bg-gray-100 rounded px-2 py-0.5">ยังไม่ได้เชื่อม</span>
  }
  // ⚠️ สีเหลือง ไม่ใช่สีเทา — "ไม่รู้" ต้องสะดุดตากว่า "รู้ว่าไม่ได้เชื่อม"
  //    เพราะมันคือรายการงานที่เหลือ ไม่ใช่สถานะที่จบแล้ว
  return <span className="text-[11.5px] font-semibold text-amber-800 bg-amber-100 rounded px-2 py-0.5">ยังไม่มีตัวตรวจ</span>
}

export default function ConnectionsRegistryPage() {
  const [data, setData] = useState<Resp | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      /* 🔬 **ส่งต่อ ?budget= จาก URL ไปให้ท่อ — ไว้เปิดดูสถานะ "ตรวจไม่ทัน" ได้ตามต้องการ**
         (ฝั่งท่อขอ 5 ก.ย. 2569 และเหตุผลเดียวกับที่เขาเปิดพารามิเตอร์นี้ในท่อ)
         **ทางเดินที่ไม่มีวิธีเรียกดู ก็ตรวจไม่ได้** — ป้ายส้มจะโผล่เฉพาะตอนปลายทางช้าจริง
         ซึ่งอาจไม่เกิดเลยเป็นเดือน ⇒ ไม่มีใครรู้ว่ามันหน้าตายังไงจนถึงวันที่ของพังจริง
         เปิด /settings/connections?budget=50 แล้วจะเห็นป้ายส้มทันที
         ⚠️ ไม่ใส่ = ท่อใช้งบตั้งต้น (18 วิ) เหมือนเดิม · จอไม่ได้ตั้งค่าอะไรเองเลย */
      const budget = new URLSearchParams(window.location.search).get('budget')
      const qs = budget && /^\d{2,5}$/.test(budget) ? `&budget=${budget}` : ''
      const res = await fetch(`/api/web/core?connections=1${qs}`)
      const j = await res.json().catch(() => null) /* 30 ธ.ค. c2: 500 ตัวว่าง = บอกรหัสเป็นภาษาคน ไม่ใช่ "Unexpected end of JSON input" */
      if (!res.ok || !j || j?.error) throw new Error(j?.error ?? `เซิร์ฟเวอร์ตอบ ${res.status}${j ? '' : ' โดยไม่มีรายละเอียด'} — กด "ตรวจอีกครั้ง"`)
      setData(j)
    } catch (e) {
      setData(null)
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [])

  // ⚠️ กดเองเท่านั้น ห้ามตั้งให้ยิงซ้ำเอง — จอนี้ยิงของจริงไปหาทุกเจ้า (กติกาเจ้าของร้าน)
  useEffect(() => { load() }, [load])

  /* 📦 ผลกระทบจริงของ token หมด = **สต็อกบนแพลตฟอร์มหยุดอัปเดต** (ท่อขอ 16 ต.ค. 2569 — Lazada หยุดดันตั้งแต่ 5 ต.ค. 21:30 ไม่มีใครรู้ 10 วัน)
     อ่าน `?pushstate=1` (อ่านอย่างเดียว · ไม่ยิงแพลตฟอร์ม) · เกณฑ์ "ค้างนาน" ใช้ `ค้างนานเกณฑ์ชั่วโมง` ของท่อ ไม่ตั้งเลขเอง */
  /* ใช้ตัวตัดสินเดียวกับแถบแดงหน้าแรก (lib/stock-push-state.ts) — สองจอจะไม่ตัดสินคนละแบบ */
  const [push, setPush] = useState<ผลดันสต็อก | null>(null)
  /** ⓘ บนแถวหัวจอ (CEO 02:37 · 07:27): รายละเอียดของเรา (token · ดันสต็อก · สถานะ · ปุ่มตรวจ) — ปุ่มนับคำเตือนสด สีเตือน */
  const [ดู, setดู] = useState(false)
  const แสดงเต็ม = !เหมือนZORT || ดู
  useEffect(() => {
    let ยัง = true
    fetch('/api/web/core?pushstate=1').then((r) => r.json())
      .then((j) => { if (ยัง) setPush(อ่านสถานะดันสต็อก(j)) })
      .catch(() => { if (ยัง) setPush(อ่านสถานะดันสต็อก(null)) })
    return () => { ยัง = false }
  }, [])
  /** ชื่อแถวบนจอ → คีย์ช่องทางของท่อ (เฉพาะสามเจ้าที่มีตัวดันสต็อก) */
  const คีย์ช่องทาง = (name: string) => /lazada/i.test(name) ? 'lazada' : /shopee/i.test(name) ? 'shopee' : /tiktok/i.test(name) ? 'tiktok' : null

  const groups = data?.groups ?? {}
  const all = Object.values(groups).flat()
  // กลุ่มที่เซิร์ฟเวอร์ส่งมาแต่ไม่มีในรายการข้างบน — ต้องวาดต่อท้าย ห้ามทิ้ง
  const extraGroups = Object.keys(groups).filter((k) => !GROUPS.some((g) => g.key === k))
  /* 🔴 กลุ่มแปลกหน้าต้อง **โผล่** และต้อง **บอกด้วยว่าเป็นชื่อดิบจากท่อ**
     ยิงทดสอบจริง 17 ก.ย. 2569 (ท่อปลอมส่ง `fulfillment` + `crm-plus`):
     แถวโผล่ครบและถูกนับในหัวจอถูกต้อง ✅ — แต่หัวกลุ่มขึ้นเป็น `crm-plus` ดิบ ๆ
     ⇒ คนอ่านเห็นคำอังกฤษขีดกลางแล้วนึกว่าแถวเสีย ทั้งที่เป็นของจริงที่เพิ่งเชื่อมเข้ามา
     (กล่อง "เพิ่มการเชื่อมต่อ" ของ ZORT มี 7 ประเภท จอนี้ตั้งชื่อไทยไว้แค่ 5
      ⇒ อีก 2 ประเภทจะเข้ามาทางนี้เสมอ — ตั้งชื่อไทยเดาเองไม่ได้ ต้องเห็นของจริงก่อน) */
  const shown = [...GROUPS, ...extraGroups.map((k) => ({ key: k, label: k, spread: false, ดิบ: true }))]
  // ⚠️ ทางถอยกลับต้อง **ไม่นับช่องที่ตรวจไม่ทัน** รวมมาด้วย — สองกองนี้ได้ null เหมือนกัน
  //    ถ้านับรวม จอจะบอกว่า "ยังไม่มีตัวตรวจ" ทั้งที่ตัวตรวจมีอยู่ แค่ปลายทางช้า
  // 🔴 ของที่หลุดเพราะ token หมดอายุ — ท่อนับรวมไว้ใน notConnected ⇒ บอกแยกให้เห็นว่าในกองนั้นมีของที่เคยเชื่อมแล้วหลุด
  const หลุด = all.filter((c) => c.connected === false && c.tokenExpired === true).map((c) => c.name)
  const unknown = typeof data?.unchecked === 'number'
    ? data.unchecked
    : all.filter((c) => c.connected === null && !c.retired && !c.timedOut).length

  /** แถวที่มีเรื่องต้องดู — นับบนปุ่ม ⓘ (ไม่เชื่อม/ไม่รู้/ตรวจไม่ทัน · token ≤48 ชม.หรือหมด · ดันสต็อกหยุด) */
  const เตือนแถว = (c: Conn) => {
    if (c.retired) return false
    if (c.timedOut || c.connected !== true) return true
    const d = parseUtc(c.tokenExpiresAtUtc)
    if (c.tokenExpired === true || (d && d.getTime() - Date.now() <= 48 * 3600e3)) return true
    const ch = คีย์ช่องทาง(c.name)
    return !!(ch && push?.ราย.find((x) => x.ช่องทาง === ch)?.หยุด === true)
  }
  const จำนวนเตือน = all.filter(เตือนแถว).length

  return (
    /* 📏 โหมด ZORT: ขอบขวาตาราง/ปุ่ม 1400 ที่จอ 1440 (ภาพ ZORT 19 ธ.ค. 12:3x) ⇒ ขวา 39 แทน 24 · คอลัมน์ตาม กว้างกลุ่มZ พอดี 1165 */
    <div className={`p-4 md:p-6 ${เหมือนZORT ? "md:pr-[39px]" : ""}`}>
      {/* ภาพ im_z690: หัวจอลง 1 · บรรทัดจำนวนขึ้น 1 · ตารางลง 1 · contents = เฉพาะจอนี้ ไม่แตะ PageHead กลาง */}
      <div className={เหมือนZORT ? 'contents [&>div]:mb-[17px] [&_h1]:relative [&_h1]:top-px [&_h1+div]:relative [&_h1+div]:-top-px' : 'contents'}>
      <PageHead
        title="การเชื่อมต่อ"
        summary={
          data
            ? (
              <>
                จำนวน {all.length} รายการ
                {' | '}
                <Link href="/core/soon/spread-setting" className={`${เหมือนZORT ? "text-[#337ab7]" : "text-blue-600"} hover:underline`}>ตั้งค่าการกระจายสินค้า</Link>
                {' | '}
                {/* t5 21 ธ.ค.: ZORT im_z690 หัวจอ = "จำนวน N รายการ | ตั้งค่าการกระจายสินค้า | API Reference" ⇒ โหมด ZORT ลิงก์ที่ 3 ไปจอ API Reference (มีแล้ว /settings/connections/api)
                    ตรวจสุขภาพการเชื่อมต่อ ยังเข้าได้จากเมนู + ลิงก์ในมุมมองเต็ม (กด ⓘ / ⋮) */}
                {เหมือนZORT
                  ? <Link href="/settings/connections/api" className="text-[#337ab7] hover:underline">API Reference</Link>
                  : <Link href="/settings/connections/health" className="text-blue-600 hover:underline">ตรวจสุขภาพการเชื่อมต่อ</Link>}
              </>
            )
            : 'กำลังตรวจ…'
        }
        actions={
          <>
            {เหมือนZORT && data && (
              <button type="button" onClick={() => setดู((v) => !v)} aria-expanded={ดู} data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37"
                className={`mr-2 text-[12.5px] hover:underline ${จำนวนเตือน > 0 ? 'text-amber-800 font-semibold' : 'text-gray-500'}`}>
                {จำนวนเตือน > 0 ? `⚠️ ⓘ ต้องดู ${จำนวนเตือน} รายการ` : 'ⓘ สถานะการเชื่อมต่อ'}
              </button>
            )}
            {(แสดงเต็ม || !data) && <BtnGhost onClick={load} disabled={loading}>{loading ? 'กำลังตรวจ…' : 'ตรวจอีกครั้ง'}</BtnGhost>}
            {เหมือนZORT && แสดงเต็ม && <Link href="/settings/connections/health" className="mr-2 text-[13px] text-[#337ab7] hover:underline">ตรวจสุขภาพการเชื่อมต่อ</Link>}
            <ZortPopupLink คีย์="connection" href="/core/soon/connection-add">เพิ่มการเชื่อมต่อ</ZortPopupLink>
          </>
        }
      />
      </div>

      {error && <ErrorBox title="ตรวจการเชื่อมต่อไม่ได้">{error}</ErrorBox>}
      {loading && !data && (
        <>
          <LoadingState />
          {/* 🔴 วัดจริง 6 ก.ย. 2569: เปิดครั้งแรกของวัน **14.75 วินาที** · ครั้งถัด ๆ ไป 0.8–1.7 วิ
              (ยิงซ้ำ 3 รอบติดกันได้ 1.70 / 1.01 / 0.81) ⇒ ตัวเลขแรกคือ **ตอนเย็น ไม่ใช่ค่าปกติ**
              ⚠️ ถ้าวัดรอบเดียวแล้วรายงาน จะได้ข้อสรุปผิดทั้งสองทาง —
                 วัดรอบแรกอย่างเดียว = "จอนี้ช้า 15 วิ" · วัดรอบหลังอย่างเดียว = "เร็ว 1 วิ"
              ⇒ จอต้องบอกคนใช้ว่ารอนานได้ ไม่งั้นเขาจะคิดว่าจอค้างแล้วกดรีเฟรชซ้ำ
                 (ซึ่งยิ่งช้าเพราะเริ่มยิงใหม่ทั้งชุด) */}
          <p className="text-[12.5px] text-gray-500 text-center mt-2 leading-relaxed">
            กำลัง<b>ยิงของจริง</b>ไปหาทุกเจ้า (ZORT · Shopee · Lazada · TikTok · LINE ฯลฯ) —
            <b> เปิดครั้งแรกของวันใช้เวลาได้ถึง ~15 วินาที</b> ครั้งถัดไปไม่กี่วินาที
            <br />
            <span className="text-gray-400">ยังไม่ค้าง — อย่าเพิ่งกดรีเฟรช การกดใหม่จะเริ่มยิงทั้งชุดอีกรอบ</span>
          </p>
        </>
      )}
      {/* ⚠️ สถานะที่สาม (ท่อตอบ 200 + ช่อง `skip`) ต้องเป็น **เหลือง** และคุมสไตล์จาก ErrorBox ที่เดียว
          เดิมเป็นกล่องขาว/เทา ⇒ อ่านเหมือนข้อความประกอบ ไม่ใช่สถานะของจอ (แก้ยกชุด 16 ก.ย. 2569) */}
      {data?.skip && <ErrorBox>{SKIP + data.skip}</ErrorBox>}

      {/* 🔴 **จอนี้กับจอ "การเชื่อมต่อ" ของ ZORT ชื่อเดียวกัน หัวจอเหมือนกัน แต่ตอบคนละคำถาม**
          เทียบจอจริงทีละแถว 17 ก.ย. 2569 (ใบ t_mu2u9mym · อ่านอย่างเดียว):
          · ZORT ตอบว่า **มีทะเบียนการเชื่อมต่ออะไรตั้งไว้ในบัญชี ZORT บ้าง** (รวมกุญแจ API ซึ่งจอนี้ไม่แสดง)
          · จอนี้ตอบว่า **ยิงของจริงแล้วเจ้าไหนตอบ** (รวมหน้าร้านของเราเองและบัญชี ZORT ซึ่ง ZORT ไม่ได้นับ)
          ⚠️ วันที่เทียบ **เลขบนหัวจอสองฝั่งบังเอิญเท่ากันพอดี** ทั้งที่เป็นคนละชุด
             ⇒ ตรงกับกฎใน CLAUDE.md ข้อ 4: ตัวเลขสองแหล่งวางคู่กันโดยไม่บอกว่าต่างกันตรงไหน
                คนอ่านจะเชื่อว่าเป็นชุดเดียวกันเสมอ — และที่นี่มันเท่ากันพอดีจนไม่มีอะไรสะดุดตาเลย */}
      {data && !data.skip && แสดงเต็ม && (
        <ZortLookFold tone="amber" สรุป="⚠️ จำนวนบนจอนี้นับคนละแบบกับจอการเชื่อมต่อของ ZORT">
        <p className="text-[12.5px] mb-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-3 py-2 leading-relaxed">
          ℹ️ <b>เลขบนหัวจอนี้ไม่ใช่เลขเดียวกับ “จำนวน N รายการ” ในจอการเชื่อมต่อของ ZORT</b> — คนละชุดกัน
          <br />· จอนี้นับเจ้าที่ระบบเรา<b>ยิงตรวจได้จริง</b> รวมหน้าร้านของเราเองและบัญชี ZORT ซึ่ง ZORT ไม่ได้นับ
          <br />· ZORT นับ<b>ทะเบียนการเชื่อมต่อในบัญชี ZORT</b> รวม<b>กุญแจ API</b> ซึ่งจอนี้ไม่แสดง
          {/* 🔬 ยืนยันด้วยตา 18 ก.ย. 2569 (อ่านอย่างเดียว · `/Integration/Main`): จอเขาขึ้น "จำนวน 10 รายการ"
              แยกได้เป็น มาร์เก็ตเพลส 3 (TIKTOK · Shopee-gucut · Lazada-gucut) · เว็บไซต์ 1 (Shopify)
              · โซเชียล 2 (เพจเฟซบุ๊ก · LINE @gucut1) · บัญชี 1 (PEAK) · **กุญแจ ZORT API 3 ใบ**
              ⇒ 3+1+2+1+3 = 10 พอดี ⇒ คำอธิบายข้างบน **ยังจริง** และตัวเลขที่ต่างกันคือกุญแจ API สามใบนั้นเอง */}
          <br />· <span className="text-amber-800">ตรวจซ้ำ 18 ก.ย. 2569: ของเขา 10 = มาร์เก็ตเพลส 3 · เว็บไซต์ 1 · โซเชียล 2 · บัญชี 1 · <b>กุญแจ API 3</b></span>
          <br />⇒ เจ้าที่ ZORT ขึ้นว่าเชื่อมอยู่ อาจขึ้นที่นี่ว่า<b>ยังไม่ได้เชื่อม</b>ได้ ถ้าเรายังยิงตรวจไม่ผ่าน —
          <b> สองอย่างนี้ไม่ขัดกัน</b> แต่ต้องอ่านให้ถูกว่าอันไหนตอบอะไร
        </p>
        </ZortLookFold>
      )}

      {data && !data.skip && (
        <>
          {/* 🔴 บรรทัดนี้คือสิ่งที่ทำให้จอนี้มีค่ากว่า "ยังไม่มีจอ" — มันคือรายการงานที่เหลือ */}
          {แสดงเต็ม && <ZortLookFold
            เปิดไว้={หลุด.length > 0 || (data.timedOut ?? 0) > 0 || !!data.tokenRefresh?.resultError}
            tone={หลุด.length > 0 || data.tokenRefresh?.resultError ? 'amber' : 'gray'}
            สรุป={หลุด.length > 0 ? '⚠️ มีการเชื่อมต่อหลุดเพราะ token หมดอายุ' : data.tokenRefresh?.resultError ? '⚠️ ต่ออายุ token ไม่สำเร็จ — ดูรายละเอียดข้างใน' : 'ⓘ ผลการตรวจการเชื่อมต่อรอบล่าสุด'}>
          <div className="text-[12.5px] text-gray-700 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
            ทุกบรรทัดในจอนี้<b>มาจากการยิงของจริง</b> ไม่มีบรรทัดไหนเขียนตายตัว
            {data.checkedAt && <> · ตรวจเมื่อ {new Date(data.checkedAt).toLocaleString('th-TH')}</>}
            <br />
            ✅ เชื่อมแล้ว <b>{data.connected ?? 0}</b> · ⬜ ยังไม่ได้เชื่อม <b>{data.notConnected ?? 0}</b>
            {หลุด.length > 0 && <b className="text-red-700"> (ในนั้นหลุดเพราะ token หมดอายุ {หลุด.length}: {หลุด.join(' · ')})</b>}
            {' '}· ❓ ยังไม่มีตัวตรวจ <b>{data.unchecked ?? 0}</b> · 🚫 เลิกใช้แล้ว <b>{data.retired ?? 0}</b>
            {/* ⚠️ นับแยกจาก "ยังไม่มีตัวตรวจ" เสมอ — ทั้งคู่ได้ connected: null เหมือนกัน
                แต่ตัวหนึ่งคืองานที่เรายังไม่ได้ทำ อีกตัวคือปลายทางช้าจนตรวจไม่ทัน
                🔴 **โชว์แม้เป็น 0** — กติกาเดียวกับถัง "ไม่รู้จัก" ในการ์ดสถานะออเดอร์
                   คนต้องรู้ว่ามีกองนี้อยู่ ถึงจะรู้ว่าวันไหนมันไม่เป็นศูนย์
                   ถ้าโผล่เฉพาะตอนมีปัญหา คนเห็นครั้งแรกจะไม่รู้ว่ามันคืออะไร แล้วก็จะไม่เชื่อ */}
            {' '}· ⏱ <b className={(data.timedOut ?? 0) > 0 ? 'text-orange-800' : ''}>
              ตรวจไม่ทัน {data.timedOut ?? 0}
            </b>
            {typeof data.budgetMs === 'number' && (
              <span className="text-gray-400">
                {' '}· ตัดจบที่ {(data.budgetMs / 1000).toLocaleString('th-TH')} วินาที
              </span>
            )}
            {/* 🔴 **เลขนี้คือตัวที่ตอบว่างานตามเวลาวิ่งจริงไหม — ไม่ใช่สีเขียวบนป้าย**
                Shopee ต่ออายุตัวเองทุกครั้งที่มีคนเรียกใช้อยู่แล้ว ⇒ ป้ายจะเขียว
                **ต่อให้งานตี 3 ครึ่งไม่เคยวิ่งเลยสักครั้ง** (ฝั่งท่อชี้ไว้ 5 ก.ย. 2569
                หลังจากที่ฝั่งจอเสนอเกณฑ์ "ถ้ายังเขียวครบ = ผ่าน" ซึ่งแยกแยะไม่ได้)
                ⇒ ดูเวลาที่ตัวต่ออายุวิ่งล่าสุดแทน · ค้างอยู่วันเดิม = cron ไม่เคยวิ่ง */}
            {/* 🔑 ของที่ตัวต่ออายุจดไว้อ่านไม่ได้ ⇒ ต้องบอกตรงนี้
                ไม่งั้นการ์ดจะดูเหมือน "ยังไม่เคยรัน" ทั้งที่รันแล้ว — คนจะไปไล่ผิดที่ */}
            {data.tokenRefresh?.resultError && (
              <>
                <br />
                ⚠️ <b>อ่านค่าที่ตัวต่ออายุจดไว้ไม่ได้</b> — ท่อบอกเหตุว่า: <b>{data.tokenRefresh.resultError}</b>
                {' '}(รอบต่ออายุ<b>วิ่งแล้ว</b> เสียแค่ตอนอ่านค่าที่จด ⇒ อย่าไปไล่ที่ตัวต่ออายุ)
              </>
            )}
            {(() => {
              const d2 = parseUtc(data.tokenRefresh?.atUtc)
              if (!d2) {
                return (
                  <>
                    <br />
                    🔑 <b>ไม่รู้ว่าตัวต่ออายุ token วิ่งล่าสุดเมื่อไหร่</b> — ไม่ได้แปลว่ามันไม่วิ่ง
                    {' '}แปลว่าเราตรวจไม่ได้
                  </>
                )
              }
              const hrs = (Date.now() - d2.getTime()) / 3600e3
              // วิ่งวันละครั้ง ⇒ เกิน 26 ชม. = ขาดไปอย่างน้อยหนึ่งรอบ (เผื่อเวลาเลื่อน 2 ชม.)
              const missed = hrs > 26
              return (
                <>
                  <br />
                  🔑 ตัวต่ออายุ token วิ่งล่าสุด <b className={missed ? 'text-orange-800' : ''}>{thaiDayTime(d2)}</b>
                  {' '}(เวลาไทย) · ปกติวิ่งทุกวัน 03:30 น.
                  {missed && <b className="text-orange-800"> — ขาดไปอย่างน้อยหนึ่งรอบแล้ว ต้องไปดูว่างานตามเวลายังถูกลงทะเบียนอยู่ไหม</b>}
                </>
              )
            })()}
            {(data.timedOut ?? 0) > 0 && (
              <>
                <br />
                ⏱ ช่องที่ <b>ตรวจไม่ทัน</b> <b>ไม่ได้แปลว่าไม่ได้เชื่อม</b> — มีตัวตรวจแล้ว
                {' '}แต่ปลายทางตอบช้ากว่างบเวลา ⇒ ลองกดรีเฟรชอีกครั้ง ถ้ายังไม่ทันซ้ำ ๆ ค่อยไปดูที่ปลายทาง
              </>
            )}
            {unknown > 0 && (
              <>
                <br />
                {/* ⚠️ ไม่พูดเลขซ้ำกับบรรทัดบน — บอกแค่ว่ามันแปลว่าอะไร */}
                ช่อง <b>ยังไม่มีตัวตรวจ</b> <b>ไม่ได้แปลว่าไม่ได้เชื่อม</b> แปลว่า<b>เรายังตรวจไม่ได้</b>
                {' '}· ช่องพวกนี้คือรายการงานที่เหลือของโครงการแก่น
              </>
            )}
          </div>
          </ZortLookFold>}

          {all.length === 0 && (
            <TableWrap แถว38={เหมือนZORT && !ดู}>
              <table className="w-full">
                <tbody>
                  <EmptyState cols={1} icon="🔌" title="ยังไม่มีข้อมูลการเชื่อมต่อ"
                    detail="ฝั่งเซิร์ฟเวอร์ยังไม่ได้ส่งผลการตรวจมา — จอพร้อมแสดงทันทีที่ข้อมูลมา" />
                </tbody>
              </table>
            </TableWrap>
          )}

          {เหมือนZORT && !ดู && <div className="h-[3px]" aria-hidden />}{/* DOM ZORT 6 ธ.ค.: ตารางแรกเริ่ม y163 (ของเรา 160) */}
          {shown.map((g) => {
            /* โหมด ZORT (CEO 10:25): กลุ่ม Warehouse + แถว gucut.com = ฟีเจอร์เสริม ⇒ อยู่หลัง ⓘ · เรียงตาม ZORT (TikTok·Shopee·Lazada / Facebook·LINE) */
            if (เหมือนZORT && !ดู && g.key === 'warehouse') return null
            const ลำดับZ = (n: string) => { const k = n.toLowerCase(); return /tiktok/.test(k) ? 0 : /shopee/.test(k) ? 1 : /lazada/.test(k) ? 2 : /facebook/.test(k) ? 0 : /line/.test(k) ? 1 : 5 }
            const rows = (groups[g.key] ?? [])
              .filter((c) => !(เหมือนZORT && !ดู && /gucut\.com/i.test(c.name)))
              .slice().sort((a, b) => (เหมือนZORT && !ดู ? ลำดับZ(a.name) - ลำดับZ(b.name) : 0))
            if (rows.length === 0) return null
            return (
              <div key={g.key} className={เหมือนZORT && !ดู ? "mb-[19px]" : "mb-4"}>
                <TableWrap แถว38={เหมือนZORT && !ดู}>
                  <table className="w-full min-w-[720px]">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className={TH} style={เหมือนZORT && !ดู && กว้างกลุ่มZ[g.key] ? { width: กว้างกลุ่มZ[g.key][0] } : undefined}>
                          {g.label}
                          {'ดิบ' in g && (
                            <span className="ml-2 font-normal text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                              กลุ่มใหม่ที่จอยังไม่รู้จัก — นี่คือชื่อดิบจากท่อ
                            </span>
                          )}
                        </th>
                        <th className={TH} style={{ width: เหมือนZORT && !ดู && กว้างกลุ่มZ[g.key] ? กว้างกลุ่มZ[g.key][1] : 190 }}>
                          {g.spread ? 'การกระจายสินค้า' : ''}
                        </th>
                        {แสดงเต็ม ? <th className={TH} style={{ width: 150 }}>สถานะ</th> : <th className={TH} style={{ width: กว้างกลุ่มZ[g.key]?.[2] ?? 60 }} aria-label="คำสั่ง" />}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((c) => (
                        <tr key={`${g.key}-${c.name}`} className={`border-b border-gray-100 last:border-0 hover:bg-gray-50 ${แสดงเต็ม ? '' : '[&>td]:!py-[9px]'}`}>{/* ZORT แถวสูง 38 */}
                          <td className={TD}>
                            {เหมือนZORT && !ดู && <span data-zone="กรอบโลโก้แพลตฟอร์ม (ZORT ใช้รูปโลโก้ · เราไม่ดึงรูป — CEO 10:25)" className="inline-block w-[16px] h-[16px] mr-[6px] align-[-3px]" />}
                            {/* 6 ธ.ค.: ชื่อเป็นลิงก์ไปหน้ารายละเอียดแบบ ZORT (/Integration/Detail · ทุกช่อง — ตาม CEO 1206-010625)
                                ตรวจ 01:33 P3: ลิงก์เฉพาะโหมด ZORT + แถวที่ยังใช้และมีชื่อใน ZORT · ส่งกลุ่มไปด้วยกันชื่อซ้ำ */}{เหมือนZORT && !c.retired && typeof c.zortName === 'string' && c.zortName.trim()
                              ? <Link href={`/settings/connections/detail?group=${encodeURIComponent(g.key)}&name=${encodeURIComponent(c.name)}`} className="hover:underline"><span className={c.retired ? 'text-gray-500 line-through' : เหมือนZORT ? 'text-[#2f8dde] relative top-[-2px]' : 'text-blue-600'} title={เหมือนZORT && c.zortName ? c.name : undefined}>{เหมือนZORT && typeof c.zortName === 'string' && c.zortName.trim() ? c.zortName : c.name}</span></Link>
                              : <span className={c.retired ? 'text-gray-500 line-through' : เหมือนZORT ? 'text-[#2f8dde] relative top-[-2px]' : 'text-blue-600'} title={เหมือนZORT && c.zortName ? c.name : undefined}>{เหมือนZORT && typeof c.zortName === 'string' && c.zortName.trim() ? c.zortName : c.name}</span>}
                            {แสดงเต็ม && c.detail && <span className="block text-[11.5px] text-gray-400">{c.detail}</span>}
                            {แสดงเต็ม && <TokenExpiry at={c.tokenExpiresAtUtc} expired={c.tokenExpired} />}
                            {แสดงเต็ม && (() => {
                              const ch = คีย์ช่องทาง(c.name)
                              if (!ch) return null
                              /* 🔴 เหตุจริงจากตัวต่ออายุ (ท่อเลิกกลืน error แล้ว) — แสดงตามตัวอักษร ไม่แปลเอง */
                              const tr = (data as { tokenRefresh?: { result?: Record<string, { ok?: boolean; why?: string }> } } | null)?.tokenRefresh?.result?.[ch]
                              /* ท่อบางรุ่นใส่เหตุไว้ใน detail ของแถวแล้ว ⇒ แสดงซ้ำเฉพาะตอน detail ยังไม่มีข้อความนี้ (ไม่พูดซ้ำสองบรรทัด) */
                              const เหตุ = tr && tr.ok === false && typeof tr.why === 'string' && !(c.detail ?? '').includes(tr.why) ? tr.why : null
                              const แถว = push?.ราย.find((x) => x.ช่องทาง === ch)
                              const d = แถว?.at ? parseUtc(แถว.at) : null
                              const ชม = แถว?.ชม ?? null
                              const หยุด = แถว?.หยุด === true
                              return (
                                <>
                                  {เหตุ && <span className="block text-[11.5px] text-red-700 mt-0.5">เหตุจากระบบ: {เหตุ}</span>}
                                  {push && push.สถานะ === 'ไม่รู้' && !แถว
                                    ? <span className="block text-[11.5px] text-amber-700 mt-0.5">{push.เหตุไม่รู้ ?? 'อ่านสถานะการดันสต็อกไม่ได้รอบนี้'} — ยังไม่รู้</span>
                                    : !d ? null
                                    : หยุด
                                      ? <span className="block text-[11.5px] text-red-700 font-medium mt-0.5">
                                          ⚠️ สต็อกบน {c.name} หยุดอัปเดตตั้งแต่ {thaiDayTime(d)} (เวลาไทย) · {Math.floor((ชม as number) / 24).toLocaleString('th-TH')} วันแล้ว — เสี่ยงขายเกินสต็อก
                                        </span>
                                      : <span className="block text-[11.5px] text-gray-400 mt-0.5">ดันสต็อกรอบล่าสุด {thaiDayTime(d)} (เวลาไทย)</span>}
                                </>
                              )
                            })()}
                          </td>
                          <td className={TD}>
                            {/* ⚠️ ZORT โชว์ 100% ทุกแถว — ของเราไม่มีระบบกระจายสินค้า
                                ใส่ 100% ตามเขา = โกหกว่ามีระบบนั้น ⇒ ขีดไว้ แล้วอธิบายท้ายจอ */}
                            {g.spread
                              ? (typeof c.spread === 'number'
                                ? `${c.spread}%`
                                : <span className="text-gray-300">—</span>)
                              : null}
                          </td>
                          {!แสดงเต็ม ? (
                            <td className={`${TD} text-right !pr-[7px]`}>
                              <button type="button" onClick={() => setดู(true)} title="ดูสถานะ/รายละเอียดของการเชื่อมต่อนี้" aria-label={`รายละเอียด ${c.name}`}
                                className={`px-1 text-[16px] leading-none ${เตือนแถว(c) ? 'text-amber-700' : 'text-[#333]'}`}>⋮</button>
                            </td>
                          ) : (
                          <td className={TD}>
                            <StatusPill c={c} />
                            {/* ⚠️ ช้าไม่ใช่พัง — โชว์เวลาไว้ให้เห็น แต่ไม่เปลี่ยนสถานะเป็นแดง */}
                            {typeof c.ms === 'number' && (
                              <span className={`block text-[11.5px] mt-0.5 ${c.ms >= SLOW_MS ? 'text-amber-700' : 'text-gray-400'}`}>
                                {c.ms >= SLOW_MS ? `ช้า ${(c.ms / 1000).toFixed(1)} วินาที` : `${c.ms} ms`}
                              </span>
                            )}
                          </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </div>
            )
          })}

          {/* 🔑 ตาราง API แบบ ZORT (DOM 6 ธ.ค.: หัว 44 · แถว 38 · คอลัมน์ 278/485/272/143) — ผังเท่านั้น
              ZORT ไม่เปิดรายการคีย์ทาง API (กวาด Api/ApiKey/Integration/Setting = 404 ทุกตัว · ตัวควบคุม 4/4 · 6 ธ.ค.)
              ⇒ ทุกช่อง "—" + เหตุที่เห็นบนจอ · 🔒 ห้ามแสดงคีย์ ไม่ว่าเต็มหรือบางส่วน (คีย์อยู่ในตัวแปรลับเท่านั้น) */}
          {เหมือนZORT && !ดู && (
            <div className="mb-[24px]">{/* ภาพ ZORT: ตาราง API → ท้ายเว็บห่าง 85 */}
              <TableWrap แถว38={เหมือนZORT && !ดู}>
                <table className="w-full min-w-[720px]">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr className="[&>th]:h-[44px]">
                      {/* 31 ธ.ค. c2 (แถว 61 ภาพ s2340): หัว Store name ZORT x504 (เรา 516) · API Key x1006 (เรา 1001) ⇒ API 278→266 · Store 485→502 */}
                      <th className={TH} style={{ width: 266 }}>API</th>
                      <th className={TH} style={{ width: 502 }}>Store name</th>
                      <th className={TH} style={{ width: 272 }}>API Key</th>
                      <th className={TH} />
                    </tr>
                  </thead>
                  <tbody>
                    {/* 31 ธ.ค. c2 (แถว 61 ภาพ s2340): ZORT มีตารางนี้ 3 แถว × 38 (y730/768/806) · ของเราเดิม 2 แถว ⇒ ท้ายจอสั้นกว่า 38px
                        ⇒ แยกทางเข้าสองจอเป็นแถวละจอ (ZORT API → จอตั้งค่า · API Reference → จออ้างอิง) + แถวคำเตือนเดิม = 3 แถว
                        ⚠️ ไม่ได้แปลว่ามีคีย์ 2 ใบ — ทุกช่องข้อมูลยังเป็น "—" (ZORT ไม่เปิดรายการคีย์ทาง API) · ⋮ เปิดมุมมองเต็มแบบแถวกลุ่มด้านบน */}
                    {([
                      ['ZORT API', '/settings/connections/api/edit', 'ดูผังตั้งค่า ZORT API — คีย์ไม่แสดงโดยตั้งใจ'],
                      ['API Reference', '/settings/connections/api', 'ดู API Reference — คีย์ไม่แสดงโดยตั้งใจ'],
                    ] as const).map(([ชื่อ, href, เหตุ]) => (
                      <tr key={href} className="border-b border-gray-100 [&>td]:!py-[9px]">
                        {/* 🔗 ทางเข้าจอ (ผัง ZORT /Integration/EditAPI · /Integration/ApiReference · คีย์เป็นจุดตายตัว ไม่แสดงคีย์จริง) */}
                        <td className={TD}><Link href={href} className="text-[#337ab7] hover:underline relative top-[-2px]" title={เหตุ}>{ชื่อ}</Link></td>
                        <td className={TD}><span className="text-gray-400" title="ZORT ไม่เปิดชื่อร้านของคีย์ให้อ่านทาง API">—</span></td>
                        <td className={TD}><span className="text-gray-400" title="ไม่แสดงคีย์บนจอโดยตั้งใจ">—</span></td>
                        <td className={`${TD} text-right !pr-[7px]`}>
                          <button type="button" onClick={() => setดู(true)} title="ดูมุมมองเต็มพร้อมคำอธิบายตาราง API" aria-label={`รายละเอียด ${ชื่อ}`}
                            className="px-1 text-[16px] leading-none text-[#333]">⋮</button>
                        </td>
                      </tr>
                    ))}
                    <tr className="[&>td]:!py-[9px]">
                      <td className={`${TD} text-[12px] text-amber-800 [&>span]:relative [&>span]:top-[-2px]`} colSpan={4}><span>⚠️ ZORT ไม่เปิดรายการคีย์ API ให้อ่านทาง API — จำนวน/ชื่อร้านจึงขึ้น — · ไม่แสดงคีย์บนจอโดยตั้งใจ</span></td>{/* ภาพ s2340: แถวที่ 3 ของ ZORT ข้อความสูง y822 (เรา 824) ⇒ ยก 2px */}
                    </tr>
                  </tbody>
                </table>
              </TableWrap>
            </div>
          )}

          <p className={`text-[12.5px] text-gray-500 mt-2 leading-relaxed ${แสดงเต็ม ? '' : 'hidden'}`}>
            ⚠️ คอลัมน์ <b>การกระจายสินค้า</b> ของ ZORT เขียน 100% ทุกแถว (เขามีระบบแบ่งสต็อกไปรายช่องทาง)
            — ของเรา<b>ยังไม่มีระบบนั้น</b> จึงเป็นขีด · ใส่ 100% ตามเขาก็ได้ แต่นั่นคือการบอกว่ามีระบบที่ไม่มีอยู่
            <br />
            ⚠️ ZORT มีตาราง <b>API</b> ต่อท้าย แสดง Store name กับ API Key ที่ปิดบางส่วน —
            <b> ของเราแสดงแค่ผังกับ —</b> (ZORT ไม่เปิดรายการคีย์ทาง API) คีย์ทั้งหมดอยู่ในตัวแปรลับเท่านั้น
            การเอาคีย์มาโชว์บนจอ (ต่อให้ปิดบางส่วน) ไม่ได้ช่วยให้ทำงานอะไรได้เพิ่ม แต่เพิ่มที่ให้มันรั่ว
            <br />
            ⚠️ กลุ่ม <b>Warehouse</b> ไม่มีในจอ ZORT — เป็นของเราเอง (ZORT 2 ร้านคือ<b>ต้นทาง</b>ของคลังเงา)
            · จอนี้<b>ยิงของจริงทุกครั้งที่กด</b> รวมถึงยิงไปหา ZORT ⇒ <b>ไม่มีรีเฟรชอัตโนมัติ</b> โดยตั้งใจ
          </p>
        </>
      )}
    </div>
  )
}
