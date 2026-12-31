'use client'
// รายการซื้อ → รับสินค้า — **ลอกลำดับการทำงานจาก `zort-ui/80-zort-รับสินค้าเข้า-3ขั้นตอน.jpg`**
//
// ⚠️ จอ ZORT ตัวนี้ **ไม่มีตารางให้ลอกผัง** — สิ่งที่ลอกได้คือ "ลำดับ 3 ขั้น"
//    ขั้น 1 กรอกหมายเลขรายการ → ขั้น 2 จัดการรับสินค้า → ขั้น 3 รับสำเร็จ
//    (ของ ZORT เป็นหน้าเต็มจอไม่มีเมนูซ้าย — ของเราคงเมนูไว้ เพราะคนใช้ต้องกดกลับไปจออื่นได้
//     ไม่ใช่ทุกความต่างคือความผิด อันนี้ตั้งใจต่าง)
//
// 🔴 **ทำไมต้องเริ่มจากเลขใบ ไม่ใช่กรอก SKU ลอย ๆ**
//    ตาข่ายกันซ้ำของคลังเงาคือ UNIQUE(reason, ref, sku) ⇒ **ref คือหัวใจ**
//    กรอกลอย ๆ คนจะใส่ ref มั่ว/ว่าง แล้วกดสองครั้งของเข้าคลังสองรอบโดยไม่มีอะไรเตือน
//    เริ่มจากเลขใบ = ref ถูกล็อกให้เป็นเลขใบนั้นเสมอ คนพิมพ์ผิดไม่ได้
//
// 🔴 **หาใบสองทาง และต้องบอกว่าได้มาจากทางไหน**
//    ① `?transfer=` ดึงสดจาก ZORT — ได้บรรทัดสินค้า + เลขพัสดุ ⇒ เติมรายการให้ล่วงหน้าได้
//    ② ถ้าดึงสดไม่ได้ ถอยไปหาในกระจก (`list=transfers`) — **มีแต่หัวใบ ไม่มีบรรทัดสินค้า**
//    ⚠️ **ต้องเขียนบนจอว่าใบนี้มาจากทางไหน** ไม่งั้นคนจะงงว่าทำไมบางใบมีรายการมาให้ บางใบไม่มี
//       แล้วสรุปว่าระบบพัง ทั้งที่เป็นคนละแหล่งข้อมูล
//
// ⚠️ **`lines: null` ≠ `lines: []`** — null คือ ZORT ไม่ได้ส่งช่องบรรทัดสินค้ามาเลย
//    ส่วน [] คือส่งช่องมาแต่ใบนี้ไม่มีของ ⇒ เขียนคนละคำ (ฝั่งท่อกำชับ)
//
// ✅ **ยิงพิสูจน์แล้ว 18 ก.ย. 2569: เส้น `?transfer=` รับเฉพาะ `id` ตัวเลขของ ZORT**
//    ส่งเลขที่ใบ (`TF-202609004`) ⇒ ตอบ `{"ok":false,"badId":true}` พร้อมข้อความว่าต้องเป็นตัวเลข
//    ⇒ คนหน้าคลังพิมพ์ **เลขที่ใบ** ตามกระดาษเสมอ ไม่มีใครรู้ id ตัวเลข
//    ⇒ จอจึงหาใบในกระจกก่อน แล้ว **ยิงสดซ้ำด้วย id ที่กระจกถืออยู่** เพื่อให้ได้บรรทัดสินค้ามาเติม
//       (ไม่งั้นพิมพ์เลขใบแล้วจะได้แต่หัวใบ ทั้งที่ id อยู่ในมือเราอยู่แล้ว)
// ✅ **ค้นด้วยเลขพัสดุ — ยิงยืนยันครบทั้งสองประชากรแล้ว ไม่ต้องเดาอีก**
//    เดิมบรรทัดนี้เขียนว่า "ยังไม่มีใครยิงพิสูจน์" (18 ก.ย. 2569) พร้อมคำสั่ง "ห้ามเขียนบนจอว่าค้นได้"
//    ⇒ 🔴 **คำสั่งนั้นค้างอยู่ 2 วันหลังจากมันเป็นเท็จ** และระหว่างนั้นมันห้ามจอพูดความจริง
//    ⇒ คลาส S4 เต็มตัว: จริงตอนเขียน · กลายเป็นเท็จเงียบ ๆ · และ **ตัวมันเองสั่งไม่ให้แก้จอ**
//
//    📏 **ใบขาย (`list=orders`)**: ยิงจริง 20 ก.ย. 2569 — หยิบ `tracking_no` ของใบจริงมายิง `q=`
//       ⇒ ได้ 1 แถว และเป็นใบเดียวกับต้นทาง ⇒ **ค้นด้วยเลขพัสดุได้จริง**
//       (ฝั่งท่อใส่ให้ตั้งแต่ 7 ก.ย. 2569 · commit `8e4f192` — เราเพิ่งมายิงยืนยันวันนี้)
//    📏 **ใบโอน (`transfers`) = จอนี้**: วัดจากรายชื่อช่องของเอกสารใบโอน 19 ก.ย. 2569
//       ⇒ **ไม่มีช่องเลขพัสดุเลย** ⇒ พิมพ์เลขพัสดุที่จอนี้จะไม่เจอแน่นอน (ข้อความบนจอบอกไว้แล้ว)
//    ⚠️ สองบรรทัดข้างบนเป็น **คนละประชากร** — ห้ามเอาผลของอันหนึ่งไปตอบแทนอีกอัน
//       (ผลที่ดูขัดกัน "ค้นได้" กับ "ค้นไม่เจอ" ถูกทั้งคู่ เพราะถามคนละเอกสาร)
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { fmtNum } from '@/lib/format'
import { FORM_INPUT, PageHead, BtnGhost, TableWrap, TH, THR, TD, TDR, Pill, thaiDate } from '@/components/zort'
import { TRANSFER_STATUS, zortWord } from '@/lib/zort-words'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import StepperZ from '@/components/zort/StepperZ'

