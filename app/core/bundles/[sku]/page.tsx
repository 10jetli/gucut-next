'use client'
// รายละเอียดสินค้าเป็นชุด — **ลอกจากจอจริงของ ZORT** (`/Bundle/Details?&id=…`)
//
// 🔴 **ใบ t_mu1dfe94 (14 ก.ย. 2569)** — ท่านประธานเทียบภาพเอง จอเราขาด 6 อย่าง:
//    (1) ปุ่มบนสุด 6 ปุ่ม  (2) การ์ด "ยอดขายเดือนนี้"  (3) QR + บาร์โค้ด
//    (4) กราฟยอดขายรายเดือน  (5) คงเหลือรายคลัง  (6) ตารางรายการขาย
//    ⇒ ทำครบทั้งหก **แต่บางอันของจริงยังไม่มีข้อมูลให้แสดง** ⇒ ตรงนั้นต้องเขียนว่า
//       "ยังไม่รู้" ไม่ใช่ "0" — ฝั่งท่อกำชับเรื่องนี้ตรง ๆ (ดูหัวข้อยอดขายข้างล่าง)
//
// ✅ **ยอดขายรายชุด — ปลดล็อกแล้ว 15 ก.ย. 2569 (ใบ t_mu2p83ql)**
//    เดิมถามจาก `?list=topproducts` **เดือนละหนึ่งครั้ง** (การ์ด 1 + กราฟ 6 = 7 ครั้งต่อการเปิดหนึ่งหน้า)
//    และเกือบทุกชุดได้ค่าว่าง ⇒ จอขึ้น "ยังไม่รู้" ตลอด
//    ตอนนี้คิดจาก **บัตรสต็อกของชุดเอง** (`?list=stockcard&kind=sale`) ที่หน้านี้ยิงอยู่แล้ว
//    ⇒ ได้ทั้งการ์ดและกราฟจากการยิง **ครั้งเดียว** และได้ประวัติทั้งหมด ไม่ใช่แค่ 6 เดือน
//    📏 **พิสูจน์ว่าสองแหล่งให้เลขเดียวกันก่อนเปลี่ยน** (ยิงจริง 15 ก.ย.): 03409-3 ก.ย. 2569
//       บัตรสต็อก 2 ชิ้น/338.40 = topproducts 2/338.4 · ไล่ครบ 14 ชุดที่เคยขาย ตรงกันทุกตัวที่อยู่ในช่วงเดียวกัน
//       (ตรรกะ + หลักฐานอยู่ที่ `lib/bundle-sales.ts` · เทส `scripts/tests/bundle-sales.test.mjs`)
//    ⚠️ **ยังห้ามขึ้น 0 เมื่อข้อมูลไม่ครบ** — `truncated`/`hasMore`/`failed` ⇒ ต้องเป็น "ยังไม่รู้"
//       เพราะแถวที่หายไปคือยอดที่หายไป (เทสข้อ ③ ดักไว้)
//
// ⚠️ คงเหลือรายคลัง: `?zortbundle=<sku>&wh=<NEW|KLD|ANJ>` ถาม ZORT สดทุกครั้ง
//    ⇒ ยิง **ครั้งเดียวตอนเปิดหน้า** (มีปุ่มรีเฟรชให้กดเอง) ห้ามยิงวน
//    ⚠️ `null` = ZORT ไม่ส่งตัวเลขของคลังนั้นมา **ไม่ใช่ 0** ⇒ ขึ้น "—"
//    ⚠️ คลัง NEW คืนเลขเท่ากับตอนไม่ระบุคลังเป๊ะ ⇒ **ยังแยกไม่ได้** ว่าเป็นของคลัง NEW
//       เท่านั้น หรือเป็นยอดรวมทั้งร้าน — ต้องเขียนบนจอ ห้ามตั้งหัวข้อว่า "คลัง NEW" ลอย ๆ
//
// 🔴 **สองเวลาคนละเรื่อง**: สูตรเปลี่ยนล่าสุด (ค้างได้) ≠ ตรวจกับ ZORT ล่าสุด (คือความสด)
//    และ **นาฬิกาที่สาม**: stockSyncedAt = ตัวเลขคงเหลือ/พร้อมขายซิงก์ล่าสุด
//    (รอบมาจากท่อ `stockExpectedEveryHours` — แยกเป็นงาน bundle-stock-sync แล้ว 19 ก.ย. 2569)
//    ⇒ ตรรกะอยู่ที่ lib/recipe-fresh.ts ที่เดียว มีเทสคุมการสลับสามค่านี้
import { SHARE_LINK_Z } from '@/components/zort/headBtn'
import { IconEditBox, IconTrash, IconPrint, IconShare } from '@/components/zort/ButtonIcons'
import { useCallback, useEffect, useRef, useState, type ReactNode, type PointerEvent as ReactPointerEvent } from 'react'
import { SALE_STATUS, zortWord } from '@/lib/zort-words'
import { monthlySeries, sumMonth, salesComplete, monthLabel, lastSaleDate } from '@/lib/bundle-sales'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { fmtMoney, fmtNum, thaiDate } from '@/lib/format'
import {
  recipeFreshness, thaiMoment, stockSyncFreshness, agoText, ป้ายรอบซิงก์,
} from '@/lib/recipe-fresh'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import { useSkuImages } from '@/lib/sku-images'
import { TH_NO, PageHead, TableWrap, TH, THR, TD, TDR, BtnGhost, EmptyState, DETAIL_BTN, ZORT_BACK_LINK, ZORT_INFO_LABEL, ZORT_INFO_VALUE, ZORT_INFO_NAME, ลูกศรลง } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import ZortCardTitle from '@/components/zort/ZortCardTitle'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import BundleSalesChartZ from '@/components/zort/BundleSalesChartZ'
import { สภาพแถวชุด } from '@/lib/bundleitems'
import ZortKpiCards from '@/components/zort/ZortKpiCards'

/* 📐 ปุ่มแถบบน — โหมดเหมือน ZORT ใช้ปุ่มกรอบเหลี่ยม (DETAIL_BTN · วัด 17 ต.ค.) · นอกโหมดคงปุ่มกลมเดิม */
const ปุ่มZ = เหมือนZORT ? DETAIL_BTN : 'text-[12.5px] font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-4 py-1.5 hover:bg-gray-50'
const ปุ่มลบZ = เหมือนZORT ? DETAIL_BTN : 'text-[12.5px] font-medium text-red-700 bg-white border border-red-200 rounded-full px-4 py-1.5 hover:bg-red-50'
import SkuCodes from '@/components/zort/SkuCodes'

interface BundleRow {
  sku: string; name: string
  sellprice?: number; onhand?: number; available?: number
  active?: boolean; unit?: string
}
interface Item { line?: number; sku: string; name: string; qty: number }
interface Warehouse { code: string; name: string; isPos?: boolean }
/** ผลถาม ZORT รายคลัง · `stock`/`available` = null คือ **ไม่ส่งมา ไม่ใช่ศูนย์**
 *  🔴 **สามสถานะ ไม่ใช่สอง** (ท่อเปิดช่องให้แยกได้ 14 ก.ย. 2569 · gucut-web 3f0336c)
 *    ① มีตัวเลข                      ⇒ แสดงตัวเลข
 *    ② ไม่มีตัวเลข **แต่ ZORT บอกเหตุผล** ⇒ แสดงเหตุผลนั้นตรง ๆ (ของจริง: 'Access Denied.')
 *    ③ ไม่มีตัวเลข **และไม่บอกเหตุผล**   ⇒ "ยังไม่รู้" เท่านั้น ห้ามเดาว่าเป็นเรื่องสิทธิ์
 *  ⚠️ เดิมจอเขียนเหมารวมว่า "น่าจะติดสิทธิ์" โดยอ้างหลักฐานจากเส้น*สินค้า*
 *     ตอนนี้เส้น*ชุด*บอกเองได้แล้ว ⇒ เลิกเดา ใช้คำตอบของรอบนั้นจริง */
interface WhStock {
  code: string; name: string; isPos?: boolean
  stock: number | null; available: number | null
  /** รหัส/ข้อความที่ ZORT ตอบสำหรับคลังนี้ · null = ZORT ไม่ได้บอกเหตุผลมา */
  zortCode?: string | null
  zortDesc?: string | null
  error?: string
}
/** แถวขายของชุด — ช่องตามที่ `list=stockcard` ส่งมาจริง (ยิงดูแล้ว ไม่ได้เดา)
 *  🚫 **ไม่มีช่องคลัง/สาขา และช่องการชำระเงิน** ⇒ สองคอลัมน์นั้นต้องขึ้น "—" ห้ามเดา */
interface SaleRow { date?: string; kind?: string; status?: string; ref?: string; party?: string; qty?: number; amount?: number }


/** การ์ดบนสุดแบบ ZORT — 3 ใบ · รับ `unknown` ได้เพื่อไม่ต้องโชว์ 0 เมื่อยังไม่รู้ */
function Card({ label, value, unknown, note, tone }: {
  label: string; value?: string; unknown?: string; note?: string; tone?: 'red' | 'amber'
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-md px-4 py-3 min-w-[190px] flex-1">
      <p className="text-[12.5px] text-gray-500">{label}</p>
      {unknown
        ? <p className="text-[12.5px] text-amber-800 mt-1 leading-snug">⚠️ {unknown}</p>
        : (
          <p className={`text-[22px] font-semibold mt-0.5 ${
            tone === 'red' ? 'text-red-500' : tone === 'amber' ? 'text-amber-600' : 'text-gray-900'}`}>
            {value}
          </p>
        )}
      {note && <p className="text-[11.5px] text-gray-400 mt-1 leading-relaxed">{note}</p>}
    </div>
  )
}

