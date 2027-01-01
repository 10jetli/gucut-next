'use client'
// ภาพรวมลูกค้ารายคน — ตาม /Contact/ContactDetail ของ ZORT
// (กวาดคลาส "ZORT กดได้เราไม่" 8 ก.ย. 2569 · เส้นท่อ ?customer= เปิดให้แล้ววันเดียวกัน)
//
// เส้น: /api/web/core?customer=<ชื่อเต็ม หรือ รหัส/id ผู้ติดต่อ>
// รูปคำตอบ (จากซอร์สท่อจริง getCustomerDetail — ไม่ได้เดา):
//   { contact: {...} | null, name, orders:{count,total,firstDay,lastDay,recent[]}, matchNote }
//
// 🔴 **สองอย่างที่ต้องเขียนบอกผู้ใช้ ห้ามซ่อน** (ท่อชี้มาเอง):
//   ① contact = null แปลว่า "ไม่อยู่ในทะเบียนผู้ติดต่อ" **ไม่ใช่ "ไม่มีตัวตน"**
//      ลูกค้ามาร์เก็ตเพลสส่วนใหญ่เป็นแบบนี้ — มีออเดอร์จริงแต่ไม่เคยถูกสร้างเป็นผู้ติดต่อ
//   ② **ชื่อที่แพลตฟอร์มปิดบัง (มี *) จับคู่ออเดอร์ไม่ได้เลย** — วัดจริง 8 ก.ย. 2569:
//      ออเดอร์ 200 ใบล่าสุด มีชื่อไม่ถูกปิดบังแค่ 61 ใบ (30%)
//      ⇒ อีก 70% จะได้ 0 ออเดอร์ ซึ่ง **ถูกตามข้อมูลแต่หลอกตา**
//      ⇒ ตรวจ '*' ก่อน แล้วขึ้นว่า "แพลตฟอร์มปิดบังชื่อ" แทนการโชว์ศูนย์เฉย ๆ
//      (three-states-not-two: ไม่มีประวัติ ≠ ดูประวัติไม่ได้)
// ⚠️ ห้าม log/ส่งต่อเนื้อหา — มีชื่อ/เบอร์/ที่อยู่ลูกค้าจริง
import { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ป้ายชื่อซ้ำจาก } from '@/lib/ชื่อซ้ำ'
import { SALE_STATUS, PAY_STATUS, PURCHASE_STATUS, CONTACT_TYPE, zortWord } from '@/lib/zort-words'
import { thaiDate } from '@/lib/format'
/** วันตามปฏิทินไทย (UTC+7) — 'YYYY-MM-DD' ล้วนใช้ตรง ๆ · มีเวลา (ISO) แปลงเป็นเวลาไทยก่อนตัด
 *  (ตรวจ 12:18 P2: ตัด ISO UTC ตรง ๆ ช่วง 00:00–07:00 ไทยจะได้วันก่อนหน้า) · อ่านไม่ได้ = ค่าเดิม 10 ตัวแรก */
function วันไทยของ(s: string): string {
  // ตรวจ 12:43 P2: แปลงเฉพาะค่าที่บอกเขตเวลา (Z / ±hh:mm) — ไม่มีเขตเวลา Date.parse อ่านเป็นเวลาเครื่องแล้ว +7 ซ้ำ
  //   ⇒ ไม่มีเขตเวลา = ถือว่าเป็นวันตามที่เขียน (ตัด 10 ตัวแรก) · P3: ผลต้องเป็น YYYY-MM-DD เท่านั้น
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) {
    const t = Date.parse(s)
    if (!Number.isNaN(t)) {
      const d = new Date(t + 7 * 3600e3).toISOString().slice(0, 10)
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d
    }
  }
  return s.slice(0, 10)
}
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
/* หัวการ์ดจอผู้ติดต่อของ ZORT = Boon 14/500 #3e3e3e (ไม่ใช่เทาแบบจอใบขาย · วัด 17 ต.ค. 2569) */
import { PageHead, TH_KANIT, THR_KANIT, DL_CARD } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import ExportButton from '@/components/zort/ExportButton'
import ZortCardTitle from '@/components/zort/ZortCardTitle'
import ZortPie from '@/components/zort/ZortPie'
import { IconEditBox, IconTrash } from '@/components/zort/ButtonIcons'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ZortKpiCards from '@/components/zort/ZortKpiCards'
import PageNav from '@/components/zort/PageNav'
import { ลิงก์ใบขาย, ลิงก์ใบของลูกค้า } from '@/lib/sale-link'

interface Order {
  id?: string; source?: string; number?: string; channel?: string; status?: string
  amount?: number; order_date?: string; tracking_no?: string; pay_status?: string
}
/* 💰 การ์ดเงินแบบเดียวกับ ZORT — ท่อคิดให้จาก SQL ทั้งกอง (ไม่ได้คิดจากตาราง 20 แถวข้างล่าง)
   ⚠️ ทั้งก้อนอาจเป็น undefined ได้ ถ้าจอขึ้นก่อนท่อรุ่นใหม่ ⇒ ต้องอ่านออกว่า "ท่อยังไม่ส่ง"
      ไม่ใช่ "ลูกค้าคนนี้ยอด 0" (เลขศูนย์ที่ไม่มีที่มา คือเลขที่หลอกคนอ่าน) */
interface Money {
  thisMonth?: number; thisYear?: number; month?: string | null; year?: string | null
  scope?: string; outstanding?: number | null; outstandingWhy?: string
}
/* 🧺 กล่อง "ยอดขาย · รายสินค้า" แบบ ZORT — ท่อตัดมา 20 อันดับ แต่ส่ง count/amount ของทั้งชุดมาด้วย
   ⇒ จอต้องเขียนว่า "มีทั้งหมด N แสดง M" ห้ามวางแถวที่ถูกตัดคู่กับยอดรวมเฉย ๆ */
interface ProdRow { sku?: string | null; name?: string | null; qty?: number; amount?: number; category?: string | null; zortName?: string | null }
interface CatRow { category?: string | null; amount?: number; skus?: number }
interface Products {
  rows?: ProdRow[]; count?: number; amount?: number; scope?: string
  byCategory?: CatRow[]
  /* ยอดรวมหัวใบของชุดเดียวกัน — ต่างจากผลรวมรายสินค้าได้ (ส่วนลดท้ายบิลที่ ZORT เกลี่ยลงบรรทัดแล้ว) */
  ordersAmount?: number; diffNote?: string
}
/* 🧾 ใบซื้อ — ZORT เอาใบซื้อเข้า/ขายออกไว้ตารางเดียวกันแล้วแยกด้วยคอลัมน์ "ประเภท"
   ⚠️ `purchases: null` = **อ่านตารางใบซื้อไม่ได้ (ยังไม่รู้)** ต่างจาก `count: 0` = ไม่มีใบซื้อ */
interface BuyRow {
  id?: string | null; source?: string | null; number?: string | null
  date?: string | null; status?: string | null; amount?: number; payStatus?: string | null
}
interface Purchases { rows?: BuyRow[]; count?: number; amount?: number; scope?: string }
interface Resp {
  contact?: Record<string, unknown> | null
  purchases?: Purchases | null
  name?: string
  orders?: { count?: number; total?: number; firstDay?: string; lastDay?: string; recent?: Order[] }
  money?: Money
  products?: Products
  matchNote?: string
  /* 🔴 **ธงจากท่อ: ชื่อที่ค้นตรงกับผู้ติดต่อมากกว่าหนึ่งราย** (ฝั่งท่อเพิ่ม 19 ก.ย. 2569)
     ท่อค้นด้วย `id OR code OR name` แล้วคืนรายแรก ⇒ **ชื่อคนไม่ได้ไม่ซ้ำกัน**
     ⇒ จอจะโชว์ยอดขาย/ประวัติของรายหนึ่ง **เป็นของอีกราย** โดยดูสมเหตุสมผลทุกประการ
     ⚠️ **ไม่มีคีย์นี้ = ท่อรุ่นเก่า ไม่ใช่ "ไม่ซ้ำ"** ⇒ ต้องแยกสามสถานะที่ชั้นจอ */
  'ชื่อซ้ำกันหลายราย'?: boolean
  error?: string; skip?: string
}