interface Doc {
  id?: string; number?: string; kind?: string; status?: string
  from_wh?: string; to_wh?: string; transfer_date?: string; reference?: string; note?: string
}
/** รายละเอียดใบโอนที่ดึงสดจาก ZORT (`?transfer=`) — มีบรรทัดสินค้ากับเลขพัสดุด้วย
 *  ⚠️ `lines: null` = **ZORT ไม่ได้ส่งช่องบรรทัดสินค้ามาเลย**
 *     `lines: []`   = ส่งช่องมาแต่ใบนี้ไม่มีของ
 *     สองอย่างนี้ต้องเขียนคนละคำ (ฝั่งท่อกำชับ · คลาสสามสถานะเดิม) */
interface Detail {
  live?: boolean; number?: string; status?: string; date?: string
  from?: string; to?: string; tracking?: string
  lines?: { sku?: string; name?: string; qty?: number }[] | null
  fields?: string[]
  error?: string
  /* 🔴 **ช่องใหม่จากท่อ 18 ก.ย. 2569 — จอเตรียมรับไว้ก่อนท่อขึ้นเว็บ** (กฎฝั่งรับเตรียมช่องก่อน)
     ที่มา: ยิงของจริงวันนี้พบว่า ZORT ตอบ `resCode 100 · "Invalid ID."` ทั้งกรณี
     **ใบไม่มีอยู่จริง** และกรณี **ใบมีอยู่แต่ API เราเข้าไม่ถึง** (ใบของคลัง KLD/ANJ)
     ⇒ แยกจากคำตอบเดียวไม่ได้ ⇒ ท่อจึงติดธง `ambiguousMissing` มาให้
     ⚠️ **ห้ามเขียนบนจอว่า "ไม่มีใบนี้"** เมื่อธงนี้ขึ้น — ใบ KLD มีอยู่จริง อ่านมาจากจอ ZORT เอง */
  denied?: boolean
  ambiguousMissing?: boolean
  resCode?: string
  resDesc?: string
}
interface Line { sku: string; qty: string }

/** ผลจากท่อ — **เป็นยอดรวมของทั้งชุด ไม่ใช่รายบรรทัด** (applyMoves คืนแบบนั้น) */
interface MoveResp {
  ok?: boolean; sent?: number; added?: number; duplicate?: number
  bad?: { sku?: string; why?: string }[]; error?: string
}

/* 📐 คำขั้นตามจอ ZORT `/Pickandpack/Main?type=1` (อ่าน 16 ต.ค. 2569): กรอกหมายเลขรายการ · จัดการรับสินค้า · รับสำเร็จ
   ⚠️ บรรทัดใต้หัวข้อยังเขียน "หมายเลขใบโอน หรือเลขอ้างอิง" ตามที่ช่องค้นได้จริง — ไม่ลอก "Tracking No." ของ ZORT
      จนกว่าจะยิงพิสูจน์ว่าค้นด้วยเลขพัสดุเจอ (ลอกคำที่ทำไม่ได้ = ช่องที่กรอกแล้วไม่เจอ) */
const STEPS = ['กรอกหมายเลขรายการ', 'จัดการรับสินค้า', 'รับสำเร็จ']

/* 🧭 แถบขั้นแบบ ZORT + ไอคอนขั้น ย้ายไปตัวร่วม components/zort/StepperZ.tsx (ใช้สองจอ: รับสินค้า · แพ็คสินค้า) */

