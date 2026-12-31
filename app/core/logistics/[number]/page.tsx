'use client'
/* 🚚 รายละเอียดบริการส่งสินค้า — ลอกผังจาก ZORT `/Logistics/Details?tid=…`
 *    (อ่าน DOM สดของ ZORT 5 ต.ค. 2569 · ใบเทียบ ZORT ข้อ 13 ครึ่งหลัง)
 *
 * 🔑 **เส้นทางคีย์ด้วย `number` ไม่ใช่ `id`** — `id` ของท่อเป็น `z1/1130…` ซึ่งมี `/` อยู่ข้างใน
 *    ⇒ ใส่ใน path segment ไม่ได้ · และ `?q=<number>` ยิงแล้วได้ **1 แถวพอดี**
 *    (วัดเอง 5 ต.ค. 2569: `list=logistics&q=1130253768441542` ⇒ `total: 1`)
 *
 * ⚠️ **ท่อให้ไม่ครบเท่า ZORT** — จอ ZORT มี 10 ช่อง ท่อส่งมา 6 ช่องที่ตรงกัน
 *    ที่ขาด: ค่าส่ง · รายการขายที่เกี่ยวข้อง · รายละเอียด Pick up · ประวัติรายการ
 *    ⇒ เขียนกรอบค้างไว้ทุกช่องที่ขาด พร้อม **คำขอที่ยิงได้จริง** (ดู PipeGapFrame)
 *    🚫 ห้ามซ่อน — ช่องที่หายเงียบ ๆ ไม่มีใครไปขอให้เปิด
 *
 * ⚠️ `trackingNo` เป็นสตริงว่างได้ ⇒ **"ยังไม่มีเลขพัสดุ" ไม่ใช่ช่องว่าง**
 *    (ของจริง: ใบ Pending ของ Flash Express ยังไม่มีเลข — ว่างเปล่าอ่านเหมือนจอพัง)
 */
import { DETAIL_BTN_OFF } from '@/components/zort/headBtn'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { fmtNum } from '@/lib/format'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import Card from '@/components/ui/Card'
import PipeGapFrame from '@/components/zort/PipeGapFrame'
import { IconPrint } from '@/components/zort/ButtonIcons'
import { PageHead, thaiDate, RowMenu, Pill, toneOfStatus } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { SALE_STATUS, zortWord } from '@/lib/zort-words'

interface Row {
  id: string; number: string; trackingNo?: string; date?: string
  receiver?: string; carrier?: string; status?: string
  isCod?: boolean; lines?: number
}

/** แถวหนึ่งของบัตรข้อมูล · `ค่า` เป็น node ได้ เพราะบางช่องต้องเขียนว่า "ยังไม่มี" ด้วยสีของตัวเอง */
function ช่อง({ ป้าย, ค่า }: { ป้าย: string; ค่า: React.ReactNode }) {
  return (
    <div>
      {/* 📐 โหมดเหมือน ZORT — วัด DOM /Logistics/Details 21 ต.ค. 2569 (แทนค่าที่กะจากภาพ 19 ต.ค.): ป้าย Boon 12 #868e96 · ค่า Kanit 16/500 #3e3e3e · ป้ายถึงค่า 18 */}
      <p className={เหมือนZORT ? 'text-[12px] leading-[18px] text-[#868e96]' : 'text-[11.5px] text-gray-500'}>{ป้าย}</p>
      <div className={เหมือนZORT ? "font-['Kanit',sans-serif] text-[16px] leading-[24px] font-medium text-[#3e3e3e]" : 'text-[15px] font-semibold text-gray-900'}>{ค่า}</div>
    </div>
  )
}

/** ปุ่มที่ยังทำไม่ได้ · โหมดเหมือน ZORT ใช้ขนาดปุ่มแถบหัวจอของ ZORT (สูง 39) แต่ตัวอักษรเทา */
const ปุ่มเทา = DETAIL_BTN_OFF
/* 31 ธ.ค. c22 แถว 88 (วัด3 s0100): ZORT ปุ่ม ส่ง SMS / พิมพ์ใบแปะกล่อง เป็นปุ่มปกติ (ตัว #3e3e3e ขอบ #adb5bd วัดจากภาพ z88) — ของเราตัวจางเหมือนปิดใช้
 *  ⇒ โหมด ZORT หน้าตาปกติ ขนาดเท่า DETAIL_BTN_OFF · ยังทำไม่ได้จริง ⇒ aria-disabled + title + กดแล้วขึ้นเหตุ ไม่ยิงอะไร · โหมดปกติคงปุ่มเทา */
