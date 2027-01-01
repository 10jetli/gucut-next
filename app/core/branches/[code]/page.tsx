'use client'
// คลังสินค้า/สาขา → รายละเอียด — **ลอกผังจาก ZORT `/Warehouse/Details?wid=`** (อ่าน DOM สด 5 ต.ค. 2569)
//
// 🔑 **ทำไมจอนี้เกิด**: ใบเทียบ ZORT ข้อ 13 — ZORT มีจอรายละเอียดคลัง ของเราไม่มี
//    ⇒ จอคลังของเราเป็นทางตัน กดแถวแล้วไม่ไปไหน
//
// 📐 **ZORT มี 4 ตารางในจอนี้** (อ่านจาก DOM จริง ไม่ใช่เดา):
//    ① `# · ชื่อสินค้า · เข้า · ออก · เปลี่ยน · คงเหลือ`      ← สินค้าในคลังนี้
//    ② `ชื่อสินค้า · จำนวนที่ขายได้ · ยอดขาย`                ← สินค้าขายดีของคลังนี้
//    ③ `วันที่ · ประเภท · รหัสสินค้า · ชื่อสินค้า · จำนวน · รายการ · สถานะ · จาก/ไป` ← สมุดเคลื่อนไหว
//    ④ `สินค้า · จำนวน · ยอดขาย`
//
// 🔴 **สามในสี่ตารางนั้นทำไม่ได้วันนี้ และเหตุไม่ใช่ "ยังไม่ได้ทำ"** — ยิงถามท่อเอง 5 ต.ค. 2569:
//    `list=stock` ประกาศใน `สัญญาของเส้นนี้` ว่า `กรองจริง(วัดแล้ว): ["q"]` เท่านั้น
//    `list=moves` ประกาศว่ารับ `sku` · `limit` · `offset` — **ไม่มีพารามิเตอร์คลังทั้งสองเส้น**
//    ⇒ กรองรายคลังไม่ได้ ⇒ สามตารางนั้น **ขาดที่ท่อ ไม่ใช่ขาดที่จอ**
//    ⇒ ⇒ วาดกรอบไว้พร้อมเหตุและ**คำขอที่เจาะจง** (กติกาในใบ: ห้ามซ่อนของที่ ZORT มี)
//       เพราะช่องว่างที่มองไม่เห็น จะไม่มีใครไปขอให้เปิด
//
// ✅ **ส่วนที่มีของจริง**: ยอดขายของคลังนี้ — `list=orderfacets&warehouses=1` ส่ง `byWarehouse`
//    (ใบ·ยอด รายคลัง) ⇒ ตารางที่ ② กับ ④ ของ ZORT แยกรายสินค้า ของเราได้แค่ยอดรวมของคลัง
//    ⇒ เขียนกำกับว่าได้ถึงระดับไหน **ห้ามปล่อยให้คนอ่านว่าเป็นรายสินค้า**
import { IconEdit, IconEditBox, IconTrash, IconTrashTall } from '@/components/zort/ButtonIcons'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import ExportButton, { ไอคอนไฟล์ } from '@/components/zort/ExportButton'
import { fmtMoney, fmtNum } from '@/lib/format'
import { parseUtc, thaiDayTime } from '@/components/zort/DataFreshness'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import Card from '@/components/ui/Card'
import PipeGapFrame from '@/components/zort/PipeGapFrame'
import {
  PageHead, thaiDate, TableWrap, TH, THR, TD, TDR, DETAIL_BTN, ZORT_BACK_LINK,
} from '@/components/zort'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { คลาสตัวเลือก } from '@/components/zort/formCtl'
import ZortKpiCards from '@/components/zort/ZortKpiCards'
import ZortLookFold from '@/components/zort/ZortLookFold'
import ZortCardTitle from '@/components/zort/ZortCardTitle'
import { WarehouseCatPieZ, WarehouseMovesZ, WarehouseMove7Z, หน้าที่โชว์, แถบเลขหน้าZORT } from '@/components/zort/WarehouseDetailZ'

interface Warehouse {
  code: string; name: string; province?: string; isPos?: boolean
  /** 🔴 `null`/ไม่ส่งมา = **ยังไม่เคยคัด** ห้ามแสดง 0 (0 เป็นค่าจริงของคลังที่ไม่มีของ — ANJ เป็น 0 จริง) */
  stockValue?: number | null
  movedAt?: string
  /** เวลาที่ตัวคัดไปอ่านจอ ZORT ล่าสุด — **UTC ดิบ** ⇒ ต้อง +7 และแสดงคู่กับตัวเลขเสมอ */
  valueCollectedAt?: string
}
/** ⚠️ `null` = **ท่อส่งค่าที่อ่านเป็นตัวเลขไม่ได้** ซึ่งคนละเรื่องกับ `0` = ขายได้ศูนย์ใบจริง */
interface ยอดคลัง { orders: number | null; amount: number | null }