export default function BundleDetailPage() {
  const params = useParams<{ sku: string }>()
  /* 🔴 **decodeURIComponent โยน error ได้ถ้าเจอ % ที่ไม่ใช่รหัส** — และมันอยู่ตอนวาดหน้า
     ⇒ ลิงก์เสียหนึ่งลิงก์ = **ทั้งหน้าตายเป็นจอขาว** ไม่ใช่แค่ช่องนั้นว่าง
     รหัสสินค้าของร้านมีทั้งไทยและอักขระพิเศษ (เช่น 01209-22.5T · โซ่-…) ⇒ เกิดได้จริง */
  const sku = (() => {
    const raw = String(params?.sku ?? '')
    try { return decodeURIComponent(raw) } catch { return raw }
  })()

  const [bundle, setBundle] = useState<BundleRow | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [collectedAt, setCollectedAt] = useState('')
  /* ⚠️ สามเวลานี้ตอบคนละคำถาม — เก็บแยกกันเด็ดขาด (ดูหัวไฟล์) */
  const [checkedAt, setCheckedAt] = useState<string | null>(null)
  /* 🔑 เกณฑ์ความสดมาจากท่อ ไม่ใช่เลขฝังในจอ (ฝั่งท่อ b33e3f7 — คิดจาก cron จริง)
     ⚠️ ต้องแยก **undefined (ท่อรุ่นเก่า)** ออกจาก **null (ท่ออ่าน cron ไม่ได้)**
        ⇒ เก็บเป็น `undefined` เริ่มต้น และห้ามเขียน `?? อะไร` ตอนส่งต่อ */
  const [เกณฑ์, setเกณฑ์] = useState<number | null | undefined>(undefined)
  const [รอบชั่วโมง, setรอบชั่วโมง] = useState<number | null | undefined>(undefined)
  /* ⚠️ เกณฑ์สต็อกคนละตัวกับเกณฑ์สูตร — ฝั่งท่อกำชับห้ามใช้ตัวเดียวตัดสินทั้งคู่ */
  const [เกณฑ์สต็อก, setเกณฑ์สต็อก] = useState<number | null | undefined>(undefined)
  const [รอบสต็อกชม, setรอบสต็อกชม] = useState<number | null | undefined>(undefined)
  const [stockSyncedAt, setStockSyncedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  /* 🔴 ยอดขายเดือนนี้ + กราฟ **ไม่ใช่ state แล้ว** — คิดจากแถวขายที่หน้านี้โหลดอยู่แล้ว
     (เดิมเป็น state เพราะต้องยิง topproducts เดือนละครั้ง · ดูหัวไฟล์) */
  const [wh, setWh] = useState<WhStock[] | null>(null)
  const [whErr, setWhErr] = useState('')
  /* 🔓 **ปลดล็อกตารางรายการขายของชุด** (ใบ t_mu2ndt8a · 15 ก.ย. 2569)
     พิสูจน์แล้วว่า **ZORT บันทึกการขายชุดไว้ที่รหัสชุด ไม่ใช่รหัสลูก**:
     · กวาดบัตรสต็อกของชุดทั้ง 360 ตัว ⇒ **14 ตัวมีแถวขาย รวม 23 แถว** ที่เหลือ 346 ตัวไม่มีเลย
     · และของชุดกับของลูก **ไม่ซ้ำใบกันเลย** (03409-3 · 03413-3 · 03496-3 ⇒ ใบซ้ำ 0/6 · 0/4 · 0/2)
     📌 **หลักฐานข้อนี้มาจากบัตรสต็อกของกระจกเรา ไม่ใช่จากจอ ZORT** — แน่นพอให้ตัดสินใจ แต่ต้องรู้ที่มา
       ⇒ ขายชุดตัดที่รหัสชุดเท่านั้น **ไม่นับซ้ำกับลูก**
     · ที่ตัวอย่าง 5 ชุดแรกได้ 0 เพราะ **ชุดพวกนั้นยังไม่เคยขาย** ไม่ใช่เพราะเก็บเป็นรหัสลูก
     ⚠️ ว่างจึงแปลว่า "ชุดนี้ยังไม่เคยขาย" ได้จริง — แต่ **เฉพาะกับการขาย**
        เพราะบัตรสต็อกของชุดไม่มีการเคลื่อนไหวชนิดอื่นเลย (293 ชุดมีของในคลังแต่ไม่มีประวัติ)
        ⇒ ห้ามอ่านตารางว่างว่า "ชุดนี้ไม่มีของ/ไม่มีความเคลื่อนไหว" */
  const [sales, setSales] = useState<SaleRow[] | null>(null)
  const [salesErr, setSalesErr] = useState('')
  /** กราฟโหมด ZORT ถอยไปกี่ช่วง (ช่วงละ 4 เดือน) — 0 = 4 เดือนล่าสุด */
  const [ถอยกราฟ, setถอยกราฟ] = useState(0)
  /** ช่องความครบที่ท่อส่งมาด้วย — **จอต้องอ่าน ไม่ใช่ดูแค่ rows**
   *  (ฝั่งท่อชี้ 15 ก.ย. 2569: ถ้าไม่อ่าน ชุดที่ขายเกิน 200 แถวจะถูกตัดเงียบ
   *   และถ้าท่อล้มบางส่วน `failed` ไม่ว่าง ตารางจะดู "ครบ" ทั้งที่ไม่ครบ) */
  const [salesMeta, setSalesMeta] = useState<{ total: number | null; shown: number; hasMore: boolean; truncated: boolean; failed: string[] } | null>(null)
  const imgOf = useSkuImages(640)
  const [menu, setMenu] = useState<'' | 'cmd' | 'print' | 'push'>('')
  /** ท่อบอกสภาพแถวสูตรชุด (asked.exists) — ใช้แยก ไม่รู้จักรหัส ออกจาก ว่างจริง */
  const [สภาพสูตร, setสภาพสูตร] = useState<ReturnType<typeof สภาพแถวชุด> | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [bRes, iRes] = await Promise.all([
        fetch(`/api/web/core?list=bundles&q=${encodeURIComponent(sku)}&limit=5`).then((r) => r.json()),
        fetch(`/api/web/core?list=bundleitems&sku=${encodeURIComponent(sku)}`).then((r) => r.json()),
      ])
      if (bRes?.error) throw new Error(bRes.error)
      const rows: BundleRow[] = Array.isArray(bRes?.rows) ? bRes.rows : []
      // ⚠️ ค้นหาคืนหลายแถวได้ — ต้องหาแถวที่รหัสตรงเป๊ะ ไม่ใช่หยิบแถวแรก
      setBundle(rows.find((r) => r.sku === sku) ?? null)
      setStockSyncedAt(typeof bRes?.stockSyncedAt === 'string' ? bRes.stockSyncedAt : null)
      setItems(Array.isArray(iRes?.rows) ? iRes.rows : [])
      setสภาพสูตร(สภาพแถวชุด(iRes))
      setCollectedAt(typeof iRes?.collectedAt === 'string' ? iRes.collectedAt : '')
      setCheckedAt(typeof iRes?.recipeCheckedAt === 'string' ? iRes.recipeCheckedAt : null)
      setเกณฑ์('recipeStaleAfterHours' in (iRes ?? {}) ? iRes.recipeStaleAfterHours : undefined)
      setรอบชั่วโมง('recipeExpectedEveryHours' in (iRes ?? {}) ? iRes.recipeExpectedEveryHours : undefined)
      setเกณฑ์สต็อก('stockStaleAfterHours' in (iRes ?? {}) ? iRes.stockStaleAfterHours : undefined)
      setรอบสต็อกชม('stockExpectedEveryHours' in (iRes ?? {}) ? iRes.stockExpectedEveryHours : undefined)
      /* 🧾 รายการขายของชุด — ยิงแยกและ **ไม่ให้ล้มทั้งหน้า** ถ้าเส้นนี้พลาด
         (ของหลักคือสูตรชุดกับสต็อก · ตารางขายเป็นส่วนเสริม)
         ⚠️ ล้มเหลว = เขียนว่าอ่านไม่ได้ **ห้ามขึ้นว่าไม่มีการขาย** */
      fetch(`/api/web/core?list=stockcard&sku=${encodeURIComponent(sku)}&kind=sale&limit=200`)
        .then((r) => r.json())
        .then((sc) => {
          if (sc?.error) { setSales(null); setSalesErr(String(sc.error)); return }
          if (!Array.isArray(sc?.rows)) { setSales(null); setSalesErr('เซิร์ฟเวอร์ตอบมาไม่ครบ (ไม่มี rows)'); return }
          setSales(sc.rows as SaleRow[]); setSalesErr('')
          setSalesMeta({
            total: typeof sc.total === 'number' ? sc.total : null,
            shown: Array.isArray(sc.rows) ? sc.rows.length : 0,
            hasMore: sc.hasMore === true,
            truncated: sc.truncated === true,
            /* ⚠️ `failed` เป็น array ของแหล่งที่อ่านไม่สำเร็จ (ยิงดูแล้ว = []) */
            failed: Array.isArray(sc.failed) ? sc.failed.map(String) : [],
          })
        })
        .catch((e) => { setSales(null); setSalesErr(String(e instanceof Error ? e.message : e)) })
    } catch (e) {
      setBundle(null)
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [sku])


  const loadWarehouses = useCallback(async () => {
    setWhErr('')
    try {
      const wr = await fetch('/api/web/core?list=warehouses').then((r) => r.json())
      const list: Warehouse[] = Array.isArray(wr?.warehouses) ? wr.warehouses : []
      if (!list.length) { setWhErr('ท่อไม่ได้ส่งรายชื่อคลังมา — ยังไม่รู้ว่ามีคลังอะไร'); return }
      const out: WhStock[] = []
      for (const w of list) {
        // eslint-disable-next-line no-await-in-loop
        const d = await fetch(`/api/web/core?zortbundle=${encodeURIComponent(sku)}&wh=${encodeURIComponent(w.code)}`)
          .then((r) => r.json()).catch(() => null)
        const ds = d?.detailStock
        const det = d?.detail
        const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v))
        const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
        out.push({
          code: w.code, name: w.name || w.code, isPos: w.isPos,
          stock: ds ? num(ds.stock) : null,
          available: ds ? num(ds.availablestock) : null,
          /* ⚠️ เป็นข้อความของ ZORT ล้วน ๆ (อังกฤษ) — แสดงดิบไปเลย ห้ามแปลเอาเอง
             เพราะถ้าแปลผิด คนจะไล่ผิดทาง และข้อความนี้คือสิ่งที่เอาไปถาม ZORT ได้ */
          zortCode: det ? str(det.resCode) : null,
          zortDesc: det ? str(det.resDesc) : null,
          error: d?.error ? String(d.error) : undefined,
        })
      }
      setWh(out)
    } catch (e) {
      setWhErr(String(e instanceof Error ? e.message : e))
    }
  }, [sku])

  useEffect(() => { load() }, [load])
  /* 🔴 ยิงครั้งเดียวต่อรหัสชุด — ฝั่งท่อกำชับว่าเส้นรายคลังถาม ZORT สดทุกครั้ง "อย่ายิงวน"
     useRef กันไว้เพราะ effect ใน React 18 dev ทำงานสองรอบ */
  const askedFor = useRef('')
  useEffect(() => {
    if (askedFor.current === sku) return
    askedFor.current = sku
    setWh(null)
    void loadWarehouses()
  }, [sku, loadWarehouses])

  const img = imgOf(sku)
  /* ⚠️ ลำดับ argument สำคัญ: checkedAt ก่อน changedAt (เทส recipe-fresh คุมการสลับไว้) */
  const fresh = recipeFreshness(checkedAt, collectedAt || null, Date.now(), เกณฑ์)
  const รอบ = ป้ายรอบซิงก์(รอบชั่วโมง)
  const stock = stockSyncFreshness(stockSyncedAt, Date.now(), เกณฑ์สต็อก)
  const รอบสต็อก = ป้ายรอบซิงก์(รอบสต็อกชม)
  const unit = bundle?.unit || 'SET'

  /* 📊 ยอดขายเดือนนี้ + กราฟ 6 เดือน — **คิดจากแถวขายที่โหลดมาแล้ว ไม่ยิงเพิ่มสักครั้ง**
     ตรรกะอยู่ที่ lib/bundle-sales.ts ที่เดียว (มีเทสคุมเรื่อง "0 กับ ยังไม่รู้") */
  const now = new Date()
  const thisKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const monthSum = sumMonth(sales, salesMeta, thisKey)
  const chart = monthlySeries(sales, salesMeta, now, 6)
  /* กราฟโหมด ZORT 4 เดือน — ลูกศร ‹ ถอยได้จริงเมื่อบัตรสต็อกมีแถวขายเก่ากว่าเดือนแรกที่เห็น */
  const ชุดกราฟZ = monthlySeries(sales, salesMeta, new Date(now.getFullYear(), now.getMonth() - 4 * ถอยกราฟ, 1), 4)
  const เดือนแรกZ = ชุดกราฟZ[0]?.key ?? ''
  const มีขายเก่ากว่าZ = Array.isArray(sales) && sales.some((r) => typeof r?.date === 'string' && r.date.slice(0, 7) < เดือนแรกZ)
  const เหตุถอยไม่ได้Z = !Array.isArray(sales)
    ? 'ยังอ่านรายการขายไม่ได้ — เลื่อนดูเดือนก่อนหน้าไม่ได้'
    : salesComplete(salesMeta)
      ? `ไม่มียอดขายก่อน ${ชุดกราฟZ[0]?.label ?? 'ช่วงนี้'} ในบัตรสต็อกของชุดนี้`
      : 'รายการขายที่ได้มายังไม่ครบ และไม่มีแถวที่เก่ากว่านี้ — เลื่อนดูเดือนก่อนหน้าไม่ได้'
  /* ค่าสูงสุดของกราฟ — คิดจากเดือนที่ **มีตัวเลขจริง** เท่านั้น (null ไม่ใช่ 0) */
  const chartMax = Math.max(1, ...chart.map((s) => s.amount ?? 0))
  const chartKnown = chart.filter((s) => s.amount !== null).length
  const salesReady = salesComplete(salesMeta)
  const lastSold = lastSaleDate(sales)
  /* เหตุผลที่ยังบอกยอดไม่ได้ — **ต้องแยกให้ออกว่าอ่านไม่ได้ กับ อ่านได้แต่ไม่ครบ** */
  const salesUnknownWhy = salesErr
    ? `อ่านรายการขายของชุดนี้ไม่ได้: ${salesErr}`
    : !sales
      ? 'กำลังอ่านรายการขายของชุดนี้…'
      : !salesReady
        ? 'รายการขายที่ได้มายังไม่ครบ (ท่อตัดแถวหรืออ่านบางแหล่งไม่สำเร็จ) ⇒ ยังรวมยอดไม่ได้'
        : ''

  /* ตารางสินค้าในชุด — โหมดเหมือน ZORT วางไว้ในการ์ดข้อมูล · โหมดปกติวางใต้การ์ด (ตัวเดียวกัน ไม่มีสำเนา) */
  const ตารางในชุด = (
    <>
      {/* 1 ม.ค. c12 แถว 65 (ภาพ s0100): ZORT กล่องเลื่อนครอบทั้งหัวข้อและตาราง สูง 200 (s0340: y661-861) · แถบเลื่อนแบบเบราว์เซอร์
          (พื้น #fcfcfc ปุ่ม #8b8b8b มีลูกศร) · หัวข้อ/ตารางเริ่ม x539 = ในกล่อง 4px — ดู กล่องเลื่อนZ ท้ายไฟล์ */}
      <กล่องเลื่อนZ>
      <p className={เหมือนZORT ? "font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#3e3e3e] mt-0 mb-0" : 'text-[15px] font-semibold text-gray-900 mt-5 mb-2'}>สินค้าใน สินค้าเป็นชุด</p>
      {/* 6 ธ.ค. ภาพ ZORT /Bundle/Details: หัวพื้นเทา #e8ecef 44 · แถว 36 สลับขาว/เทา (เฉพาะโหมด ZORT) */}
      <TableWrap>
        <table className="w-full min-w-[620px]">
          <thead className={เหมือนZORT ? 'bg-[#e8ecef] h-[44px]' : 'bg-white border-b border-gray-200'}>
            <tr>
              {/* 1 ม.ค. c12 แถว 65 (ภาพ s0100 วัด3): ZORT คอลัมน์ชิดซ้าย — # x546 · รหัส x567 · ชื่อ x631 (ช่อง # กว้างตามเนื้อ · ช่องรหัส ZORT x559-623 = 64 (ขั้นต่ำ รหัสยาวกว่าขยายเอง) · ชื่อรับที่เหลือ)
                  แทนค่า 20%/25% ของ s2250 ซึ่งทำให้ของเรา รหัส x721 ชื่อ x942 */}
              <th className={เหมือนZORT ? `${TH_NO} !pr-1` : TH_NO} style={{ width: เหมือนZORT ? '1%' : 44 }}>#</th>
              <th className={TH} style={เหมือนZORT ? { width: '64px' } : undefined}>รหัส</th>
              <th className={TH}>ชื่อสินค้า</th>
              <th className={THR} style={เหมือนZORT ? { width: '1%' } : undefined}>จำนวน</th>
            </tr>
          </thead>
          <tbody>
            {/* 🔴 ท่อบอกว่าไม่รู้จักรหัสชุด ⇒ ห้ามเขียนว่า "ยังไม่มีรายการ" (ใบ CEO 17:56 · asked.exists) */}
            {items.length === 0 && สภาพสูตร?.ชนิด === 'ไม่รู้จักรหัส' && (
              <EmptyState cols={4} icon="❓" title={`ทะเบียนสินค้าไม่รู้จักรหัส ${สภาพสูตร.รหัส || sku}`}
                detail="ไม่ใช่ชุดที่ไม่มีส่วนประกอบ — รหัสนี้ไม่มีในทะเบียนสินค้า" />
            )}
            {items.length === 0 && สภาพสูตร?.ชนิด !== 'ไม่รู้จักรหัส' && (
              <EmptyState cols={4} icon="📦" title="ยังไม่มีรายการส่วนประกอบของชุดนี้"
                detail="รายการในชุดเก็บมาจากหน้ารายละเอียดของ ZORT ทีละชุด — ชุดนี้อาจยังไม่ถูกเก็บ" />
            )}
            {items.map((it, i) => (
              <tr key={`${it.sku}-${i}`} className={เหมือนZORT ? '!h-[36px] even:bg-[#f8f9fa] hover:bg-[#eef1fa]' : 'border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]'}>
                <td className={`${TD} text-gray-400 ${เหมือนZORT ? '!pr-1' : ''}`}>{it.line ?? i + 1}</td>
                <td className={`${TD} whitespace-nowrap`}>
                  <Link href={`/core/stock?q=${encodeURIComponent(it.sku)}`} className="text-[#337ab7] hover:underline">
                    {it.sku}
                  </Link>
                </td>
                <td className={TD}>
                  <Link href={`/core/stock/${encodeURIComponent(it.sku)}`} className="text-[#337ab7] hover:underline">
                    {it.name || '—'}
                  </Link>
                </td>
                <td className={TDR}>{fmtNum(it.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      </กล่องเลื่อนZ>
    </>
  )

  /** กล่องพับที่มาของตัวเลขบนการ์ด (โหมดเหมือน ZORT) — ตัวเดียว วางได้สองที่:
   *  พร้อมขาย 0 (มีคำเตือน ⚠️ อาจติดลบ) ⇒ ใต้การ์ด ให้คำเตือนอยู่ติดเลข · ปกติ ⇒ ท้ายจอ (ใต้การ์ดดันกล่องข้อมูลชุดลง ~20 จาก ZORT · 21 ต.ค. 2569) */
  /** คำอธิบายตารางรายการขายว่าง — โหมด ZORT ย้ายเข้า ⓘ (CEO 1208-225130) */
  const ขายชุดว่างเพราะ = `ZORT ส่งการขายของชุดเป็นรหัสลูกผ่าน API — บัตรสต็อกของรหัสชุดจึงไม่มีแถวขาย (จอ ZORT เห็นว่ามีขาย · ฝั่งท่อตรวจ 30 พ.ย. 2569) ⇒ ห้ามอ่านว่าไม่เคยขาย`
  const พับที่มาการ์ด = (b: BundleRow) => (
              <ZortLookFold tone="gray" ซ่อนได้ สรุป={<>ⓘ ที่มาของตัวเลขบนการ์ด{b.available === 0 ? ' · ⚠️ พร้อมขาย 0 อาจหมายถึงติดลบ' : ''}{monthSum.amount === 0 && sales && sales.length === 0 ? ' · ไม่มีข้อมูลรายการขายของชุดจาก ZORT API' : ''}</>}>
                <ul className="text-[12px] text-gray-600 list-disc pl-5 mt-1 space-y-0.5">
                  <li>การ์ดคงเหลือใช้เลขจาก ZORT API (เทียบจอ ZORT 4 ชุดตรงกัน 19 ธ.ค.) · การ์ดพร้อมขายขึ้น N/A เพราะเลข API ไม่ตรงจอ ZORT · ค่าจาก API: คงเหลือ <b>{typeof b.onhand === 'number' ? `${fmtNum(b.onhand)} ${unit}` : '—'}</b> · พร้อมขาย <b>{typeof b.available === 'number' ? `${fmtNum(b.available)} ${unit}` : '—'}</b></li>
                  {stock.state === 'ok' && <li>คงเหลือ: ซิงก์จาก ZORT {agoText(stock.ageMinutes)}</li>}
                  <li>พร้อมขาย: {b.available === 0
                    ? '0 อาจหมายถึงติดลบ — เทียบทั้ง 360 ชุดกับจอ ZORT แล้ว (15 ก.ย. 2569) ส่วนใหญ่ของชุดที่ขึ้น 0 ตรงนี้ จอ ZORT แสดงค่าติดลบ'
                    : 'ตัวเลขนี้มาจาก ZORT API — เทียบกับจอ ZORT แล้ว (15 ก.ย. 2569) บางชุดจอ ZORT ต่ำกว่านี้'}</li>
                  <li>ยอดขายเดือนนี้ ({monthLabel(now.getFullYear(), now.getMonth(), false)}): {monthSum.amount !== null
                    ? `${monthSum.qty ? `ขายได้ ${fmtNum(monthSum.qty)} ${unit} · ` : ''}จากบัตรสต็อกของรหัสชุด${monthSum.voided ? ` · ไม่นับใบยกเลิก ${fmtNum(monthSum.voided)} ใบ` : ''}`
                    : (salesUnknownWhy || 'ยังไม่รู้')}</li>
                  {sales && sales.length === 0 && !salesErr && <li>รายการขาย (จอ ZORT ขึ้น ไม่มีข้อมูล): {ขายชุดว่างเพราะ}</li>}
                </ul>
              </ZortLookFold>
  )

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'lg:!pr-[39px]' : ''}`}>{/* ภาพ ZORT /Bundle/Details?&id=1039179 19 ธ.ค. 16:0x (อ่านอย่างเดียว): การ์ดจบขวา x1395 (ของเรา 1410) ⇒ โหมด ZORT เว้นขวา 39 */}
      <Link href="/core/bundles" className={ZORT_BACK_LINK}>{เหมือนZORT ? '‹' : '←'} สินค้าเป็นชุด</Link>

      {error && <ErrorBox title="ดึงข้อมูลชุดไม่ได้">{error}</ErrorBox>}
      {loading && !bundle && <LoadingState />}

      {!loading && !bundle && !error && (
        <div className="bg-white border border-gray-200 rounded-md p-6 mt-3 text-[12.5px] text-gray-500">
          ไม่พบชุดรหัส <b>{sku}</b> ในคลังของเรา — อาจถูกลบที่ ZORT หรือรหัสพิมพ์ผิด
        </div>
      )}

      {bundle && (
        <>
          {/* หัวจอแบบ ZORT: "รายละเอียดสินค้า <ชื่อชุด>" + Share Link มุมขวา (ผังเดียวกับหน้ารายละเอียดสินค้า) */}
          <PageHead
            title={`รายละเอียดสินค้า ${bundle.name || sku}`}
            actions={
              เหมือนZORT
                /* 📏 ZORT มุมขวาเป็นลิงก์เล็กสีเทา "Share Link" มีไอคอนแชร์ (ภาพ /Bundle/Details 20 ต.ค. 2569) — ของเราทำงานเดิม (คัดลอกลิงก์) แค่หน้าตา */
                ? <button type="button" onClick={() => { navigator.clipboard?.writeText(window.location.href).catch(() => {}) }}
                    className={`${SHARE_LINK_Z} relative right-[7px] -top-[10px]`} title="คัดลอกลิงก์หน้านี้"><IconShare />Share Link{/* 20 ธ.ค. ภาพ ZORT bd_z2: Share Link ซ้าย 7 สูงขึ้น 10 (เฉพาะจอนี้) */}</button>
                : <BtnGhost onClick={() => { navigator.clipboard?.writeText(window.location.href).catch(() => {}) }}>
                  คัดลอกลิงก์หน้านี้
                </BtnGhost>
            }
          />
          {/* ── (1) ปุ่มบนสุด 6 ปุ่มเหมือน ZORT ────────────────────────────────
              🔴 ทุกปุ่มต้อง "ทำอะไรจริง" หรือ "พาไปหน้าที่บอกว่าติดอะไร"
                 ห้ามมีปุ่มที่กดแล้วไม่เกิดอะไร — คนใช้จะกดซ้ำแล้วนึกว่าระบบพัง */}
          {/* 📐 โหมดเหมือน ZORT: แถวปุ่มห่างหัวจอ 25 · ห่างการ์ด 25 (ภาพ /Bundle/Details 20 ต.ค. 2569 · ปุ่ม y=204 การ์ด y=282 ที่ภาพ 1600)
               เดิมได้ระยะถูกโดยบังเอิญเพราะปุ่มคัดลอกลิงก์ตัวใหญ่ดันหัวจอสูง — พอย่อเป็นลิงก์เล็ก ทั้งแถวขึ้นไป 14px */}
          <div className={`flex flex-wrap items-center gap-2 ${เหมือนZORT ? 'mt-[27px] mb-[23px] !gap-[4px]' : 'mt-3'}`}>{/* 18 ธ.ค. zrows ZORT: ปุ่ม y163 ห่างกัน 4 · กว้าง 71/67/70/115/142/150 */}
            {/* 🔑 ปุ่มแก้ไขชี้หน้าจริงแล้ว (ใบงาน t_mv4hthvf) — เส้น `?updatebundle=1` ตอบ 405
                บน production แล้ว ยืนยันด้วยตัวควบคุมลบ `updatebundlezzz=1` ที่ตอบ fallthrough
                ⚠️ ปุ่มลบยังชี้ `/core/soon/` อยู่โดยตั้งใจ — จอลบยังไม่ได้ทำ (คนละใบ) */}
            {/* โหมดเหมือน ZORT: ไอคอนหน้าคำแบบ ZORT (ดินสอ · ถังขยะ · เครื่องพิมพ์) */}
            <Link href={`/core/bundles/${encodeURIComponent(sku)}/edit`} className={`${ปุ่มZ} inline-flex items-center gap-1 ${เหมือนZORT ? 'w-[74px] justify-center whitespace-nowrap !px-0' : ''}`}>{เหมือนZORT && <IconEditBox />}แก้ไข</Link>
            <Link href="/core/soon/bundle-delete" className={`${ปุ่มลบZ} inline-flex items-center gap-1 ${เหมือนZORT ? 'w-[58px] mr-[6px] justify-center whitespace-nowrap !px-0' : ''}`}>{เหมือนZORT && <IconTrash />}ลบ</Link>

            <span className="relative">
              <button type="button" onClick={() => setMenu(menu === 'cmd' ? '' : 'cmd')}
                className={`${ปุ่มZ} ${เหมือนZORT ? 'inline-flex items-center justify-center w-[70px] whitespace-nowrap !px-0' : ''}`}>
                คำสั่ง<ลูกศรลง />
              </button>
              {menu === 'cmd' && (
                <span className="absolute left-0 top-full mt-1 z-20 w-[230px] bg-white border border-gray-200 rounded-lg shadow-[0_12px_32px_-12px_rgba(15,23,42,0.3)] py-1 block">
                  {/* ✅ ZORT มี doSell() เปิดบิลขายจากหน้านี้ — ของเราพาไปเครื่องคิดเงินพร้อมเติมรหัสให้ */}
                  <Link href={`/core/pos?sku=${encodeURIComponent(sku)}`} className="block px-3.5 py-2 text-[12.5px] text-gray-800 hover:bg-gray-50">ขายสินค้า (เปิดบิล)</Link>
                  {/* c15 31 ธ.ค. (ตรวจ2 ข้อ D): เดิมลิงก์ /core/stock?q=<รหัสชุด> ได้ 0 รายการ ทางตัน ⇒ ปิดพร้อมเหตุ (คงเหลือรายคลังของชุดอยู่ในหน้านี้แล้ว) */}
                  <span title="ยังทำไม่ได้ — รหัสชุดไม่อยู่ในรายการคลังสินค้า (ค้นรหัสชุดในจอคลังแล้วไม่เจอ) · ดูคงเหลือรายคลังของชุดได้ในหน้ารายละเอียดชุดนี้" className="block px-3.5 py-2 text-[12.5px] text-gray-300 cursor-not-allowed">ดูในจอคลังสินค้า</span>
                  <button type="button" onClick={() => { navigator.clipboard?.writeText(sku).catch(() => {}); setMenu('') }}
                    className="block w-full text-left px-3.5 py-2 text-[12.5px] text-gray-800 hover:bg-gray-50">คัดลอกรหัสชุด</button>
                </span>
              )}
            </span>

            <span className="relative">
              <button type="button" onClick={() => setMenu(menu === 'print' ? '' : 'print')}
                className={`${ปุ่มZ} inline-flex items-center gap-1 ${เหมือนZORT ? 'w-[115px] justify-center whitespace-nowrap !px-0' : ''}`}>
                {เหมือนZORT && <IconPrint />}พิมพ์เอกสาร{!เหมือนZORT && <ลูกศรลง />}
              </button>
              {menu === 'print' && (
                <span className="absolute left-0 top-full mt-1 z-20 w-[230px] bg-white border border-gray-200 rounded-lg shadow-[0_12px_32px_-12px_rgba(15,23,42,0.3)] py-1 block">
                  {/* c15 31 ธ.ค. (ตรวจ2 ข้อ E): เดิมลิงก์ /core/stock/print?sku=<รหัสชุด> ขึ้น "ZORT ไม่มีสินค้ารหัสนี้" + 500 ⇒ ปิดพร้อมเหตุเดียวกับ ⋮ พิมพ์ในรายการชุด */}
                  <span title="ยังทำไม่ได้ — ยังไม่มีหน้าพิมพ์ของสินค้าเป็นชุด" className="block px-3.5 py-2 text-[12.5px] text-gray-300 cursor-not-allowed">พิมพ์ฉลากบาร์โค้ด</span>
                </span>
              )}
            </span>

            <Link href="/core/soon/bundle-push-marketplace" className={`${ปุ่มZ} ${เหมือนZORT ? 'inline-flex items-center justify-center w-[142px] whitespace-nowrap !px-0' : ''}`}>อัพเดทช่องทางอื่น<ลูกศรลง /></Link>
            <Link href="/core/soon/bundle-activity" className={ปุ่มZ}>ดูกิจกรรมของรายการ</Link>
            {/* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — ZORT /Bundle/Details ไม่มี (อ่านปุ่มทั้งหน้า) */}
          </div>

          {/* 🗂 ลำดับส่วนตาม ZORT /Bundle/Details (อ่านจอจริง 16 ต.ค. 2569): การ์ด 3 ใบ → ข้อมูลชุด → สินค้าในชุด → กราฟยอดขาย → คงเหลือรายคลัง → รายการขาย */}
          {/* ── (2) การ์ดบนสุด 3 ใบ ────────────────────────────────────────── */}
          {/* 📐 โหมดเหมือน ZORT — วัด DOM /Bundle/Details = ผังเดียวกับ /Product/Details (19 ต.ค. 2569):
              การ์ดขาว ช่องใน 20 · วงไอคอน 48 · ป้าย Boon 14 w500 · ค่า Lato 30 w600 · คงเหลือ #2f8dde · พร้อมขาย #13af82 · ยอดขาย #4165ed
              หมายเหตุใต้ค่าของแต่ละการ์ด (ซิงก์เมื่อไหร่ · พร้อมขายของ API ต่างจากจอ ZORT · ที่มายอดขาย) ย้ายไปพับใต้การ์ด ไม่ถอด */}
          {เหมือนZORT && (
            <>
              {/* 🧩 ใช้การ์ดร่วม ZortKpiCards (เดิมเขียนซ้ำในจอนี้ — กฎข้อ 5) ⇒ ได้ไอคอนเส้นวาดเองชุดเดียวกับจอสินค้า/หมวด/คลัง */}
              <div className="mt-3">
                <ZortKpiCards ชิดเลข items={([
                  /* ⚖️ CEO ใบ 1208-225130 (เอา ข): จอ ZORT ขึ้น N/A ให้สินค้าเป็นชุด ⇒ การ์ดโชว์ N/A ตาม ZORT
                     ค่าที่เราคำนวณจาก API ไม่ลบ — ย้ายไป ⓘ ท้ายจอ (พับที่มาการ์ด) + ชี้เมาส์ที่การ์ด */
                  /* ⚖️ คุณ1 ใบ 1219-1630 (แทน 1208-225130 เฉพาะการ์ดนี้): ZORT 19 ธ.ค. โชว์เลขแล้ว ⇒ คงเหลือใช้เลขที่ ZORT API ส่งเอง (งาน bundle-stock-sync)
                     หลักฐานอ่านอย่างเดียว 19 ธ.ค. 16:4x: 00073-20/30/22/25-KK จอ ZORT 18/12/0/1 SET = API 18/12/0/1 ตรง 4/4 ⇒ โชว์ · ไม่มีเลข ⇒ N/A เดิม */
                  ['สินค้าคงเหลือ', '#ebf6ff', '#2f8dde', '▦', typeof bundle.onhand === 'number' ? `${fmtNum(bundle.onhand)} ${unit}` : 'N/A'],
                  /* พร้อมขายคง N/A: จอ ZORT -3/-3/-6/-3 แต่ API ส่ง 0/0/-3/0 ไม่ตรง 4/4 (คุณ1 ข้อ 2 ไม่ตรงแม้ชุดเดียว ⇒ คง N/A) */
                  ['สินค้าพร้อมขาย', '#cefff1', '#13af82', '✓', 'N/A'],
                  ['ยอดขายเดือนนี้ (บาท)', '#d0daff', '#4165ed', '฿', monthSum.amount !== null ? (monthSum.amount === 0 ? '-' : fmtMoney(monthSum.amount)) : (salesUnknownWhy ? 'ยังไม่รู้' : '—')], /* ZORT: ยอด 0 ขึ้น '-' (ภาพปล่อย POST 7 ธ.ค.) · ไม่รู้ยังเป็น ยังไม่รู้/— */
                ] as const).map(([ป้าย, วง, สี, รูป, ค่า]) => ({ ป้าย, วง, สี, รูป, ว่าง: ค่า === '—',
                  เหตุ: ป้าย === 'สินค้าคงเหลือ' ? (typeof bundle.onhand === 'number' ? 'คงเหลือจาก ZORT API (ซิงก์ชั่วโมงละครั้ง) · เทียบจอ ZORT 4 ชุดตรงกัน 19 ธ.ค.' : 'ZORT API ไม่ส่งยอดคงเหลือของชุดนี้')
                    : ป้าย === 'สินค้าพร้อมขาย' ? `ค่าที่เราคำนวณจาก API: ${typeof bundle.available === 'number' ? `${fmtNum(bundle.available)} ${unit}` : '—'} (จอ ZORT ขึ้น N/A)` : undefined,
                  /* 7 ธ.ค.: ภาพ ZORT ที่ปล่อย POST อ่านรายงาน (CEO ใบ 1207-060047) มีค่าการ์ดแล้ว ⇒ ถอดโซน POST */
                  ค่า }))} />
              </div>
              {/* CEO 1208-225130: ที่มาการ์ด (รวมคำเตือนพร้อมขาย 0) ไปอยู่ ⓘ ท้ายจอเสมอ */}<div aria-hidden className="h-[19px]" />{/* 19 ธ.ค. การ์ด ชิดเลข เตี้ยลง 6 ⇒ เว้นเพิ่ม 6 กล่องข้อมูลอยู่ที่เดิม */}{/* ภาพ ZORT 8 ธ.ค. 23:28: การ์ด→กล่องข้อมูลชุด ห่าง 30 (เดิมบรรทัดพับกินที่นี้) */}
            </>
          )}
          {!เหมือนZORT && <div className="flex flex-wrap gap-3 mt-3">
            <Card
              label="สินค้าคงเหลือ"
              value={typeof bundle.onhand === 'number' ? `${fmtNum(bundle.onhand)} ${unit}` : '—'}
              tone={Number(bundle.onhand) < 0 ? 'red' : undefined}
              note={stock.state === 'ok' ? `ซิงก์จาก ZORT ${agoText(stock.ageMinutes)}` : undefined}
            />
            <Card
              label="สินค้าพร้อมขาย"
              value={typeof bundle.available === 'number' ? `${fmtNum(bundle.available)} ${unit}` : '—'}
              tone={Number(bundle.available) < 0 ? 'red' : bundle.available === 0 ? 'amber' : undefined}
              /* 🔴 **แก้ข้อความเดิม 15 ก.ย. 2569 (ใบ t_mu2p83ql)** — เดิมเขียนว่า
                     "ZORT API ไม่ส่งค่าติดลบของช่องนี้" ⇒ **ไม่จริงทั้งหมด**
                     เทียบทั้ง 360 ชุดกับจอ ZORT แล้วพบว่า API ส่งค่าติดลบมาก็มี
                     และค่าที่ส่งมาก็ **ไม่ตรงกับจอ ZORT** ในหลายชุด (จอต่ำกว่าเสมอเมื่อต่าง)
                  ⚠️ ห้ามฝังจำนวนชุดลงข้อความ — เลขจะเก่าเงียบ ๆ (เคยโดนทักมาแล้ว) ⇒ อ้างเหตุการณ์ + วันที่ */
              note={bundle.available === 0
                ? '⚠️ 0 อาจหมายถึงติดลบ — เทียบทั้ง 360 ชุดกับจอ ZORT แล้ว (15 ก.ย. 2569) ส่วนใหญ่ของชุดที่ขึ้น 0 ตรงนี้ จอ ZORT แสดงค่าติดลบ'
                : '⚠️ ตัวเลขนี้มาจาก ZORT API — เทียบกับจอ ZORT แล้ว (15 ก.ย. 2569) บางชุดจอ ZORT ต่ำกว่านี้'}
            />
            {/* 🔴 ยอดขายเดือนนี้ — จากบัตรสต็อกของชุด · **ข้อมูลไม่ครบ ⇒ "ยังไม่รู้" ห้ามเขียน 0 บาท** */}
            <Card
              label={`ยอดขายเดือนนี้ (บาท) · ${monthLabel(now.getFullYear(), now.getMonth(), false)}`}
              value={monthSum.amount !== null ? fmtMoney(monthSum.amount) : undefined}
              unknown={salesUnknownWhy || undefined}
              note={monthSum.amount !== null
                ? `${monthSum.qty ? `ขายได้ ${fmtNum(monthSum.qty)} ${unit} · ` : ''}จากบัตรสต็อกของรหัสชุด`
                  + (monthSum.voided ? ` · ไม่นับใบยกเลิก ${fmtNum(monthSum.voided)} ใบ` : '')
                : undefined}
            />
          </div>}

          {/* 🔴 ยอดขายเดือนนี้เป็น 0 แล้วชุดนี้ไม่เคยขายเลย — ต้องบอกว่า "ตรวจแล้ว" ไม่ใช่ปล่อยให้เดา
                 (ต่างจากกรณีอ่านไม่ได้ ซึ่งการ์ดจะขึ้นเหตุผลแทนตัวเลขอยู่แล้ว) */}
          {/* โหมดเหมือน ZORT: ข้อความนี้อยู่ในบรรทัดพับใต้การ์ดแล้ว (บรรทัดสรุปบอกว่า "ยังไม่เคยขาย") */}
          {!เหมือนZORT && monthSum.amount === 0 && sales && sales.length === 0 && (
            <div className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mt-2 leading-relaxed">
              ℹ️ <b>ไม่มีข้อมูลรายการขายของชุดจาก ZORT API</b> — ZORT กระจายชุดเป็นรหัสลูกตอนส่งผ่าน API จึงไม่มีแถวขายของรหัสชุด (จอ ZORT เห็นว่ามีขาย · ตรวจ 30 พ.ย. 2569)
              {' '}บัตรสต็อกของรหัสชุดนี้ไม่มีแถวขายเลย ({unit}ที่มีในคลังยังอยู่ครบ)<br />
              ⚠️ อ่านได้แค่เรื่อง<b>การขาย</b>เท่านั้น — บัตรสต็อกของชุดไม่มีการเคลื่อนไหวชนิดอื่นเลย
              {' '}⇒ <b>ห้ามอ่านว่า &ldquo;ชุดนี้ไม่มีของ&rdquo;</b>
            </div>
          )}
          {monthSum.amount === 0 && sales && sales.length > 0 && lastSold && (
            <p className="text-[12.5px] text-gray-500 mt-2 leading-relaxed">
              เดือนนี้ยังไม่มีการขาย — ขายล่าสุดเมื่อ <b>{thaiDate(lastSold)}</b> (มีประวัติขายรวม {fmtNum(sales.length)} แถว)
            </p>
          )}

          {/* 🧭 โหมดเหมือน ZORT: ผังการ์ดข้อมูลชุดตาม DOM /Bundle/Details (อ่าน 19 ต.ค. 2569 ไม่คลิก)
                การ์ด p 20 · radius 6 · ไม่มีเงา/ขอบ · รูป col-3 (กล่อง 155×104) · เนื้อหา col-9
                ชื่อ Kanit 16/500 #3e3e3e + ป้ายสถานะเม็ดยา Kanit 16/500 #1f9070 บน #ceFFF1
                ป้ายช่อง Boon 14 #868e96 · ค่า Lato 18/700 #3e3e3e · QR 150 + บาร์โค้ดใต้ QR
                **ตารางสินค้าในชุดอยู่ในการ์ดเดียวกัน คอลัมน์เดียวกับข้อมูล** (ไม่ใช่ใต้การ์ด) */}
          {เหมือนZORT ? (
            /* 📏 DOM /Bundle/Details 21 ต.ค. 2569: การ์ด KPI → กล่องข้อมูลชุด ZORT ห่าง 31 ของเรา 24 ⇒ mt 31 (รอบแรกใส่ 51 ผิด: ตัววัดฝั่ง ZORT หยิบกล่องในที่เยื้องช่องใน 20 ไม่ใช่ขอบการ์ด — ภาพยืนยัน 31)
               · เว้นแต่พร้อมขาย 0 (กล่องพับคำเตือนอยู่ใต้การ์ด กินที่แทนแล้ว) คงเดิม 24 */
            <div className={`bg-white rounded-[6px] p-5 ${bundle.available === 0 ? 'mt-3' : 'mt-[31px]'} grid grid-cols-[calc(25%+4px)_1fr]`}>{/* 18 ธ.ค. opos: ช่องข้อมูล ZORT x539 ของเรา 543 */}
              <div className="pr-[30px]">
                {/* 📏 DOM ZORT 20 ต.ค. 2569 (จอ 1280 CSS · dpr 1.25): รูปเต็มคอลัมน์ 219×146 (3:2) · ไม่มีรูป = กล่องเทาพร้อมไอคอนรูป (วาดเอง) */}
                {img
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={img} alt="" className="w-full aspect-[3/2] object-cover bg-white" />
                  : <span aria-hidden className="w-full aspect-[3/2] bg-[#e9e9e9] grid place-items-center">
                      <svg width="64" height="50" viewBox="0 0 64 50" fill="none" stroke="#a6a6a6" strokeWidth="3"><rect x="2" y="2" width="60" height="46" /><circle cx="20" cy="17" r="5" fill="#a6a6a6" stroke="none" /><path d="M6 44l18-18 10 10 8-8 16 16" strokeLinejoin="round" /></svg>
                    </span>}
              </div>
              <div className="min-w-0">
                <div className="flex gap-4">
                  <div className="min-w-0 flex-1">
                    <h1 className={`${ZORT_INFO_NAME} mt-0 mb-[25px] pl-[3px] flex flex-wrap items-center gap-0`}>
                      {bundle.name || sku}
                      <span className={`font-['Kanit',sans-serif] text-[16px] font-medium rounded-[24px] px-3 leading-[24px] ml-[4px] relative top-[-2px] ${
                        bundle.active === false ? 'text-gray-600 bg-gray-100' : 'text-[#1f9070] bg-[#ceFFF1]'
                      }`}>
                        {bundle.active === false ? 'ปิดการใช้งาน' : 'เปิดการใช้งาน'}
                      </span>{/* 1 ม.ค. c2 แถว 65 (วัด3 s0745/z65): ตัวป้าย ZORT เริ่ม x889 บน y370 · ของเรา x885 y375 ⇒ ml-[4px] + top 3→-2 */}
                    </h1>
                    <div className="grid grid-cols-[289px_1fr] gap-y-[13px] pl-[3px] font-['Boon',sans-serif]">{/* 6 ธ.ค. ภาพ ZORT: คอลัมน์ราคาขายเริ่ม +293 จากรหัสสินค้า */}
                      <div>
                        <p className={ZORT_INFO_LABEL}>รหัสสินค้า</p>
                        <p className={ZORT_INFO_VALUE}>{bundle.sku}</p>
                      </div>
                      <div>
                        <p className={ZORT_INFO_LABEL}>ราคาขาย</p>
                        <p className={ZORT_INFO_VALUE}>
                          {typeof bundle.sellprice === 'number' ? `${fmtMoney(bundle.sellprice)} บาท` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className={ZORT_INFO_LABEL}>วันหมดอายุรายการ</p>
                        <p className={ZORT_INFO_VALUE}>-</p>
                      </div>
                    </div>
                  </div>
                  <div className="pt-[45px] -mb-[10px]">{/* 18 ธ.ค. ภาพ: QR ZORT ต่ำกว่า 5 · บาร์โค้ดห่าง QR 17 กว้างเต็ม 263 */}<SkuCodes sku={sku} ชนิด="ชุด" แบบZORT โน้ตข้าง โน้ตพับ ยืดบาร์โค้ด ห่างบาร์โค้ด={17} บาร์โค้ด={{ w: 263, h: 46 }} /></div>
                </div>
              {ตารางในชุด}
              </div>
            </div>
          ) : (<>
          <div className="bg-white border border-gray-200 rounded-md p-5 mt-3 flex flex-wrap gap-6">
            {img
              ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt="" className="w-[180px] h-[130px] rounded border border-gray-200 object-cover bg-white" />
              )
              : <span className="block w-[180px] h-[130px] rounded border border-gray-200 bg-gray-100" />}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[20px] font-semibold text-gray-900">{bundle.name || sku}</h1>
                <span className={`text-[11.5px] font-semibold rounded px-2 py-0.5 ${
                  bundle.active === false ? 'text-gray-600 bg-gray-100' : 'text-emerald-800 bg-emerald-100'
                }`}>
                  {bundle.active === false ? 'ปิดการใช้งาน' : 'เปิดการใช้งาน'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-3 mt-4 max-w-[560px]">
                <div>
                  <p className="text-[12.5px] text-gray-500">รหัสสินค้า</p>
                  <p className="text-[15px] text-gray-900">{bundle.sku}</p>
                </div>
                <div>
                  <p className="text-[12.5px] text-gray-500">ราคาขาย</p>
                  <p className="text-[15px] text-gray-900">
                    {typeof bundle.sellprice === 'number' ? `${fmtMoney(bundle.sellprice)} บาท` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-gray-500">วันหมดอายุรายการ</p>
                  <p className="text-[15px] text-gray-400">-</p>
                </div>
              </div>
            </div>

            {/* ── (3) QR + บาร์โค้ด มุมขวาบนเหมือน ZORT ── */}
            <SkuCodes sku={sku} ชนิด="ชุด" />
          </div>

          {ตารางในชุด}
          </>)}

          {/* ── (4) กราฟยอดขายรายเดือน ─────────────────────────────────────── */}
          {/* 📐 โหมดเหมือน ZORT (/Bundle/Details 30 พ.ย. 2569): การ์ดคู่ ยอดขาย | จำนวนสินค้าคงเหลือ รายคลัง · คำอธิบายยาวไปหลัง ⓘ (CEO 09:27) */}
          <div className={เหมือนZORT ? 'grid grid-cols-1 lg:grid-cols-2 gap-[30px] mt-[30px] items-start' : undefined}>
          <div className={เหมือนZORT ? 'relative bg-white rounded-[6px] shadow-sm p-5 h-[428px]' : undefined}>
          <div className={`flex flex-wrap items-center justify-between gap-2 ${เหมือนZORT ? 'relative z-10' : 'mt-5 mb-2'}`}>
            {/* 📐 ภาพ ZORT 19 ธ.ค. 16:36: จอนี้วงเล็ก 26 (x254–280 · บนสุด = ขอบในการ์ด) ชื่อเริ่ม x294 กลางวง ไม่จัดกลางกับช่องเลือก ⇒ self-start ยก 5 (วัดเครื่องวัดทางการ) */}
            {เหมือนZORT ? <span className="self-start -mt-[5px]"><ZortCardTitle รูป="↗" วงเล็ก>ยอดขาย</ZortCardTitle></span> : <p className="text-[15px] font-semibold text-gray-900">ยอดขายรายเดือน (ย้อนหลัง 6 เดือน)</p>}
            {เหมือนZORT && <select disabled title="ยอดขายรายเดือน ย้อนหลัง 6 เดือน (มุมมองเดียวที่ทำได้)" className="text-[16px] border border-[#adb5bd] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[136px] disabled:opacity-100"><option>ยอดขาย</option></select>}
            {/* 🔴 **ไม่มีปุ่ม "ดูกราฟ" อีกแล้ว** — เดิมต้องกดเพราะยิงเดือนละครั้ง 6 ครั้ง
                   ตอนนี้คิดจากแถวขายที่หน้านี้โหลดมาอยู่แล้ว ⇒ ขึ้นเองทันที ไม่มีการยิงเพิ่ม */}
            <span className={`text-[11.5px] text-gray-400 ${เหมือนZORT ? 'zort-note-inline' : ''}`}>จากบัตรสต็อกของรหัสชุด — ไม่ต้องกดโหลด</span>
          </div>
          {เหมือนZORT && (sales || salesErr) && <BundleSalesChartZ ชื่อ={bundle.name || sku} ชุด={ชุดกราฟZ} ลูกศร={{ ถอยได้: มีขายเก่ากว่าZ, เหตุถอยไม่ได้: เหตุถอยไม่ได้Z, ถอยแล้ว: ถอยกราฟ, ถอย: () => setถอยกราฟ((n) => n + 1), หน้า: () => setถอยกราฟ((n) => Math.max(0, n - 1)) }} />}
          {/* คำเตือน "ทั้งหมดยังไม่รู้ยอด" ต้องเห็นเสมอ (ห้ามซ่อนหลัง ⓘ) — วางใต้แกนเดือน */}
          {เหมือนZORT && (sales || salesErr) && chartKnown === 0 && (
            <p className="absolute left-[50px] right-5 top-[352px] text-[11.5px] text-amber-800 leading-snug">⚠️ ยังไม่รู้ยอดทุกเดือน — เส้นว่าง <b>ไม่ใช่ 0 บาท</b>{salesUnknownWhy ? ` (${salesUnknownWhy})` : ''}</p>
          )}
          {เหมือนZORT && !sales && !salesErr && <p className="text-[12.5px] text-gray-400 mt-6">กำลังอ่านรายการขายของชุดนี้…</p>}
          {!เหมือนZORT && <div className="bg-white border border-gray-200 rounded-md p-4">
            {!sales && !salesErr && <p className="text-[12.5px] text-gray-400">กำลังอ่านรายการขายของชุดนี้…</p>}
            {(sales || salesErr) && (
              <>
                {/* 🔴 เดือนที่ไม่รู้ **ห้ามวาดเป็นแท่งศูนย์** — แท่งเตี้ยอ่านได้ว่า "ขายได้น้อย"
                       ⇒ ใช้แถบลายเทา + ขีด แทน เพื่อให้ต่างจาก "ขายได้ 0 จริง" ชัดเจน */}
                <div className="flex items-end gap-3 h-[150px]">
                  {chart.map((s) => (
                    <div key={s.key} className="flex-1 flex flex-col items-center justify-end h-full">
                      {s.amount === null
                        ? (
                          <span className="w-full rounded-t bg-[repeating-linear-gradient(45deg,#e5e7eb,#e5e7eb_4px,#f3f4f6_4px,#f3f4f6_8px)] border border-gray-300"
                            style={{ height: '18px' }} title="ยังไม่รู้ยอดของเดือนนี้ — ไม่ใช่ 0 บาท" />
                        )
                        : (
                          <>
                            <span className="text-[10px] text-gray-500 mb-0.5">{fmtMoney(s.amount)}</span>
                            <span className="w-full rounded-t bg-[#4165ed]"
                              style={{ height: `${Math.max(3, (s.amount / chartMax) * 110)}px` }} />
                          </>
                        )}
                      <span className="text-[11.5px] text-gray-500 mt-1 whitespace-nowrap">{s.label}</span>
                      {s.amount === null && <span className="text-[10px] text-gray-400">ยังไม่รู้</span>}
                    </div>
                  ))}
                </div>
                <p className={`text-[12.5px] text-gray-500 mt-3 leading-relaxed ${เหมือนZORT && chartKnown !== 0 ? 'zort-note' : ''}`}>
                  {chartKnown === 0
                    ? <>⚠️ <b>ทั้ง 6 เดือนยังไม่รู้ยอด</b> — แถบลายเทาคือ &ldquo;ยังไม่รู้&rdquo; <b>ไม่ใช่ 0 บาท</b>{salesUnknownWhy ? ` (${salesUnknownWhy})` : ''}</>
                    : <>แท่งเตี้ยสุด = เดือนนั้น<b>ไม่มีการขายจริง</b> · แถบลายเทา = <b>ยังไม่รู้ยอด ไม่ใช่ 0 บาท</b></>}
                  <br />
                  {/* 🔑 ที่มาของตัวเลข — คนอ่านต้องรู้ว่านับจากอะไร ไม่ใช่เชื่อแท่งกราฟลอย ๆ */}
                  นับจาก<b>แถวขายในบัตรสต็อกของรหัสชุด</b> (ZORT บันทึกการขายชุดไว้ที่รหัสชุด ไม่ใช่รหัสลูก)
                  {' '}⇒ <b>ไม่นับซ้ำกับชิ้นส่วน</b> · ตรวจแล้วให้เลขเดียวกับรายงานของ ZORT เอง (15 ก.ย. 2569)
                </p>
              </>
            )}
          </div>}

          {/* ── (5) คงเหลือรายคลัง ─────────────────────────────────────────── */}
          </div>
          <div className={เหมือนZORT ? 'bg-white rounded-[6px] shadow-sm p-5 min-h-[388px]' : undefined}>
          <div className={`flex flex-wrap items-center justify-between gap-2 ${เหมือนZORT ? 'mb-3' : 'mt-5 mb-2'}`}>
            {/* 📐 ภาพ ZORT 19 ธ.ค. 16:36: วงเล็ก 26 (x851–878 y929–955) ปุ่มรายละเอียดบนสุด = ขอบในการ์ด */}
            {เหมือนZORT ? <span className="self-start -mt-[6px]"><ZortCardTitle รูป="▦" วงเล็ก>จำนวนสินค้าคงเหลือ รายคลัง</ZortCardTitle></span> : <p className="text-[15px] font-semibold text-gray-900">จำนวนคงเหลือ รายคลัง</p>}
            {เหมือนZORT
              ? <button type="button" onClick={loadWarehouses} disabled={wh === null && !whErr} title="ถาม ZORT รายคลังอีกครั้ง" className="self-start text-[12px] border border-[#adb5bd] rounded-[4px] px-2 h-[28px] bg-white text-[#3e3e3e] hover:bg-gray-50 disabled:opacity-50">รายละเอียด</button>
              : <BtnGhost onClick={loadWarehouses} disabled={wh === null && !whErr}>ถาม ZORT อีกครั้ง</BtnGhost>}
          </div>
          {/* ⚖️ CEO 1208-225130: จอ ZORT ขึ้น 'ไม่มีข้อมูล' ⇒ โชว์ตาม ZORT · ตาราง+คำเตือนเดิมทั้งก้อนย้ายเข้า ⓘ (ไม่ลบ) */}
          {เหมือนZORT && <p className="relative top-[5px] text-center font-['Kanit',sans-serif] font-normal text-[14px] text-[#3e3e3e] mt-[15px] mb-0">ไม่มีข้อมูล</p>}{/* 19 ธ.ค. ภาพ bdt: ZORT ตัวหนากว่า Kanit ~15 */}
          <ZortLookFold tone="gray" ซ่อนได้ สรุป="ⓘ คงเหลือรายคลังจาก ZORT API (จอ ZORT ขึ้น ไม่มีข้อมูล)">
          {whErr && <ErrorBox title="ถามคงเหลือรายคลังไม่ได้">{whErr}</ErrorBox>}
          <TableWrap>
            <table className="w-full min-w-[520px]">
              <thead className="bg-white border-b border-gray-200">
                <tr>
                  <th className={TH}>คลัง / สาขา</th>
                  <th className={THR}>คงเหลือ</th>
                  <th className={THR}>พร้อมขาย</th>
                </tr>
              </thead>
              <tbody>
                {wh === null && !whErr && (
                  <tr><td colSpan={3} className="px-3 py-4 text-[12.5px] text-gray-400">กำลังถาม ZORT รายคลัง…</td></tr>
                )}
                {wh?.map((w) => {
                  /* 🔴 **เหตุผลต้องอยู่ติดแถวของคลังนั้น ไม่ใช่รวมไว้ย่อหน้าเดียวใต้ตาราง**
                     ขีดเปล่า ๆ สามแถวเหมือนกันหมด อ่านไม่ออกว่าคลังไหนถูกปฏิเสธ
                     คลังไหน ZORT เงียบไปเลย — สองอย่างนี้ต้องไล่ต่อคนละทาง */
                  const denied = w.stock === null && w.available === null && w.zortDesc
                  const silent = w.stock === null && w.available === null && !w.zortDesc
                  return (
                    <tr key={w.code} className="border-b border-[#e8ecf8] last:border-0 align-top">
                      <td className={TD}>
                        {w.name} <span className="text-gray-400">({w.code})</span>
                        {w.isPos === false && <span className="text-gray-400"> · โกดัง</span>}
                        {/* ข้อความของ ZORT เองสำหรับคลังนี้ — จากคำตอบรอบนี้ ไม่ใช่คำบอกเล่า */}
                        {/* 🔴 **แก้ถ้อยคำ 15 ก.ย. 2569 (ใบ t_mu2p83ql)** — เดิมเขียนว่า "ZORT ไม่ให้สิทธิ์ดูคลังนี้"
                               ทดสอบแล้วพบว่า **ZORT ตอบ 'Access Denied.' เหมือนกันเป๊ะให้กับรหัสคลังที่ไม่มีอยู่จริง**
                               (ยิง `?zortbundle=<sku>&wh=ZZZ` 15 ก.ย. ได้ resCode 100 · 'Access Denied.' เท่ากัน)
                               ⇒ ข้อความนี้ **แยกไม่ได้** ว่า "ไม่มีสิทธิ์" หรือ "ไม่มีคลังนี้"
                               ที่ยังพูดได้คือ: รหัสคลังนี้มาจาก `?list=warehouses` ของร้านเอง และเราดูตัวเลขของมันไม่ได้ */}
                        {denied && (
                          <span className={`block text-[11.5px] text-amber-800 mt-0.5 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
                            🔐 ดูตัวเลขของคลังนี้ไม่ได้ — ZORT ตอบว่า
                            {' '}<span className="font-mono">&ldquo;{w.zortDesc}&rdquo;</span>
                            {w.zortCode && <span className="text-gray-400"> (resCode {w.zortCode})</span>}
                            <br /><span className="text-amber-700">⇒ ไม่ใช่ว่าคลังนี้ไม่มีของ — เรายังดูไม่ได้</span>
                            <br /><span className="text-gray-500">
                              ⚠️ ข้อความเดียวกันนี้ ZORT ตอบให้กับ<b>รหัสคลังที่ไม่มีอยู่จริง</b>ด้วย (ทดสอบ 15 ก.ย. 2569)
                              {' '}⇒ อ่านได้แค่ว่า <b>ผู้ใช้ API รายนี้เข้าถึงคลังนี้ไม่ได้</b> ห้ามอ่านเลยไปกว่านี้
                            </span>
                          </span>
                        )}
                        {silent && (
                          <span className={`block text-[11.5px] text-gray-500 mt-0.5 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
                            ⚠️ ZORT ไม่ส่งตัวเลขของคลังนี้มา <b>และไม่ได้บอกเหตุผล</b> — ยังไม่รู้ว่าเพราะอะไร
                          </span>
                        )}
                        {w.error && (
                          <span className="block text-[11.5px] text-red-700 mt-0.5">ถามคลังนี้ไม่สำเร็จ: {w.error}</span>
                        )}
                      </td>
                      {/* 🔴 null = ZORT ไม่ส่งมา ⇒ "—" **ห้ามเขียน 0** */}
                      <td className={TDR} data-zone={เหมือนZORT ? 'ค่าคงเหลือรายคลัง — ข้อมูลจาก API (ZORT ขึ้นไม่มีข้อมูล · CEO ใบ 1206-215158 · เฉพาะเซลล์ค่า)' : undefined}>{w.stock === null ? <span className="text-gray-300">—</span> : `${fmtNum(w.stock)} ${unit}`}</td>
                      <td className={TDR} data-zone={เหมือนZORT ? 'ค่าคงเหลือรายคลัง — ข้อมูลจาก API (ZORT ขึ้นไม่มีข้อมูล · CEO ใบ 1206-215158 · เฉพาะเซลล์ค่า)' : undefined}>{w.available === null ? <span className="text-gray-300">—</span> : `${fmtNum(w.available)} ${unit}`}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableWrap>
          {/* 🔴 **ย่อหน้านี้เคยเดาสาเหตุ ตอนนี้เลิกเดาแล้ว** (14 ก.ย. 2569 · gucut-web 3f0336c)
                 รุ่นแรก: เดาสองทาง "สาขาไม่เก็บชุด / ZORT ไม่คำนวณชุดรายคลัง"
                 รุ่นสอง: เขียนว่า "น่าจะติดสิทธิ์" โดยอ้างหลักฐานจากเส้น *สินค้า* (คนละเส้นกับที่จอใช้)
                 รุ่นนี้: ท่อส่ง `detail.resCode` / `detail.resDesc` มาแล้ว
                         ⇒ **เส้นชุดเองบอกเหตุผลของรอบนั้น** ⇒ เอาข้อความจริงไปติดข้างแถวคลังนั้น
                 ⚠️ บทเรียน: คำว่า "น่าจะ" ที่เขียนไว้เพราะหลักฐานมาจากเส้นข้างเคียง
                    **ต้องถอดทิ้งทันทีที่เส้นตรงตอบได้** ไม่งั้นจอจะค้างอยู่กับคำคาดเดาตลอดไป */}
          {/* บรรทัดสั้นแทนคำอธิบายรายแถว — ตัวเลขที่ไม่รู้ยังขึ้นเป็นขีด ไม่ใช่ 0 (CEO 30 พ.ย. 09:27) */}
          {เหมือนZORT && (wh ?? []).some((w) => w.stock === null && w.available === null) && (
            <p className="text-[12px] text-amber-800 mt-2">⚠️ บางคลังไม่มีสิทธิ์ดูตัวเลข (ZORT: Access Denied) — ขีด = ยังไม่รู้ ไม่ใช่ 0</p>
          )}
          <p className={`text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 mt-2 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
            ⚠️ <b>ขีด (—) = ZORT ไม่ส่งตัวเลขของคลังนั้นมา ไม่ใช่ &ldquo;คลังนั้นมี 0&rdquo;</b>
            {' '}เหตุผลของแต่ละคลัง<b>อยู่ข้างชื่อคลังในตาราง</b> — เป็นข้อความที่ ZORT ตอบในรอบนี้เอง<br />
            ⚠️ และคลัง <b>NEW</b> คืนเลข<b>เท่ากับตอนไม่ระบุคลังเป๊ะ</b> ⇒ ยังแยกไม่ได้ว่าเป็นของคลัง NEW
            เท่านั้น หรือเป็น<b>ยอดรวมทั้งร้าน</b> — <b>อย่าเอาไปบวกกันเป็นยอดรวม</b>
            {' '}(จะแยกได้เมื่อได้สิทธิ์ดู KLD/ANJ)<br />
            📏 <b>ตรวจซ้ำ 15 ก.ย. 2569</b>: ยิงชุดที่มีของในคลังหลายสิบตัว — NEW เท่ากับยอดไม่ระบุคลัง<b>ทุกตัว</b>
            {' '}⇒ <b>ยังไม่มีตัวอย่างไหนที่แยกสองอย่างนี้ออกจากกันได้</b> จึงยังสรุปไม่ได้ (ไม่ใช่ว่าเลิกตรวจ)
          </p>
          </ZortLookFold>

          {/* ── (6) ตารางรายการขายของชุดนี้ ────────────────────────────────── */}
          </div>
          </div>
          {/* 📐 ภาพ ZORT 6 ธ.ค.: หัว + ตารางรายการขายอยู่ในการ์ดขาวใบเดียว */}
          <div className={เหมือนZORT ? 'bg-white rounded-[6px] shadow-sm pt-[17px] mt-[30px] overflow-hidden' : undefined}>{/* ZORT: ตารางชิดขอบการ์ด หัวมีช่องใน 20 · 1 ม.ค. c12 แถว 65 (ภาพ s0340): ZORT การ์ดกราฟ→การ์ดรายงานห่าง 30 (เดิม 29 ชดเชยความสูงที่อื่น) */}
          {เหมือนZORT ? (
            <div className="flex items-center justify-between gap-3 mb-[23px] px-5">{/* ภาพ ZORT 23:28: ขอบการ์ด→หัวตาราง 80 */}
              <ZortCardTitle รูป="▥" วงเล็ก>รายงาน: รายการขายเท่านั้น</ZortCardTitle>{/* ภาพ ZORT bd_z2: วง 26 ชื่อ x63 · 31 ธ.ค. c12 แถว 65: ZORT ลายในวงเป็นกราฟแท่ง (เดิมกล่อง ▤) */}
              <span className="flex items-center gap-2 font-['Kanit',sans-serif] font-medium text-[14px] text-[#3e3e3e]"><span className="relative top-[2px]">คลังสินค้า/สาขา</span>{/* 31 ธ.ค. c12 แถว 65: ไม่ล็อกเทาแบบแถว 93 — ตัวเลือกจริงเท่านั้น */}
                <select title="ยังกรองรายการขายของชุดตามคลังไม่ได้ — แสดงทุกคลัง (ตัวเลือกเดียว ทั้งหมด = ข้อมูลจริงที่มี)" className="text-[13px] border border-[#adb5bd] rounded px-3 h-[40px] bg-white text-[#3e3e3e] w-[150px]"><option>ทั้งหมด</option></select></span>
            </div>
          ) : <p className="text-[15px] font-semibold text-gray-900 mt-5 mb-2">รายการขายของชุดนี้</p>}
          <TableWrap>
            <table className="w-full min-w-[820px]">
              {/* ภาพ ZORT bd_z2 (การ์ดกว้าง 1165): ขอบคอลัมน์ 0/144/290/523/675/865/1019 · มูลค่าชิดขวาจบ 820 */}
              {เหมือนZORT && <colgroup><col style={{ width: 144 }} /><col style={{ width: 146 }} /><col style={{ width: 116 }} /><col style={{ width: 117 }} /><col style={{ width: 152 }} /><col style={{ width: 190 }} /><col style={{ width: 154 }} /><col style={{ width: 146 }} /></colgroup>}
              <thead className="bg-white border-b border-gray-200">
                <tr>
                  {/* 📐 โหมดเหมือน ZORT (REA อ่าน /Bundle/Details 20 ต.ค. 2569): ประเภท · รายการ · วันที่ · จำนวน · คลัง/สาขา · มูลค่า · สถานะ · การชำระเงิน
                      ชื่อลูกค้า ZORT ไม่มีในตารางนี้ ⇒ ย้ายไปเป็น title ของเลขที่ (ไม่หาย) */}
                  <th className={TH}>ประเภท</th>
                  <th className={TH}>{เหมือนZORT ? 'รายการ' : 'เลขที่'}</th>
                  {!เหมือนZORT && <th className={TH}>ชื่อลูกค้า</th>}
                  <th className={TH}>วันที่</th>
                  <th className={THR}>จำนวน</th>
                  <th className={TH}>คลัง/สาขา</th>
                  <th className={`${THR} ${เหมือนZORT ? '!pr-[45px]' : ''}`}>มูลค่า</th>
                  <th className={TH}>สถานะ</th>
                  <th className={TH}>การชำระเงิน</th>
                </tr>
              </thead>
              <tbody>
                {/* 🔓 **เติมของจริงได้แล้ว** (ใบ t_mu2ndt8a) — อ่านจากบัตรสต็อกของ **รหัสชุด** ตรง ๆ
                       เดิมเขียนว่า "ท่อยังไม่มีเส้นดึงใบขายรายสินค้า" ซึ่งจริงเฉพาะเส้นค้นใบ (`q`)
                       แต่ `list=stockcard&kind=sale` ดึงได้อยู่แล้ว · ที่เคยได้ 0 เพราะชุดตัวอย่างไม่เคยขาย */}
                {salesErr && (
                  <EmptyState cols={เหมือนZORT ? 8 : 9} icon="⚠️" title="อ่านรายการขายของชุดนี้ไม่สำเร็จ — ไม่ได้แปลว่าไม่มีการขาย"
                    detail={salesErr} />
                )}
                {!salesErr && sales === null && (
                  <EmptyState cols={เหมือนZORT ? 8 : 9} icon="⏳" title="กำลังอ่านรายการขายของชุดนี้" detail="" />
                )}
                {!salesErr && sales !== null && sales.length === 0 && (
                  (salesMeta?.failed.length ?? 0) > 0
                    /* 🔴 **ท่ออ่านบางแหล่งไม่สำเร็จ ⇒ ห้ามพูดว่ายังไม่เคยขาย** (ฝั่งท่อกำชับ)
                       ว่างเพราะอ่านไม่ได้ กับ ว่างเพราะไม่มี เป็นคนละเรื่อง
                       ⚠️ **ทางนี้วันนี้วิ่งไม่ถึง — เก็บไว้โดยตั้งใจ ไม่ใช่โค้ดตาย**
                          ฝั่งท่อไล่โค้ดให้ 15 ก.ย. 2569: `failed` ใส่ได้ค่าเดียวคือ `adjust`
                          และคำสั่งดึงยอดปรับ **รันเฉพาะเมื่อขอ kind ที่รวม adjust**
                          ⇒ จอนี้ขอ `kind=sale` จึงไม่มีทางได้ `failed` ⇒ กล่องนี้จะไม่ขึ้นลวง
                          (ถ้าคำสั่งดึงยอดขายล้มเอง ท่อล้มทั้งคำขอเป็น error ⇒ ไปทาง `salesErr`)
                          🔑 ที่เก็บไว้เพราะ **วันที่ใครเปลี่ยน kind ของจอนี้ ทางนี้จะกลายเป็นทางจริงทันที**
                             และเพราะ "ยังไม่เคยขาย" เป็นคำที่แพงถ้าพูดผิด */
                    ? <EmptyState cols={เหมือนZORT ? 8 : 9} icon="⚠️" title="ยังสรุปไม่ได้ว่าชุดนี้เคยขายหรือไม่ — ท่ออ่านข้อมูลบางส่วนไม่สำเร็จ"
                        detail={`อ่านไม่สำเร็จ: ${salesMeta?.failed.join(' · ')} ⇒ ตารางว่างเพราะอ่านไม่ได้ ไม่ใช่เพราะไม่มีการขาย`} />
                    /* ✅ ว่างแบบนี้ **ตรวจแล้วจริง** — พูดได้ว่ายังไม่เคยขาย
                       ⚠️ ไม่ฝังตัวเลข "กี่ชุดจากกี่ชุด" ลงจอ เพราะจะเก่าเงียบทันทีที่ชุดขายเพิ่ม
                          (ฝั่งท่อชี้ 15 ก.ย. 2569) ⇒ เขียนเป็นเหตุการณ์+วันที่แทน */
                    : เหมือนZORT
                    ? <tr><td colSpan={8} className="text-center pt-[29px] pb-[73px] font-['Kanit',sans-serif] font-normal text-[14px] leading-[20px] text-[#3e3e3e]">ไม่มีข้อมูล</td></tr>/* 1 ม.ค. c2 แถว 65 (z65): ZORT คำนี้กว้าง 56 สูง 17 = Kanit 14 แบบแถว 18 (ของเรา 13px กว้าง 50) · leading 20 คงเดิม · ตัวใหญ่ขึ้นแล้วบรรทัดสูงไป 2px ⇒ pt 27→29 pb 75→73 (แถวสูงเท่าเดิม) */
                    : <EmptyState cols={เหมือนZORT ? 8 : 9} icon={เหมือนZORT ? '' : '🧾'} title={เหมือนZORT ? 'ไม่มีข้อมูล' : 'ไม่มีข้อมูลรายการขายของชุดจาก ZORT API'}
                        detail={เหมือนZORT ? undefined : ขายชุดว่างเพราะ} />
                )}
                {!salesErr && (sales ?? []).map((r, i) => (
                  <tr key={`${r.ref ?? i}-${i}`} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]">
                    <td className={TD}>{r.kind || <span className="text-gray-300">—</span>}</td>
                    <td className={`${TD} whitespace-nowrap`} title={เหมือนZORT && r.party ? `ลูกค้า: ${r.party}` : undefined}>{r.ref || <span className="text-gray-300">—</span>}</td>
                    {!เหมือนZORT && <td className={`${TD} max-w-[190px] truncate`}>{r.party || <span className="text-gray-300">—</span>}</td>}
                    <td className={`${TD} whitespace-nowrap text-gray-600`}>{r.date || <span className="text-gray-300">—</span>}</td>
                    <td className={TDR}>{typeof r.qty === 'number' ? fmtNum(r.qty) : <span className="text-gray-300">—</span>}</td>
                    {/* 🔴 บัตรสต็อกไม่ส่งคลังรายแถวมา ⇒ ขีด ห้ามเดาว่าเป็นคลังหลัก */}
                    <td className={TD}><span className="text-gray-300" title="บัตรสต็อกของ ZORT ไม่ได้ส่งคลัง/สาขามาในแถว">—</span></td>
                    <td className={`${TDR} ${เหมือนZORT ? '!pr-[45px]' : ''}`}>{typeof r.amount === 'number' ? fmtMoney(r.amount) : <span className="text-gray-300">—</span>}</td>
                    {/* 🔤 **ต้องผ่านตารางคำ** — บัตรสต็อกส่งค่าดิบมา (ยิงดูแล้วได้ "Success")
                        ถ้าโชว์ตรง ๆ จะเป็นคำอังกฤษบนจอ = บั๊กเดียวกับที่ท่านประธานทักเรื่อง "Pending"
                        (ใบ t_mu23dljn) · ไม่รู้จัก = คืนค่าดิบ ไม่เดา */}
                    <td className={TD}>
                      {r.status ? zortWord(SALE_STATUS, r.status).text : <span className="text-gray-300">—</span>}
                    </td>
                    {/* 🔴 ไม่มีช่องการชำระเงินในบัตรสต็อก ⇒ ขีด */}
                    <td className={TD}><span className="text-gray-300" title="บัตรสต็อกของ ZORT ไม่ได้ส่งสถานะการชำระเงินมา">—</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          </div>
          {เหมือนZORT && <div className="h-[4px]" aria-hidden />}{/* ภาพ ZORT bd_z2: ขอบล่างการ์ด→ท้ายเว็บ 94 */}

          {/* 🔢 **ป้ายความครบของตารางขาย — อ่านจากช่องที่ท่อส่งมา ไม่ใช่เดาจากจำนวนแถว**
              ฝั่งท่อชี้ 15 ก.ย. 2569: ถ้าจอดูแค่ `rows` ชุดที่ขายเกินเพดานจะถูกตัดเงียบ
              และถ้าท่อล้มบางแหล่ง (`failed` ไม่ว่าง) ตารางจะดูครบทั้งที่ไม่ครบ
              ⚠️ วันนี้ยังไม่ออกอาการ (มากสุด 6 แถว) — ใส่ไว้ก่อนที่จะออกอาการ */}
          {salesMeta && (salesMeta.hasMore || salesMeta.truncated) && (
            <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-1.5 mt-2">
              ⚠️ <b>ตารางนี้ยังไม่ครบ</b> — แสดง <b>{fmtNum(salesMeta.shown)}</b>
              {salesMeta.total !== null ? <> จากทั้งหมด <b>{fmtNum(salesMeta.total)}</b> รายการ</> : <> รายการ (ท่อไม่ได้บอกยอดรวม)</>}
              {' '}· ท่อตัดมาให้เพราะชนเพดานต่อคำขอ
            </p>
          )}
          {salesMeta && salesMeta.failed.length > 0 && (
            <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-1.5 mt-2">
              ⚠️ <b>ท่ออ่านข้อมูลบางแหล่งไม่สำเร็จ</b> ({salesMeta.failed.join(' · ')})
              {' '}⇒ รายการที่เห็น <b>อาจไม่ใช่ทั้งหมด</b> — ไม่ใช่ว่าไม่มีรายการอื่น
            </p>
          )}

          {/* ── ความสดของข้อมูลสองชุด (สูตร vs ตัวเลขสต็อก) ───────────────── */}
          {/* โหมด ZORT: สดทั้งคู่ (ไม่มีอะไรต้องเตือน) ⇒ ไปหลัง ⓘ · ไม่สด/ไม่รู้ = เห็นเสมอ */}
          <p className={`text-[12.5px] text-gray-500 mt-3 leading-relaxed ${เหมือนZORT && fresh.state === 'ok' && stock.state === 'ok' ? 'zort-note' : ''}`}>
            {fresh.state === 'ok' && (
              <>✅ สูตรชุดนี้<b>ซิงก์จาก ZORT อัตโนมัติ{รอบ && ` ${รอบ}`}</b> — ตรวจล่าสุด <b>{thaiMoment(fresh.checkedThai)}</b>
                {fresh.ageHours !== null && <> ({fresh.ageHours} ชม.ที่แล้ว)</>}</>
            )}
            {fresh.state === 'stale' && (
              <span className="text-amber-800">🔴 ควรตรวจ{รอบ && ` ${รอบ}`} แต่ตรวจล่าสุด <b>{thaiMoment(fresh.checkedThai)}</b>
                {fresh.ageHours !== null && <> ({fresh.ageHours} ชม.ที่แล้ว)</>} ⇒ <b>ตัวซิงก์น่าจะหยุด</b></span>
            )}
            {fresh.state === 'unknown' && (
              <>⚠️ ยังไม่รู้ว่าตรวจกับ ZORT ล่าสุดเมื่อไหร่ (ท่อไม่ได้ส่งเวลามา) — <b>ไม่ได้แปลว่าซิงก์หยุด</b></>
            )}
            {/* 🔴 **สถานะใหม่ต้องมีสาขาทุกจอที่เรนเดอร์สถานะ** ไม่งั้นจอเงียบสนิทตอนท่อบอกว่าไม่รู้รอบ
                (เพิ่มสถานะแล้วลืมจอใดจอหนึ่ง = จอนั้นจะไม่พูดอะไรเลย ซึ่งอ่านเหมือน "ปกติ") */}
            {fresh.state === 'ไม่รู้รอบ' && (
              <span className="text-gray-600">⚠️ ยังไม่รู้ว่าควรซิงก์รอบไหน (ท่ออ่านตารางงานไม่ได้) — ตรวจล่าสุด{' '}
                <b>{thaiMoment(fresh.checkedThai)}</b>
                {fresh.ageHours !== null && <> ({fresh.ageHours} ชม.ที่แล้ว)</>} ⇒ <b>บอกไม่ได้ว่าสดหรือหยุด</b></span>
            )}
            {fresh.ใช้ค่าสำรอง && (
              <span className="text-gray-500"> (ท่อรุ่นนี้ยังไม่ส่งรอบมา — ใช้เกณฑ์สำรอง)</span>
            )}
            {fresh.changedThai && (
              <> · สูตร<b>เปลี่ยนล่าสุด</b> {thaiMoment(fresh.changedThai)}
                <span className="opacity-70"> (ชุดที่ไม่มีใครแก้ เวลานี้จะไม่ขยับ)</span></>
            )}
            <br />
            {/* 🔴 นาฬิกาที่สอง — ตัวเลขคงเหลือ/พร้อมขาย คนละอันกับความสดของสูตร */}
            {stock.state === 'ok' && (
              <>🕰 ตัวเลข<b>คงเหลือ / พร้อมขาย</b> ซิงก์ล่าสุด <b>{thaiMoment(stock.syncedThai)}</b> ({agoText(stock.ageMinutes)}){รอบสต็อก && <> · {รอบสต็อก}</>}</>
            )}
            {stock.state === 'stale' && (
              <span className="text-amber-800">🔴 ตัวเลข<b>คงเหลือ / พร้อมขาย</b> ซิงก์ล่าสุด <b>{thaiMoment(stock.syncedThai)}</b>
                {' '}({agoText(stock.ageMinutes)}) ⇒ <b>ตัวซิงก์น่าจะหยุด</b> — ตัวเลขอาจเก่ากว่าของจริง</span>
            )}
            {stock.state === 'unknown' && (
              <>⚠️ ยังไม่รู้ว่าตัวเลข<b>คงเหลือ / พร้อมขาย</b> ซิงก์ล่าสุดเมื่อไหร่ (ท่อไม่ได้ส่งเวลามา) — ไม่ได้แปลว่าซิงก์หยุด</>
            )}
          </p>
          {เหมือนZORT && <div className="mt-[31px]">{พับที่มาการ์ด(bundle)}</div>}
        </>
      )}
    </div>
  )
}

/** แถว 65 กล่องเลื่อนตารางสินค้าในชุด (โหมด ZORT)
 *  1 ม.ค. ภาพ s0340: ZORT กล่องสูง 200 เริ่ม y661 · หัวข้อสูง 23 ⇒ หัวตาราง y684
 *  1 ม.ค. 08:4x c16 ภาพ s0745 (และ s0100): ZORT มีแถบเลื่อน 15px x1360-1374 y659-858 พื้น #fcfcfc · ลูกศร ▲▼ สามเหลี่ยม 9×5 (บน y665 · ล่าง y847)
 *  ก้อน #8b8b8b กว้าง 9 (x1363-1371) ขอบมน เริ่ม y677 = ใต้ปุ่มบน 1px · ภาพวัดซ่อนแถบของเบราว์เซอร์ทุกแบบ (c12 ทดสอบแล้ว) ⇒ วาดแถบเองแบบ 1a503567
 *  ใช้งานได้จริง: กดลูกศร ลากก้อน หรือกดราง · ซ่อนแถบของเบราว์เซอร์เฉพาะกล่องนี้ · แถบขึ้นเมื่อเนื้อล้นกล่องเท่านั้น · นอกโหมด ZORT = div ธรรมดา */
function กล่องเลื่อนZ({ children }: { children: ReactNode }) {
  const กล่อง = useRef<HTMLDivElement>(null)
  const [แถบ, setแถบ] = useState<{ บน: number; สูง: number } | null>(null)
  const ปุ่ม = 17
  const ช่อง = 1 // ZORT ก้อนห่างปุ่มบน/ล่าง 1px
  const คำนวณ = useCallback(() => {
    const e = กล่อง.current
    if (!e) return
    if (e.scrollHeight <= e.clientHeight + 1) { setแถบ(null); return }
    const ราง = e.clientHeight - ปุ่ม * 2 - ช่อง * 2
    const สูง = Math.max(20, Math.round((ราง * e.clientHeight) / e.scrollHeight))
    const บน = Math.round(((ราง - สูง) * e.scrollTop) / (e.scrollHeight - e.clientHeight))
    setแถบ({ บน, สูง })
  }, [])
  useEffect(() => {
    if (!เหมือนZORT) return
    คำนวณ()
    const e = กล่อง.current
    if (!e || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(คำนวณ)
    ro.observe(e)
    if (e.firstElementChild) ro.observe(e.firstElementChild)
    return () => ro.disconnect()
  }, [คำนวณ])
  if (!เหมือนZORT) return <div>{children}</div>
  const เลื่อน = (dy: number) => กล่อง.current?.scrollBy({ top: dy })
  const ลาก = (ev: ReactPointerEvent<HTMLDivElement>) => {
    const e = กล่อง.current
    if (!e || !แถบ) return
    ev.preventDefault(); ev.stopPropagation()
    const y0 = ev.clientY, s0 = e.scrollTop
    const ราง = e.clientHeight - ปุ่ม * 2 - ช่อง * 2
    const ต่อพิกเซล = (e.scrollHeight - e.clientHeight) / Math.max(1, ราง - แถบ.สูง)
    const ขยับ = (m: PointerEvent) => { e.scrollTop = s0 + (m.clientY - y0) * ต่อพิกเซล }
    const ปล่อย = () => { window.removeEventListener('pointermove', ขยับ); window.removeEventListener('pointerup', ปล่อย) }
    window.addEventListener('pointermove', ขยับ); window.addEventListener('pointerup', ปล่อย)
  }
  const ลูกศร = (ขึ้น: boolean) => (
    <button type="button" aria-label={ขึ้น ? 'เลื่อนขึ้น' : 'เลื่อนลง'} onClick={() => เลื่อน(ขึ้น ? -40 : 40)}
      className={`flex h-[17px] w-[15px] shrink-0 justify-center ${ขึ้น ? 'pt-[6px]' : 'pt-[5px]'}`}>
      <svg width="9" height="5" viewBox="0 0 9 5" aria-hidden className="block"><path d={ขึ้น ? 'M4.5 0L9 5H0Z' : 'M0 0H9L4.5 5Z'} fill="#8b8b8b" /></svg>
    </button>
  )
  return (
    <div className="relative mt-[29px]">
      <div ref={กล่อง} onScroll={คำนวณ} className="max-h-[200px] overflow-y-auto pl-[4px] pr-[15px] [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
        <div>{children}</div>
      </div>
      {แถบ && (
        <div className="absolute right-0 top-0 flex h-full w-[15px] flex-col bg-[#fcfcfc] select-none">
          {ลูกศร(true)}
          <div className="relative flex-1 my-[1px]" onPointerDown={(ev) => { if (ev.target === ev.currentTarget) เลื่อน(ev.nativeEvent.offsetY < แถบ.บน ? -160 : 160) }}>
            <div onPointerDown={ลาก} className="absolute left-[3px] w-[9px] rounded-full bg-[#8b8b8b]" style={{ top: แถบ.บน, height: แถบ.สูง }} />
          </div>
          {ลูกศร(false)}
        </div>
      )}
    </div>
  )
}