const ปุ่มปกติZ = "inline-block font-['Kanit',sans-serif] text-[14px] leading-[21px] text-[#3e3e3e] bg-white border border-[#adb5bd] rounded px-3 py-2 cursor-pointer"
const เหตุSMS = 'ยังทำไม่ได้ — SMS ส่งจากระบบของ ZORT (คิดเงินตามข้อความ)'
const เหตุใบแปะ = 'ยังทำไม่ได้ — ใบแปะกล่องต้องใช้ที่อยู่เต็มของผู้รับ ซึ่งเราไม่ได้เก็บ (รอตัดสินเรื่องข้อมูลส่วนบุคคล)'
/* 31 ธ.ค. c22 แถว 88: ป้าย ชำระเงิน ของ ZORT = วิธีจ่ายค่าส่งของใบจองขนส่ง (ช่อง useShippingPoint · true = Shipping Point · false = Direct Payment)
 *  ตามเอกสาร ZORT V4 developers.zortout.com/api-reference/shipment.md ช่องนี้มีแค่ตอนสร้างใบจอง (CreateShipment)
 *  GetShipmentTransactionDetail/GetShipmentTransactions ไม่คืนช่องนี้ และท่อ ?zortshipment ก็ไม่ส่ง ⇒ ไม่รู้ = "—" + title บอกเหตุ (ห้ามแต่ง)
 *  เดิมขึ้น isCod (ลูกค้าจ่ายปลายทางไหม) ใต้ป้ายนี้ = คนละช่องกับ ZORT ⇒ ย้ายไปกล่องพับ ⓘ ไม่ได้ตัดทิ้ง */
const เหตุชำระZ = 'ไม่รู้ — ZORT แสดงวิธีจ่ายค่าส่งของใบจองขนส่ง (Shipping Point หรือจ่ายตรง · ช่อง useShippingPoint) แต่ API อ่านใบจองขนส่งของ ZORT ไม่คืนช่องนี้ ท่อจึงส่งมาไม่ได้ · ธง COD ของใบดูในกล่อง ⓘ'

const ยังไม่มี = (ข้อความ: string) => <span className="text-[12.5px] text-gray-400">{ข้อความ}</span>

/** ⚠️ **ห้ามเอา `status` ดิบขึ้นจอ** — ค่าจากท่อเป็นอังกฤษ (`Pending` · `Shipped`)
 *  ต้องผ่านชุดคำเดียวกับจอรายการ ไม่งั้นค่าเดียวกันอ่านคนละอย่างสองจอ
 *  (ด่าน `check-zort-words` ตีกลับ push ของจอนี้รอบแรกด้วยเหตุนี้ — 5 ต.ค. 2569) */
const statusTh = (s?: string) => zortWord(SALE_STATUS, s).text || 'ไม่ระบุสถานะ'

/** 🚚 30 ธ.ค. c10 แถว 88: ใบจองขนส่งจริงจาก ZORT Shipment/GetShipmentTransactionDetail (ท่อ gucut-web ?zortshipment=<เลขพัสดุ> · c9 1a7d38af)
 *  ใช้แค่ค่าส่ง + ยอดเรียกเก็บ · ช่องที่ ZORT ไม่ส่ง = null ⇒ คงกรอบ "-" เดิม (ห้ามขึ้น 0)
 *  ⚠️ มีเฉพาะพัสดุที่จองผ่านบริการขนส่งของ ZORT — หาไม่เจอ (found:false) = ไม่ได้จองผ่าน ZORT ไม่ใช่ค่าส่ง 0 */
interface ZortShipment { shippingCost?: number | null; codAmount?: number | null; isCOD?: boolean | null; carrierName?: string | null; status?: string | null }
type สถานะขนส่งZ = 'รอ' | 'เจอ' | 'ไม่เจอ' | 'ไม่รู้'
const ป้ายค่าZ = 'text-[12px] leading-[18px] text-[#868e96]'
const ค่าZ = "font-['Kanit',sans-serif] text-[16px] leading-[24px] font-medium text-[#3e3e3e] mt-[6px]"
/* 📐 30 ธ.ค. c10 (zc8/z88): ตัวเลขค่าส่ง/ยอดเรียกเก็บของ ZORT ใหญ่กว่าค่าช่องอื่น (เลข "28" สูง 15 กว้าง 27 · ของเราที่ 16px สูง 11 กว้าง 20) ⇒ 24px · ฐานบรรทัดเดิม · วัด 22→1.7 · 24→1.6 · 25→1.6-1.7 · 26→1.7 */
const ค่าเงินZ = "font-['Kanit',sans-serif] text-[24px] leading-[24px] font-medium text-[#3e3e3e] mt-[6px]"
const เงินZ = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