/** อ่านเป็นตัวเลข · อ่านไม่ออกคืน `null` **ไม่ใช่ 0** (`Number(x) || 0` ยุบสองกรณีนี้เป็นค่าเดียว) */
const อ่านเลข = (v: unknown): number | null => {
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** วันไทยย้อนหลัง N วัน — ห้ามใช้ `toISOString()` ตรง ๆ (ก่อนเจ็ดโมงเช้าจะได้วันของเมื่อวาน) */
const thaiDay = (back = 0) =>
  new Date(Date.now() + 7 * 3600e3 - back * 864e5).toISOString().slice(0, 10)

/** เวลาที่ตัวคัดไปอ่าน ZORT — **ใช้ตัวกลาง `parseUtc`/`thaiDayTime` ไม่เขียนสูตร +7 ใหม่**
 *  (Intl บางรุ่น throw — เคยทำหน้าคนเข้าเว็บพังมาแล้ว · กติกาเดียวกับจอรายการคลัง)
 *  🔴 `parseUtc` คืน `null` ได้ ⇒ คืนสตริงว่างแล้วให้จอไม่แสดงบรรทัดนั้น **ห้ามโชว์วันที่เดา** */
const เวลาคัด = (raw?: string) => {
  const d = parseUtc(raw)
  return d ? thaiDayTime(d) : ''
}

/** กล่องยอดขาย 30 วันของคลัง (พับอยู่ในโหมดเหมือน ZORT) — แยกออกมาเพื่อวางได้สองตำแหน่งตามโหมด โดยไม่คัดลอกข้อความ */
function กล่องยอดขายคลัง({ isPos, ยอด, ยอดล้ม }: {
  isPos?: boolean
  ยอด: { amount: number | null; orders: number | null } | null | undefined
  ยอดล้ม: boolean
}) {
  return (
    <>
  {/* ส้ม 31 ธ.ค. (วัด3 ดูด้วยตา): บรรทัดสรุปนี้ ZORT ไม่มี ⇒ โหมด ZORT พับไว้หลังปุ่ม ⓘ ลอย (zort-note) · ถามยอดไม่สำเร็จ = คำเตือน ยังขึ้นบนจอ */}
  {/* 📐 โหมดเหมือน ZORT: ZORT ไม่มีการ์ดยอดขาย 30 วัน ⇒ พับ แต่บรรทัดสรุปยังบอกยอด (ล้ม/ยังโหลด = บอกตามจริง) */}
  <ZortLookFold tone="gray" ซ่อนได้={!ยอดล้ม} สรุป={<>{เหมือนZORT && <>ประเภท: {isPos === undefined ? 'ยังไม่รู้ (ท่อไม่ส่งธง isPos)' : isPos ? 'จุดขาย (เปิดบิลได้)' : 'คลัง (ไม่ใช่จุดขาย)'} · </>}ยอดขายของคลังนี้ · 30 วันล่าสุด: {ยอดล้ม ? 'ถามไม่สำเร็จ — ยังไม่รู้' : ยอด ? (ยอด.amount === null ? 'ยังไม่รู้ยอด' : `${fmtMoney(ยอด.amount)} บาท`) + (ยอด.orders === null ? '' : ` · ${fmtNum(ยอด.orders)} ใบ`) : 'กำลังถาม…'}</>}>
  <Card>
    <p className="text-[14px] font-semibold text-gray-900 mb-1">ยอดขายของคลังนี้ · 30 วันล่าสุด</p>
    {ยอดล้ม
      ? <p className="text-[12.5px] text-amber-800">⚠️ ถามยอดขายรายคลังไม่สำเร็จ — <b>ยังไม่รู้</b> ไม่ใช่ว่าไม่มียอด</p>
      : ยอด
        ? (
          <>
            <div className="flex items-baseline gap-5">
              {/* ⚠️ ท่อส่งค่าที่อ่านไม่ออก ⇒ เขียนว่าไม่รู้ ห้ามวาดเลข 0 ให้คนอ่านว่าขายไม่ได้ */}
              <span className="text-[20px] font-black text-gray-900">
                {ยอด.amount === null
                  ? <span className="text-[14px] font-semibold text-amber-800">ยังไม่รู้ยอด — ท่อส่งค่าที่อ่านเป็นตัวเลขไม่ได้</span>
                  : fmtMoney(ยอด.amount)}
              </span>
              <span className="text-[12.5px] text-gray-600">
                {ยอด.orders === null ? 'ยังไม่รู้จำนวนใบ' : `${fmtNum(ยอด.orders)} ใบ`}
              </span>
            </div>
            {/* 🔴 ZORT แยกรายสินค้า ของเราได้แค่ยอดรวมของคลัง ⇒ เขียนกำกับ
                   ห้ามปล่อยให้คนอ่านว่าเป็นรายสินค้า (ตารางที่ ②/④ ของ ZORT) */}
            <p className="text-[11.5px] text-gray-500 mt-1.5">
              เป็น<b>ยอดรวมของคลัง</b> · รายสินค้าดูได้ที่ตาราง &ldquo;สินค้าขายดี&rdquo; ข้างล่าง
            </p>
          </>
        )
        : <LoadingState text="กำลังถามยอดขายรายคลัง…" />}
  </Card>
  </ZortLookFold>
  {/* วัด3 31 ธ.ค. maskcmp: พับบรรทัดนี้แล้วท้ายหน้าขยับขึ้นราว 33 ⇒ เว้นที่แทน (สูง 17 + ระยะ space-y 16) · เปิดปุ่ม ⓘ แล้วบรรทัดจริงขึ้นแทน ตัวเว้นหาย */}
  {เหมือนZORT && !ยอดล้ม && <div aria-hidden className="h-[17px] [body.show-notes_&]:hidden" />}
    </>
  )
}

const ป้ายวันคลัง = (n: number) => (n === 1 ? 'วันนี้' : n === 30 ? '1 เดือน' : n === 90 ? '3 เดือน' : `${n} วัน`)

export default function BranchDetailPage() {
  const params = useParams<{ code: string }>()
  const code = decodeURIComponent(String(params?.code ?? ''))
  const [wh, setWh] = useState<Warehouse | null>(null)
  const [ไม่เจอ, setไม่เจอ] = useState(false)
  const [ยอด, setยอด] = useState<ยอดคลัง | null>(null)
  const [ยอดล้ม, setยอดล้ม] = useState(false)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setErr(''); setไม่เจอ(false)
    try {
      const w = await fetch('/api/web/core?list=warehouses').then((r) => r.json())
      if (w?.error) throw new Error(w.error)
      /* ⚠️ **แถวอยู่ใต้ช่อง `warehouses` ไม่ใช่ `rows`** — เส้นนี้ตอบ 200 พร้อม `count` แต่ไม่มี `rows`
         ⇒ ใครอ่าน `.rows` จะได้ 0 แถวเงียบ ๆ (คลาสเดิมของทีม: ท่อคืนแถวในชื่อช่องของตัวเอง) */
      const list: Warehouse[] = Array.isArray(w?.warehouses) ? w.warehouses : []
      const found = list.find((x) => String(x.code) === code) ?? null
      setWh(found); setไม่เจอ(!found)
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)) } finally { setLoading(false) }

    /* ยอดขายรายคลัง — ล้มก็แค่ส่วนนี้ ไม่ล้มทั้งจอ **แต่ต้องบอกว่าล้ม** */
    setยอดล้ม(false)
    try {
      const c = await fetch(`/api/web/core?list=orderfacets&from=${thaiDay(30)}&to=${thaiDay(0)}&warehouses=1`)
        .then((r) => r.json())
      if (!Array.isArray(c?.byWarehouse)) throw new Error('ไม่มี byWarehouse')
      const row = c.byWarehouse.find(
        (x: { code?: string }) => String(x.code ?? '') === code) as
        { orders?: unknown; amount?: unknown } | undefined
      /* 🔴 ไม่เจอแถวของคลังนี้ = **คลังนี้ไม่มีใบในช่วง 30 วัน** ซึ่งต่างจาก "ถามไม่ได้"
         ⇒ ตั้งเป็น 0 ได้ **เฉพาะกรณีไม่มีแถว** เพราะท่อตอบสำเร็จและบอกครบทุกคลังที่มีใบ
         ⚠️ แต่ถ้า **เจอแถวแล้วเลขอ่านไม่ออก** นั่นคือท่อส่งของแปลก ไม่ใช่ศูนย์
            ของเดิมเขียน `Number(row?.orders) || 0` ⇒ ยุบสองกรณีเป็นเลขเดียวกันเงียบ ๆ */
      setยอด(row
        ? { orders: อ่านเลข(row.orders), amount: อ่านเลข(row.amount) }
        : { orders: 0, amount: 0 })
    } catch { setยอดล้ม(true); setยอด(null) }
  }, [code])
  useEffect(() => { void load() }, [load])

  /* 🏆 สินค้าขายดีของคลังนี้ — ZORT มีตาราง "สินค้าขายดีย้อนหลัง N วัน" (bestsalestype: วันนี้ · 7 วัน · 1 เดือน · 3 เดือน)
     ท่อ `list=topproducts&warehouse=` กรองรายคลังได้จริง (ยิงดู 16 ต.ค. 2569: NEW 75 รหัส · KLD 22 · รหัสมั่ว 0 และ applied.warehouse ตอบกลับตรง)
     ⚠️ "1 เดือน/3 เดือน" ของตารางนี้ใน ZORT นับแบบไหนยังไม่ได้วัด ⇒ นับถอยเป็นวัน และ **เขียนช่วงจริงบนจอเสมอ** */
  const [ขายดีช่วง, setขายดีช่วง] = useState(7)
  /** ช่วงวันของตารางสินค้าเคลื่อนไหว (โหมด ZORT) — ตัวเลือกเดียวกับ ZORT: วันนี้/7 วัน/1 เดือน/3 เดือน */
  const [เคลื่อนวัน, setเคลื่อนวัน] = useState(7)
  const [ขายดี, setขายดี] = useState<{ items: { sku: string; name: string; zortName?: string | null; qty: number; amount: number | null }[]; totalSkus: number | null; offset: number; nextOffset: number | null; เรียง: string | null; from: string; to: string } | null>(null)
  const [ขายดีล้ม, setขายดีล้ม] = useState('')
  const โหลดขายดี = useCallback(async (วัน: number, offset = 0) => {
    setขายดีล้ม('')
    const from = thaiDay(Math.max(0, วัน - 1)), to = thaiDay(0)
    try {
      const d = await fetch(`/api/web/core?list=topproducts&from=${from}&to=${to}&limit=${เหมือนZORT ? 6 : 20}&offset=${offset}&warehouse=${encodeURIComponent(code)}&sort=amount` /* ZORT: หน้าละหก (ภาพปล่อย POST 7 ธ.ค.) */).then((r) => r.json())
      if (d?.error) throw new Error(d.error)
      /* 🔴 ท่อต้องตอบกลับว่ากรองคลังนี้จริง — ไม่ตรง = ยอดทั้งร้านปลอมเป็นยอดคลัง (กติกาเดียวกับจอยอดขาย) */
      if (d?.applied?.warehouse !== code) throw new Error('ท่อไม่ได้ยืนยันว่ากรองคลังนี้ — ไม่แสดงตัวเลข เพราะอาจเป็นยอดทั้งร้าน')
      setขายดี({
        items: Array.isArray(d.items) ? d.items : [],
        totalSkus: typeof d.totalSkus === 'number' ? d.totalSkus : null,
        offset: typeof d.applied?.offset === 'number' ? d.applied.offset : offset,
        nextOffset: typeof d.nextOffset === 'number' ? d.nextOffset : null,
        /* เรียงตามที่ท่อ **ตอบว่าใช้จริง** (sortApplied) ไม่ใช่ตามที่จอขอ — ท่อรุ่นเก่าเมินแล้วเรียงตามจำนวน */
        เรียง: typeof d.sortApplied === 'string' ? d.sortApplied : null,
        from, to,
      })
    } catch (e) { setขายดี(null); setขายดีล้ม(e instanceof Error ? e.message : String(e)) }
  }, [code])
  useEffect(() => { void โหลดขายดี(ขายดีช่วง) }, [โหลดขายดี, ขายดีช่วง])
  /* โหมด ZORT: บรรทัดช่วงวันใต้หัวการ์ดขายดี ZORT ไม่มี ⇒ พับหลังปุ่ม ⓘ ลอย · ท่อไม่ได้เรียงตามยอดเงิน = คำเตือน ต้องขึ้นบนจอ ไม่พับ */
  const ซ่อนช่วงขายดี = เหมือนZORT && !ขายดีล้ม && !!ขายดี && ขายดี.เรียง === 'amount'

  return (
    <div className={`p-4 md:p-6 space-y-4 ${เหมือนZORT ? 'lg:!pr-[39px]' : ''}`}>{/* ภาพ ZORT /Warehouse/Details?&wid=197288 (NEW) 19 ธ.ค. 16:1x (อ่านอย่างเดียว): การ์ดจบขวา x1395 (ของเรา 1410) ⇒ โหมด ZORT เว้นขวา 39 */}
      {/* หัวจอตาม ZORT: "<ชื่อคลัง> (รหัส : NEW)" + "รายละเอียดคลังสินค้า" (อ่านจอจริง 16 ต.ค. 2569) */}
      {/* 📐 โหมดเหมือน ZORT (ภาพ /Warehouse/Details 19 ต.ค. 2569): ลิงก์กลับ "‹ คลังสินค้า/สาขา" เหนือหัวจอ · รหัสคลังตัวเล็กสีเทาต่อท้ายชื่อ */}
      {เหมือนZORT && <p className="-mb-4"><Link href="/core/branches" className={ZORT_BACK_LINK}>‹ คลังสินค้า/สาขา</Link></p>}
      <PageHead title={เหมือนZORT
        ? <><span className="text-[#337ab7]">{wh?.name || code}</span> <span className="text-[16px] text-[#828282] font-normal">(รหัส : {code})</span></>
        : `${wh?.name || code} (รหัส : ${code})`}
        summary="รายละเอียดคลังสินค้า" />
      <div className={`flex flex-wrap items-center ${เหมือนZORT ? 'gap-x-[4px] gap-y-2 !mt-[21px] pb-[8px]' : 'gap-2'}`}>{/* ส้ม 31 ธ.ค. ภาพ m1610: ZORT ปุ่มห่างกัน 4 (ของเรา 8) */}{/* 20 ธ.ค. ภาพ ZORT wd_z: แถวปุ่ม y193-232 (ของเรา 201-240) การ์ดเริ่ม 256 ตรงแล้ว ⇒ ยกขึ้น 8 แล้วเติม pb 8 ให้การ์ดอยู่ที่เดิม (pb ไม่ยุบรวมกับ space-y แบบ mb) */}
        {!เหมือนZORT && <Link href="/core/branches" className="text-[12.5px] text-[#337ab7] hover:underline">← กลับไปรายการคลัง</Link>}
        {/* 🧰 ปุ่มแบบ ZORT: โอนสินค้าเข้า · โอนสินค้าออก · มูลค่าสินค้าคงเหลือ · แก้ไข · ลบ (ปุ่ม "โหลดใหม่" ของเราเอาออก — ZORT ไม่มี) */}
        {/* c21 31 ธ.ค. (ส้ม แถว 111): เดิมเป็นปุ่มจาง ⇒ ลิงก์สีปกติไปฟอร์มโอนของเรา (/core/transfers/new รับ ?to= / ?from= อยู่แล้ว · ฟอร์มนั้นบอกเองว่าบันทึกไม่ได้ ไม่ยิง POST) */}
        {([['โอนสินค้าเข้า', 'to'], ['โอนสินค้าออก', 'from']] as const).map(([t, k]) => (
          <Link key={t} href={`/core/transfers/new?${k}=${encodeURIComponent(code)}`} className={DETAIL_BTN}>{t}</Link>
        ))}
        <Link href="/core/reports" className={เหมือนZORT ? `${DETAIL_BTN} !inline-flex items-center gap-[6px]` : DETAIL_BTN}>{เหมือนZORT && <ไอคอนไฟล์ />}มูลค่าสินค้าคงเหลือ</Link>{/* c3 ตรวจคำ: ZORT มีไอคอนไฟล์ Excel หน้าปุ่ม (ภาพ dep0600/z111) · ไอคอนวาดเอง */}
        {/* ZORT วาง แก้ไข · ลบ ชิดขวาเป็นตัวหนังสือเทา (ไม่ใช่ปุ่มกรอบ) */}
        {(['แก้ไข', 'ลบ'] as const).map((t, i) => i === 0 ? (
          /* 6 ธ.ค.: แก้ไข → หน้าแก้ไขแบบ ZORT (ช่องปิด+เตือน) · ลบ ยังเป็นตัวเทากดไม่ได้ */
          <Link key={t} href={`/core/branches/${encodeURIComponent(code)}/edit`} title="แก้คลังต้องทำใน ZORT — หน้าแก้ไขเปิดดูได้ แต่บันทึกไม่ได้"
            className={เหมือนZORT ? "ml-auto inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] text-[#868e96] px-3 hover:text-[#3e3e3e] hover:underline" : 'text-[12.5px] text-gray-600 bg-white border border-gray-200 rounded px-3 py-1.5'}>
            {/* ส้ม 31 ธ.ค. ภาพ m1610: ZORT แก้ไข = ไอคอนกรอบ+ดินสอ สีเทา #868e96 ทั้งไอคอนและคำ */}{เหมือนZORT && <IconEditBox />}{t}</Link>
        ) : (
          <span aria-disabled="true" key={t} title="ยังทำไม่ได้ — แก้/ลบคลังต้องทำใน ZORT"
            className={เหมือนZORT ? `${i === 0 ? 'ml-auto ' : 'ml-[4px] '}inline-flex items-center gap-[3px] font-['Kanit',sans-serif] text-[14px] text-gray-400 px-3 cursor-not-allowed` : 'text-[12.5px] text-gray-300 bg-white border border-gray-200 rounded px-3 py-1.5 cursor-not-allowed'}>
            {/* ZORT มีไอคอนดินสอ/ถังขยะหน้าคำ (ภาพ /Warehouse/Details 20 ต.ค. 2569) — วาดเอง ไม่ใช้ฟอนต์ไอคอนของ ZORT */}
            {เหมือนZORT && (i === 0
              ? <IconEdit />
              : <IconTrashTall />)}
            {t}</span>
        ))}
      </div>

      {loading && <LoadingState />}
      {!loading && err && <ErrorBox title="ดึงรายละเอียดคลังไม่ได้">{err}</ErrorBox>}
      {!loading && !err && ไม่เจอ && (
        <Card><p className="text-[12.5px] text-amber-800">
          ⚠️ <b>ไม่พบคลังรหัส “{code}”</b> ในรายการที่ท่อส่งมา — ตรวจรหัสที่หน้ารายการคลังอีกครั้ง
          <br /><span className="text-gray-500">(ท่อส่งรายการคลังทั้งชุด ไม่ได้แบ่งหน้า ⇒ ไม่เจอที่นี่คือไม่มีจริง)</span>
        </p></Card>
      )}

      {!loading && !err && wh && (
        <>
          {/* 📐 โหมดเหมือน ZORT — วัดเทียบ /Warehouse/Details 19 ต.ค. 2569 (คลัง NEW อ่านอย่างเดียว ไม่เปิดหน้าแก้ไข):
              การ์ด 3 ใบ มูลค่าคงเหลือ (#2f8dde) · มูลค่าพร้อมขาย (#13af82) · เคลื่อนไหวล่าสุด (#4165ed) — ผังการ์ดเดียวกับจอรายละเอียดสินค้า
              · มูลค่าพร้อมขายรายคลัง ท่อยังไม่ส่ง ⇒ ขีดพร้อมเหตุใน title (การ์ดที่บอกว่าทำไมว่าง ไม่ใช่การ์ดเปล่า)
              · ประเภทคลัง (จุดขายไหม) ไม่มีใน ZORT แต่สำคัญ ⇒ บรรทัดเล็กใต้การ์ด · กล่องข้อมูลเดิมนอกโหมดเหมือนเดิม */}
          {เหมือนZORT && (
            <>
              {/* 📏 ZORT /Warehouse/Details (วัด DOM 19 ต.ค. 2569): เลข Lato 24/600 · การ์ดเคลื่อนไหวล่าสุด Kanit 24/400 #2f8dde เดือนเต็ม */}
              <ZortKpiCards ขนาดเลข={24} items={([
                  ['มูลค่าสินค้าคงเหลือ (บาท)', '#ebf6ff', '#2f8dde', '▦คลัง', typeof wh.stockValue === 'number' ? fmtMoney(wh.stockValue) : '—',
                    typeof wh.stockValue === 'number' ? (เวลาคัด(wh.valueCollectedAt) ? `อ่านจากจอ ZORT เมื่อ ${เวลาคัด(wh.valueCollectedAt)}` : 'อ่านจากจอ ZORT') : 'ยังไม่เคยคัดมูลค่าของคลังนี้ (ไม่ใช่ศูนย์)'],
                  ['มูลค่าสินค้าพร้อมขาย (บาท)', '#cefff1', '#13af82', '฿กล่อง', '—', 'ท่อยังไม่ส่งมูลค่าพร้อมขายรายคลัง — ขีด = ยังไม่รู้ ไม่ใช่ศูนย์'],
                  ['เคลื่อนไหวล่าสุด', '#ebf6ff', '#2f8dde', '⇄ยาว', wh.movedAt ? thaiDate(String(wh.movedAt), 'เต็ม') : '—', wh.movedAt ? '' : 'ไม่รู้'],
                ] as const).map(([ป้าย, วง, สี, รูป, ค่า, เหตุ]) => ({ ป้าย, วง, สี, รูป, ค่า, เหตุ, ว่าง: ค่า === '—', ค่าเป็นข้อความ: ป้าย === 'เคลื่อนไหวล่าสุด', ขนาดรูป: 32 }))} />{/* ภาพ ZORT v2015/z111: ไอคอนในวงกว้าง ~30/20/25 px (กล่องซ้อนสามใบ · กล่องมี $ · ลูกศรสลับยาว) วงที่ 3 พื้น #ebf6ff — ของเราเดิม ~16 px วงที่ 3 #d0daff · ไอคอนวาดเอง (ZortIcon ชุด 32) */}
              {/* ประเภทคลังย้ายไปขึ้นต้นบรรทัดพับยอดขายข้างล่าง (บรรทัดเดียวแทนสอง — ZORT ไม่มีทั้งสองบรรทัด) */}
            </>
          )}
          {!เหมือนZORT && <Card>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-[11.5px] text-gray-500">รหัส</p>
                <p className="text-[15px] font-semibold text-gray-900">{wh.code}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-gray-500">ชื่อคลัง/สาขา</p>
                <p className="text-[15px] font-semibold text-gray-900">{wh.name || '—'}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-gray-500">ประเภท</p>
                {/* 🔴 อ่านธง `isPos` จากท่อ **ห้ามเดาจากรหัส** — วันหนึ่งร้านเพิ่มคลัง รหัสจะไม่ใช่ KLD/ANJ
                       แล้วการเดาจะพังเงียบ ๆ (กติกาเดียวกับจอรายการคลัง)
                    ⚠️ ไม่ส่งธงมา = **ยังไม่รู้** ไม่ใช่ "ไม่ใช่จุดขาย" */}
                <p className="text-[15px] font-semibold text-gray-900">
                  {wh.isPos === undefined
                    ? <span className="text-gray-400 text-[12.5px]">ยังไม่รู้ (ท่อไม่ส่งธง isPos)</span>
                    : wh.isPos ? 'จุดขาย (เปิดบิลได้)' : 'คลัง (ไม่ใช่จุดขาย)'}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-gray-500">เคลื่อนไหวล่าสุด</p>
                <p className="text-[15px] font-semibold text-gray-900">
                  {/* ⚠️ **ห้าม `.slice(0, 10)` ก่อนส่งเข้า thaiDate** — ค่านี้มีโซน `+07:00` ติดมา
                      thaiDate อ่านโซนเองถูกอยู่แล้ว · ตัดทิ้งก่อน = ถ้าท่อเปลี่ยนไปส่ง UTC
                      วันบนจอเพี้ยนหนึ่งวันโดยไม่มีอะไรฟ้อง (จอรายการคลังเขียนเตือนไว้ตั้งแต่ 18 ก.ย. 2569
                      — จอนี้เพิ่งเหยียบซ้ำ 5 ต.ค. 2569 ด่าน check-thai-date เป็นคนจับ ไม่ใช่คน) */}
                  {wh.movedAt ? thaiDate(String(wh.movedAt)) : <span className="text-gray-400 text-[12.5px]">ไม่รู้</span>}
                </p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100">
              <p className="text-[11.5px] text-gray-500">มูลค่าสินค้าคงเหลือ</p>
              {/* 🔴 ไม่ส่งมา/null = **ยังไม่เคยคัด** ห้ามแสดง 0 — ANJ เป็น 0 จริง สองอย่างนี้ต้องต่างกัน */}
              {typeof wh.stockValue === 'number'
                ? (
                  <p className="text-[20px] font-black text-gray-900">
                    {fmtMoney(wh.stockValue)}
                    {เวลาคัด(wh.valueCollectedAt) && (
                      <span className="text-[11.5px] font-normal text-gray-500">
                        {' '}· อ่านจากจอ ZORT เมื่อ {เวลาคัด(wh.valueCollectedAt)}
                      </span>
                    )}
                  </p>
                )
                : <p className="text-[15px] text-gray-400">ยังไม่เคยคัดมูลค่าของคลังนี้ (ไม่ใช่ศูนย์)</p>}
            </div>
          </Card>}

          {!เหมือนZORT && <กล่องยอดขายคลัง isPos={wh.isPos} ยอด={ยอด} ยอดล้ม={ยอดล้ม} />}

          {/* 📐 โหมด ZORT (ภาพ /Warehouse/Details 5 ธ.ค.): ลำดับ ZORT = เคลื่อนไหว 7 วัน → [มูลค่ารายหมวด | ขายดี 7 วัน] → เคลื่อนไหวทั้งหมด */}
          {เหมือนZORT && (
            <div className="!mt-[29px] bg-white rounded-[6px] shadow-[0_3px_6px_#4165ed1a]">{/* ภาพ ZORT dep0600/z111 (VH2850): การ์ด y374-746 · ตัวเลือก 394-434 · หัวการ์ดตัวหนังสือ 399 (สูงกว่ากึ่งกลางตัวเลือก 8) · หัวตาราง 450 — ของเราเดิม 365-739 */}
              <div className="flex items-center justify-between gap-3 px-5 pt-5">
                <div className="relative -top-2"><ZortCardTitle วงฟอร์ม รูป="↗">สินค้าเคลื่อนไหวย้อนหลัง {ป้ายวันคลัง(เคลื่อนวัน)}</ZortCardTitle></div>
                <select value={เคลื่อนวัน} onChange={(e) => setเคลื่อนวัน(Number(e.target.value))} aria-label="ช่วงวัน"
                  className={คลาสตัวเลือก('h-10 w-[84px] border border-[#ccc] rounded px-2.5 text-[14px] bg-white text-[#555]', 'w-[84px]')}>{/* ภาพ z111 dep0600: ขอบตัวเลือก #adb5bd แบบตัวเลือกการ์ดขายดี (ตัวช่วยร่วม) */}
                  <option value={1}>วันนี้</option><option value={7}>7 วัน</option><option value={30}>1 เดือน</option><option value={90}>3 เดือน</option>
                </select>
              </div>
              {/* ท่อ list=stockmovement&warehouse= (CEO ใบ 1205-211736) — ตารางเดียวกับหน้าภาพรวม กรองคลังนี้ */}
              <WarehouseMove7Z days={เคลื่อนวัน} warehouse={wh.code} perPage={5} />{/* ส้ม 31 ธ.ค. (วัด3 ดูด้วยตา z111): เลขหน้าแบบ ZORT ปุ่มใหญ่อินไลน์ · Download ไม่มี ▾ — สำเนาแบบคลังของ MovementZ (ไฟล์กลาง ไม่แตะ) */}
            </div>
          )}
          <div className={เหมือนZORT ? 'grid grid-cols-1 lg:grid-cols-2 gap-[30px] items-start !mt-[31px]' /* ภาพ ZORT wd_z: การ์ดคู่ห่างการ์ดบน 31 (ของเรา 28) */ : ''}>
          {เหมือนZORT && <WarehouseCatPieZ code={wh.code} />}
          <Card padded={false}>
            <div className={`flex flex-wrap items-center gap-3 px-4 md:px-5 pt-4 ${เหมือนZORT ? (ซ่อนช่วงขายดี ? 'pb-[18px]' : 'pb-0') /* ตรวจ3 1 ม.ค. s0700/z111: หัวตาราง y852 (เดิม 854) */ : 'pb-2'}`}>{/* ส้ม 31 ธ.ค.: บรรทัดช่วงวันพับหลังปุ่ม ⓘ ⇒ เติมระยะเท่าบรรทัดนั้น (สูง 16 + ล่าง 4) หัวตารางอยู่ที่เดิม */}
              {เหมือนZORT
                ? <div className="mr-auto relative -top-[6px]">{/* ตรวจ3 1 ม.ค. s0700/z111: หัวการ์ด 799 (เดิม 800) ⇒ ยก 6 */}{/* ภาพ z111 (v2015 · live 31 ธ.ค.): หัวการ์ดตัวหนังสือ 799 ตัวเลือก 796–835 (สูงกว่ากึ่งกลางตัวเลือก ~9 แบบการ์ดเคลื่อนไหว) · ของเรา 804 ⇒ ยก 5 (จำลอง 14.8→14.7) */}<ZortCardTitle วงฟอร์ม รูป="↗">สินค้าขายดีย้อนหลัง {ขายดีช่วง === 1 ? 'วันนี้' : `${ขายดีช่วง} วัน`}</ZortCardTitle></div>
                : <p className="text-[14px] font-semibold text-gray-900 mr-auto">สินค้าขายดีย้อนหลัง {ขายดีช่วง === 1 ? 'วันนี้' : `${ขายดีช่วง} วัน`}</p>}
              <select value={ขายดีช่วง} onChange={(e) => setขายดีช่วง(Number(e.target.value))}
                /* 📏 โหมดเหมือน ZORT: ตัวเลือกช่วงวัน 84×40 Boon 14 (DOM /Warehouse/Details 21 ต.ค. 2569 · เดิม 74×28 ตัว 12) — ตัวช่วยร่วม คลาสตัวเลือก */
                className={คลาสตัวเลือก("font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2.5 py-1 bg-white", 'w-[84px]')}>
                <option value={1}>วันนี้</option><option value={7}>7 วัน</option>
                <option value={30}>1 เดือน</option><option value={90}>3 เดือน</option>
              </select>
            </div>
            {ขายดีล้ม
              ? <p className="px-4 md:px-5 pb-4 text-[12.5px] text-amber-800">⚠️ ถามสินค้าขายดีของคลังนี้ไม่สำเร็จ — <b>ยังไม่รู้</b> ({ขายดีล้ม})</p>
              : !ขายดี ? <div className="px-4 pb-4"><LoadingState text="กำลังถามสินค้าขายดี…" /></div>
              : (
                <>
                  <p className={`px-4 md:px-5 text-[11.5px] text-gray-500 ${เหมือนZORT ? 'leading-[16px] pb-[4px]' : 'pb-2'} ${ซ่อนช่วงขายดี ? 'zort-note' : ''}`}>{/* ภาพ ZORT z111: หัวการ์ด→หัวตาราง 76 (ZORT ไม่มีบรรทัดช่วงวัน · เราคงไว้ แต่บีบให้ระยะรวมเท่า ZORT) */}ช่วง {thaiDate(ขายดี.from)} – {thaiDate(ขายดี.to)} · คิดจากบรรทัดสินค้าในใบขายที่ตัดของจากคลังนี้
                    {/* 🔑 เรียงตามยอดขายแบบ ZORT ด้วย sort=amount (ท่อเพิ่มให้ 16 ต.ค. 2569 · มีตัวตัดสินเสมอกัน ⇒ ไล่หน้าไม่ซ้ำ/ไม่หาย)
                        ท่อตอบว่าเรียงอย่างอื่น ⇒ บอกตรง ๆ ไม่เรียงเองในหน้าเดียว (จะผิดข้ามหน้า) */}
                    {' '}· {ขายดี.เรียง === 'amount'
                      ? <span>เรียงตามยอดขาย</span>
                      : <span className="text-amber-700">เรียงตาม{ขายดี.เรียง === 'qty' ? 'จำนวนที่ขายได้' : 'ค่าที่ท่อไม่ได้บอก'} (ZORT เรียงตามยอดขาย — ท่อรอบนี้ไม่ได้เรียงตามยอดเงิน)</span>}</p>
                  {/* 📐 ภาพ ZORT z111 (28 ธ.ค. zmask ปัจจุบัน): ตารางขายดีเว้นขอบการ์ด 20 · คอลัมน์ ชื่อ | 84 | 61 · หัวพื้น #e8ecef สูง 64 (หัวตัด 2 บรรทัด ชิดล่าง)
                        · แถว 36/56 (บรรทัดละ 20) สลับพื้น · ชื่อ/ยอดตัดกลางคำ · ยอดขายสีลิงก์ ⇒ โหมด ZORT ไม่ใช้ TableWrap (แถวขั้นต่ำ 41.3) */}
                  {(() => { const ตาราง = (
                    <table className={เหมือนZORT ? 'w-full text-[14px] text-[#3e3e3e] leading-[20px]' : 'w-full min-w-[520px]'}>{/* c21 31 ธ.ค. ภาพ s2200/z111: ZORT หัวคอลัมน์บรรทัดเดียว (หัวสูง 44) ตารางกว้างอัตโนมัติ ⇒ เลิก table-fixed + colgroup 84|61 */}{/* 31 ธ.ค. 2569 (ส้ม · หัวตาราง 2): ZORT u1800/z111 ไม่บังตัวหนังสือ ⇒ คอลัมน์ ~84 | 61 (เนื้อ 68 | 45) · หัวคอลัมน์ Kanit 14 กลาง (วัดกว้าง จำนวนที่ 46.9 · ขายได้ 36.5 · ยอด 25.7 · ขาย 23.1 = ZORT) ⇒ ตัดเองเป็น "จำนวนที่ / ขายได้" และ "ยอด / ขาย" · ยอดห้าหลักมีทศนิยมตัดก่อนหลักท้ายเหมือน ZORT (ห้ามขึ้นบรรทัดด้วยจุด) · ภาพ v2015 ข้อมูลเก่ายอดหกหลัก ZORT ขยายคอลัมน์ยอดตามข้อมูล */}{/* ภาพ ZORT v2015/z111 + ตัวปิด c15 m111 (31 ธ.ค.): ตาราง x848–1374 · ชื่อตัดที่ ≤1244 · จำนวนชิดขวา 1291 (เลขจำนวนมีทศนิยมตัดสองบรรทัดแบบ ZORT) · ยอดชิดขวา 1366 (ยอดหกหลักมีทศนิยมตัด · ห้าหลักไม่ตัด) ⇒ คอลัมน์ ~404 | 47 | 76 (เดิม 382 | 84 | 61 ทำให้ชื่อตัดก่อน ZORT ~26px) · ZORT ตัดชื่อขึ้นบรรทัดใหม่ ไม่ใช้ … */}
                      <thead className={เหมือนZORT ? 'bg-[#e8ecef]' : 'bg-white border-b border-gray-200'}>
                        {เหมือนZORT
                          ? <tr className="[&>th]:px-2 [&>th]:py-[12px] [&>th]:align-bottom [&>th]:font-['Kanit',sans-serif] [&>th]:text-[14px] [&>th]:!font-normal" /* ตรวจ3 1 ม.ค. ภาพ ZORT s0700/z111: หัวตัด 2 บรรทัด (จำนวนที่ขาย/ได้ · ยอด/ขาย) หัวสูง 64 y852–915 ⇒ คอลัมน์ 84 | 61 แบบ u1800 อีกครั้ง (s2200 เคยบรรทัดเดียว = ตารางกว้างตามข้อมูลของ ZORT) */><th className="text-left">ชื่อสินค้า</th><th className="text-right w-[84px]"><span className="whitespace-nowrap">จำนวนที่ขาย</span>ได้</th><th className="text-right w-[61px]">ยอดขาย</th></tr>
                          : <tr><th className={TH}>ชื่อสินค้า</th><th className={THR}>จำนวนที่ขายได้</th><th className={THR}>ยอดขาย</th></tr>}
                      </thead>
                      <tbody>
                        {ขายดี.items.length === 0 && (
                          <tr><td colSpan={3} className="px-3 py-6 text-center text-[12.5px] text-gray-400">ช่วงนี้ไม่มีใบขายที่ตัดของจากคลังนี้</td></tr>
                        )}
                        {ขายดี.items.map((r) => (
                          <tr key={r.sku} className={เหมือนZORT ? 'even:bg-[#f8f9fa] [&>td]:px-2 [&>td]:py-[8px] [&>td]:align-top [&>td]:break-all' : 'border-b border-[#e8ecf8] last:border-0'}>
                            <td className={เหมือนZORT ? '' : TD}><Link href={`/core/stock/${encodeURIComponent(r.sku)}`} className="text-[#337ab7] hover:underline">{(เหมือนZORT && r.zortName) || r.name || r.sku}</Link>{/* โหมด ZORT: ชื่อตามทะเบียน ZORT ถ้าท่อส่ง zortName (ใบ 1207-174926) */}</td>
                            <td className={เหมือนZORT ? 'text-right' : TDR}>{fmtNum(r.qty)}</td>
                            <td className={เหมือนZORT ? 'text-right text-[#337ab7]' : TDR}>{typeof r.amount === 'number' ? fmtMoney(r.amount) : <span className="text-gray-300" title="ท่อไม่ส่งยอดเงินของบรรทัดนี้">—</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ); return เหมือนZORT ? <div className="px-5">{ตาราง}</div> : <TableWrap>{ตาราง}</TableWrap> })()}
                  {เหมือนZORT && ขายดี.items.length > 0 && (
                    <div className="px-4 md:px-5 pt-0">{/* c15 ตัวปิด C′ (z111 vs dev 4303e643): ZORT ตารางจบ 1171 ขอบปุ่มเลขหน้า 1172 = ชิดทันที (ของเราเดิม pt 12) */}
                      {/* ส้ม 31 ธ.ค. (วัด3 ดูด้วยตา z111): ZORT แถบเลขหน้าการ์ดนี้แบบเดียวกับตารางเคลื่อนไหวทั้งหมด (ปุ่มอินไลน์ คั่น ...) · จำนวนหน้าจาก totalSkus จริง ไม่รู้ = นับจาก nextOffset */}
                      {(() => { const หน้า = Math.floor(ขายดี.offset / 6); const n = ขายดี.totalSkus !== null ? Math.max(1, Math.ceil(ขายดี.totalSkus / 6)) : หน้า + (ขายดี.nextOffset !== null ? 2 : 1)
                        return <แถบเลขหน้าZORT ปุ่ม={หน้าที่โชว์(n, หน้า, ขายดี.totalSkus, 6)} หน้า={หน้า} onGo={(i) => { void โหลดขายดี(ขายดีช่วง, i * 6) }} /> })()}
                    </div>
                  )}
                  {!เหมือนZORT && ขายดี.items.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-5 py-2.5 border-t border-gray-200 text-[12.5px] text-gray-500">
                      <span>แสดง {fmtNum(ขายดี.offset + 1)}–{fmtNum(ขายดี.offset + ขายดี.items.length)}{ขายดี.totalSkus !== null ? ` จาก ${fmtNum(ขายดี.totalSkus)} รายการ` : ''}</span>
                      <span className="flex items-center gap-2">
                        <button type="button" disabled={ขายดี.offset <= 0}
                          onClick={() => void โหลดขายดี(ขายดีช่วง, Math.max(0, ขายดี.offset - 20))}
                          className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40">← ก่อนหน้า</button>
                        <button type="button" disabled={ขายดี.nextOffset === null}
                          onClick={() => { if (ขายดี.nextOffset !== null) void โหลดขายดี(ขายดีช่วง, ขายดี.nextOffset) }}
                          className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40">ถัดไป →</button>
                      </span>
                    </div>
                  )}
                  {/* 📤 Download Excel ใต้ตารางสินค้าขายดีแบบ ZORT (REA อ่าน /Warehouse/Details 20 ต.ค. 2569)
                      ยิงเองครบทุกหน้าด้วยคลัง/ช่วง/การเรียงเดียวกับตาราง · ท่อต้องยืนยันคลังทุกหน้า ไม่งั้นหยุด (กันยอดทั้งร้านปนเป็นยอดคลัง) */}
                  <div className={เหมือนZORT && ขายดี.items.length > 0 ? 'px-4 md:px-5 pb-[45px] pt-0 md:-mt-[28px] md:flex md:justify-end' /* c21 31 ธ.ค. ภาพ s2200/z111: ปุ่ม Download Excel บรรทัดเดียวสูง 28 แถวเดียวกับเลขหน้า (y1172–1199) ใต้ปุ่มถึงขอบการ์ด 45 ⇒ เลิกบังคับกล่อง 86×64 · ประวัติเดิม: ภาพ ZORT z111: การ์ดขายดีจบ y1284 · ปุ่ม Download จบ 1240 ⇒ ใต้ปุ่มถึงขอบ 44 (dep0600 วัดซ้ำ 30 ธ.ค.) · ภาพ v2015/z111 (30 ธ.ค. 20:15): ปุ่มเป็นกล่อง 87×64 ไอคอนบน · Download/Excel สองบรรทัดห่าง 18 · ขอบบนเสมอขอบบนปุ่มเลขหน้า ทับปุ่มเลขหน้าสุดท้ายแบบ ZORT ⇒ จัดจากหน้านี้ ไม่แตะ ExportButton · ไม่ยกขึ้นไปทับแถวสุดท้ายของตาราง · c15 ตัวปิด C′ 31 ธ.ค.: ใต้กล่อง Download ถึงขอบการ์ด ZORT 44 ของเราเดิม ~9 ⇒ pb 43 · c15 จำลองรอบสองบน 25458dbc: การ์ดเราสูงเกิน ZORT สามพิกเซล การ์ดล่างเริ่มช้ากว่า ⇒ ลดเหลือ pb 40 (เลขหน้าชิดตารางแล้ว การ์ดสูงตามตารางแบบ ZORT) */ : 'px-4 md:px-5 pb-3 pt-1'}>{/* 9 ธ.ค. ภาพคู่ 12:05: ZORT ปุ่มอยู่บรรทัดเดียวกับเลขหน้า ชิดขวา */}
                    <ExportButton
                      label="Download Excel"
                      disabled={ขายดี.items.length === 0}
                      spec={{
                        filename: `สินค้าขายดี-คลัง-${code}`,
                        title: `สินค้าขายดีของคลัง ${code}`,
                        scope: `ช่วง ${ขายดี.from} ถึง ${ขายดี.to} · คลัง ${code}`,
                        note: 'คิดจากบรรทัดสินค้าในใบขายที่ตัดของจากคลังนี้ · ยังไม่หักใบคืน',
                        header: ['รหัสสินค้า', 'ชื่อสินค้า', 'จำนวนที่ขายได้', 'ยอดขาย'],
                        fetchPage: async (offset, limit) => {
                          const d = await fetch(`/api/web/core?list=topproducts&from=${ขายดี.from}&to=${ขายดี.to}&limit=${limit}&offset=${offset}&warehouse=${encodeURIComponent(code)}&sort=amount`).then((r) => r.json())
                          if (d?.error) throw new Error(d.error)
                          if (d?.applied?.warehouse !== code) throw new Error('ท่อไม่ได้ยืนยันว่ากรองคลังนี้ — หยุดส่งออก เพราะอาจเป็นยอดทั้งร้าน')
                          return { rows: (Array.isArray(d.items) ? d.items : []) as { sku: string; name?: string; qty?: number; amount?: number | null }[],
                            total: typeof d.totalSkus === 'number' ? d.totalSkus : null, done: typeof d.nextOffset !== 'number' }
                        },
                        toRow: (r) => [r.sku, r.name ?? null, typeof r.qty === 'number' ? r.qty : null, typeof r.amount === 'number' ? r.amount : null],
                      }}
                    />
                  </div>
                </>
              )}
          </Card>
          </div>
          {เหมือนZORT && <div className="!mt-[31px]"><WarehouseMovesZ code={wh.code} /></div>}{/* ภาพ ZORT wd_z: การ์ดเคลื่อนไหวทั้งหมดห่างการ์ดคู่ 31 (ของเรา 16) */}
          {/* 📐 โหมดเหมือน ZORT: ZORT ไม่มีกล่องนี้เลย ⇒ ย้ายลงมาใต้ตารางขายดี (เดิมแทรกระหว่างการ์ดกับตาราง ดันตารางลงจากตำแหน่ง ZORT) */}
          {เหมือนZORT && <กล่องยอดขายคลัง isPos={wh.isPos} ยอด={ยอด} ยอดล้ม={ยอดล้ม} />}

          {!เหมือนZORT && <PipeGapFrame
            หัว="สินค้าในคลังนี้"
            คอลัมน์="# · ชื่อสินค้า · เข้า · ออก · เปลี่ยน · คงเหลือ"
            เหตุ="เส้น `list=stock` ประกาศเองว่ากรองได้แค่คำค้น (`q`) — ไม่มีพารามิเตอร์คลัง ⇒ แยกของรายคลังไม่ได้"
            คำขอ="เพิ่มตัวกรองคลังให้ `list=stock` (เช่น `warehouse=NEW`) และส่งยอดเข้า/ออก/คงเหลือรายคลัง"
          />}
          {!เหมือนZORT && <PipeGapFrame
            หัว="สมุดเคลื่อนไหวของคลังนี้"
            คอลัมน์="วันที่ · ประเภท · รหัสสินค้า · ชื่อสินค้า · จำนวน · รายการ · สถานะ · จาก/ไป"
            เหตุ="เส้น `list=moves` รับแค่ `sku` · `limit` · `offset` (ท่อประกาศเอง) และฐานยังเป็น 0 แถวเพราะเรายังไม่ตัดสต็อกเอง"
            คำขอ="เพิ่มตัวกรองคลังให้ `list=moves` และเติมแถวจากการเคลื่อนไหวจริงของ ZORT"
          />}
        </>
      )}
    </div>
  )
}