function Stepper({ at }: { at: number }) {
  /* 6 ธ.ค. ภาพ ZORT /Pickandpack/Main: ธงเลือกภาษา (อังกฤษจาง · ไทยเต็ม) ขวาบนเหนือแถบขั้น — ของเราไม่มีเปลี่ยนภาษา ⇒ ธงเป็นภาพ ไม่ใช่ปุ่ม */
  if (เหมือนZORT) return (
    <>
      <div className="relative h-0"><div className="absolute right-[18px] -top-[38px] flex gap-[3px]" title="ระบบเรามีภาษาไทยภาษาเดียว" aria-hidden>{/* ลอย ไม่กินพื้นที่ — ภาพ ZORT ธง y≈87 เหนือการ์ดขั้น 38px */}
        <svg width="30" height="18" viewBox="0 0 30 18" className="opacity-30"><rect width="30" height="18" fill="#012169" /><path d="M0 0L30 18M30 0L0 18" stroke="#fff" strokeWidth="4" /><path d="M0 0L30 18M30 0L0 18" stroke="#C8102E" strokeWidth="1.5" /><path d="M15 0v18M0 9h30" stroke="#fff" strokeWidth="6" /><path d="M15 0v18M0 9h30" stroke="#C8102E" strokeWidth="3" /></svg>
        <svg width="30" height="18" viewBox="0 0 30 18"><rect width="30" height="18" fill="#fff" /><rect width="30" height="3" fill="#A51931" /><rect y="15" width="30" height="3" fill="#A51931" /><rect y="6" width="30" height="6" fill="#2D2A4A" /></svg>
      </div></div>
      <StepperZ steps={STEPS} at={at} />
    </>
  )
  return (
    <div className="bg-white border border-gray-200 rounded-md px-4 py-3 mb-4">
      <div className="flex items-center">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[12.5px] font-semibold
                ${i < at ? 'bg-emerald-700 text-white' : i === at ? 'text-white' : 'bg-gray-100 text-gray-400'}`}
                style={i === at ? { background: '#4165ed' } : undefined}>
                {i < at ? '✓' : i + 1}
              </div>
              <p className={`text-[11.5px] mt-1 whitespace-nowrap ${i === at ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
                ขั้นตอนที่ {i + 1}
              </p>
              <p className={`text-[11.5px] whitespace-nowrap ${i === at ? 'text-gray-600' : 'text-gray-300'}`}>{s}</p>
            </div>
            {i < STEPS.length - 1 && <div className={`flex-1 h-px mx-2 ${i < at ? 'bg-emerald-400' : 'bg-gray-200'}`} />}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ReceivePage() {
  const [step, setStep] = useState(0)
  const [q, setQ] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  /** ใบที่ดึงสดจาก ZORT — null = ไม่ได้/ยังไม่มี ⇒ ตกไปใช้ข้อมูลจากกระจกแทน */
  const [detail, setDetail] = useState<Detail | null>(null)
  /** ข้อมูลใบมาจากไหน — **ต้องบอกคนใช้** ของสดกับกระจกให้รายละเอียดไม่เท่ากัน */
  const [src, setSrc] = useState<'live' | 'mirror' | null>(null)
  /** ใบที่เจอในกระจกเป็นของร้านไหน · null = ยังไม่ได้ค้น หรือไม่เจอ */
  const [mirrorStore, setMirrorStore] = useState<'z1' | 'z2' | null>(null)
  const [lines, setLines] = useState<Line[]>([{ sku: '', qty: '' }])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  /** ค้นแล้วไม่เจอ — **คนละสถานะกับค้นไม่สำเร็จ** (ต้องเขียนคนละคำ) */
  const [notFound, setNotFound] = useState(false)
  /** เหตุที่ ZORT ตอบกลับตอนดึงสด — ใช้เขียนข้อความให้ตรงเหตุ ไม่ใช่เหมาว่า "ไม่พบ" */
  const [liveWhy, setLiveWhy] = useState<Detail | null>(null)
  const [result, setResult] = useState<MoveResp | null>(null)

  const find = useCallback(async () => {
    const term = q.trim()
    if (!term) { if (เหมือนZORT) { setErr('กรอกหมายเลขใบโอนหรือเลขอ้างอิงก่อน'); setNotFound(false); setDetail(null); setSrc(null); setMirrorStore(null) } return }  // ล้างผลใบเก่าด้วย (ผู้ตรวจ 07:37 P3)  // โหมด ZORT ปุ่มกดได้เสมอแบบ ZORT ⇒ กดตอนว่างต้องบอก ไม่เงียบ
    setBusy(true); setErr(''); setNotFound(false); setDetail(null); setSrc(null); setMirrorStore(null)
    try {
      /* ① ลองดึงสดจาก ZORT ก่อน — ได้บรรทัดสินค้ากับเลขพัสดุมาด้วย
         ⚠️ ดึงสดสำคัญตรงนี้จริง ๆ เพราะคนกำลังยืนอยู่หน้าคลังกับของตรงหน้า
            กระจกซิงก์ทุกครึ่งชั่วโมง = ใบที่เพิ่งเปิดจะยังไม่มี */
      const d: Detail = await fetch(`/api/web/core?transfer=${encodeURIComponent(term)}`)
        .then((x) => x.json()).catch(() => ({ error: 'เรียกไม่สำเร็จ' }))
      setLiveWhy(d && d.error ? d : null)
      if (d && !d.error && d.number) {
        setDetail(d); setSrc('live')
        setDoc({ number: d.number, status: d.status, from_wh: d.from, to_wh: d.to, transfer_date: d.date })
        /* ⚠️ เติมบรรทัดให้เฉพาะตอนมีของจริง — `[]` กับ `null` ห้ามเติมมั่ว
           และ **ยังแก้ได้ทุกช่อง** เพราะของที่มาจริงอาจไม่ตรงใบ (มาไม่ครบ/ของเสีย) */
        if (Array.isArray(d.lines) && d.lines.length) {
          setLines(d.lines.map((l) => ({ sku: String(l.sku ?? ''), qty: String(l.qty ?? '') })))
        } else {
          setLines([{ sku: '', qty: '' }])
        }
        setStep(1)
        return
      }
      /* ② ดึงสดไม่ได้ ⇒ ถอยไปหาในกระจก — **ต้องบอกว่านี่คือของจากกระจก**
         ไม่งั้นคนจะงงว่าทำไมบางใบมีรายการสินค้ามาให้ บางใบไม่มี */
      /* 🏬 **ต้องค้นทั้งสองร้าน** (ท่อ gucut-web 7351c3c · 15 ก.ย. 2569)
         เส้น `list=transfers` **ตอบทีละร้าน** และถ้าไม่ส่ง `store` มันคืนเฉพาะ z1
         ⇒ เดิมจอนี้ค้นโดยไม่ส่ง `store` ⇒ ใบโอนของ **หน้าร้าน (z2) จะขึ้นว่า "ไม่พบ"**
            ทั้งที่ใบมีอยู่จริง — คนยืนอยู่หน้าคลังกับของตรงหน้าแล้วระบบบอกว่าไม่มีใบ
         ⚠️ `store=all` ท่อตอบ 400 ⇒ ค้นทีละร้าน: z1 ก่อน (ใบส่วนใหญ่อยู่นั่น) แล้วค่อย z2
            และ **ต้องบอกบนจอว่าใบที่เจอเป็นของร้านไหน** ไม่ใช่เจอแล้วเงียบ */
      let rows: Doc[] = []
      let foundStore: 'z1' | 'z2' | null = null
      for (const st of ['z1', 'z2'] as const) {
        // eslint-disable-next-line no-await-in-loop
        const r = await fetch(`/api/web/core?list=transfers&store=${st}&limit=5&q=${encodeURIComponent(term)}`)
          .then((x) => x.json())
        if (r?.error) throw new Error(r.error)
        const got: Doc[] = Array.isArray(r?.rows) ? r.rows : []
        /* ตรวจร้านเอง: จอนี้ **ค้นวนทีละร้าน** (z1 แล้ว z2) ไม่ได้มีปุ่มให้เลือกร้าน
           ⇒ ไม่มี "ร้านที่ผู้ใช้ขอ" ให้เทียบแบบ <StoreEcho> · สิ่งที่ต้องกันคือป้ายบนผลลัพธ์
             ซึ่งแก้แล้วให้อ่านจากคำตอบของท่อโดยตรง (ดูคอมเมนต์ข้างล่าง)
           🔴 **ติดป้ายร้านจากคำตอบของท่อ ไม่ใช่จากค่าที่เราขอ** (แก้ 17 ก.ย. 2569 · ใบ t_mu2u9mym)
           เดิมเขียน `foundStore = st` = ป้ายบนจอเป็น "ร้านที่เราขอ" ซึ่งเป็น **คำกล่าวอ้างที่ไม่มีใครตรวจ**
           วันที่ท่อเมิน `store` ใบของ z1 จะถูกติดป้ายว่า z2 — และคนยืนรับของอยู่หน้าคลัง
           จะเช็คของตามใบผิดร้านโดยไม่มีอะไรดูผิดเลย (เลขที่ใบสองร้านซ้ำกันได้จริง)
           ⚠️ ท่อรุ่นที่ยังไม่ส่ง `store` กลับมา ⇒ ถอยไปใช้ค่าที่ขอ (ดีกว่าไม่มีป้าย) */
        if (got.length) {
          rows = got
          foundStore = r?.store === 'z1' || r?.store === 'z2' ? r.store : st
          break
        }
      }
      if (!rows.length) { setNotFound(true); setDoc(null); setMirrorStore(null); return }
      setMirrorStore(foundStore)
      /* 🔁 **เจอใบในกระจกแล้ว ⇒ ลองดึงสดอีกครั้งด้วย `id` ที่กระจกถืออยู่** (เพิ่ม 18 ก.ย. 2569)
         ที่มา: ยิงพิสูจน์เองวันนี้ว่าเส้น `?transfer=` **รับเฉพาะ id ตัวเลขของ ZORT**
         (ส่งเลขที่ใบ `TF-202609004` ⇒ ตอบ `badId` พร้อมข้อความว่าต้องเป็นตัวเลข)
         ⇒ คนที่ยืนอยู่หน้าคลังพิมพ์ **เลขที่ใบ** ตามที่เห็นบนกระดาษเสมอ ไม่มีใครรู้ id ตัวเลข
            ⇒ ขา ① พลาดทุกครั้งที่พิมพ์เลขใบ แล้วจอตกมาทางกระจกซึ่ง **ไม่มีบรรทัดสินค้า**
            ทั้งที่ id อยู่ในมือเราอยู่แล้วจากผลค้นกระจก
         ⇒ ยิงซ้ำด้วย id ⇒ ได้บรรทัดสินค้า + เลขพัสดุมาเติมให้เหมือนตอนพิมพ์ id เอง
         ⚠️ ล้มเหลวก็ไม่เป็นไร — ถอยไปใช้หัวใบจากกระจกเหมือนเดิม และ **ต้องยังบอกว่ามาจากกระจก**
            (จอ ZORT ให้กรอก "หมายเลขรายการ หรือ Tracking No." ⇒ คนคาดหวังว่าพิมพ์เลขใบแล้วต้องได้ของ) */
      const เลขไอดี = String(rows[0]?.id ?? '').trim()
      if (/^\d+$/.test(เลขไอดี)) {
        const สด: Detail = await fetch(`/api/web/core?transfer=${encodeURIComponent(เลขไอดี)}`)
          .then((x) => x.json()).catch(() => ({ error: 'เรียกไม่สำเร็จ' }))
        if (สด && !สด.error && สด.number) {
          setDetail(สด); setSrc('live')
          setDoc({ number: สด.number, status: สด.status, from_wh: สด.from, to_wh: สด.to, transfer_date: สด.date })
          if (Array.isArray(สด.lines) && สด.lines.length) {
            setLines(สด.lines.map((l) => ({ sku: String(l.sku ?? ''), qty: String(l.qty ?? '') })))
          } else {
            setLines([{ sku: '', qty: '' }])
          }
          setStep(1)
          return
        }
      }
      /* ⚠️ เลขที่ใบใน ZORT **ซ้ำกันได้จริง** (ฝั่งท่อเจอ 546 เลขซ้ำ) ⇒ ค้นแล้วอาจได้หลายใบ
         เลือกใบล่าสุดให้ก่อน แต่ต้องโชว์ให้เห็นว่ามีหลายใบ ไม่ใช่เลือกเงียบ ๆ */
      setDoc(rows[0]); setSrc('mirror'); setLines([{ sku: '', qty: '' }])
      setStep(1)
    } catch (e) {
      setErr(String(e instanceof Error ? e.message : e)); setDoc(null)
    } finally { setBusy(false) }
  }, [q])

  const submit = useCallback(async () => {
    if (!doc?.number) return
    /* 🔴 **จำนวนต้องเป็นบวกเท่านั้นในจอนี้**
       ท่อรับเลขติดลบได้ (ใช้กับ transfer_out/damage) ⇒ ถ้าปล่อยผ่าน คนพิมพ์ "-5" ในจอ "รับเข้า"
       จะกลายเป็น **ตัดสต็อกออก** โดยบันทึกว่าเป็นการโอนเข้า ⇒ คลังเพี้ยนแบบมีหลักฐานสวยงาม
       และไม่มีอะไรฟ้อง เพราะทุกอย่าง "สำเร็จ" ตามปกติ
       ⚠️ ต้องบอกด้วยว่าบรรทัดไหนผิด ไม่ใช่เงียบแล้วข้ามทิ้ง (ข้ามเงียบ = ของเข้าไม่ครบโดยไม่มีใครรู้) */
    const bad = lines.filter((l) => l.sku.trim() && !(Number(l.qty) > 0))
    if (bad.length) {
      setErr(`จำนวนต้องเป็นตัวเลขมากกว่า 0 — ตรวจบรรทัดของ ${bad.map((b) => b.sku.trim()).join(', ')}`)
      return
    }
    const moves = lines
      .map((l) => ({ sku: l.sku.trim(), qty: Number(l.qty), reason: 'transfer_in', ref: doc.number!.trim() }))
      .filter((m) => m.sku && m.qty > 0)
    if (!moves.length) { setErr('ยังไม่ได้กรอกรายการที่รับเข้า'); return }
    /* ⚠️ SKU ซ้ำในชุดเดียวกัน = ตาข่าย UNIQUE(reason,ref,sku) จะกลืนใบที่สอง
       ⇒ ของเข้าน้อยกว่าที่กรอก **โดยจอขึ้นว่าสำเร็จ** ⇒ ต้องจับตั้งแต่ก่อนส่ง */
    const dup = moves.map((m) => m.sku).filter((v, i, a) => a.indexOf(v) !== i)
    if (dup.length) {
      // ⚠️ Array.from แทน spread ของ Set — target ของโปรเจกต์นี้ spread Set ไม่ได้ (TS2802)
      setErr(`รหัสสินค้าซ้ำกันในใบเดียว: ${Array.from(new Set(dup)).join(', ')} — รวมเป็นบรรทัดเดียวก่อน `
        + '(ระบบกันซ้ำที่ระดับ รหัส+เลขใบ ⇒ บรรทัดหลังจะถูกกลืน แล้วของเข้าน้อยกว่าที่กรอก)')
      return
    }
    setBusy(true); setErr('')
    try {
      const r: MoveResp = await fetch('/api/web/core?move=1', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ moves }),
      }).then((x) => x.json())
      if (r?.error) throw new Error(r.error)
      setResult(r)
      setStep(2)
    } catch (e) {
      setErr(String(e instanceof Error ? e.message : e))
    } finally { setBusy(false) }
  }, [doc, lines])

  return (
    <div className={เหมือนZORT ? 'pt-4 md:pt-6 pb-6' : 'p-4 md:p-6 max-w-[880px]'}>{/* มือถือ: กรอบแม่ (AppShell จอเต็ม) มี px-4 อยู่แล้ว */}{/* โหมด ZORT: การ์ดกว้างเต็มกรอบ 1141 (ภาพ 29 พ.ย. 150→1290) — ไม่มีช่องในซ้ายขวา */}
      {/* โหมดเหมือน ZORT: ZORT ไม่มีหัวจอ (เปิดเป็นหน้าเต็มของตัวเอง) ⇒ ซ่อนหัวจอ · ปุ่มเริ่มใบใหม่ยังอยู่ (ย้ายมาเหนือแถบขั้น) */}
      {เหมือนZORT ? (step > 0 && (
        <div className="flex justify-end mb-3">
          <BtnGhost onClick={() => { setStep(0); setDoc(null); setResult(null); setErr('') }}>เริ่มใบใหม่</BtnGhost>
        </div>
      )) : <PageHead
        title="รับสินค้าเข้า"
        summary={
          <>
            รับของเข้าคลังโดยอ้างใบโอนที่มีอยู่จริง
            {' | '}
            <span className="text-gray-400">เลขใบกลายเป็นตัวกันบันทึกซ้ำให้เอง</span>
          </>
        }
        actions={step > 0 ? (
          <BtnGhost onClick={() => { setStep(0); setDoc(null); setResult(null); setErr('') }}>
            เริ่มใบใหม่
          </BtnGhost>
        ) : undefined}
      />}

      <Stepper at={step} />

      {err && (
        <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-3">
          {err}
        </div>
      )}

      {/* ── ขั้นที่ 1 ─────────────────────────────────────── */}
      {step === 0 && (
        /* 📏 ZORT /Pickandpack/Main ขั้นที่ 1 (วัด 18 ต.ค. 2569): การ์ดขาวไม่มีขอบ · หัว Kanit 30/500 · ป้าย 16 #3e3e3e · ช่องกรอกกว้าง ~250 · ปุ่ม 16/400 */
        /* 📏 วัด DOM ZORT 21 ต.ค. 2569: ช่องในบน 39 ล่าง 24 · ใต้หัว 30 · ช่องกรอก 200×40 · ช่องกรอกถึงปุ่ม 30 */
        <div className={`bg-white text-center ${เหมือนZORT ? 'relative rounded-[6px] px-8 pt-[42px] pb-6' : 'rounded-md p-8'}`}>
          <p className={`font-['Kanit','Boon',sans-serif] text-[30px] leading-[30px] font-medium text-[#3e3e3e] ${เหมือนZORT ? 'mb-[30px]' : 'mb-6'}`}>เริ่มต้นการรับสินค้าเข้า</p>
          {/* CEO 10:37: จอนี้ค้นผ่าน list=transfers (ใบโอนไม่มีเลขพัสดุ) ⇒ คงคำเรา · ZORT เขียน 'กรอกหมายเลขรายการ หรือ Tracking No.' ⇒ โซนย่อหมึก ต่างโดยตั้งใจ */}
          <p className="text-[16px] text-[#3e3e3e]"><span className="inline-block min-w-[252px]" data-zone-ink="1" data-zone="คำป้ายช่องค้น: ค้นด้วยเลขใบโอน ไม่ใช่เลขพัสดุ — CEO 10:37">กรอกหมายเลขใบโอน หรือเลขอ้างอิง</span></p>
          {/* 30 ธ.ค. คุณ1-ZORT: บรรทัดเทาใต้ป้ายแบบ ZORT (คำเดียวกับจอแพ็ค type=2) · แถบ ⓘ คำเตือนเลขพัสดุของเราคงอยู่ข้างล่าง */}
          {เหมือนZORT && <p className="text-[14px] text-[#868e96]">หมายเหตุ การโอนสินค้าของรายการต้องเป็น<u>สถานะรอโอน, รอบางส่วน</u></p>}
          {/* 🔴 ต้องบอกตั้งแต่ก่อนกรอก ว่าเลขพัสดุใช้ไม่ได้ — ไม่ใช่ปล่อยให้ค้นแล้วขึ้น "ไม่พบ"
              ซึ่งจะทำให้คนสรุปผิดว่า "ไม่มีใบนี้ในระบบ" ทั้งที่ระบบแค่ค้นด้วยเลขนั้นไม่เป็น */}
          {/* โซนบรรทัดเตือนที่ต้องเห็นเสมอ (คลาสอนุมัติล่วงหน้า CEO 1206-080900 · 6 ธ.ค.) — กล่อง = ตัวบรรทัด (w-fit) */}
          <div data-zone="บรรทัดเตือนเลขพัสดุยังไม่ยืนยัน (CEO 1206-080900 · 6 ธ.ค.)" className={เหมือนZORT ? 'absolute left-1/2 -translate-x-1/2 top-full mt-3 w-fit min-w-[350px] text-center' : ''}>{/* 30 ธ.ค.: ใต้ป้ายเป็นบรรทัดหมายเหตุแบบ ZORT แล้ว ⇒ แถบ ⓘ ย้ายไปใต้การ์ด (ยังเห็นเสมอ ไม่ดันช่องกรอก) */}
          <ZortLookFold tone="gray" สรุป={<>ⓘ ค้นจากไหน (ZORT สดก่อน · คลังเงา) และเลขพัสดุยังไม่ยืนยัน</>}>
          <p className="text-[11.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded px-3 py-1.5 mt-2.5 inline-block leading-relaxed">
            หาให้สองทาง: <b>ถาม ZORT สดก่อน</b> (ได้รายการสินค้ากับเลขพัสดุมาด้วย)
            {' '}ไม่ได้ค่อยหาในคลังเงา ·
            {' '}<b>เลขพัสดุยังไม่ยืนยันว่าค้นได้</b> ZORT จอจริงค้นได้แต่เรายังไม่เคยยิงทดสอบ
          </p>
          </ZortLookFold>
          </div>
          <div className={`flex flex-col items-center ${เหมือนZORT ? 'mt-[9px] gap-[30px]' : 'mt-4 gap-3'}`}>{/* 5 ธ.ค. ช่องกรอก/ปุ่มลง 3 ตรง ZORT */}
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') find() }}
              /* 31 ธ.ค. c22: เลิก autoFocus โหมด ZORT — ZORT MainStation ไม่โฟกัสช่องเองตอนเปิด (ภาพ s2340/z29 ขอบเทา ไม่มีแสงฟ้า) */
              placeholder={เหมือนZORT ? undefined : 'เช่น TF-2026xxxxxx'} /* ZORT ช่องนี้ไม่มีตัวอย่าง — ป้ายข้างบนบอกแล้ว */
              className={`${FORM_INPUT} ${เหมือนZORT ? 'max-w-[200px] focus:!border-[#66afe9] focus:shadow-[0_0_8px_#66afe999]' : 'max-w-[250px]'}`}
            />
            <button
              onClick={find}
              disabled={busy || (!เหมือนZORT && !q.trim())}
              className="text-[16px] leading-6 font-normal text-white rounded-full px-8 py-[9px] disabled:opacity-50"
              style={{ background: '#4165ed' }}
            >
              {busy ? 'กำลังค้น…' : 'รับสินค้าเข้า'}
            </button>
          </div>

          {notFound && (
            /* ⚠️ สามสถานะ: ไม่พบใบ / ค้นไม่สำเร็จ (ขึ้นกล่องแดงข้างบน) / ยังไม่ได้ค้น */
            <div className="text-[12.5px] text-gray-700 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mt-4 text-left leading-relaxed">
              {/* 🔴 **"ไม่พบ" ไม่เท่ากับ "ไม่มี"** — ถ้าท่อบอกว่าแยกไม่ออก ต้องเขียนตามนั้น */}
              {liveWhy?.ambiguousMissing || liveWhy?.denied ? (
                <>
                  <b>ยังบอกไม่ได้ว่าใบนี้มีอยู่หรือไม่</b> — ZORT ตอบ
                  {' '}<span className="font-mono">{liveWhy.resDesc || liveWhy.resCode || 'รหัสปฏิเสธ'}</span>
                  {' '}ซึ่ง<b>แยกไม่ออกระหว่าง &ldquo;ไม่มีใบนี้&rdquo; กับ &ldquo;มีอยู่แต่ระบบเราเข้าไม่ถึง&rdquo;</b>
                  <br />
                  📌 ของจริงที่วัดไว้ 18 ก.ย. 2569: ใบของคลัง <b>KLD</b> และ <b>ANJ</b> เข้าไม่ถึงทั้งหมด
                  {' '}(ใบโอนในกระจกเรามีแต่ของคลังโกดัง 12,005 ใบ · ของ ZORT ทั้งหมด 12,199)
                  {' '}⇒ ถ้าใบนี้เป็นของสองคลังนั้น ให้รับของใน ZORT โดยตรงไปก่อน
                </>
              ) : (
                <b>ไม่พบใบโอนที่ตรงกับ &ldquo;{q.trim()}&rdquo;</b>
              )} — ค้นจากเลขใบและเลขอ้างอิงในคลังเงา
              <br />
              ค้นสองทางแล้วทั้งคู่: ดึงสดจาก ZORT และหาในคลังเงา
              <br />
              {/* 🔴 **ปิดคำถามนี้แล้ว 19 ก.ย. 2569 (ใบ S4) — เดิมเขียนว่า "ยังไม่ยืนยันว่าค้นด้วยเลขพัสดุได้ไหม"**
                  ยิงวัดจริง: ใบโอนสินค้าของ ZORT มีช่องเหล่านี้เท่านั้น —
                  id · number · kind · from_wh · to_wh · status · transfer_date · reference · note
                  ⇒ **ไม่มีช่องเลขพัสดุเลย** · และใน 200 ใบ มี `reference` แค่ 6 ใบ
                     ไม่มีตัวไหนเป็นรูปเลขพัสดุไทย (TH+ตัวเลข) สักใบ
                  ⇒ ค้นด้วยเลขพัสดุที่จอนี้ **ไม่มีทางเจอ ไม่ใช่เพราะการค้นไม่รองรับ
                     แต่เพราะเอกสารชนิดนี้ไม่ได้เก็บเลขพัสดุ**
                  ⚠️ เดิมเขียนเป็น "ความเป็นไปได้" ⇒ ชวนให้คนไปลองทางที่ตายแน่ ๆ
                     ⇒ คำที่ซื่อสัตย์กว่าคือบอกว่ามันไม่ใช่ทางนี้ และชี้ไปทางที่ใช่
                  📌 กับดักที่เกือบเหยียบตอนวัด: ผมหยิบเลขพัสดุจากเส้น `logistics` (ใบขาย)
                     มายิงหา `transfers` ได้ 0 แถว — **0 นั้นไม่ได้พิสูจน์อะไร** เพราะสองเส้นคนละประชากร
                     ที่พิสูจน์จริงคือ **รายชื่อช่องของเอกสารใบโอน** */}
              เป็นไปได้: พิมพ์ผิด · ใบยังไม่ถูกดูดเข้าคลังเงาและ ZORT ก็ตอบไม่ได้
              <br />
              <span className="text-gray-500">
                📌 ถ้าที่พิมพ์เป็น<b>เลขพัสดุ</b> จอนี้หาไม่เจอแน่นอน — ใบโอนสินค้าไม่ได้เก็บเลขพัสดุ
                {' '}(วัดจริง 19 ก.ย. 2569) · เลขพัสดุอยู่กับ<b>ใบขาย</b> ⇒ ดูที่{' '}
                <Link href="/core/logistics" className="text-[#337ab7] hover:underline">บริการส่งสินค้า</Link>
              </span>
              <br />
              ถ้าของมาถึงแล้วจริงและต้องบันทึกเดี๋ยวนี้ ใช้{' '}
              <Link href="/core/moves" className="text-[#337ab7] hover:underline">หน้าบันทึกของเข้า-ออก</Link>{' '}
              ได้ — แต่ต้องกรอกเลขอ้างอิงเองให้ถูก
            </div>
          )}
        </div>
      )}

      {/* ── ขั้นที่ 2 ─────────────────────────────────────── */}
      {step === 1 && doc && (
        <>
          <div className="bg-white border border-gray-200 rounded-md p-4 mb-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[15px] font-semibold text-gray-900">{doc.number}</p>
                <p className="text-[12.5px] text-gray-600 mt-0.5">
                  {doc.from_wh || '—'} → {doc.to_wh || '—'}
                  {doc.transfer_date && <> · {thaiDate(doc.transfer_date)}</>}
                  {doc.reference && <> · อ้างอิง {doc.reference}</>}
                </p>
              </div>
              {/* 🔤 เดิมตั้งใจโชว์ค่าดิบเพราะยังไม่มีชุดคำของใบโอน — ตอนนี้มีแล้ว (`TRANSFER_STATUS`
                  อ่านจากตาราง ZORT เอง) ⇒ แปลด้วยชุดของใบโอน **ห้ามใช้ชุดของออเดอร์**
                  ค่าที่ยังไม่รู้คำ zortWord จะคืนค่าดิบให้เอง + เราติด title บอกว่าเป็นค่าที่ท่อส่งมา */}
              {doc.status && (
                <Pill tone="gray">
                  <span title={`ค่าที่ท่อส่งมา: ${doc.status}`}>{zortWord(TRANSFER_STATUS, doc.status).text}</span>
                </Pill>
              )}
            </div>
            {doc.note && <p className="text-[12.5px] text-gray-500 mt-2">{doc.note}</p>}
            {/* 🔴 บอกแหล่งข้อมูลเสมอ — ของสดกับกระจกให้รายละเอียดไม่เท่ากัน
                คนต้องรู้ว่าที่ไม่มีรายการสินค้ามาให้ เป็นเพราะอะไร */}
            <p className="text-[11.5px] mt-2">
              {src === 'live'
                ? <span className="text-emerald-700">● อ่านสดจาก ZORT เมื่อครู่</span>
                : <span className="text-amber-700">
                    ● อ่านจาก<b>คลังเงา</b> (ดึงสดจาก ZORT ไม่ได้) — มีแต่หัวใบ
                    {' '}ไม่มีรายการสินค้าและเลขพัสดุ · ข้อมูลอาจเก่าได้ถึงครึ่งชั่วโมง
                  </span>}
              {detail?.tracking && (
                <span className="text-gray-600"> · เลขพัสดุ <b>{detail.tracking}</b></span>
              )}
            </p>
            {/* 🔴 ZORT บังคับว่าใบต้องเป็น "รอโอน/รอบางส่วน" — เราไม่รู้ชุดคำสถานะทั้งหมด
                ⇒ **เตือน ไม่บล็อก** บล็อกด้วยคำที่เราเดาเอง = ของมาถึงแล้วบันทึกไม่ได้ */}
            <p className="text-[11.5px] text-gray-500 mt-2 leading-relaxed">
              ⚠️ ZORT ยอมให้รับเฉพาะใบที่สถานะเป็น <b>รอโอน</b> หรือ <b>รอบางส่วน</b> —
              ของเรา<b>ไม่บล็อกตามสถานะ</b> เพราะยังไม่รู้ชุดคำสถานะทั้งหมดของใบโอน
              บล็อกด้วยคำที่เดาเอง = ของมาถึงแล้วบันทึกไม่ได้ · <b>ดูสถานะข้างบนก่อนกดยืนยัน</b>
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-md p-4">
            <p className="text-[14px] font-semibold text-gray-900 mb-1">รายการที่รับเข้าจริง</p>
            {/* 🔴 บอกตรง ๆ ว่าทำไมไม่มีรายการมาให้ล่วงหน้า */}
            {/* 🔴 สามข้อความ สามสถานะจริง — ห้ามยุบรวม
                ① เติมมาให้แล้วจากใบ ② ใบนี้ไม่มีของ ③ ไม่มีช่องบรรทัดสินค้ามาให้เลย */}
            {src === 'live' && Array.isArray(detail?.lines) && detail!.lines!.length > 0 && (
              <p className="text-[11.5px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1.5 mb-3 leading-relaxed">
                ✓ เติมรายการจากใบโอนให้แล้ว <b>{fmtNum(detail!.lines!.length)} บรรทัด</b> —
                {' '}<b>แก้ได้ทุกช่อง</b> ของที่มาถึงจริงอาจไม่ตรงใบ (มาไม่ครบ · ของเสีย · มาเกิน)
                {' '}<b>บันทึกตามของที่นับได้จริง ไม่ใช่ตามใบ</b>
              </p>
            )}
            {src === 'live' && Array.isArray(detail?.lines) && detail!.lines!.length === 0 && (
              <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mb-3 leading-relaxed">
                ⚠️ <b>ใบนี้ไม่มีรายการสินค้าใน ZORT</b> (ไม่ใช่ระบบอ่านไม่ได้) — ถ้ามีของมาถึงจริง
                {' '}ให้พิมพ์เอง แล้วไปดูที่ ZORT ว่าใบถูกต้องไหม
              </p>
            )}
            {src === 'live' && detail?.lines === null && (
              <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mb-3 leading-relaxed">
                ⚠️ <b>ZORT ไม่ได้ส่งรายการสินค้ามากับใบนี้</b> — คนละเรื่องกับ &ldquo;ใบนี้ไม่มีของ&rdquo;
                {' '}⇒ ต้องพิมพ์รหัสสินค้าเอง
                {Array.isArray(detail?.fields) && detail!.fields!.length > 0 && (
                  <> · ช่องที่ ZORT ส่งมาจริง: <span className="font-mono">{detail!.fields!.join(', ')}</span></>
                )}
              </p>
            )}
            {src === 'mirror' && (
              <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mb-3 leading-relaxed">
                ⚠️ <b>เติมรายการให้ล่วงหน้าไม่ได้</b> — ใบนี้อ่านจากคลังเงาซึ่งเก็บแต่หัวใบ
                {' '}⇒ ต้องพิมพ์รหัสสินค้าเอง · <b>กรอกเท่าที่รับได้จริง</b>
                {/* 🏬 เจอที่ร้านไหน — ต้องบอก เพราะเลขที่ใบของสองร้านซ้ำกันได้ */}
                {mirrorStore && (
                  <><br />🏬 ใบนี้เจอในคลังเงาของ <b>{mirrorStore === 'z2' ? 'หน้าร้าน (z2)' : 'ร้านออนไลน์ (z1)'}</b>
                    {' '}— ค้นทีละร้าน (z1 ก่อน แล้ว z2) เพราะท่อตอบทีละร้าน</>
                )}
              </p>
            )}

            <TableWrap>
              <table className="w-full">
                <thead className="bg-white border-b border-gray-200">
                  <tr>
                    <th className={TH}>รหัสสินค้า (SKU)</th>
                    <th className={THR} style={{ width: 140 }}>จำนวนที่รับ</th>
                    <th className={TH} style={{ width: 56 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i} className="border-b border-[#e8ecf8] last:border-0">
                      <td className={TD}>
                        <input
                          value={l.sku}
                          onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, sku: e.target.value } : x))}
                          placeholder="รหัสสินค้า"
                          className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-[12.5px]"
                        />
                      </td>
                      <td className={TDR}>
                        <input
                          value={l.qty}
                          onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, qty: e.target.value } : x))}
                          inputMode="numeric"
                          placeholder="0"
                          className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-[12.5px] text-right"
                        />
                      </td>
                      <td className={TD}>
                        {lines.length > 1 && (
                          <button onClick={() => setLines((v) => v.filter((_, j) => j !== i))}
                            className="text-[12.5px] text-gray-400 hover:text-red-600">ลบ</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
              <BtnGhost onClick={() => setLines((v) => [...v, { sku: '', qty: '' }])}>+ เพิ่มบรรทัด</BtnGhost>
              <button
                onClick={submit}
                disabled={busy}
                className="text-[14px] font-semibold text-white rounded-full px-6 py-2 disabled:opacity-50"
                style={{ background: '#4165ed' }}
              >
                {busy ? 'กำลังบันทึก…' : 'ยืนยันรับเข้าคลัง'}
              </button>
            </div>

            <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
              บันทึกเป็นชนิด <b>โอนเข้า</b> โดยใช้เลขใบ <b>{doc.number}</b> เป็นเลขอ้างอิงอัตโนมัติ ⇒
              กดซ้ำหรือคนอื่นบันทึกใบเดียวกันซ้ำ <b>ของจะไม่เข้าสองรอบ</b>
              (ตาข่ายที่ฐานข้อมูล ไม่ใช่การเช็คก่อนเขียน)
            </p>
          </div>
        </>
      )}

      {/* ── ขั้นที่ 3 ─────────────────────────────────────── */}
      {step === 2 && result && (
        <div className="bg-white border border-gray-200 rounded-md p-6">
          <p className="text-[17px] font-semibold text-emerald-700 mb-1">✓ บันทึกเรียบร้อย</p>
          {/* 🔴 **ท่อไม่บอกจำนวน ≠ บันทึกได้ศูนย์บรรทัด** — เดิมเขียน `?? 0`
              ⇒ ถ้าท่อตอบสำเร็จแต่ไม่ส่งเลขมา จอจะขึ้น "✓ บันทึกเรียบร้อย · บันทึกใหม่ 0"
              ซึ่งอ่านแล้วขัดกันเอง และคนจะไปกรอกซ้ำเพราะคิดว่าไม่เข้า
              ⇒ ไม่รู้ต้องเขียนว่าไม่รู้ พร้อมบอกว่าไปดูของจริงได้ที่ไหน */}
          {typeof result.added === 'number' ? (
            <p className="text-[12.5px] text-gray-700 leading-relaxed">
              ส่งไป <b>{fmtNum(result.sent ?? 0)}</b> บรรทัด ·
              บันทึกใหม่ <b>{fmtNum(result.added)}</b> ·
              {/* 🔴 ของซ้ำไม่ใช่ความผิดพลาด — ต้องอธิบาย ไม่ใช่โชว์เลขเฉย ๆ ให้คนตกใจ */}
              {' '}เป็นของที่เคยบันทึกไว้แล้ว <b>{fmtNum(result.duplicate ?? 0)}</b>
            </p>
          ) : (
            <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3 py-2 leading-relaxed">
              ⚠️ ท่อรับเรื่องแล้วแต่ <b>ไม่ได้บอกจำนวนบรรทัดที่บันทึก</b> —
              {' '}<b>ยังไม่ต้องกรอกซ้ำ</b> ให้เปิด{' '}
              <Link href="/core/moves" className="text-[#337ab7] hover:underline">หน้าบันทึกของเข้า-ออก</Link>{' '}
              ดูว่าเข้าครบไหมก่อน{doc?.number ? <> (เลขใบ <b>{doc.number}</b>)</> : null}
            </p>
          )}
          {!!result.duplicate && (
            <p className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded px-3 py-2 mt-2.5 leading-relaxed">
              บรรทัดที่ซ้ำ <b>ไม่ได้ทำให้ของเข้าคลังสองรอบ</b> — ระบบกันไว้ให้แล้วจากเลขใบเดียวกัน
              {' '}(ถ้าตั้งใจรับเพิ่มจากใบเดิม เช่นของทยอยมา ต้องบันทึกที่{' '}
              <Link href="/core/moves" className="text-[#337ab7] hover:underline">หน้าบันทึกของเข้า-ออก</Link>{' '}
              ด้วยเลขอ้างอิงที่ต่างออกไป เช่น เติม -2 ต่อท้าย)
            </p>
          )}
          {Array.isArray(result.bad) && result.bad.length > 0 && (
            <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-200 rounded px-3 py-2 mt-2.5">
              <b>ไม่ได้บันทึก {result.bad.length} บรรทัด</b>
              {result.bad.map((b, i) => <div key={i}>· {b.sku || '(ไม่มีรหัส)'} — {b.why}</div>)}
            </div>
          )}
          {/* ⚠️ ท่อคืนผลเป็น "ยอดรวมของทั้งชุด" ไม่ใช่รายบรรทัด ⇒ จอห้ามแกล้งโชว์ทีละบรรทัดว่าอันไหนซ้ำ */}
          <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
            ⚠️ ระบบบอกได้แค่<b>ยอดรวมของทั้งชุด</b> ว่าใหม่กี่บรรทัด ซ้ำกี่บรรทัด —
            บอกไม่ได้ว่าบรรทัดไหนซ้ำ · ดูของจริงได้ที่{' '}
            <Link href="/core/moves" className="text-[#337ab7] hover:underline">ประวัติของเข้า-ออก</Link>
          </p>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => { setStep(0); setQ(''); setDoc(null); setLines([{ sku: '', qty: '' }]); setResult(null) }}
              className="text-[12.5px] font-semibold text-white rounded-full px-5 py-2"
              style={{ background: '#4165ed' }}
            >
              รับใบถัดไป
            </button>
            <Link href="/core/moves"
              className="text-[12.5px] font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-5 py-2 hover:bg-gray-50">
              ดูประวัติทั้งหมด
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