export default function LogisticsDetailPage() {
  const params = useParams<{ number: string }>()
  const number = decodeURIComponent(String(params?.number ?? ''))
  const [row, setRow] = useState<Row | null>(null)
  const [ไม่เจอ, setไม่เจอ] = useState(false)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setErr(''); setไม่เจอ(false)
    try {
      const r = await fetch(`/api/web/core?list=logistics&q=${encodeURIComponent(number)}&limit=20`)
      const d = await r.json()
      if (d?.error) throw new Error(d.error)
      /* ⚠️ `q` เป็นการ **ค้นหา** ไม่ใช่การขอรายการเดียว ⇒ อาจได้หลายแถวที่ขึ้นต้นคล้ายกัน
         ⇒ ต้องคัดด้วยเลขที่ตรงเป๊ะเอง ห้ามหยิบแถวแรกมาแสดง */
      const list: Row[] = Array.isArray(d?.rows) ? d.rows : []
      /* เปิดด้วยเลขพัสดุก็ต้องเจอ (หัวจอโหมด ZORT ใช้เลขพัสดุ คนจึงคัดลอกเลขพัสดุมาเปิด) — เดิมคัดแต่เลขใบ ⇒ เลขพัสดุที่อยู่ในตารางจริงขึ้น ไม่พบ (ตรวจ3 21 ธ.ค.) */
      const found = list.find((x) => String(x.number) === number) ?? list.find((x) => !!x.trackingNo && String(x.trackingNo) === number) ?? null
      setRow(found); setไม่เจอ(!found)
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)) } finally { setLoading(false) }
  }, [number])
  useEffect(() => { void load() }, [load])

  /* 🚚 โหมด ZORT: ถามใบจองขนส่งของ ZORT ด้วยเลขพัสดุ (ไม่มีเลขพัสดุ = ไม่ถาม คงกรอบ "-") */
  const [ขส, setขส] = useState<ZortShipment | null>(null)
  const [ขสสถานะ, setขสสถานะ] = useState<สถานะขนส่งZ>('รอ')
  const [ขสเหตุ, setขสเหตุ] = useState('')
  const เลขพัสดุ = row?.trackingNo ? String(row.trackingNo) : ''
  useEffect(() => {
    if (!เหมือนZORT || !เลขพัสดุ) return
    let เลิก = false
    setขส(null); setขสสถานะ('รอ'); setขสเหตุ('')
    ;(async () => {
      try {
        const r = await fetch(`/api/web/core?zortshipment=${encodeURIComponent(เลขพัสดุ)}`)
        const j = await r.json().catch(() => null)
        if (เลิก) return
        if (j?.fallthrough === true) throw new Error('ท่อ ?zortshipment ยังไม่ขึ้นเว็บ')
        if (!j?.ok) throw new Error(String(j?.error ?? j?.skip ?? `HTTP ${r.status}`))
        if (j.found === true && j.shipment) { setขส(j.shipment as ZortShipment); setขสสถานะ('เจอ') }
        else setขสสถานะ('ไม่เจอ')
      } catch (e) {
        if (!เลิก) { setขสสถานะ('ไม่รู้'); setขสเหตุ(e instanceof Error ? e.message : String(e)) }
      }
    })()
    return () => { เลิก = true }
  }, [เลขพัสดุ])
  const ค่าส่งZ = ขสสถานะ === 'เจอ' ? เงินZ(ขส?.shippingCost) : null
  const ยอดเก็บZ = ขสสถานะ === 'เจอ' ? เงินZ(ขส?.codAmount) : null
  const ที่มาZ = 'จาก ZORT บริการขนส่ง (Shipment/GetShipmentTransactionDetail · ท่อ ?zortshipment)'
  const เหตุขาดZ = ขสสถานะ === 'ไม่เจอ' ? 'ZORT ไม่มีใบจองขนส่งของเลขพัสดุนี้ (ไม่ได้จองผ่านบริการขนส่งของ ZORT)'
    : ขสสถานะ === 'ไม่รู้' ? `ถามใบจองขนส่งจาก ZORT ไม่สำเร็จ — ยังไม่รู้ (${ขสเหตุ})`
    : !เลขพัสดุ ? 'ใบนี้ยังไม่มีเลขพัสดุ จึงถามใบจองขนส่งจาก ZORT ไม่ได้'
    : ขสสถานะ === 'รอ' ? 'กำลังถามใบจองขนส่งจาก ZORT' : 'ZORT ไม่ได้ส่งช่องนี้มา'

  return (
    <div className={`p-4 md:p-6 space-y-4 ${เหมือนZORT ? 'md:!pb-[38px]' : ''}`} /* 📐 29 ธ.ค. c8: การ์ดซ้ายเตี้ยลง 14 ตาม ZORT ⇒ เติมท้ายหน้า 14 ให้ Copyright อยู่ y716 ที่เดิม */>
      {/* 📐 โหมดเหมือน ZORT: ลิงก์กลับอยู่เหนือหัวจอ (Kanit 14 #337ab7) · ไม่มีบรรทัดใต้หัวจอ ⇒ ที่มาเข้า ⓘ */}
      {เหมือนZORT && (
        <p className="font-['Kanit',sans-serif] text-[15px] leading-[20px] -mb-[13px]" /* 29 ธ.ค. c8: หัวจอขึ้น 2 (ตัวอักษร y106 เท่า zc8/z88 · เดิม 108) */>
          <Link href="/core/logistics" className="text-[#337ab7] hover:underline">‹ บริการขนส่ง</Link>
        </p>
      )}
      {/* 📐 โหมดเหมือน ZORT (ภาพ /Logistics/Details 20 ต.ค. 2569): หัวจอใช้ **เลขพัสดุ** (บริการขนส่ง TH59…) ไม่มีบรรทัดใต้หัว
           ⓘ ย้ายไปท้ายแถวปุ่ม ⇒ แถวปุ่มขึ้นมาตำแหน่งเดียวกับ ZORT · ยังไม่มีเลขพัสดุ = ใช้เลขใบขายเหมือนเดิม */}
      <PageHead title={`บริการขนส่ง ${เหมือนZORT && row?.trackingNo ? row.trackingNo : number}`}
        summary={เหมือนZORT
          ? undefined
          : 'รายละเอียดใบส่งสินค้า — ลอกผังจาก ZORT /Logistics/Details (อ่าน DOM สด 5 ต.ค. 2569)'} />
      {!เหมือนZORT && (
        <div className="flex items-center gap-2">
          <Link href="/core/logistics" className="text-[12.5px] text-[#337ab7] hover:underline">← กลับไปบริการขนส่ง</Link>
        </div>
      )}
      {/* 🧰 แถบปุ่มแบบ ZORT /Logistics/Details (อ่านปุ่ม+เมนูจาก HTML 16 ต.ค. 2569 · ไม่ได้กด)
          คำสั่ง ▾ (ส่งสินค้าสำเร็จ) · ส่ง SMS ให้ลูกค้า · พิมพ์ใบแปะกล่อง — ทั้งหมดเป็นการเขียนกลับ ZORT หรือยังไม่มีหน้าพิมพ์ ⇒ สีเทาพร้อมเหตุ
          (ปุ่ม "โหลดใหม่" ของเราเอาออก — ZORT ไม่มี) */}
      <div className={`flex flex-wrap items-center gap-2 ${เหมือนZORT ? '!mt-[28px]' : ''}`} /* 📐 29 ธ.ค. c8: กรอบปุ่ม y163-201 เท่า z21_ld (เดิม 162) · โหมดเหมือน ZORT: แถบปุ่ม y=194 เท่า ZORT · !mt เพราะ space-y ของกล่องแม่ทับ */>
        {/* ZORT ใบที่ส่งสำเร็จแล้วไม่มีปุ่ม คำสั่ง (ภาพ TH59019963GX9I 20 ต.ค. 2569 · คำสั่งเดียวในเมนูคือ ส่งสินค้าสำเร็จ) ⇒ โหมด ZORT ซ่อนเมื่อสำเร็จแล้ว */}
        {!(เหมือนZORT && row?.status === 'Success') && <RowMenu label="คำสั่ง" items={[{ label: 'ส่งสินค้าสำเร็จ', disabled: 'ยังทำไม่ได้ — เปลี่ยนสถานะใบส่งต้องเขียนกลับ ZORT' }]} />}
        {เหมือนZORT ? (
          <>
            <button type="button" aria-disabled="true" title={เหตุSMS} onClick={() => alert(เหตุSMS)} className={ปุ่มปกติZ}>ส่ง SMS ให้ลูกค้า</button>
            <button type="button" aria-disabled="true" title={เหตุใบแปะ} onClick={() => alert(เหตุใบแปะ)} className={`${ปุ่มปกติZ} inline-flex items-center gap-[3px]`}><IconPrint />{/* 29 ธ.ค. c8 (ส้มอ่าน zc8/z88): ZORT มีไอคอนเครื่องพิมพ์หน้าคำ ปุ่มกว้าง ~67 */}พิมพ์ใบแปะกล่อง</button>
          </>
        ) : (
          <>
            <span aria-disabled="true" title={เหตุSMS} className={ปุ่มเทา}>ส่ง SMS ให้ลูกค้า</span>
            <span aria-disabled="true" title={เหตุใบแปะ} className={ปุ่มเทา}>พิมพ์ใบแปะกล่อง</span>
          </>
        )}
        {เหมือนZORT && <span className="text-gray-400 cursor-help text-[14px]" title="รายละเอียดใบส่งสินค้า — ลอกผังจาก ZORT /Logistics/Details (อ่าน DOM สด 5 ต.ค. 2569)">ⓘ</span>}
      </div>

      {loading && <LoadingState />}
      {!loading && err && <ErrorBox title="ดึงรายละเอียดใบส่งไม่ได้">{err}</ErrorBox>}
      {!loading && !err && ไม่เจอ && (
        <Card><p className="text-[12.5px] text-amber-800">
          ไม่พบใบส่งเลขที่ <b>{number}</b> ในชุดที่ท่อตอบกลับมา —
          <b> ไม่ได้แปลว่าใบนี้ไม่มีอยู่</b> อาจอยู่นอกช่วงที่กระจกเก็บไว้
        </p></Card>
      )}

      {/* 📐 โหมดเหมือน ZORT (ภาพ /Logistics/Details 19 ต.ค. 2569): ซ้ายการ์ดข้อมูล 2 คอลัมน์ · ขวาการ์ด Pick up + ประวัติ
             ช่องเหมือนกันกับโหมดปกติทุกช่อง (ค่าเดียวกัน) แค่จัดผัง · กรอบช่องที่ท่อยังไม่ส่งยังขึ้นครบ ไม่ซ่อน */}
      {!loading && !err && row && เหมือนZORT && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start !mt-[24px]" /* 📐 29 ธ.ค. c8 (z21_ld): การ์ดเริ่ม y226 (เดิม 217) · ช่องระหว่างการ์ด 32 ⇒ ซ้าย x230-804 ขวา x836-1410 */>
          <div className="bg-white rounded-md pt-[15px] pb-6 px-5 space-y-4 min-h-[414px]" /* 📐 29 ธ.ค. c8: การ์ดลง 9 ช่องในบนลด 9 (ข้อความที่เดิม) · ZORT การ์ดซ้ายจบ y640 ⇒ สูง 414 */ /* 📐 21 ธ.ค. ส้ม: กริดเหลือ 3 แถวแบบ ZORT ⇒ คงการ์ดสูง 437 เท่าก่อนย้ายแถว ให้ Copyright อยู่ y520 เท่า ZORT (ไม่เลื่อนขึ้น) */ /* 📐 21 ธ.ค. c5: ข้อความเริ่ม x250 เท่า ZORT (ขอบข้าง 20 · เดิม 24) */>
            {/* 📐 21 ธ.ค. c5 (ภาพ z21_ld): ZORT เปิดการ์ดด้วยแถวโลโก้ขนส่ง (y246-275) แล้วช่องเริ่ม y~300 ⇒ ขึ้นชื่อขนส่งเป็นแถวหัวการ์ดแทนช่อง ส่งโดย ในกริด
                 (ตัวหนังสือ ไม่ใช้โลโก้ของ ZORT/ขนส่ง · การ์ดสูงเท่าเดิม เพราะกริดเหลือ 8 ช่อง = 4 แถว) */}
            <div className="pt-[5px] h-[37px] font-['Kanit',sans-serif] text-[16px] leading-[24px] font-medium text-[#3e3e3e]">
              {row.carrier || ยังไม่มี('ท่อไม่ได้ส่งชื่อขนส่งมา')}
            </div>
            {/* 📏 ZORT แถวห่าง 52 = ป้าย 18 + ค่า 24 + ช่องว่าง 10 */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-[10px]" /* 📐 29 ธ.ค. c8: คอลัมน์สองเริ่ม x533 เท่า ZORT */>
              {/* ลำดับตาม ZORT: รายการ (= เลขพัสดุ) · วันที่ (เดือนเต็ม) · Tracking No · สถานะรายการ · รายการขายที่เกี่ยวข้อง — ช่องของเราต่อท้าย */}
              <ช่อง ป้าย="รายการ" ค่า={row.trackingNo || row.number} />
              <ช่อง ป้าย="วันที่" ค่า={row.date ? thaiDate(String(row.date), 'เต็ม') : ยังไม่มี('ไม่รู้')} />
              <ช่อง ป้าย="Tracking No" ค่า={row.trackingNo || ยังไม่มี('ยังไม่มีเลขพัสดุ')} />
              <ช่อง ป้าย="สถานะรายการ"
                ค่า={row.status ? <Pill tone={toneOfStatus(String(row.status))}>{statusTh(row.status)}</Pill> : ยังไม่มี('ไม่รู้')} />
              <ช่อง ป้าย="รายการขายที่เกี่ยวข้อง"
                ค่า={row.number ? <Link href={`/core/sales?q=${encodeURIComponent(String(row.number))}`} className="text-[#337ab7] hover:underline">{row.number}</Link> : ยังไม่มี('ไม่รู้')} />
              {/* 🏷️ 22 ต.ค. 2569 (CEO ยืนยัน): ป้าย ชำระเงิน ของ ZORT ตอบ **ค่าส่งจ่ายยังไง** (Shipping Point · ZORT ยัดไว้ในชื่อช่องทาง)
                   ค่าของเรา isCod ตอบ **ลูกค้าจ่ายปลายทางไหม** ⇒ คนละคำถาม · เปลี่ยนป้ายให้ตรงค่า ไม่ใช่เปลี่ยนค่าให้ตรงป้าย */}
              {/* ความหมายอยู่ที่ป้าย (ตัวเล็ก ที่พอ) · ค่าสั้นบรรทัดเดียว — ค่ายาวตัดสองบรรทัดดันการ์ดสูงขึ้น (preview 22 ต.ค.: 30.7 → 32.4) */}
              {/* 🏷️ 21 ธ.ค. 2569 CEO คุณ1 อนุมัติ: ป้ายกลับเป็น ชำระเงิน ตาม ZORT (ค่าเดิม isCod คงไว้) — แทนคำตัดสิน 22 ต.ค. ข้างบน เฉพาะโหมดเหมือน ZORT */}
              <ช่อง ป้าย="ชำระเงิน" ค่า={<span title={เหตุชำระZ}>—</span>} />
              {/* 📐 21 ธ.ค. 2569 CEO คุณ1 อนุมัติ: ชื่อผู้รับ · จำนวนรายการขาย ย้ายลงกล่องพับข้างล่าง (ZORT กริด 3 แถว · แถวที่ 4 ดันค่าส่งลง ~50px) — ไม่ได้ตัด ยังกางดูได้ */}
            </div>
            <div className="border-t border-[#e8ecf8] pt-[19px] space-y-3 !mt-[31px]" /* 📐 29 ธ.ค. c8: ป้าย ค่าส่ง y499 เท่า ZORT (เดิม 496) */ /* 📐 21 ธ.ค. ส้ม: เส้นคั่น y272 เท่า ZORT (เดิม y257) */>
              {/* 🚚 30 ธ.ค. c10: ค่าส่งจริงจากใบจองขนส่งของ ZORT (?zortshipment) · ไม่มีค่า = กรอบ "-" เดิมพร้อมเหตุ */}
              {ค่าส่งZ !== null ? (
                <div title={ที่มาZ}>
                  <p className={ป้ายค่าZ}>ค่าส่ง</p>
                  <p className={ค่าเงินZ}>{fmtNum(ค่าส่งZ)}</p>
                </div>
              ) : (
              <PipeGapFrame ในการ์ด เตือนในป้ายชี้ /* 29 ธ.ค. คุณ1: เตือนท่อย้ายเป็น title */
                หัว="ค่าส่ง"
                /* 📐 ZORT ค่าส่ง เป็นป้ายตัวเล็กสีเทา (y300) แบบป้ายช่องอื่น ไม่ใช่หัวหนา */
                หัวคลาส={ป้ายค่าZ}
                ขีดคลาส={ค่าZ}
                คอลัมน์="ค่าส่ง (มีในจอ ZORT)"
                เหตุ={เหตุขาดZ}
                คำขอ="ค่าส่งมาจากใบจองขนส่งของ ZORT (`?zortshipment=<เลขพัสดุ>` ช่อง `shippingCost`)" />
              )}
              {/* 📐 29 ธ.ค. c8 (ส้มอ่าน zc8/z88): ZORT มี จำนวนเงินที่เรียกเก็บ (ยอดเรียกเก็บ COD ของใบส่ง) ใต้ค่าส่ง
                  ท่อไม่มีช่องยอดเรียกเก็บ (ใบขายมีแค่ amount/paymentamount ซึ่งเป็นยอดใบ ไม่ใช่ยอดที่ขนส่งเรียกเก็บ) ⇒ หัว + "-" ห้ามแต่ง */}
              {/* 🚚 30 ธ.ค. c10: ยอดเรียกเก็บ = codAmount ของใบจองขนส่ง ZORT (?zortshipment) · ไม่มีค่า = กรอบ "-" เดิม (ห้ามเอายอดใบขายมาแทน) */}
              <div className="!mt-[15px]">{ยอดเก็บZ !== null ? (
                <div title={`${ที่มาZ} · ช่อง codAmount`}>
                  <p className={ป้ายค่าZ}>จำนวนเงินที่เรียกเก็บ</p>
                  <p className={ค่าเงินZ}>{fmtNum(ยอดเก็บZ)}</p>
                </div>
              ) : <PipeGapFrame ในการ์ด เตือนในป้ายชี้
                หัว="จำนวนเงินที่เรียกเก็บ"
                หัวคลาส={ป้ายค่าZ}
                ขีดคลาส={ค่าZ}
                คอลัมน์="จำนวนเงินที่เรียกเก็บ (ยอดเรียกเก็บปลายทางของใบส่ง)"
                เหตุ={`${เหตุขาดZ} · ห้ามใช้ยอดใบขาย (amount/paymentamount) แทน เพราะไม่ใช่ยอดที่ขนส่งเรียกเก็บ`}
                คำขอ="ยอดเรียกเก็บมาจากใบจองขนส่งของ ZORT (`?zortshipment=<เลขพัสดุ>` ช่อง `codAmount`)" />}</div>
              {/* 🔴 ถอดกรอบ รายการขายที่เกี่ยวข้อง ออกจากผังนี้ (21 ต.ค. 2569) — ช่องข้างบนขึ้นเลขใบขายพร้อมลิงก์อยู่แล้ว (ตรง ZORT: SO-202610027)
                  กรอบบอกว่า กดต่อไปที่ใบขายไม่ได้ วางใต้ช่องที่กดได้ = ข้อความขัดกันในจอเดียว · คำขอ orderNumbers (ใบขนส่งเดียวหลายใบขาย) ย้ายไปอยู่ในกล่องพับข้างล่าง */}
            </div>
            <ZortLookFold ซ่อนได้ /* 29 ธ.ค. คุณ1 แถว 88: หมายเหตุไม่กินที่บนจอ ⇒ ย้ายไปหลังปุ่ม ⓘ ลอย (ยังกางอ่านได้ครบ) */ สรุป="📏 จอนี้ตรงกับ ZORT กี่ช่อง · ปุ่มที่ยังไม่มี">
              <p>
                จอ ZORT ของใบนี้มี 10 ช่อง · ที่นี่ตรงกัน <b>6 ช่อง</b> และมีเพิ่มอีก 2 ช่อง
                (ชื่อผู้รับ · จำนวนรายการขาย) ที่ ZORT แสดงในหน้ารายการแทน — ช่องที่ยังขาด <b>ไม่ได้ซ่อนไว้</b>
              </p>
              <p className="mt-1">
                👤 ช่องที่เรามีเพิ่ม (ZORT แสดงในหน้ารายการแทน): ชื่อผู้รับ <b>{row.receiver || ยังไม่มี('ท่อไม่ได้ส่งชื่อผู้รับมา')}</b>
                {' · '}จำนวนรายการขาย <b>{typeof row.lines === 'number' ? `${fmtNum(row.lines)} รายการ` : ยังไม่มี('ไม่รู้')}</b>
                {' · '}ลูกค้าจ่ายปลายทาง <b>{typeof row.isCod === 'boolean' ? (row.isCod ? 'ใช่ (COD)' : 'ไม่ใช่') : ยังไม่มี('ท่อไม่ได้ส่งธง COD มา')}</b>
              </p>
              <p className="mt-1">
                💳 ช่อง <b>ชำระเงิน</b> ของ ZORT คือวิธีจ่ายค่าส่ง (Shipping Point หรือจ่ายตรง) ไม่ใช่ธง COD — API อ่านใบจองขนส่งของ ZORT ไม่คืนช่องนี้ จึงขึ้น — ไว้
              </p>
              <p className="mt-1">
                🖨️ ZORT มีปุ่ม <b>ส่ง SMS ให้ลูกค้า</b> กับ <b>พิมพ์ใบแปะกล่อง</b> — ของเรายังไม่มีทั้งคู่
                ปุ่มบนแถบหน้าตาเหมือน ZORT แต่กดแล้วขึ้นเหตุอย่างเดียว ไม่ส่งอะไรออกไป
              </p>
              <p className="mt-1">
                🔗 รายการขายที่เกี่ยวข้อง: ขึ้นเลขใบขายของแถวนี้แล้ว · ถ้าใบขนส่งหนึ่งใบรวมหลายใบขาย ท่อยังส่งมาแค่จำนวน (lines) ไม่ใช่รายชื่อ — ขอช่อง orderNumbers ไว้แล้ว
              </p>
            </ZortLookFold>
          </div>
          <div className="bg-white rounded-md pt-[19px] pb-6 pl-[18px] pr-6 space-y-3" /* 📐 29 ธ.ค. c8: หัว รายละเอียด Pick up y248 x855 เท่า z21_ld (เดิม y244 x857) */>
            <PipeGapFrame ในการ์ด เตือนในป้ายชี้ /* 29 ธ.ค. คุณ1: เตือนท่อย้ายเป็น title */
              หัว="รายละเอียด Pick up"
              /* 📐 21 ธ.ค. 2569 (z21_ld): หัวการ์ดขวา ZORT ตัวเล็ก y248-260 กว้าง 92 · ขีด - y271 สีเทา */
              หัวคลาส="font-['Kanit',sans-serif] text-[12px] leading-[18px] font-medium text-[#3e3e3e]"
              ขีดคลาส="font-['Boon',sans-serif] text-[13px] leading-[20px] text-[#6e6e6e] -mt-[1px]" /* 29 ธ.ค. c8: ขีด y271 เท่า zc8/z88 (เดิม 275) */
              คอลัมน์="รายละเอียด Pick up"
              เหตุ="ไม่มีช่องนี้ในแถวที่ท่อส่งมา"
              คำขอ="เพิ่มช่อง `pickup` ลงในแถวของ `list=logistics`" />
            <div className="!mt-[10px]" /* 29 ธ.ค. c8: หัว ดูประวัติ y295 เท่า zc8/z88 (เดิม 301) */><PipeGapFrame ในการ์ด เตือนในป้ายชี้ /* 29 ธ.ค. คุณ1: เตือนท่อย้ายเป็น title */
              หัว="ดูประวัติรายการ"
              /* 📐 21 ธ.ค. 2569 CEO คุณ1: ข้อความ+ขนาดตาม ZORT (ตัวเล็กสีเทาอมฟ้า y295-303 กว้าง 67 · ไม่หนา) */
              หัวคลาส="font-['Kanit',sans-serif] text-[12px] leading-[18px] text-[#959fb6]"
              ขีดคลาส="font-['Boon',sans-serif] text-[13px] leading-[20px] text-[#959fb6] -mt-[1px]"
              คอลัมน์="ข้อความเหตุการณ์ + วันเวลา (มีในจอ ZORT)"
              เหตุ="เป็นข้อมูลรายเหตุการณ์ของใบเดียว ซึ่ง `list=logistics` เป็นเส้นรายการ ไม่มีที่ให้ใส่"
              คำขอ="เส้นใหม่รายใบ เช่น `?logisticsevents=<number>` คืนรายการเหตุการณ์พร้อมเวลา" /></div>
          </div>
        </div>
      )}

      {!loading && !err && row && !เหมือนZORT && (
        <>
          <Card>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <ช่อง ป้าย="ส่งโดย" ค่า={row.carrier || ยังไม่มี('ท่อไม่ได้ส่งชื่อขนส่งมา')} />
              <ช่อง ป้าย="รายการ" ค่า={<span className="font-mono text-[14px]">{row.number}</span>} />
              <ช่อง ป้าย="Tracking No"
                ค่า={row.trackingNo
                  ? <span className="font-mono text-[14px]">{row.trackingNo}</span>
                  : ยังไม่มี('ยังไม่มีเลขพัสดุ')} />
              {/* ⚠️ วันที่ต้องผ่าน thaiDate เสมอ — ค่าจากท่อเป็น YYYY-MM-DD ไม่มีเวลา/โซน */}
              <ช่อง ป้าย="วันที่" ค่า={row.date ? thaiDate(String(row.date)) : ยังไม่มี('ไม่รู้')} />
              <ช่อง ป้าย="สถานะรายการ" ค่า={row.status ? statusTh(row.status) : ยังไม่มี('ไม่รู้')} />
              {/* 🔴 `isCod` ไม่ส่งมา = **ไม่รู้** ไม่ใช่ "ไม่ใช่ COD" — สองอันนี้ต่างกันเรื่องเงิน */}
              {/* 🏷️ 22 ต.ค. 2569 (CEO ยืนยัน): ป้าย ชำระเงิน ของ ZORT ตอบ **ค่าส่งจ่ายยังไง** (Shipping Point · ZORT ยัดไว้ในชื่อช่องทาง)
                   ค่าของเรา isCod ตอบ **ลูกค้าจ่ายปลายทางไหม** ⇒ คนละคำถาม · เปลี่ยนป้ายให้ตรงค่า ไม่ใช่เปลี่ยนค่าให้ตรงป้าย */}
              {/* ความหมายอยู่ที่ป้าย (ตัวเล็ก ที่พอ) · ค่าสั้นบรรทัดเดียว — ค่ายาวตัดสองบรรทัดดันการ์ดสูงขึ้น (preview 22 ต.ค.: 30.7 → 32.4) */}
              <ช่อง ป้าย="ลูกค้าจ่ายปลายทาง"
                ค่า={typeof row.isCod === 'boolean'
                  ? (row.isCod ? 'ใช่ (COD)' : 'ไม่ใช่')
                  : ยังไม่มี('ท่อไม่ได้ส่งธง COD มา')} />
              <ช่อง ป้าย="ชื่อผู้รับ" ค่า={row.receiver || ยังไม่มี('ท่อไม่ได้ส่งชื่อผู้รับมา')} />
              <ช่อง ป้าย="จำนวนรายการขาย"
                ค่า={typeof row.lines === 'number' ? `${fmtNum(row.lines)} รายการ` : ยังไม่มี('ไม่รู้')} />
            </div>
            <p className="mt-3 pt-3 border-t border-gray-100 text-[11.5px] text-gray-500 leading-relaxed">
              📏 จอ ZORT ของใบนี้มี 10 ช่อง · ที่นี่ตรงกัน <b>6 ช่อง</b> และมีเพิ่มอีก 2 ช่อง
              (ชื่อผู้รับ · จำนวนรายการขาย) ที่ ZORT แสดงในหน้ารายการแทน —
              ช่องที่ยังขาดอยู่ข้างล่าง <b>ไม่ได้ซ่อนไว้</b>
            </p>
          </Card>

          {/* ── สี่ก้อนที่ ZORT มีแต่ท่อเรายังไม่ส่ง ── */}
          <PipeGapFrame
            หัว="ค่าส่ง"
            คอลัมน์="ค่าส่ง (มีในจอ ZORT)"
            เหตุ="แถวของ `list=logistics` มี 9 ช่อง และไม่มีช่องค่าส่งเลย (ยิงอ่านรูปข้อมูลจริง 5 ต.ค. 2569)"
            คำขอ="เพิ่มช่อง `shippingCost` ลงในแถวของ `list=logistics`" />
          <PipeGapFrame
            หัว="รายการขายที่เกี่ยวข้อง"
            คอลัมน์="เลขที่ใบขาย (มีในจอ ZORT)"
            เหตุ="ท่อส่งมาแค่ `lines` ซึ่งเป็น **จำนวนนับ** ไม่ใช่รายชื่อใบขาย ⇒ กดต่อไปที่ใบขายไม่ได้"
            คำขอ="เพิ่มช่อง `orderNumbers` (อาเรย์ของเลขที่ใบขาย) ลงในแถวของ `list=logistics`" />
          <PipeGapFrame
            หัว="รายละเอียด Pick up"
            คอลัมน์="รายละเอียด Pick up"
            เหตุ="ไม่มีช่องนี้ในแถวที่ท่อส่งมา"
            คำขอ="เพิ่มช่อง `pickup` ลงในแถวของ `list=logistics`" />
          <PipeGapFrame
            หัว="ประวัติรายการ (การเดินทางของพัสดุ)"
            คอลัมน์="ข้อความเหตุการณ์ + วันเวลา (มีในจอ ZORT)"
            เหตุ="เป็นข้อมูลรายเหตุการณ์ของใบเดียว ซึ่ง `list=logistics` เป็นเส้นรายการ ไม่มีที่ให้ใส่"
            คำขอ="เส้นใหม่รายใบ เช่น `?logisticsevents=<number>` คืนรายการเหตุการณ์พร้อมเวลา" />

          <Card>
            <p className="text-[12.5px] text-gray-600 leading-relaxed">
              🖨️ ZORT มีปุ่ม <b>ส่ง SMS ให้ลูกค้า</b> กับ <b>พิมพ์ใบแปะกล่อง</b> ในจอนี้ —
              ของเรายังไม่มีทั้งคู่ และ <b>ไม่ได้วางปุ่มหลอกไว้</b>
              {' '}(ปุ่มที่กดแล้วไม่เกิดอะไรนับเป็นข้อบกพร่องตามใบสั่ง)
            </p>
          </Card>
        </>
      )}
    </div>
  )
}