const baht = (n?: number) => (typeof n === 'number' ? n.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—')
/* ลำดับและคำตาม ZORT /Contact/ContactDetail (อ่านจอจริง 16 ต.ค. 2569): ชื่อ · เบอร์โทรศัพท์ · อีเมล · ที่อยู่ ·
   เลขผู้เสียภาษี · ชื่อสาขา · เลขที่สาขา — รหัสอยู่ในหัวจอ "(รหัส : …)" · ประเภท/อัปเดตล่าสุด เป็นของเราเพิ่ม ต่อท้าย */
const LABEL: Record<string, string> = {
  phone: 'เบอร์โทรศัพท์', email: 'อีเมล', address: 'ที่อยู่', tax_id: 'เลขผู้เสียภาษี',
  branch_name: 'ชื่อสาขา', branch_no: 'เลขที่สาขา', type: 'ประเภท', updated_at: 'อัปเดตล่าสุด',
}

/** โหมดเหมือน ZORT: คอลัมน์ รายการ (เลขที่ใบ) มาก่อน วันที่ — ตามหัวตาราง /Contact/ContactDetail */
const เลขที่ก่อนวันที่ = เหมือนZORT

/** ข้อจำกัดการจับคู่ลูกค้า (จับคู่ออเดอร์ด้วยชื่อ) — โหมดเหมือน ZORT พับไว้ แต่บรรทัดสรุปยังบอกว่ามีข้อจำกัด
 *  แยกเป็นตัวเดียวเพื่อวางได้สองตำแหน่งตามโหมดโดยไม่คัดลอกข้อความ */
/* 29 ธ.ค. z70: แว่นขยายในช่องค้นหาแบบ ZORT (วาดเอง · ช่องยังปิดอยู่) */
function ไอคอนค้นหา() {
  return <svg aria-hidden width={17} height={17} viewBox="0 0 17 17" className="pointer-events-none absolute left-[20px] top-[12px]" fill="none" stroke="#adb5bd" strokeWidth={1.6}><circle cx={7} cy={6} r={5.6} /><path d="M11.2 10.2L15.6 14.6" strokeLinecap="round" /></svg>
}

function กล่องจับคู่({ note }: { note?: string | null }) {
  if (!note) return null
  return (
    <ZortLookFold สรุป={<>⚠️ ข้อจำกัดการจับคู่ลูกค้า — จับคู่ออเดอร์ด้วยชื่อ</>}>
      <p className="mb-3 text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 leading-relaxed">
        ⚠️ <b>ข้อจำกัดการจับคู่ลูกค้า</b> — {note}
      </p>
    </ZortLookFold>
  )
}

function Inner() {
  const sp = useSearchParams()
  const key = sp.get('name') ?? sp.get('id') ?? ''
  const [d, setD] = useState<Resp | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'สินค้า' | 'หมวดหมู่'>('สินค้า')
  const [หน้าสินค้า, setหน้าสินค้า] = useState(0)
  useEffect(() => { setหน้าสินค้า(0) }, [key, tab]) /* ผู้ตรวจ 1600 #4 + 1630 #3: เปลี่ยนผู้ติดต่อ/แท็บ ⇒ กลับหน้าแรก */
  const [error, setError] = useState('')

  const masked = key.includes('*')

  const load = useCallback(async () => {
    if (!key) { setError('ไม่ได้ระบุลูกค้า (ต้องเปิดจากจอผู้ติดต่อหรือรายการขาย)'); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const res = await fetch(`/api/web/core?customer=${encodeURIComponent(key)}`)
      const j = (await res.json().catch(() => null)) as Resp | null
      if (j === null) throw new Error(`อ่านคำตอบไม่ออก (HTTP ${res.status})`)
      if (typeof j.skip === 'string') throw new Error(SKIP + j.skip)
      if (!res.ok || j.error) throw new Error(j.error || `ท่อตอบ ${res.status}`)
      setD(j)
    } catch (e) { setError(String(e instanceof Error ? e.message : e)) } finally { setLoading(false) }
  }, [key])
  useEffect(() => { load() }, [load])

  const o = d?.orders
  const c = d?.contact
  /* ใบซื้อของผู้ติดต่อรายนี้ · purchases === null = อ่านตารางใบซื้อไม่ได้ (ยังไม่รู้) ⇒ ไม่โชว์คอลัมน์ ประเภท
     แต่ต้องเขียนบอกใต้ตารางว่าอ่านไม่ได้ ไม่ใช่เงียบ */
  const buys = d?.purchases?.rows ?? []
  /* สามสถานะของ "ชื่อซ้ำ": true = ซ้ำ · false = ไม่ซ้ำ · undefined = **ท่อไม่ได้บอก**
     🔑 และเตือนเฉพาะตอนที่ **เปิดด้วยชื่อ** — เปิดด้วย id ไม่มีปัญหานี้เลย
        (คำเตือนที่ขึ้นตอนไม่เกี่ยวข้อง จะถูกเมินจนวันที่มันสำคัญจริง) */
  const ป้าย = ป้ายชื่อซ้ำจาก(!!sp.get('name') && !sp.get('id'), d?.['ชื่อซ้ำกันหลายราย'], !!d)

  /* 1 ม.ค. s2200/z70 (ตัวปิด c2c · ผู้ติดต่อ type Undefined): กล่องข้อมูลของ ZORT = ชื่อ · ประเภท (บุคคลธรรมดา) · เบอร์โทรศัพท์ · อีเมล · ที่อยู่ · ข้อมูลที่อยู่ผู้รับ
     — ไม่มีแถวเลขผู้เสียภาษี/สาขา (ZORT ไว้ให้นิติบุคคล) ⇒ ผู้ติดต่อบุคคล (Undefined/Individual) เรียงแบบนี้ · เลขภาษี/สาขาที่ท่อส่งมาไม่หาย ย้ายไป title แถว ประเภท
     · ZORT จอนี้เขียน Undefined ว่า บุคคลธรรมดา (ภาพเดียวกัน ผู้ติดต่อคนเดียวกัน) · ที่อยู่ผู้รับ ท่อไม่มีช่อง ⇒ — + เหตุ */
  const บุคคล = !!c && เหมือนZORT && (c.type === 'Undefined' || c.type === 'Individual')
  const รหัสTitle = c?.code ? `รหัส : ${String(c.code)}` : undefined
  const ภาษีสาขา = c ? [c.tax_id ? `เลขผู้เสียภาษี ${String(c.tax_id)}` : '', c.branch_name ? `ชื่อสาขา ${String(c.branch_name)}` : '', c.branch_no ? `เลขที่สาขา ${String(c.branch_no)}` : ''].filter(Boolean).join(' · ') : ''
  const แถวบุคคล: (readonly [string, unknown, boolean, string | undefined])[] = c ? [
    ['ชื่อ', d?.name || key, true, รหัสTitle],
    ['ประเภท', 'บุคคลธรรมดา', true, `ค่าที่ท่อส่งมา: ${String(c.type)} · จอ ZORT เขียน บุคคลธรรมดา${ภาษีสาขา ? ` · ${ภาษีสาขา}` : ''}`],
    ['เบอร์โทรศัพท์', c.phone, 'phone' in c, undefined],
    ['อีเมล', c.email, 'email' in c, undefined],
    ['ที่อยู่', c.address, 'address' in c, undefined],
    ['ข้อมูลที่อยู่ผู้รับ', '—', true, 'ท่อไม่ได้ส่งที่อยู่ผู้รับของผู้ติดต่อมา (ไม่รู้ ไม่ใช่ไม่มี)'],
  ] : []

  /* ปุ่ม Download Excel ของตารางรายการ — ใช้ทั้งการ์ดเดิมและการ์ดแบบ ZORT */
  const ส่งออกรายการ = (
    <ExportButton
                    label="Download Excel"
                    spec={{
                      filename: `รายการของผู้ติดต่อ-${d?.name ?? ''}`,
                      title: `รายการของผู้ติดต่อ ${d?.name ?? ''}`,
                      scope: `ใบที่ตารางในจอรายละเอียดผู้ติดต่อแสดง (ใบขายล่าสุด ${o?.recent?.length ?? 0} ใบ · ใบซื้อล่าสุด ${buys.length} ใบ)`,
                      note: 'ใบขายกับใบซื้อเป็นสองกองที่ท่อตัดมาแยกกัน — ไม่ได้เรียงปนกันตามวัน · ดูใบขายครบทุกใบได้ที่จอรายการขาย',
                      header: ['ประเภท', 'รายการ', 'วันที่', 'มูลค่า', 'สถานะ', 'การชำระเงิน'],
                      fetchPage: async () => {
                        const ขาย = (o?.recent ?? []).map((r) => ['ขายออก', r.number ?? null, r.order_date ?? null, typeof r.amount === 'number' ? r.amount : null, // coerce-ok: ไม่มีใบขาย = ไฟล์ไม่มีแถวขาย · total ของไฟล์บอกจำนวนจริง (ย้ายมาจากการ์ดเดิม)
                          r.status ? zortWord(SALE_STATUS, r.status).text : null, r.pay_status ? zortWord(PAY_STATUS, r.pay_status).text : null])
                        const ซื้อ = buys.map((r) => ['ซื้อเข้า', r.number ?? null, r.date ?? null, typeof r.amount === 'number' ? r.amount : null,
                          r.status ? zortWord(PURCHASE_STATUS, r.status).text : null, r.payStatus ? zortWord(PAY_STATUS, r.payStatus).text : null])
                        const ทั้งหมดขาย = typeof o?.count === 'number' ? o.count : null
                        const ทั้งหมดซื้อ = d?.purchases === null ? null : (typeof d?.purchases?.count === 'number' ? d.purchases.count : buys.length)
                        return { rows: [...ขาย, ...ซื้อ], total: ทั้งหมดขาย === null || ทั้งหมดซื้อ === null ? null : ทั้งหมดขาย + ทั้งหมดซื้อ, done: true }
                      },
                      toRow: (r) => r,
                    }}
                  />
  )

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'lg:!pr-[39px]' : 'max-w-[980px]'}`}>{/* ภาพ ZORT /Contact/ContactDetail 19 ธ.ค. 16:1x (อ่านอย่างเดียว): การ์ดจบขวา x1395 (ของเรา 1410) ⇒ โหมด ZORT เว้นขวา 39 */}
      {/* 📐 โหมดเหมือน ZORT (วัด DOM /Contact/ContactDetail 19 ต.ค. 2569 · C20892): ลิงก์กลับ Kanit 14 · จอกว้างเต็ม */}
      <p className={เหมือนZORT ? "font-['Kanit',sans-serif] text-[14px] pt-px mb-[3px]" : 'text-[12.5px] mb-2'}>
        <Link href="/core/customers" className="text-[#337ab7] hover:underline">{เหมือนZORT ? <><svg aria-hidden width={7} height={11} viewBox="0 0 7 11" className="inline-block mr-[3px] align-[-1px]" fill="none" stroke="#337ab7" strokeWidth={1.1}><path d="M5.6 .6 1 5.5l4.6 4.9" /></svg>ผู้ติดต่อ</> : "‹ ผู้ติดต่อ"}</Link>{/* 29 ธ.ค. z70: ZORT ลูกศรเป็นไอคอนแยกหน้าข้อความ */}
      </p>
      {/* หัวจอแบบ ZORT: "รายละเอียดผู้ติดต่อ (รหัส : C…)" · ชื่อย้ายไปแถวแรกของกล่องข้อมูล
          ลูกค้ามาร์เก็ตเพลสไม่มีรหัส (ไม่อยู่ในทะเบียน) ⇒ โหมดปกติใส่ชื่อในวงเล็บ · โหมด ZORT หัวเปล่าแบบ ZORT (แถว "ชื่อ" ในกล่องข้อมูลอ่าน d.name || key ไม่ขึ้นกับทะเบียน — ตรวจ 9 ธ.ค. 05:32 P3) ไม่ปล่อยหัวจอไม่บอกว่าเป็นใคร */}
      <PageHead title={c?.code && !เหมือนZORT /* 1 ม.ค. s2200/z70: หัวจอ ZORT ไม่มี (รหัส : …) ⇒ โหมด ZORT รหัสไปอยู่ title แถว ชื่อ */ ? `รายละเอียดผู้ติดต่อ (รหัส : ${String(c.code)})` : เหมือนZORT ? 'รายละเอียดผู้ติดต่อ' /* 9 ธ.ค. ภาพ ZORT: ไม่มีรหัส = หัวเปล่า (ชื่ออยู่แถวแรกของกล่องข้อมูลแล้ว) */ : `รายละเอียดผู้ติดต่อ (${d?.name || key || 'ลูกค้า'})`}
        summary={เหมือนZORT
          ? undefined /* ⓘ ย้ายไปท้ายแถวปุ่ม — ZORT ไม่มีบรรทัดใต้หัวจอ (บรรทัดนี้ดันทั้งจอลง ~30px) */
          : <span className="text-gray-400">ภาพรวมรายคน · ข้อมูลติดต่อ + ประวัติการซื้อจากคลังเงา</span>}
        /* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — ZORT /Contact/ContactDetail ไม่มี (อ่านปุ่ม+ฟังก์ชันทั้งหน้า) */ />

      {/* 🧰 โหมดเหมือน ZORT: แถบปุ่ม /Contact/ContactDetail (ภาพ 20 ต.ค. 2569) ซื้อสินค้าเข้า · ขายสินค้าออก · ดูกิจกรรมของรายการ · แก้ไข/ลบ ชิดขวา
          ทุกปุ่มยังทำไม่ได้จากจอนี้ ⇒ วาดไว้ขนาดเดียวกับ ZORT แต่กดไม่ได้ เหตุใน title */}
      {เหมือนZORT && (
        <div className="flex flex-wrap items-center gap-1 mt-[25px] mb-[25px]" title="ภาพรวมรายคน · ข้อมูลติดต่อ + ประวัติการซื้อจากคลังเงา">{/* 29 ธ.ค. z70: ZORT ปุ่มห่าง 4 · ไม่มี ⓘ ท้ายแถว ⇒ คำอธิบายเป็น title ของแถว */}
          <button type="button" title="ยังเปิดใบซื้อจากจอนี้ไม่ได้ — ต้องเขียนกลับ ZORT (ระบบเรายังเขียนกลับ ZORT ไม่ได้)" onClick={() => window.alert('ยังเปิดใบซื้อจากจอนี้ไม่ได้ — ต้องเขียนกลับ ZORT (ระบบเรายังเขียนกลับ ZORT ไม่ได้)')} className="inline-block font-['Kanit',sans-serif] text-[14px] leading-[21px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded px-3 py-2">ซื้อสินค้าเข้า</button>
          <button type="button" title="ยังขายจากจอนี้ไม่ได้ — เปิดบิลที่เครื่องคิดเงิน (POS) แล้วเลือกลูกค้าเอง" onClick={() => window.alert('ยังขายจากจอนี้ไม่ได้ — เปิดบิลที่เครื่องคิดเงิน (POS) แล้วเลือกลูกค้าเอง')} className="inline-block font-['Kanit',sans-serif] text-[14px] leading-[21px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded px-3 py-2">ขายสินค้าออก</button>
          <button type="button" title="ยังดูกิจกรรมจากระบบเราไม่ได้ — ประวัติการแก้เก็บอยู่ที่ ZORT (/User/activitylog) ระบบเราไม่ได้เก็บ" onClick={() => window.alert('ยังดูกิจกรรมจากระบบเราไม่ได้ — ประวัติการแก้เก็บอยู่ที่ ZORT (/User/activitylog) ระบบเราไม่ได้เก็บ')} className="inline-block font-['Kanit',sans-serif] text-[14px] leading-[21px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded px-3 py-2">ดูกิจกรรมของรายการ</button>
          {/* 6 ธ.ค.: แก้ไข → หน้าแก้ไขแบบ ZORT (ช่องปิด+เตือน) */}<Link href={`/core/customers/edit?${sp.get('id') ? `id=${encodeURIComponent(sp.get('id')!)}` : `name=${encodeURIComponent(key)}`}`} title="แก้ผู้ติดต่อต้องเขียนกลับ ZORT — หน้าแก้ไขเปิดดูได้ แต่บันทึกไม่ได้" className="ml-auto mr-[4px] inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] text-[#868e96] px-3 hover:underline"><IconEditBox />แก้ไข</Link>
          {/* 31 ธ.ค. c10 s2200/z70: ปุ่ม ZORT สีปกติ ⇒ สีปกติ กดแล้วบอกเหตุ ไม่ยิง POST */}<button type="button" title="ยังลบผู้ติดต่อจากระบบเราไม่ได้ — ต้องลบใน ZORT (ระบบเรายังเขียนกลับ ZORT ไม่ได้)" onClick={() => window.alert('ยังลบผู้ติดต่อจากระบบเราไม่ได้ — ต้องลบใน ZORT (ระบบเรายังเขียนกลับ ZORT ไม่ได้)')} className="inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] text-[#868e96] px-3"><IconTrash />ลบ</button>
        </div>
      )}

      {/* 🔴 **ข้อจำกัดการจับคู่ต้องอยู่ใต้ชื่อลูกค้า ไม่ใช่ท้ายจอ** (ย้ายขึ้นมา 12 ก.ย. 2569)
          มันตอบคำถามว่า "ใบพวกนี้เป็นของคนนี้จริงไหม" ⇒ กำกับ**ทุกอย่างที่อยู่ใต้มัน**
          เดิมอยู่บรรทัดสุดท้ายของจอด้วยสี gray-400 (อ่อนที่สุดในโปรเจกต์)
          = คนอ่านประวัติการซื้อจบแล้วจึงเจอว่าอาจไม่ใช่คนเดียวกัน */}
      {/* 🔴 **"อาจเป็นคนละคน" ต้องดังกว่า "ข้อจำกัดการจับคู่"** — อันนี้บอกว่าของที่เห็นอาจไม่ใช่ของคนนี้เลย
          และต้องอยู่**เหนือ**ทุกอย่าง เพราะมันกำกับทั้งจอ (บทเรียนเดิม: คำเตือนท้ายจอ = อ่านจบแล้วค่อยรู้) */}
      {ป้าย === 'ซ้ำ' ? (
          <p className="mb-3 text-[12.5px] text-red-900 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 leading-relaxed">
            🔴 <b>ชื่อนี้ตรงกับผู้ติดต่อมากกว่าหนึ่งราย</b> — ท่อคืน<b>รายแรกที่เจอ</b>
            <span className="block">
              ⇒ ยอดขายและประวัติข้างล่างนี้ <b>อาจเป็นของอีกคนที่ชื่อเหมือนกัน</b>
              {' '}· เปิดจากจอผู้ติดต่อโดยกดที่แถวของคนนั้นโดยตรง จะได้รหัสที่ไม่ซ้ำ
            </span>
          </p>
        ) : ป้าย === 'ยังบอกไม่ได้' ? (
          <p className="mb-3 text-[12.5px] text-gray-700 bg-gray-50 border border-gray-300 rounded-md px-3.5 py-2.5 leading-relaxed">
            ℹ️ <b>ยังบอกไม่ได้ว่าชื่อนี้ซ้ำกับผู้ติดต่อรายอื่นไหม</b> — ท่อรุ่นที่ปล่อยอยู่ยังไม่ส่งข้อมูลนี้มา
            <span className="block text-gray-600">
              ⇒ <b>ไม่ใช่แปลว่าไม่ซ้ำ</b> · ถ้าตัวเลขดูผิดคาด ให้เปิดจากจอผู้ติดต่อโดยกดแถวของคนนั้นโดยตรง
            </span>
          </p>
        ) : null}

      {/* 📐 โหมดเหมือน ZORT: กล่องพับนี้ย้ายไปใต้การ์ดยอดขาย (ZORT ไม่มีอะไรคั่นระหว่างแถวปุ่มกับการ์ด) · คำเตือนชื่อซ้ำข้างบนยังอยู่ที่เดิมและไม่พับ */}
      {!เหมือนZORT && <กล่องจับคู่ note={d?.matchNote} />}

      {/* 🔴 ชื่อถูกปิดบัง — ต้องบอกก่อนที่ผู้ใช้จะเห็นเลข 0 แล้วเข้าใจผิด */}
      {masked && (
        <div className="mb-3 rounded border border-amber-300 bg-amber-50 p-3 text-[12.5px] text-amber-900">
          <b>แพลตฟอร์มปิดบังชื่อลูกค้ารายนี้</b> (มีเครื่องหมาย <code>*</code>) —
          ระบบจับคู่ประวัติการซื้อ<b>ไม่ได้</b> เพราะออเดอร์เก็บชื่อที่ถูกปิดบังมาแล้ว
          <div className="mt-1 text-amber-800">
            เลขข้างล่างที่เป็น 0 จึงแปลว่า <b>“ดูไม่ได้”</b> ไม่ใช่ “ไม่เคยซื้อ” ·
            ดูรายละเอียดจริงได้ในหลังบ้านของแพลตฟอร์มนั้น
          </div>
        </div>
      )}

      {error && <ErrorBox title={isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้' : 'ดึงข้อมูลลูกค้าไม่ได้'}>{error}</ErrorBox>}
      {loading && <LoadingState />}

      {!loading && !error && d && (
        <>
        {/* 💰 **การ์ดเงิน 3 ใบแบบเดียวกับ ZORT** (เติม 18 ก.ย. 2569 · ย้ายขึ้นมาเหนือกล่องข้อมูล 16 ต.ค. 2569 ตามลำดับจอ ZORT)
            🔬 กติกาการนับ **วัดจากจอ ZORT จริง 3 ราย ไม่ได้เดา** — ZORT นับที่ "การชำระเงิน = ชำระครบ"
               ไม่ใช่สถานะเอกสาร (ใบ "รอโอนสินค้า" ที่ชำระครบแล้ว ZORT ก็นับ)
            ⚠️ ใบที่สามของ ZORT (ยอดค้างชำระ) **จงใจไม่ใส่เลข** — วัดแล้วพบว่า ZORT ไม่ได้เอา
               ผลรวมใบที่ยังไม่ชำระมาใส่ ⇒ ถ้าเราคิดเองจะได้เลขที่ดูดีแต่ตอบคนละคำถามกับจอที่คนเชื่ออยู่ */}
        {/* 📐 โหมดเหมือน ZORT — วัด DOM 19 ต.ค. 2569: การ์ดขาว ช่องใน 20 · วงไอคอน 48 · ป้าย Boon 14 w500 #3e3e3e · ค่า Lato 24 w600
            เดือนนี้ วง #ebf6ff สี #2f8dde · ปีนี้ วง #cefff1 สี #13af82 · ค้างชำระ วง #ffebeb สี #f25757 (สัญลักษณ์ในวงเป็นของเรา)
            ⚠️ ค่าคงความจริงของเรา: ไม่มียอด = 0 (ZORT เขียน "-") · ค้างชำระ = "ยังคิดไม่ได้" เหตุผลอยู่ใน title + บรรทัดพับข้างล่าง */}
        {เหมือนZORT && (
          <>
            {/* ตัวร่วม ZortKpiCards (22 ต.ค. 2569 · เดิมเขียนซ้ำในจอนี้ ป้าย h2 ไม่ได้ตั้ง Boon จึงรับ Kanit หนาจากหัวเรื่อง — บั๊กเดียวกับที่ตัวร่วมแก้ไปแล้ว) */}
            <div className="mb-3">
              <ZortKpiCards ขนาดเลข={24} items={[
                { ป้าย: 'ยอดขายเดือนนี้ (บาท)', วง: '#ebf6ff', สี: '#2f8dde', รูป: '📅',
                  ค่า: typeof d?.money?.thisMonth === 'number' ? baht(d.money.thisMonth) : '—', ว่าง: typeof d?.money?.thisMonth !== 'number',
                  เหตุ: d?.money?.month ? `ช่วง ${d.money.month}` : 'ยังไม่รู้ช่วงที่ตัด' },
                { ป้าย: 'ยอดขายปีนี้ (บาท)', วง: '#cefff1', สี: '#13af82', รูป: '🗓',
                  ค่า: typeof d?.money?.thisYear === 'number' ? baht(d.money.thisYear) : '—', ว่าง: typeof d?.money?.thisYear !== 'number',
                  เหตุ: d?.money?.year ? `ช่วง ${d.money.year}` : 'ยังไม่รู้ช่วงที่ตัด' },
                { ป้าย: 'ยอดค้างชำระ (บาท)', วง: '#ffebeb', สี: '#f25757', รูป: '฿', ค่า: '—', ว่าง: true, /* 9 ธ.ค.: กฎ CEO ไม่รู้ = '—' (ZORT ก็ขึ้น '-') · เหตุอยู่ใน title + กล่องพับท้ายจอ */
                  เหตุ: d?.money?.outstandingWhy ?? 'ยังไม่รู้ว่า ZORT เอาเลขนี้มาจากไหน — ไม่ใช่ผลรวมใบที่ยังไม่ชำระ' },
              ]} />
            </div>
            {/* 📐 กล่องพับสองบรรทัด (ข้อจำกัดจับคู่ · กติกาการนับ) ย้ายไปท้ายจอ — ZORT ใต้การ์ดเงินต่อด้วยกล่องข้อมูลทันที (ภาพ 20 ต.ค. 2569: ของเราต่ำกว่า ~64px) */}
          </>
        )}
        {!เหมือนZORT && <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            { t: 'ยอดขายเดือนนี้ (บาท)', v: d?.money?.thisMonth, sub: d?.money?.month },
            { t: 'ยอดขายปีนี้ (บาท)', v: d?.money?.thisYear, sub: d?.money?.year },
          ].map((c) => (
            <div key={c.t} className="rounded border border-gray-200 bg-gray-50 px-3 py-2">
              <div className="text-[12.5px] text-gray-500">{c.t}</div>
              {typeof c.v === 'number' ? (
                <div className="text-[17px] font-semibold tabular-nums">{baht(c.v)}</div>
              ) : (
                /* ท่อยังไม่ส่งช่องนี้มา = ยังไม่รู้ ⇒ ขีด ไม่ใช่ 0 */
                <div className="text-[17px] font-semibold text-gray-400" title="ท่อรุ่นนี้ยังไม่ส่งช่องนี้มา">—</div>
              )}
              <div className="text-[11.5px] text-gray-400">{c.sub ? `ช่วง ${c.sub}` : 'ยังไม่รู้ช่วงที่ตัด'}</div>
            </div>
          ))}
          <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2">
            <div className="text-[12.5px] text-amber-900">ยอดค้างชำระ (บาท)</div>
            <div className="text-[17px] font-semibold text-amber-700">ยังคิดไม่ได้</div>
            <div className="text-[11.5px] text-amber-800 leading-snug">
              {d?.money?.outstandingWhy ?? 'ยังไม่รู้ว่า ZORT เอาเลขนี้มาจากไหน — ไม่ใช่ผลรวมใบที่ยังไม่ชำระ'}
            </div>
          </div>
        </div>}
        {!เหมือนZORT && d?.money?.scope && (
          <p className="mb-3 text-[11.5px] text-gray-500">
            กติกาของสองการ์ดแรก: {d.money.scope}
            {' · '}จอ ZORT เขียน “-” เมื่อไม่มียอด ส่วนจอนี้เขียนเลข 0 (ขีดของเราแปลว่า “ยังไม่รู้”)
          </p>
        )}
        {/* 📐 โหมดเหมือน ZORT: สองการ์ดกว้างเท่ากัน (ภาพ 20 ต.ค. 2569) · การ์ดซ้ายมีรูปคนกลม แล้วตามด้วยช่องข้อมูล 7 ช่องไม่มีเส้นคั่น */}
        <div className={เหมือนZORT ? 'grid grid-cols-1 gap-[30px] md:grid-cols-2 pt-[16px] items-start [&>section:first-child]:min-h-[321px]' : 'grid grid-cols-1 gap-4 md:grid-cols-[320px_1fr]'}>
          {/* ── ข้อมูลติดต่อ ── */}
          <section className={DL_CARD}>
            {เหมือนZORT ? (
              /* 29 ธ.ค. zc1b/z70: ZORT รูปโปรไฟล์เป็น <img> สี่เหลี่ยม (วงกลมวาดในรูป) ⇒ ของเราเป็น <img> ลายเดิม · ภาพปล่อย POST 7 ธ.ค.: ~62 */
              <img alt="" aria-hidden width={65} height={65} className="block w-[65px] h-[65px] mb-8" src={"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'><circle cx='40' cy='40' r='40' fill='%23dee2e6'/><circle cx='40' cy='31' r='15' fill='white'/><path d='M14 72c3-15 13-23 26-23s23 8 26 23z' fill='white'/></svg>"} />
            ) : <h2 className="mb-2 font-['Boon',sans-serif] text-[14px] font-medium text-[#3e3e3e]">ข้อมูลติดต่อ</h2>}
            {c && เหมือนZORT ? (
              /* ช่องของ ZORT ครบ 7 ช่องเสมอ: ท่อส่งค่าว่าง = "-" แบบ ZORT · ท่อไม่ส่งช่องนั้นมาเลย = บอกตรง ๆ (ไม่ทำให้ความเงียบกลายเป็นค่าว่าง) */
              <dl className="-mt-px font-['Boon',sans-serif] text-[16px] leading-[23px]">
                {(บุคคล ? แถวบุคคล : [['ชื่อ', d?.name || key, true, รหัสTitle] as const, ...(['phone', 'email', 'address', 'tax_id', 'branch_name', 'branch_no'] as const)
                  /* 5 ธ.ค. ภาพ ZORT: เลขผู้เสียภาษี/ชื่อสาขา/เลขสาขา ZORT ไม่แสดงเมื่อว่าง ⇒ ซ่อนเฉพาะตอนท่อส่งค่าว่าง (ท่อไม่ส่งช่อง = ยังขึ้นเหตุ) */
                  .filter((k) => !(['tax_id', 'branch_name', 'branch_no'] as string[]).includes(k) || !(k in c) || !!c[k])
                  .map((k) => [LABEL[k], c[k], k in c, undefined] as const)]).map(([label, v, มีช่อง, ชี้]) => (
                  /* 📏 แถวห่างกัน 31 แบบ ZORT (ภาพ /Contact/ContactDetail 20 ต.ค. 2569 · เดิม 37) ⇒ py-1 */
                  /* 📱 minmax(0,…) — ค่ายาวไม่มีช่องว่าง (เลขภาษี/อีเมล) ดันกล่องกว้าง 480 บนจอ 375 */
                  <div key={label} className="grid grid-cols-[minmax(0,calc((100%+30px)/3))_minmax(0,1fr)] py-1">{/* 29 ธ.ค. z70: ZORT แถว row+col-4/col-8 (ร่อง 30) ⇒ ค่าเริ่มที่ (กว้าง+30)/3 · ป้าย 14px */}
                    <dt className="text-[#868e96] text-[14px]">{label}</dt>
                    <dd className="text-[#3e3e3e] break-words" title={ชี้}>{!มีช่อง ? <span className="text-[12.5px] text-gray-400">ท่อไม่ได้ส่งช่องนี้มา</span> : (v ? String(v) : '-')}</dd>
                  </div>
                ))}
              </dl>
            ) : c ? (
              <table className="w-full text-[12.5px]">
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="py-1 pr-2 align-top text-gray-500 whitespace-nowrap">ชื่อ</td>
                    <td className="py-1 break-words">{d?.name || key}</td>
                  </tr>
                  {Object.entries(LABEL).map(([k, label]) =>
                    c[k] ? (
                      <tr key={k} className="border-b border-gray-100 last:border-0">
                        <td className="py-1 pr-2 align-top text-gray-500 whitespace-nowrap">{label}</td>
                        {/* 🗓️ ช่องที่เป็นวันเวลา (อัปเดตล่าสุด) ต้องผ่านตัวจัดรูปแบบ ไม่งั้นปี ค.ศ. หลุดจอ
                            เจอ 16 ก.ย. 2569 ตอนตรวจด้วยตา: ตารางนี้วนพิมพ์ค่าทุกช่องด้วย String(c[k])
                            ⇒ ด่านที่ค้นจากรูปแบบ `{x.field}` จับไม่ได้ (คีย์เป็นตัวแปร) — ต้องแก้ที่นี่เอง */}
                        {/* 🔤 ช่อง "ประเภท" เคยขึ้นค่าดิบ "Undefined" บนจอไทย (เจอด้วยตา 18 ก.ย. 2569)
                            ⇒ ผ่านแผนที่คำเหมือนคอลัมน์สถานะ · ค่าดิบเก็บไว้ใน title ให้ตรวจย้อนได้ */}
                        <td className="py-1 break-words"
                          title={k === 'updated_at' || k === 'type' ? `ค่าที่ท่อส่งมา: ${String(c[k])}` : undefined}>
                          {k === 'updated_at' ? thaiDate(String(c[k]))
                            : k === 'type' ? zortWord(CONTACT_TYPE, String(c[k])).text
                            : String(c[k])}</td>
                      </tr>
                    ) : null
                  )}
                </tbody>
              </table>
            ) : (<>
              {/* ตรวจ 9 ธ.ค. 05:32 P3: หัวจอโหมด ZORT ไม่มีชื่อแล้ว ⇒ ลูกค้าที่ไม่อยู่ในทะเบียนต้องเห็นชื่อในกล่องนี้ */}
              <p className={`font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#3e3e3e] mb-1 ${เหมือนZORT ? 'grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] py-1 mt-[2px]' : ''}`}><span className="text-[#868e96] mr-3">ชื่อ</span><span className="break-words">{d?.name || key || '—'}</span></p>
              {/* ⚠️ ไม่ใช่ error — ต้องอ่านออกว่าเป็นสภาพปกติของลูกค้ามาร์เก็ตเพลส */}
              <p className="text-[12.5px] text-gray-500">
                <b>ไม่อยู่ในทะเบียนผู้ติดต่อ</b> — เป็นเรื่องปกติของลูกค้าที่ซื้อผ่านมาร์เก็ตเพลส
                (มีออเดอร์จริง แต่ไม่เคยถูกสร้างเป็นผู้ติดต่อในระบบ)
              </p>
            </>)}
          </section>

          {/* 📐 โหมด ZORT (ภาพ /Contact/ContactDetail 5 ธ.ค.): การ์ดขวาของแถวบน = "ยอดขาย รายสินค้า" วงกลม — จาก d.products.rows ชุดเดียวกับตาราง
                ⚠️ ท่อส่ง 20 อันดับแรก ⇒ วงกลมคิด % จากชุดที่ได้ และเขียนบอกเมื่อทั้งหมดมีมากกว่านั้น · ไม่มีข้อมูล = เขียนเหตุ */}
          {เหมือนZORT && (() => {
            /* ตรวจ 22:33 P2/P3: ตัวเลือกรายสินค้า/รายหมวดหมู่ เปลี่ยนวงกลมจริง · ชิ้นวง 9 อันดับ + "อื่น ๆ" (ฐาน % เดียวกับป้าย)
               · แถวที่ไม่รู้ยอด นับแล้วบอก · ท่อตัดรายการ (count > ที่ส่งมา) บอกเสมอ · ไม่มีข้อมูล ≠ ไม่มียอด */
            const หมวด = tab === 'หมวดหมู่'
            const ดิบ: { key: string; ป้าย: string; amount: number | undefined }[] = หมวด
              ? (d?.products?.byCategory ?? []).map((r, i) => ({ key: `${r.category ?? i}`, ป้าย: r.category || 'ไม่มีหมวดหมู่', amount: r.amount }))
              : (d?.products?.rows ?? []).map((r, i) => ({ key: `${r.sku ?? i}`, ป้าย: (r.name && r.sku && (r.name === r.sku || r.name.startsWith(`${r.sku} `)) ? r.name : `${r.sku ?? ''} ${r.name ?? ''}`.trim()) || '—', amount: r.amount })) // coerce-ok: ท่อไม่ส่งแถว = วงไม่วาด มีข้อความแยก · ชื่อมีรหัส+เว้นวรรคนำหน้าแล้ว ⇒ ไม่ต่อซ้ำ (ผู้ตรวจ 2038 #3)
            const ไม่รู้ยอด = ดิบ.filter((r) => typeof r.amount !== 'number').length
            const ไม่บวก = ดิบ.filter((r) => typeof r.amount === 'number' && (r.amount as number) <= 0).length /* ตรวจ 23:03 P3: ยอด ≤ 0 (คืนของ) บอก ไม่หายเงียบ */
            const rows = ดิบ.filter((r) => typeof r.amount === 'number' && (r.amount as number) > 0).sort((a, b) => (b.amount as number) - (a.amount as number))
            const สี = เหมือนZORT ? ['#97adfd', '#ff8373', '#2f8dde', '#ffda83', '#ffa3ca', '#9bd1ff'] /* ZORT วน 6 สี (ภาพ 7 ธ.ค.) */ : ['#97aefc', '#f2938c', '#3b8df0', '#f6c344', '#13af82', '#a78bfa', '#ef7d32', '#6b7280', '#5ec2e6']
            const รวม = rows.reduce((a, r) => a + (r.amount as number), 0)
            const ชิ้น = rows.length > 10 ? [...rows.slice(0, 9), { key: '__อื่น', ป้าย: `อื่น ๆ (${rows.length - 9} รายการ)`, amount: rows.slice(9).reduce((a, r) => a + (r.amount as number), 0) }] : rows
            const สีที่ = (i: number, k: string) => (k === '__อื่น' ? '#ced4da' : สี[i % สี.length])
            const ตัด = !หมวด && typeof d?.products?.count === 'number' && d.products.count > (d.products.rows?.length ?? 0)
            const ไม่มีข้อมูล = !d?.products || (หมวด ? !Array.isArray(d.products.byCategory) : !Array.isArray(d.products.rows))
            const ว่างล้วน = !ไม่มีข้อมูล && rows.length === 0 && !ไม่รู้ยอด && !ไม่บวก && !ตัด /* 29 ธ.ค. zc1b/z70: ไม่มีแถวเลยจริง ⇒ ZORT เขียน ไม่มีข้อมูล ใต้หัวการ์ด */
            return (
              <section className={`${DL_CARD} min-h-[396px]`}>
                <div className="flex items-start justify-between">{/* 18 ธ.ค. ถ่ายคู่ cid=81507707: หัวการ์ด ZORT ชิดบนแถวเดียวกับกล่องเลือก (เดิมกลาง = ต่ำกว่า 8px) */}<span className="relative -top-[5px] -left-[3px] min-w-0"><ZortCardTitle รูป="↗">{หมวด ? 'ยอดขาย รายหมวดหมู่' : 'ยอดขาย รายสินค้า'}</ZortCardTitle></span>
                  <select value={tab} onChange={(e) => setTab(e.target.value as typeof tab)} aria-label="มุมมอง" className="h-10 w-[110px] border border-[#adb5bd] rounded px-2.5 text-[13px] bg-white text-[#555]">
                    <option value="สินค้า">รายสินค้า</option><option value="หมวดหมู่">รายหมวดหมู่</option>
                  </select></div>
                {ไม่มีข้อมูล
                  ? <p className="mt-[110px] text-center text-[12.5px] text-amber-800">⚠️ ท่อยังไม่ส่งยอด{หมวด ? 'รายหมวดหมู่' : 'รายสินค้า'} — ไม่ใช่ว่าไม่มียอด</p>
                  : rows.length === 0
                    ? ว่างล้วน
                      /* 1 ม.ค. ตัวปิด c2c: ZORT วาดพื้นที่กราฟ <canvas> 528x300 ที่ x848 y420 เสมอ (ไม่มีข้อมูลก็มีกรอบกราฟ) ⇒ ของเราเป็นพื้นที่กราฟ svg ขนาดเดียวกัน ข้อความ ไม่มีข้อมูล อยู่ในพื้นที่กราฟ (ยังเห็น) */
                      ? <svg role="img" aria-label="ไม่มีข้อมูล" width={528} height={300} viewBox="0 0 528 300" className="block mt-[16px]"><text x={264} y={14} textAnchor="middle" dominantBaseline="middle" fontFamily="Boon, sans-serif" fontSize={16} fill="#3e3e3e">ไม่มีข้อมูล</text></svg>
                      : <p className={ว่างล้วน ? "mt-[15px] text-center font-['Boon',sans-serif] text-[16px] text-[#3e3e3e]" : "mt-[110px] text-center text-[12.5px] text-gray-500"}>{/* ตรวจ 23:28 P3: กรณีผสมบอกครบทุกส่วน · ท่อตัด = พูดถึงเฉพาะที่ส่งมา · rows ว่างแต่ count>0 = ไม่ใช่ 'ยังไม่มียอด' */}{(() => { const ได้มา = d?.products?.rows?.length ?? 0; const ทั้งหมด = d?.products?.count ?? '—'; /* ตรวจ 00:08 P3: ไม่ใช้ ! (โหมดหมวดอาจไม่มี products) */ const ส่วน = [ไม่รู้ยอด ? `ไม่รู้ยอด ${ไม่รู้ยอด} รายการ` : '', ไม่บวก ? `ยอด 0/ติดลบ ${ไม่บวก} รายการ` : ''].filter(Boolean); if (ส่วน.length) return `${ส่วน.join(' · ')}${ตัด ? ` (จาก ${ได้มา} รายการที่ท่อส่งมา · ทั้งหมด ${ทั้งหมด})` : ''} — ไม่มีส่วนบวกให้วาดวงกลม (ไม่ใช่ว่าไม่มียอด)`; if (ตัด) return `ท่อส่งมา ${ได้มา} จาก ${ทั้งหมด} รายการ — ยังวาดวงกลมไม่ได้ (ไม่ใช่ว่าไม่มียอด)`; return 'ไม่มีข้อมูล' })()}</p>
                    : (
                      <div className="flex flex-wrap items-center gap-[40px] mt-[74px] ml-[106px]">{/* 9 ธ.ค. ภาพคู่ 12:02: จุดกลางวงกลม ZORT ขวากว่า 66 ต่ำกว่า 34 · คำอธิบายห่างวง 40 */}
                        <ZortPie ป้าย={หมวด ? 'สัดส่วนยอดขายรายหมวดหมู่' : 'สัดส่วนยอดขายรายสินค้า'} ขนาด={185} รู={เหมือนZORT ? 0.38 : 0} ชิ้น={ชิ้น.map((r, i) => ({ ค่า: r.amount as number, สี: สีที่(i, r.key) }))} />
                        <div className="font-['Arial',sans-serif] text-[12px] leading-[18px] text-[#3e3e3e] max-w-[170px]">
                          {ชิ้น.map((r, i) => <p key={r.key} className="truncate" title={`${r.ป้าย}: ${baht(r.amount)} บาท (${((r.amount as number) / รวม * 100).toFixed(1)}%)`}><span className="inline-block w-3 h-3 rounded-full align-middle mr-1.5" style={{ background: สีที่(i, r.key) }} />{r.ป้าย}</p>)}
                        </div>
                        {(ตัด || ไม่รู้ยอด > 0 || ไม่บวก > 0) && <p className="basis-full text-[11.5px] text-amber-800">⚠️ {[ตัด ? `วงกลมคิดจาก ${d!.products!.rows!.length} อันดับแรกที่ท่อส่งมา จากทั้งหมด ${d!.products!.count} รายการ` : '', ไม่รู้ยอด ? `ไม่รู้ยอด ${ไม่รู้ยอด} รายการ (ไม่อยู่ในวง)` : '', ไม่บวก ? `ยอด 0/ติดลบ ${ไม่บวก} รายการ (ไม่อยู่ในวง)` : ''].filter(Boolean).join(' · ')}</p>}
                      </div>
                    )}
              </section>
            )
          })()}

          {/* 📐 การ์ด "รายการ" แบบ ZORT /Contact/ContactDetail (ภาพปล่อย POST 7 ธ.ค.): ตัวเลือก+ค้นบนหัว · หัวตารางเทา · ป้ายสถานะ · ท้าย: เลขหน้า + จำนวน N รายการ + Download Excel
                 การ์ดเดิม (สรุป/กล่องพับ/หมายเหตุ) ใช้ในโหมดปกติ · ข้อความสรุปย้ายไป title ของ 'จำนวน N รายการ' */}
          {เหมือนZORT && (() => {
            const แถว = [
              ...(o?.recent ?? []).map((r) => ({ ชนิด: 'ขายออก', เลข: r.number ?? null, ลิงก์: r.number ? ลิงก์ใบขาย(r.number, r.order_date) : null, วัน: r.order_date ?? null, มูลค่า: r.amount, สถานะ: r.status ? zortWord(SALE_STATUS, r.status).text : null, จ่าย: r.pay_status ? zortWord(PAY_STATUS, r.pay_status).text : null })), // coerce-ok: ไม่มีใบขาย = แถวว่างพร้อมข้อความ · จำนวนจริงอยู่ที่ 'จำนวน N รายการ'
              ...buys.map((r) => ({ ชนิด: 'ซื้อเข้า', เลข: r.number ?? null, ลิงก์: null as string | null, วัน: r.date ?? null, มูลค่า: r.amount, สถานะ: r.status ? zortWord(PURCHASE_STATUS, r.status).text : null, จ่าย: r.payStatus ? zortWord(PAY_STATUS, r.payStatus).text : null })),
            ] // coerce-ok: ไม่มีใบ = แถวว่างพร้อมข้อความ · purchases null แจ้งในท้ายการ์ด
            const ทั้งหมด = typeof o?.count === 'number' && typeof d?.purchases?.count === 'number' ? o.count + d.purchases.count : null /* ผู้ตรวจ 1938 #1: ใบซื้ออ่านไม่ได้/ไม่รู้จำนวน ⇒ — (ไม่นับเป็น 0) */ // coerce-ok: purchases null = อ่านไม่ได้ ⇒ นับเฉพาะใบขายและบอกใน title
            const ป้าย = (t: string | null, ok: boolean) => t ? <span className={`inline-block px-3 py-1 rounded-[24px] text-[14px] leading-[14px] ${ok ? 'bg-[#cefff1] text-[#1f9070]' : 'bg-gray-100 text-gray-600'}`}>{t}</span> : <span className="text-gray-300">—</span>
            return (
              <section className={`${DL_CARD} md:col-span-2 !p-0`}>
                <div className="flex flex-wrap items-center gap-x-[25px] gap-y-3 px-5 min-h-[80px]">
                  <div className="mr-auto mb-[4px]"><ZortCardTitle รูป="▤">รายการ</ZortCardTitle></div>
                  <select disabled title="ยังกรองชนิดรายการไม่ได้ — ตารางแสดงใบขายและใบซื้อที่ท่อส่งมา" className="text-[13px] border border-[#adb5bd] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[200px] disabled:opacity-100 cursor-not-allowed"><option>รายการซื้อขายทั้งหมด</option></select>
                  <span className="relative inline-flex"><ไอคอนค้นหา /><input disabled title="ยังค้นในตารางนี้ไม่ได้" placeholder="พิมพ์คำค้นหา" aria-label="ค้นหา" className="h-10 w-[200px] rounded-full border border-[#adb5bd] pl-[44px] pr-4 text-[13px] bg-white" /></span>
                </div>
                <table className="w-full text-[14px] text-[#3e3e3e] table-fixed">
                  <thead className="bg-[#e8ecef]"><tr className="h-[44px] text-[#3e3e3e] text-left [&>th]:font-['Kanit',sans-serif] [&>th]:font-normal [&>th]:text-[14px]">{/* 18 ธ.ค. ถ่ายคู่ cid=81507707: หัวคอลัมน์ ZORT Kanit 14/400 #3e3e3e · # Lato 12 เทา (เดิมฟ้าหนา) */}
                    <th className="pl-[4px] pr-0 w-[116px] text-center !font-['Lato',sans-serif] !text-[12px] text-[#868e96]">#</th><th className="px-3 w-[154px]">ประเภท</th><th className="px-3 w-[159px]">รายการ</th>
                    <th className="px-3 w-[200px]">วันที่</th><th className="px-3 w-[105px] text-right">มูลค่า</th><th className="px-3 w-[202px] text-center">สถานะ</th><th className="pl-[18px] pr-3 text-center">การชำระเงิน</th>{/* 1 ม.ค. s2200/z70 (ตัวปิด c2c): วัดหัวคอลัมน์ ZORT # กลาง x289 · ประเภท x358 · รายการ x512 · วันที่ x671 · มูลค่า ขวา x951 · สถานะ กลาง x1064 · การชำระเงิน กลาง x1282 ⇒ ตรึงความกว้าง (table-fixed) · 29 ธ.ค. z70: ZORT ตารางกว้างตามเนื้อหา (18 ธ.ค. ประเภท 136 · 29 ธ.ค. 112) ⇒ ไม่ตรึงความกว้าง · ช่องใน 12 แบบ ZORT · รอบ 3: ช่อง # กว้าง 37 ซ้าย 17 · ช่องท้ายซ้ายขวาเท่ากัน (ZORT การชำระเงินกลางช่อง) */}
                  </tr></thead>
                  <tbody>
                    {แถว.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-[12.5px] text-gray-500">{masked ? 'ดูประวัติไม่ได้เพราะชื่อถูกปิดบัง' : o?.count === 0 && d?.purchases?.count === 0 ? 'ยังไม่มีรายการที่จับคู่กับผู้ติดต่อนี้' : 'ยังอ่านรายการไม่ครบ — ไม่ได้แปลว่าไม่มีรายการ'}</td></tr>}{/* ผู้ตรวจ 1938 #2: ไม่รู้ ≠ ไม่มี */}
                    {แถว.map((r, i) => (
                      <tr key={`${r.ชนิด}-${r.เลข ?? i}`} className="h-[38px] even:bg-[#f8f9fa]">{/* 9 ธ.ค. ภาพคู่ 12:02: แถว ZORT 38 (ของเรา 44) */}
                        <td className="pl-[4px] pr-0 text-center text-[12px] text-[#868e96]">{i + 1}</td>
                        <td className="px-3">{r.ชนิด}</td>
                        <td className="px-3">{r.ลิงก์ ? <Link href={r.ลิงก์} className="text-[#337ab7] hover:underline">{r.เลข}</Link> : (r.เลข ?? '—')}</td>
                        <td className="px-3 whitespace-nowrap" title={r.วัน ?? undefined}>{r.วัน ? (วันไทยของ(r.วัน) === วันไทยของ(new Date().toISOString()) ? 'วันนี้' : วันไทยของ(r.วัน) === วันไทยของ(new Date(Date.now() - 864e5).toISOString()) ? 'เมื่อวานนี้' : thaiDate(r.วัน)) : '—'}</td>{/* 18 ธ.ค. ภาพ ZORT cid=81507707: ใบของเมื่อวานขึ้น 'เมื่อวานนี้' */}{/* 9 ธ.ค. ภาพคู่ 12:02: ZORT ขึ้น 'วันนี้' แทนวันที่ของวันนี้ (เทียบวันไทย UTC+7) */}
                        <td className="px-3 text-right tabular-nums">{baht(r.มูลค่า)}</td>
                        <td className="px-3 text-center">{ป้าย(r.สถานะ, r.สถานะ === 'สำเร็จ')}</td>
                        <td className="pl-[18px] pr-3 text-center">{ป้าย(r.จ่าย, r.จ่าย === 'ชำระครบ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex items-center gap-[5px] px-5 pt-[20px] pb-[24px]">{/* ท้ายตาราง ZORT สูง 72 (ของเรา 59) */}
                  <span className="inline-grid place-items-center w-[25px] h-[28px] border border-[#adb5bd] rounded-[3px] bg-[#dee2e6] text-[12px] text-[#3e3e3e] mr-auto" aria-hidden>1</span>
                  {typeof o?.count === 'number' && o.count > (o.recent?.length ?? 0) && (
                    <Link href={ลิงก์ใบของลูกค้า(d?.name ?? '', o.firstDay, o.lastDay)} className="text-[12px] text-[#337ab7] hover:underline" title="ตารางนี้แสดงใบล่าสุดที่ท่อส่งมา — ดูครบที่จอรายการขาย">ดูครบทุกใบ</Link>
                  )}
                  {d?.purchases === null && <span className="text-[11.5px] text-amber-700" title="อ่านตารางใบซื้อไม่ได้รอบนี้ — ยังไม่รู้ว่ามีใบซื้อไหม">⚠️ ใบซื้อยังไม่รู้ ⓘ</span>}
                  {typeof d?.purchases?.count === 'number' && d.purchases.count > buys.length && <span className="text-[11.5px] text-amber-700" title={`ตารางแสดงใบซื้อ ${buys.length} ใบล่าสุด จากทั้งหมด ${d.purchases.count} ใบ`}>⚠️ ใบซื้อแสดงไม่ครบ ⓘ</span>}{/* ผู้ตรวจ 1938 #3 */}
                  <span className="font-['Boon',sans-serif] text-[16px] text-[#868e96]" title={`ใบขาย ${o?.count ?? '—'} ใบ · ยอดรวม ${baht(o?.total)} บาท${o?.firstDay ? ` · ซื้อครั้งแรก ${thaiDate(o.firstDay)}` : ''}${o?.lastDay ? ` · ล่าสุด ${thaiDate(o.lastDay)}` : ''}`}>จำนวน {ทั้งหมด === null ? '—' : ทั้งหมด.toLocaleString('th-TH')} รายการ</span>
                  {ส่งออกรายการ}
                </div>
              </section>
            )
          })()}
          {/* ── ประวัติการซื้อ ── */}
          {!เหมือนZORT && (
          <section className={`${DL_CARD} ${เหมือนZORT ? 'md:col-span-2 flex flex-col' : ''}`}>
            <h2 className={`mb-2 font-['Boon',sans-serif] text-[14px] font-medium text-[#3e3e3e] ${เหมือนZORT ? 'order-0' : ''}`}>{เหมือนZORT ? <ZortCardTitle รูป="▤">รายการ</ZortCardTitle> : 'ประวัติการซื้อ'}</h2>
            <div className="mb-3 flex flex-wrap gap-4 text-[12.5px]">
              <div><span className="text-gray-500">จำนวนใบ </span><b>{o?.count ?? 0}</b></div>
              <div><span className="text-gray-500">ยอดรวม </span><b>{baht(o?.total)}</b> บาท</div>
              {/* 🗓️ ช่องชื่อ `firstDay`/`lastDay` ก็เป็นวันที่ — เดิมโชว์ปี ค.ศ. ดิบ (เจอด้วยตา 16 ก.ย. 2569)
                  ⇒ ด่านตรวจวันที่ต้องรู้จักคำลงท้าย `Day` ด้วย ไม่ใช่แค่ `Date`/`At` (แก้ที่ด่านแล้ว) */}
              {o?.firstDay && <div><span className="text-gray-500">ซื้อครั้งแรก </span>
                <span title={`ค่าที่ท่อส่งมา: ${o.firstDay}`}>{thaiDate(o.firstDay)}</span></div>}
              {o?.lastDay && <div><span className="text-gray-500">ล่าสุด </span>
                <span title={`ค่าที่ท่อส่งมา: ${o.lastDay}`}>{thaiDate(o.lastDay)}</span></div>}
            </div>


            {/* 🧺 ยอดขายรายสินค้า — กล่องเดียวกับ "ยอดขาย · รายสินค้า" ของ ZORT
                ⚠️ ท่อส่งมา 20 อันดับแรก ⇒ ต้องเขียนกำกับว่าทั้งหมดมีกี่รายการ ไม่งั้นคนอ่านนึกว่าเท่านี้ */}
            {!เหมือนZORT && d?.products && (d.products.rows?.length ?? 0) > 0 && (
              <div className={`mb-3 rounded-md bg-white p-5 ${เหมือนZORT ? 'order-3 mt-6 border-t border-[#e9ecef] pt-6' : ''}`}>{/* โหมด ZORT: ตาราง "ยอดขาย รายสินค้า" อยู่ใต้ตารางรายการแบบ ZORT */}
                <div className="mb-1.5 flex flex-wrap items-baseline gap-2">
                  {/* แท็บเดียวกับ ZORT (รายสินค้า · รายหมวดหมู่) — ทั้งสองแท็บมาจากชุดข้อมูลเดียวกัน
                      ⇒ ตัวเลขสองแท็บบวกได้เท่ากัน ไม่ใช่คนละกติกา (กฎเรื่องแท็บข้อ 4) */}
                  <h3 className="text-[12.5px] font-semibold">ยอดขาย ·</h3>
                  {(['สินค้า', 'หมวดหมู่'] as const).map((t) => (
                    <button key={t} type="button" onClick={() => setTab(t)}
                      className={`rounded-full px-2.5 py-0.5 text-[12.5px] ${tab === t
                        ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`} aria-pressed={tab === t}>
                      ราย{t}
                    </button>
                  ))}
                  {/* ⚠️ คำกำกับต้องเปลี่ยนตามแท็บ — เดิมเขียน "มีทั้งหมด N รายการ" ค้างไว้ทั้งสองแท็บ
                      ทั้งที่แท็บหมวดหมู่กำลังนับ "หมวด" ไม่ใช่ "รายการสินค้า" (เจอด้วยตา 18 ก.ย. 2569) */}
                  <span className="text-[11.5px] text-gray-500">
                    {tab === 'สินค้า' ? (
                      <>มีทั้งหมด {d.products.count ?? '—'} รายการ · รวม {baht(d.products.amount)} บาท ·
                        {' '}แสดง {d.products.rows?.length} อันดับแรกตามมูลค่า</>
                    ) : (
                      <>แยกได้ {d.products.byCategory?.length ?? '—'} หมวด · รวม {baht(d.products.amount)} บาท
                        {' '}(ยอดรวมเท่ากับแท็บรายสินค้า — ชุดข้อมูลเดียวกัน)</>
                    )}
                  </span>
                </div>
                {/* 🔴 สองเลขนี้ต่างกันได้จริง (วัดแล้ว 7,570 กับ 6,570) — ต้องเขียนบอก ห้ามวางเลขเดียวเงียบ ๆ
                    ไม่งั้นคนเปิดเทียบกับ ZORT จะเห็นของเราสูงกว่าแล้วไม่รู้ว่าใครผิด */}
                {typeof d.products.ordersAmount === 'number'
                  && Math.round(d.products.ordersAmount) !== Math.round(d.products.amount ?? 0) && (
                  <p className="mb-1.5 rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11.5px] text-amber-900 leading-relaxed">
                    ⚠️ ผลรวมรายสินค้า <b>{baht(d.products.amount)}</b> ไม่เท่ากับยอดรวมใบที่ชำระครบ{' '}
                    <b>{baht(d.products.ordersAmount)}</b> (ต่าง {baht(Math.round(((d.products.amount ?? 0) - d.products.ordersAmount) * 100) / 100)} บาท)
                    {d.products.diffNote ? ` — ${d.products.diffNote}` : ''}
                  </p>
                )}
                {tab === 'สินค้า' ? (
                  <table className="w-full text-[12.5px]">
                    <thead>
                      <tr className="border-b border-gray-200 text-left text-gray-500">
                        <th className={TH_KANIT}>สินค้า</th>
                        <th className={THR_KANIT}>จำนวน</th>
                        <th className={THR_KANIT}>มูลค่า</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.products.rows?.map((r, i) => (
                        <tr key={`${r.sku ?? i}`} className="border-b border-gray-100 last:border-0">
                          <td className="py-1 pr-2">
                            {r.name ?? '—'}
                            {r.sku && <span className="ml-1 text-[11.5px] text-gray-400">{r.sku}</span>}
                          </td>
                          <td className="py-1 pr-2 text-right tabular-nums">{baht(r.qty)}</td>
                          <td className="py-1 text-right tabular-nums">{baht(r.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : !d.products.byCategory?.length ? (
                  /* ท่อรุ่นเก่ายังไม่ส่งแท็บนี้มา = ยังไม่รู้ ไม่ใช่ "ไม่มีหมวด" */
                  <p className="text-[12.5px] text-gray-500">ท่อยังไม่ส่งยอดรายหมวดหมู่มา</p>
                ) : (
                  <table className="w-full text-[12.5px]">
                    <thead>
                      <tr className="border-b border-gray-200 text-left text-gray-500">
                        <th className={TH_KANIT}>หมวดหมู่</th>
                        <th className={THR_KANIT}>จำนวน SKU</th>
                        <th className={THR_KANIT}>มูลค่า</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.products.byCategory.map((r, i) => (
                        <tr key={`${r.category ?? 'ไม่รู้'}-${i}`} className="border-b border-gray-100 last:border-0">
                          {/* 🔴 หมวดว่าง = SKU ไม่อยู่ในคลังสินค้าของเรา ⇒ เขียนว่า "ยังไม่รู้หมวด"
                              ห้ามเขียนว่า "อื่น ๆ" ซึ่งฟังเหมือนหมวดจริงที่ตั้งใจจัดไว้ */}
                          <td className="py-1 pr-2">
                            {r.category ?? <span className="text-gray-500">ยังไม่รู้หมวด <span className="text-[11.5px] text-gray-400">(SKU ไม่อยู่ในคลังสินค้า)</span></span>}
                          </td>
                          <td className="py-1 pr-2 text-right tabular-nums">{r.skus ?? '—'}</td>
                          <td className="py-1 text-right tabular-nums">{baht(r.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {d.products.scope && <p className="mt-1.5 text-[11.5px] text-gray-400">{d.products.scope}</p>}
              </div>
            )}

            {/* 🔬 **เทียบกับจอ ZORT ตัวจริง** — `/Contact/ContactDetail` (อ่านอย่างเดียว 16 ก.ย. 2569)
                ZORT มีการ์ดเงิน 3 ใบ (ยอดขายเดือนนี้ · ยอดขายปีนี้ · **ยอดค้างชำระ**) + กล่อง "ยอดขาย รายสินค้า"
                + ตารางที่มีคอลัมน์ **ประเภท** (รวมเอกสารหลายชนิด ไม่ใช่แค่ใบขาย) + Export ตามช่วงวันที่
                🔴 **ทำเองจากข้อมูลที่มีไม่ได้** — ยิงวัดของจริง 16 ก.ย. 2569: ท่อคืน `recent` **สูงสุด 20 แถว**
                   (เจอลูกค้าที่มี 54 ใบ แต่ได้มา 20) ⇒ ถ้าคำนวณยอดเดือนนี้/ปีนี้/ค้างชำระจากตารางนี้
                   จะได้เลขที่ **ดูสมเหตุสมผลแต่ผิด** สำหรับคนที่ซื้อเกิน 20 ใบ ⇒ ขอท่อเพิ่มช่อง ไม่คำนวณเอง
                   (คลาสเดียวกับบทเรียน "เลขจากลิสต์ที่ถูก cap ห้ามเอาไปใช้") */}
            <ZortLookFold tone="gray" สรุป={<>ที่จอ ZORT มีแต่จอนี้ยังไม่มี (ยอดรายหมวด · ตัวกรองช่วงวัน · Excel ครบทุกใบ)</>}>
            <div className="mb-3 text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3 py-2 leading-relaxed">
              <b>ที่จอ ZORT มีแต่จอนี้ยังไม่มี</b> — ยอดขาย<b>รายหมวดหมู่</b> · ตัวกรองช่วงวันของกล่องยอดขาย
              {' '}· Download Excel <b>ครบทุกใบ</b> (ของเราส่งออกได้เฉพาะใบที่ตารางแสดง) · ตารางของ ZORT มีคอลัมน์ <b>ประเภท</b> (รวมใบซื้อเข้า/ขายออกในตารางเดียว)
              {' '}ส่วนตารางนี้เป็นใบขายอย่างเดียว
              <br />
              ✅ <b>การ์ดยอดขายเดือนนี้/ปีนี้ทำได้แล้ว 18 ก.ย. 2569</b> — ท่อคิดจากใบทั้งกองด้วยคำสั่งของตัวเอง
              {' '}(ไม่ได้คิดจากตาราง 20 แถวข้างล่าง ซึ่งจะผิดสำหรับลูกค้าที่ซื้อเกิน 20 ใบ)
            </div>
            </ZortLookFold>

            {/* 🔴 **เงื่อนไขนี้เคยซ่อนใบซื้อทั้งหมด** (เจอด้วยตา 18 ก.ย. 2569)
                ผู้ติดต่อที่เป็นคู่ค้าอย่างเดียว (ใบขาย 0 ใบ · ใบซื้อ 1 ใบ) จอขึ้นว่า
                "ยังไม่มีออเดอร์ที่จับคู่กับชื่อนี้" ทั้งที่จอ ZORT โชว์ใบซื้อใบนั้นอยู่
                ⇒ ตารางต้องขึ้นเมื่อ **มีใบชนิดใดชนิดหนึ่ง** ไม่ใช่เฉพาะตอนมีใบขาย */}
            {!o?.recent?.length && !buys.length ? (
              <p className="text-[12.5px] text-gray-500">
                {masked ? 'ดูประวัติไม่ได้เพราะชื่อถูกปิดบัง' : 'ยังไม่มีออเดอร์ที่จับคู่กับชื่อนี้'}
                {d?.purchases === null && ' · และอ่านตารางใบซื้อไม่ได้ ⇒ ยังไม่รู้ว่ามีใบซื้อหรือไม่'}
              </p>
            ) : (
              <div className={`overflow-x-auto ${เหมือนZORT ? 'order-2' : ''}`}>
                <table className="w-full text-[12.5px]">
                  <thead>
                    <tr className="border-b border-gray-200 text-left text-gray-500">
                      {/* คอลัมน์ ประเภท แบบ ZORT — ตารางเดียวมีทั้งขายออกและซื้อเข้า
                          ขึ้นเฉพาะเมื่อผู้ติดต่อรายนี้มีใบซื้อจริง ไม่งั้นเป็นคอลัมน์ที่มีค่าเดียวทั้งตาราง */}
                      {/* 📐 โหมดเหมือน ZORT (REA อ่าน /Contact/ContactDetail 20 ต.ค. 2569): # · ประเภท · รายการ · วันที่ · มูลค่า · สถานะ · การชำระเงิน
                          ประเภทขึ้นเสมอแบบ ZORT · ช่องทาง ZORT ไม่มี ⇒ ย้ายไปเป็น title ของเลขที่ใบ (ไม่หาย) */}
                      {เหมือนZORT && <th className={TH_KANIT}>#</th>}
                      {(เหมือนZORT || !!buys.length) && <th className={TH_KANIT}>ประเภท</th>}
                      {เหมือนZORT && <th className={TH_KANIT}>รายการ</th>}
                      <th className={TH_KANIT}>วันที่</th>
                      {!เหมือนZORT && <th className={TH_KANIT}>เลขที่</th>}
                      {!เหมือนZORT && <th className={TH_KANIT}>ช่องทาง</th>}
                      <th className={THR_KANIT}>มูลค่า</th>
                      <th className={TH_KANIT}>สถานะ</th>
                      <th className={TH_KANIT}>{เหมือนZORT ? 'การชำระเงิน' : 'ชำระเงิน'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(o?.recent ?? []).map((r, i) => (
                      <tr key={`${r.id ?? r.number ?? i}`} className="border-b border-gray-100 last:border-0">
                        {เหมือนZORT && <td className="py-1 pr-2 tabular-nums">{i + 1}</td>}
                        {(เหมือนZORT || !!buys.length) && <td className="py-1 pr-2 whitespace-nowrap">ขายออก</td>}
                        {เลขที่ก่อนวันที่ && <td className="py-1 pr-2">
                          {r.number
                            ? <Link href={ลิงก์ใบขาย(r.number, r.order_date)} title={r.channel ? `ช่องทาง: ${r.channel}` : undefined} className="text-[#337ab7] hover:underline">{r.number}</Link>
                            : '—'}
                        </td>}
                        {/* 🗓️ เดิมโชว์ปี ค.ศ. ดิบ — เก็บค่าดิบไว้ใน title ให้คนตรวจย้อนได้ */}
                        <td className="py-1 pr-2 whitespace-nowrap" title={r.order_date ? `ค่าที่ท่อส่งมา: ${r.order_date}` : undefined}>
                          {r.order_date ? thaiDate(r.order_date) : '—'}</td>
                        {!เลขที่ก่อนวันที่ && <td className="py-1 pr-2">
                          {/* ลิงก์ข้ามจอ — เลขที่ใบต้องกดเข้ารายละเอียดได้เสมอ (แบบแผนข้อ 1 ของ ZORT) */}
                          {r.number
                            ? <Link href={ลิงก์ใบขาย(r.number, r.order_date)} className="text-[#337ab7] hover:underline">{r.number}</Link>
                            : '—'}
                        </td>}
                        {!เหมือนZORT && <td className="py-1 pr-2">{r.channel ?? '—'}</td>}
                        <td className="py-1 pr-2 text-right tabular-nums">{baht(r.amount)}</td>
                        {/* 🔤 เดิมโชว์ค่าดิบ ("Success"/"Paid") — กวาดรอบก่อนไม่เจอเพราะเขียนเป็น `{r.status ?? '—'}`
                            (แพตเทิร์นค้นหาเดิมบังคับให้ปิดปีกกาติดชื่อช่อง) ⇒ รอบนี้ค้นแบบเผื่อ `??` ด้วย
                            ตารางนี้เป็นแถวใบขาย ⇒ ใช้ชุดคำของ "ตาราง" ไม่ใช่ของแผงตัวกรอง */}
                        <td className="py-1 pr-2">{r.status ? zortWord(SALE_STATUS, r.status).text : '—'}</td>
                        <td className="py-1">{r.pay_status ? zortWord(PAY_STATUS, r.pay_status).text : '—'}</td>
                      </tr>
                    ))}
                    {/* 🧾 แถวใบซื้อ — ต่อท้ายเป็นกองของตัวเอง **ไม่เรียงปนกับใบขาย**
                        เพราะสองกองถูกตัดคนละ 20 ใบ ⇒ ถ้าเรียงรวมตามวันแล้วบอกว่า "ล่าสุด"
                        ใบเก่าของกองหนึ่งจะเบียดใบใหม่ของอีกกองหายไปโดยไม่มีอะไรฟ้อง */}
                    {buys.map((r, i) => (
                      <tr key={`buy-${r.id ?? r.number ?? i}`} className="border-b border-gray-100 last:border-0 bg-slate-50/60">
                        {เหมือนZORT && <td className="py-1 pr-2 tabular-nums">{(o?.recent?.length ?? 0) + i + 1}</td>}
                        <td className="py-1 pr-2 whitespace-nowrap">ซื้อเข้า</td>
                        {เลขที่ก่อนวันที่ && <td className="py-1 pr-2">{r.number ?? '—'}</td>}
                        <td className="py-1 pr-2 whitespace-nowrap" title={r.date ? `ค่าที่ท่อส่งมา: ${r.date}` : undefined}>
                          {r.date ? thaiDate(r.date) : '—'}</td>
                        {!เลขที่ก่อนวันที่ && <td className="py-1 pr-2">{r.number ?? '—'}</td>}
                        {!เหมือนZORT && <td className="py-1 pr-2 text-gray-400">—</td>}
                        <td className="py-1 pr-2 text-right tabular-nums">{baht(r.amount)}</td>
                        {/* ใบซื้อใช้ชุดคำของหน้าใบซื้อ ไม่ใช่ของใบขาย (ZORT แยกคำระหว่างหน้าจริง) */}
                        <td className="py-1 pr-2">{r.status ? zortWord(PURCHASE_STATUS, r.status).text : '—'}</td>
                        <td className="py-1">{r.payStatus ? zortWord(PAY_STATUS, r.payStatus).text : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {/* 🧾 ใบซื้อ: บอกให้ชัดว่าเป็นคนละกองที่ถูกตัดคนละ 20 ใบ · null = อ่านไม่ได้ ต้องพูด ไม่ใช่เงียบ */}
                {d?.purchases === null ? (
                  <p className="mt-2 text-[12.5px] text-amber-800">
                    ⚠️ <b>อ่านตารางใบซื้อไม่ได้</b> — ตารางนี้จึงมีแต่ใบขาย ไม่ได้แปลว่าผู้ติดต่อรายนี้ไม่มีใบซื้อ
                  </p>
                ) : buys.length > 0 && (
                  <p className="mt-2 text-[12.5px] text-gray-500">
                    รวมใบซื้อเข้า <b>{buys.length}</b> ใบ
                    {typeof d?.purchases?.count === 'number' && d.purchases.count > buys.length
                      ? ` จากทั้งหมด ${d.purchases.count} ใบ` : ''}
                    {' '}— <b>สองกองนี้ถูกตัดคนละ 20 ใบ</b> จึงแยกกองไว้ ไม่ได้เรียงปนกันตามวัน
                    {d?.purchases?.scope ? ` · ${d.purchases.scope}` : ''}
                  </p>
                )}
                <p className="mt-2 text-[12.5px] text-gray-400">
                  {(o?.recent?.length ?? 0) === 0
                    ? 'ไม่มีใบขายที่จับคู่กับชื่อนี้ (ตารางนี้จึงมีแต่ใบซื้อ)'
                    : `แสดงใบขาย ${o?.recent?.length ?? 0} ใบล่าสุด`}{typeof o?.count === 'number' && o.count > (o.recent?.length ?? 0) ? ` จากทั้งหมด ${o.count} ใบ` : ''}
                  {/* ✅ ดูครบทุกใบ — ท่อ list=orders รับ customer ได้แล้ว (17 ก.ย. 2569) · ต้องบอกว่านับคนละกติกา */}
                  {typeof o?.count === 'number' && o.count > (o.recent?.length ?? 0) && (
                    <>
                      {' · '}
                      <Link href={ลิงก์ใบของลูกค้า(d?.name ?? '', o.firstDay, o.lastDay)} className="text-[#337ab7] hover:underline">
                        ดูครบทุกใบในรายการขาย
                      </Link>
                      <span className="block text-[11.5px] text-gray-400">
                        จอรายการขายค้นชื่อแบบ &ldquo;มีคำนี้อยู่&rdquo; และนับใบยกเลิกด้วย ⇒ จำนวนอาจมากกว่า {o.count} ใบที่นี่
                        (ที่นี่จับชื่อตรงตัว ไม่นับใบยกเลิก)
                      </span>
                    </>
                  )}
                </p>
                {/* 📤 Download Excel ใต้ตารางแบบ ZORT (REA อ่าน /Contact/ContactDetail 20 ต.ค. 2569: ปุ่มอยู่ใต้ตาราง ต่อจากบรรทัด "จำนวน N รายการ")
                    🔴 ท่อตัดใบขาย/ใบซื้อมาแค่กลุ่มล่าสุด ⇒ ไฟล์มีเท่าที่ตารางแสดง (จำนวนในหัวไฟล์อ่านจากแถวจริง ไม่พิมพ์ค้าง)
                       total = จำนวนทั้งหมดที่ท่อนับให้ ⇒ ตัวส่งออกเขียนในหัวไฟล์เองว่าไม่ครบ (ไม่ปล่อยให้คนนึกว่าครบ) */}
                <div className="mt-3">
                  {ส่งออกรายการ}
                </div>
              </div>
            )}

          </section>
          )}

          {/* 📐 การ์ด "ยอดขาย รายสินค้า" แยกใต้การ์ดรายการ แบบ ZORT /Contact/ContactDetail (ภาพปล่อย POST 7 ธ.ค.):
                 รหัสสินค้า · สินค้า · จำนวน · ยอดขาย(บาท) · ยอดขาย (%) แถบฟ้า · หน้าละสิบ · Download Excel (ท่อยังไม่ส่งหมวดรายแถว)
                 แท็บรายหมวดหมู่ (ตัวเลือกบนการ์ดวงกลม) ⇒ การ์ดนี้สลับเป็นตารางรายหมวด (ผู้ตรวจ 1600 #1 · ไม่ทิ้งมุมมองนี้)
                 ⚠️ ท่อส่งมาแค่ 20 อันดับแรก ⇒ เลขหน้าคิดจากแถวที่มี และบอกในธงเมื่อทั้งหมดมีมากกว่า */}
          {เหมือนZORT && d?.products && (d.products.rows?.length ?? 0) > 0 && (() => {
            const แถวสินค้า = d.products.rows ?? [] // coerce-ok: เงื่อนไขด้านบนยืนยันแล้วว่ามีแถว
            /* แท็บรายหมวดหมู่ (ผู้ตรวจ 1600 #1): ชุดเดียวกัน แยกตามหมวด · หมวดว่าง = ยังไม่รู้หมวด */
            /* ผู้ตรวจ 1630 #1/#2: แท็บหมวด = คอลัมน์ 'จำนวน SKU' (ไม่ใช่ชิ้น) · ชื่อการ์ด/หัว/ไฟล์สลับตามแท็บ */
            const รายหมวด = tab === 'หมวดหมู่' && Array.isArray(d.products.byCategory)
            const แถว = รายหมวด && Array.isArray(d.products.byCategory)
              ? d.products.byCategory.map((c) => ({ sku: undefined, name: c.category ?? 'ยังไม่รู้หมวด (SKU ไม่อยู่ในคลัง)', qty: c.skus ?? undefined, amount: c.amount } as ProdRow))
              : แถวสินค้า
            const รวม = typeof d.products.amount === 'number' && d.products.amount > 0 ? d.products.amount : null
            return (
              <section className={`${DL_CARD} md:col-span-2 !p-0`}>
                <div className="flex flex-wrap items-center gap-x-[25px] gap-y-3 px-5 min-h-[80px]">
                  <div className="mr-auto mb-[4px]"><ZortCardTitle รูป="▤">{รายหมวด ? 'ยอดขาย รายหมวดหมู่' : 'ยอดขาย รายสินค้า'}</ZortCardTitle></div>
                  <select disabled title={`ช่วงตามที่ท่อส่งมา (ท่อยังไม่รับการเลือกช่วง)${d.products.scope ? ` · ${d.products.scope}` : ''}`} className="text-[13px] border border-[#adb5bd] rounded px-3 h-10 bg-white text-[#3e3e3e] w-auto min-w-[132px] disabled:opacity-100 cursor-not-allowed"><option>{/ทุกช่วงเวลา/.test(d.products.scope ?? '') ? 'ทุกช่วงเวลา' : 'ตามที่ท่อส่งมา'}</option></select>{/* ผู้ตรวจ 1600 #2: เดิมเขียนตาย ย้อนหลัง 3 เดือน (แบบ ZORT) แต่ท่อนับทุกช่วงเวลา ⇒ เขียนตามจริง */}
                  <span className="relative inline-flex"><ไอคอนค้นหา /><input disabled placeholder="พิมพ์คำค้นหา" aria-label="ค้นหา" className="h-10 w-[200px] rounded-full border border-[#adb5bd] pl-[44px] pr-4 text-[13px] bg-white" /></span>
                </div>
                <table className="w-full text-[14px] text-[#3e3e3e]">
                  <thead className="bg-[#e8ecef]"><tr className="h-[44px] text-[#337ab7]">
                    <th className="text-left pl-2 font-semibold w-[140px]">{รายหมวด ? '' : 'รหัสสินค้า'}</th><th className="text-left px-2 font-semibold">{รายหมวด ? 'หมวดหมู่' : 'สินค้า'}</th>
                    <th className="text-right px-2 font-semibold">{รายหมวด ? 'จำนวน SKU' : 'จำนวน'}</th><th className="text-right px-2 font-semibold">ยอดขาย(บาท)</th>
                    <th className="text-left pl-2 pr-5 font-semibold w-[200px] text-[#3e3e3e]">ยอดขาย (%)</th>{/* ภาพ ZORT 7 ธ.ค.: รหัส ~140 · % ~200 */}
                  </tr></thead>
                  <tbody>
                    {แถว.slice(หน้าสินค้า, หน้าสินค้า + 10).map((r, i) => {
                      const ส่วน = รวม !== null && typeof r.amount === 'number' ? (r.amount / รวม) * 100 : null
                      return (
                        <tr key={`${r.sku ?? i}`} className="h-[56px] even:bg-[#f8f9fa]">
                          <td className="pl-2 text-[#337ab7] align-top pt-2" data-zone="ค่าตารางยอดขายรายสินค้า — ข้อมูล (POST · CEO 1206-152400)">{r.sku ?? '—'}</td>
                          <td className="px-2 align-top pt-2" data-zone="ค่าตารางยอดขายรายสินค้า — ข้อมูล (POST · CEO 1206-152400)"><span className="text-[#337ab7]">{r.zortName || r.name || '—'}</span>{r.category && <span className="block text-[11.5px] font-semibold text-[#3e3e3e]">หมวดหมู่: {r.category}</span>}{/* ชื่อ/หมวดตามทะเบียน ZORT ถ้าท่อส่ง (ใบ 1207-211043) */}</td>
                          <td className="px-2 text-right align-top pt-2" data-zone="ค่าตารางยอดขายรายสินค้า — ข้อมูล (POST · CEO 1206-152400)">{baht(r.qty)}</td>
                          <td className="px-2 text-right align-top pt-2" data-zone="ค่าตารางยอดขายรายสินค้า — ข้อมูล (POST · CEO 1206-152400)">{baht(r.amount)}</td>
                          <td className="pl-2 pr-5 align-top pt-2" data-zone="ค่าตารางยอดขายรายสินค้า — ข้อมูล (POST · CEO 1206-152400)">
                            {ส่วน === null ? <span className="text-gray-300">—</span> : (
                              <span className="relative inline-flex items-center h-[24px] text-[11.5px]">
                                <span aria-hidden className="absolute left-0 top-0 h-full rounded-[3px] bg-[#9ccaf5]" style={{ width: `${Math.max(4, Math.min(100, ส่วน))}px` }} />
                                <span className="relative pl-[3px]">{+ส่วน.toFixed(2)}%</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                <div className="flex items-center gap-3 px-5 py-[22px]">
                  <div className="min-w-0 flex-1">
                    <PageNav ผังZORT ผังรายงาน offset={หน้าสินค้า} perPage={10} total={แถว.length} rowsOnPage={Math.min(10, แถว.length - หน้าสินค้า)} onGo={setหน้าสินค้า} />
                  </div>
                  {!รายหมวด && typeof d.products.count === 'number' && d.products.count > แถว.length && (
                    <span className="text-[11.5px] text-amber-700 cursor-help" title={`ท่อส่งมา ${แถว.length} อันดับแรกตามมูลค่า จากทั้งหมด ${d.products.count} รายการ · รวม ${baht(d.products.amount)} บาท${d.products.scope ? ` · ${d.products.scope}` : ''}`}>⚠️ แสดงอันดับแรกเท่านั้น ⓘ</span>
                  )}
                  {typeof d.products.ordersAmount === 'number' && Math.round(d.products.ordersAmount) !== Math.round(d.products.amount ?? 0) && (
                    <span className="text-[11.5px] text-amber-700 cursor-help" title={`ผลรวมรายสินค้า ${baht(d.products.amount)} ไม่เท่ากับยอดรวมใบที่ชำระครบ ${baht(d.products.ordersAmount)}${d.products.diffNote ? ` — ${d.products.diffNote}` : ''}`}>⚠️ ยอดรายสินค้า ≠ ยอดใบ ⓘ</span>
                  )}
                  <ExportButton label="Download Excel" spec={{
                    filename: `${รายหมวด ? 'ยอดขายรายหมวดหมู่' : 'ยอดขายรายสินค้า'}-${d?.name ?? ''}`,
                    title: รายหมวด ? `ยอดขายรายหมวดหมู่ ${d?.name ?? ''}` : `ยอดขายรายสินค้า ${d?.name ?? ''} (เฉพาะอันดับแรกที่ท่อส่งมา ${แถว.length} รายการ)`,
                    scope: d.products.scope ?? 'ตามที่ท่อส่งมา',
                    fetchPage: async () => ({ rows: แถว, total: รายหมวด ? แถว.length : (typeof d.products?.count === 'number' ? d.products.count : null), done: true }),
                    header: รายหมวด ? ['', 'หมวดหมู่', 'จำนวน SKU', 'ยอดขาย(บาท)'] : ['รหัสสินค้า', 'สินค้า', 'จำนวน', 'ยอดขาย(บาท)'],
                    toRow: (r) => [r.sku ?? null, r.name ?? null, typeof r.qty === 'number' ? r.qty : null, typeof r.amount === 'number' ? r.amount : null],
                  }} />
                </div>
              </section>
            )
          })()}
          {/* ภาพ cd_z: การ์ดตารางรายสินค้ามีเสมอ · 29 ธ.ค. zc1b/z70: ZORT การ์ดว่าง = หัว + ช่วง + ค้นหา · ไม่มีข้อมูล กลาง · Download Excel ขวาล่าง (ไม่มีหัวตาราง) */}
          {เหมือนZORT && d && !d.products?.rows?.length && (
            <section className={`${DL_CARD} md:col-span-2 !p-0`}>
              <div className="flex flex-wrap items-center gap-x-[25px] gap-y-3 px-5 min-h-[80px]">
                <div className="mr-auto mb-[4px]"><ZortCardTitle รูป="▤">ยอดขาย รายสินค้า</ZortCardTitle></div>
                <select disabled title={`ช่วงตามที่ท่อส่งมา (ท่อยังไม่รับการเลือกช่วง)${d.products?.scope ? ` · ${d.products.scope}` : ''}`} className="text-[13px] border border-[#adb5bd] rounded px-3 h-10 bg-white text-[#3e3e3e] w-auto min-w-[132px] disabled:opacity-100 cursor-not-allowed"><option>{/ทุกช่วงเวลา/.test(d.products?.scope ?? '') ? 'ทุกช่วงเวลา' : 'ตามที่ท่อส่งมา'}</option></select>
                <span className="relative inline-flex"><ไอคอนค้นหา /><input disabled placeholder="พิมพ์คำค้นหา" aria-label="ค้นหา" className="h-10 w-[200px] rounded-full border border-[#adb5bd] pl-[44px] pr-4 text-[13px] bg-white" /></span>
              </div>
              {/* 1 ม.ค. s2200/z70 (ตัวปิด c2c): ZORT การ์ดนี้มีหัวตาราง รหัสสินค้า · สินค้า · จำนวน · ยอดขาย(บาท) · ยอดขาย (%) เสมอ ⇒ หัวตารางเดียวกับตอนมีแถว · ไม่มีแถว = ไม่มีข้อมูล ในแถวเดียว */}
              {/* วัด s2200/z70: หัว Kanit 14/400 ฟ้า #337ab7 (ยอดขาย (%) เทา #3e3e3e) · รหัสเริ่ม x238 · สินค้า x370 · จำนวน ชิดขวา x948 · ยอดขาย(บาท) ชิดขวา x1147 · % เริ่ม x1163 */}
              <table className="w-full table-fixed text-[14px] text-[#3e3e3e]">
                <thead className="bg-[#e8ecef]"><tr className="h-[44px] text-[#337ab7] [&>th]:font-['Kanit',sans-serif] [&>th]:font-normal [&>th]:text-[14px] [&>th]:pb-[4px]">
                  <th className="text-left pl-[8px] pr-2 w-[132px]">รหัสสินค้า</th><th className="text-left px-2">สินค้า</th>
                  <th className="text-right px-2 w-[100px]">จำนวน</th><th className="text-right px-2 w-[199px]">ยอดขาย(บาท)</th>
                  <th className="text-left pl-2 pr-5 w-[240px] !text-[#3e3e3e]">ยอดขาย (%)</th>
                </tr></thead>
                <tbody><tr><td colSpan={5} className={`h-[61px] text-center font-['Boon',sans-serif] text-[16px] ${Array.isArray(d.products?.rows) ? 'text-[#3e3e3e]' : 'text-amber-800'}`}>
                  {Array.isArray(d.products?.rows) ? 'ไม่มีข้อมูล' : '⚠️ ท่อยังไม่ส่งยอดรายสินค้า — ไม่ใช่ว่าไม่มียอด'}
                </td></tr></tbody>
              </table>
              {Array.isArray(d.products?.rows) && <div className="flex justify-end px-5 pb-5">
                <ExportButton label="Download Excel" spec={{
                  filename: `ยอดขายรายสินค้า-${d?.name ?? ''}`,
                  title: `ยอดขายรายสินค้า ${d?.name ?? ''}`,
                  scope: d.products?.scope ?? 'ตามที่ท่อส่งมา',
                  fetchPage: async () => ({ rows: [] as ProdRow[], total: 0, done: true }),
                  header: ['รหัสสินค้า', 'สินค้า', 'จำนวน', 'ยอดขาย(บาท)'],
                  toRow: (r: ProdRow) => [r.sku ?? null, r.name ?? null, typeof r.qty === 'number' ? r.qty : null, typeof r.amount === 'number' ? r.amount : null],
                }} />
              </div>}
            </section>
          )}
        </div>
        {/* โหมดเหมือน ZORT: กล่องพับที่ย้ายลงมาจากใต้การ์ดเงิน (เนื้อเดิมครบ ไม่ลบ) */}
        {เหมือนZORT && (
          <div className="mt-4 -mb-[3px] relative">{/* 29 ธ.ค. zc1b/z70: กล่องพับวางในช่องว่างเหนือ Copyright (ZORT ไม่มีกล่องนี้) ⇒ ท้ายจอตรง ZORT */}
              <กล่องจับคู่ note={d?.matchNote} />
              <ZortLookFold tone="gray" ซ่อนได้ /* 29 ธ.ค. z70 รอบ 3: หมายเหตุกติกาล้วน (ไม่ใช่คำเตือน) ⇒ หลังปุ่ม ⓘ ลอยแบบแถว 88 · ยังกางอ่านได้ครบ · คำเตือนจับคู่ยังโชว์ */ สรุป={<>กติกาการนับยอดเดือนนี้/ปีนี้ · ทำไมยอดค้างชำระยังคิดไม่ได้</>}>
                <p className="mb-3 text-[11.5px] text-gray-500">
                  {d?.money?.scope ? <>กติกาของสองการ์ดแรก: {d.money.scope} · </> : null}
                  ยอดค้างชำระ: {d?.money?.outstandingWhy ?? 'ยังไม่รู้ว่า ZORT เอาเลขนี้มาจากไหน — ไม่ใช่ผลรวมใบที่ยังไม่ชำระ'}
                  {' · '}จอ ZORT เขียน “-” เมื่อไม่มียอด ส่วนจอนี้เขียนเลข 0 (ขีดของเราแปลว่า “ยังไม่รู้”)
                </p>
              </ZortLookFold>
          </div>
        )}
        </>
      )}
    </div>
  )
}

export default function Page() {
  return <Suspense fallback={<LoadingState />}><Inner /></Suspense>
}
