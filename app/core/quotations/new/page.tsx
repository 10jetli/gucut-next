'use client'
// ใบเสนอราคา → สร้างใบใหม่ (เขียนทะลุไป ZORT)
//
// 🔴 **จอแรกของหลังร้านนี้ที่เขียนข้อมูลเข้า ZORT จริง**
//    เจ้าของร้านอนุมัติ 6 ก.ย. 2569 — **จำกัดขอบเขตไว้ที่ใบเสนอราคาใบเดียว**
//    ⚠️ **ห้ามขยายไปเพิ่มสินค้า/ใบสั่งซื้อ โดยไม่ได้รับอนุมัติใหม่**
//       เหตุผลที่ฝั่งท่อให้ไว้ และควรจำ: เพิ่มสินค้าเสี่ยงสุด เพราะยังไม่รู้ว่า ZORT ของร้าน
//       ตั้งค่า "ดันสินค้าใหม่ขึ้นมาร์เก็ตเพลสอัตโนมัติ" ไว้หรือเปล่า
//       ⇒ ถ้าตั้งไว้ สินค้าชื่อ "ทดสอบระบบ" จะโผล่หน้าร้านลูกค้าจริง
//    ส่วนใบเสนอราคา: ไม่แตะสต็อก ไม่แตะเงิน ไม่ออกนอก ZORT ⇒ เสียหายจำกัดที่สุด
//
// ① **โหมดซ้อมเป็นค่าเริ่มต้น และบังคับให้ซ้อมผ่านก่อนถึงจะส่งจริงได้**
//    ไม่ใช่แค่ "มีปุ่มซ้อมให้เลือก" — ปุ่มส่งจริงกดไม่ได้จนกว่าจะซ้อม **เนื้อหาชุดเดียวกัน** ผ่านแล้ว
//    แก้อะไรหลังซ้อม = ต้องซ้อมใหม่ (สถานะซ้อมผูกกับเนื้อหา ไม่ใช่ผูกกับการกดปุ่ม)
//    ⇒ เหตุผล: **ZORT ไม่เปิด API ให้ลบใบ** (ยิงตรวจ 6 ก.ย. 2569) ยิงพลาดแล้วแก้คืนไม่ได้
//
// ② **ref บังคับ และคงที่ต่อหนึ่งใบ** — ฝั่งท่อกันยิงซ้ำด้วย ref
//    ⚠️ ห้ามสร้าง ref ใหม่ทุกครั้งที่กด ไม่งั้นกดสองครั้ง = ได้ใบสองใบ (ตาข่ายพังทันที)
//
// ③ **`unknown` ห้ามแสดงว่า "ไม่สำเร็จ"** — ดูเหตุผลเต็มใน components/zort/WriteResult.tsx
//
// 🚫 **แก้ใบ/ยกเลิกใบ = ยิงแล้วไม่ผ่าน** (เลื่อนสถานะ 6 ก.ย. 2569 จาก "ยังไม่เคยยิง")
//    EditQuotation กับ VoidQuotation มีเส้นจริง (405) แต่ POST แล้วได้ `Invalid ID` ทุกแบบ
//    (id ตัวเลข · ข้อความ · เลขที่ใบ · แนบ id บรรทัด) ทั้งที่เลขเดียวกัน GET ได้ปกติ
//    ⇒ **"ทำใบให้ถูกตั้งแต่แรก" เปลี่ยนจากคำแนะนำชั่วคราว เป็นข้อจำกัดถาวรของจอ**
//    ⚠️ **ห้ามเหมาว่าใบสั่งซื้อ/ใบคืนก็ยกเลิกไม่ได้** — สองตัวนั้นยังไม่เคยยิง
//       (เห็นตัวหนึ่งพังแล้วเหมาพี่น้อง = เดา ไม่ใช่ผลตรวจ)
import FieldOff from '@/components/zort/FieldOff'
import { ไอคอนสมุดติดต่อ, กากบาทลบ, ลูกศรจำนวน } from '@/components/zort/ไอคอนผู้ติดต่อZ'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { การ์ด, แถวZ, ยังส่งไม่ได้, หัวมีไอคอน } from '@/components/zort/ZortForm'
import { ช่องเปิดZ, ยืนยันช่องที่ไม่ส่ง } from '@/components/zort/ช่องเปิดZ'
import { ชื่อคลังจากคำตอบ } from '@/lib/warehouse-names'
import { useวันนี้ไทย } from '@/components/zort/useวันนี้ไทย'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { fmtMoney, เลขอ้างอิงเอกสาร } from '@/lib/format'
import { FORM_INPUT, FORM_LABEL, PageHead, BtnGhost, TableWrap, TH, THR, TD, TDR, WriteResult } from '@/components/zort'
import { LinesTotalCheck } from '@/components/zort/LinesTotalCheck'
import type { WriteResp } from '@/components/zort'
import { ส่งจริงได้, เหตุที่ยังไม่เปิด } from '@/lib/real-send'
import PillSend from '@/components/ui/PillSend'
import ZortSaveBar from '@/components/zort/ZortSaveBar'

interface Line { sku: string; qty: string; price: string }

const BLANK: Line = { sku: '', qty: '', price: '' }

/** 🔴 **สวิตช์ปุ่ม "ส่งจริง" — ปิดไว้จนกว่าใบทดสอบใบแรกจะผ่าน**
 *
 *  เหตุผล (ฝั่งท่อทักไว้ 6 ก.ย. 2569 ก่อน push · ถูกต้อง):
 *  สิ่งที่เจ้าของร้านอนุมัติคือ **ใบเดียว ที่ยิงแบบควบคุมได้** ไม่ใช่ "เปิดให้สร้างใบไม่จำกัด"
 *  ถ้าปุ่มส่งจริงขึ้นเว็บพร้อม deploy ⇒ **การใช้งานจริงครั้งแรกอาจเป็นเจ้าของร้านกดกลางวันทำงาน**
 *  ไม่ใช่การทดสอบที่เราคุมได้ · และถ้าชื่อฟิลด์ไม่ตรง เขาจะได้ใบที่ผิดโดยไม่รู้ตัว
 *  (ZORT ไม่เปิด API ให้ลบใบ — ยิงตรวจ 6 ก.ย. 2569 ⇒ ใบผิดค้างอยู่ถาวรจนกว่าจะเข้าไปจัดการเอง)
 *
 *  ⚠️ **เปิดได้ก็ต่อเมื่อ**: ฝั่งท่อยิงใบทดสอบผ่าน **และ** ดึงใบนั้นกลับมาดูแล้วว่าฟิลด์ตรง
 *     (ยิงผ่านอย่างเดียวไม่พอ — resCode ตอบ 200 ไม่ได้แปลว่าข้อมูลเข้าถูกช่อง)
 *  ⚠️ เปิดแล้วต้องแก้บรรทัดนี้บรรทัดเดียว ไม่ต้องแตะอย่างอื่น */
/* ✅ **เปิดแล้ว 6 ก.ย. 2569** — ผ่านเกณฑ์ที่ตั้งไว้ครบทั้งสองข้อ ไม่ใช่แค่ "ยิงผ่าน"
   ยิงจริง QT-202609003 (น็อต ฿10 × 3) แล้ว **ดึงใบกลับมาดู**:
   ราคาต่อหน่วย 10 · ยอดรวมบรรทัด 30 · ยอดหัวใบ 30 ⇒ เงินเข้าถูกช่องครบสามชั้น
   ⚠️ **อนุมัติทีละใบเสมอ ห้ามเปิดตามกันเอง** — คำที่เคยเขียนตรงนี้ว่า
      "ใบสั่งซื้อกับเพิ่มสินค้ายังปิดอยู่" **หมดอายุไปแล้ว** (ท่านประธานสั่งเปิดทั้งสองใบ 18 ก.ย. 2569)
      ⇒ อย่าอ่านคอมเมนต์เป็นสถานะปัจจุบัน · สถานะจริงอ่านจาก `REAL_SEND_ENABLED` ของแต่ละจอ
      (18 ก.ย. 2569 เปิด 4 จอ: ใบเสนอราคา · เพิ่มสินค้า · ใบซื้อ · สร้างรายการขาย) */
/* ⚠️ ค่าอยู่ที่ `lib/real-send.ts` ที่เดียว — **ห้ามเขียนค่าตายตรงนี้**
   เพราะค่านี้คือ *สถานะการอนุมัติของท่านประธาน* ไม่ใช่ค่าคงที่ของโค้ด
   (เขียนซ้ำหลายที่มาแล้ว 12 ไฟล์ ⇒ จอรายการซื้อพูดเท็จอยู่ 5 วัน · ใบ S4 19 ก.ย. 2569) */
const REAL_SEND_ENABLED = ส่งจริงได้('quotations/new')
/** เหตุของช่องที่ปิดในโหมดเหมือน ZORT — ที่เดียว (อ่านจาก body ที่จอนี้ส่ง: customer · phone · note · reference · items) */
const เหตุช่องที่ท่อยังไม่รับ = 'ท่อสร้างใบเสนอราคา (addquotation) ส่งได้แค่ ชื่อลูกค้า · เบอร์ · อ้างอิง · หมายเหตุ · รายการสินค้า — ช่องนี้ยังส่งเข้า ZORT ไม่ได้'

export default function NewQuotationPage() {
  const วันนี้ = useวันนี้ไทย() // ว/ด/ปปปป พ.ศ. หลัง mount
  const [, ดือน, ปี] = วันนี้.split('/')
  const เลขจาง = ปี ? `QT-${Number(ปี) - 543}${ดือน.padStart(2, '0')}xxx` : 'ZORT ออกเลขให้อัตโนมัติ'
  const [customer, setCustomer] = useState('')
  const [phone, setPhone] = useState('')
  const [note, setNote] = useState('')
  const [reference, setReference] = useState('')
  const [lines, setLines] = useState<Line[]>([{ ...BLANK }])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  /* ⚠️ ท่อคืน linesTotal มาในโหมดซ้อม (gucut-web 994f84b) — ต้องรับไว้ในชนิดด้วย
     ไม่งั้นตัวเทียบยอดจะไม่เห็นค่า แล้วขึ้นว่า "ท่อรุ่นก่อน" ทั้งที่ท่อส่งมาให้แล้ว */
  const [res, setRes] = useState<(WriteResp & { linesTotal?: number | null }) | null>(null)
  /** เนื้อหาที่ "ซ้อมผ่านแล้ว" — เก็บเป็นลายเซ็นข้อความ เพื่อรู้ว่าหลังซ้อมมีการแก้อะไรอีกไหม */
  const [okDry, setOkDry] = useState('')
  /** 🔴 เลขอ้างอิงของใบนี้ — **สร้างครั้งเดียวตอนเปิดหน้า ห้ามสร้างใหม่ตอนกด** */
  /* 🔴 **สร้างเลขอ้างอิงฝั่งเบราว์เซอร์เท่านั้น** (แก้ 14 ก.ย. 2569 · เจอตอนกวาดทุกหน้าด้วยเบราว์เซอร์จริง)
     `useState(() => …Math.random()…)` ทำงาน **ทั้งตอน SSR และตอน hydrate** ⇒ ได้คนละค่า
     React จึงฟ้อง "Text content did not match" แล้ว **ทิ้ง HTML ฝั่งเซิร์ฟเวอร์ทั้งหน้า**
     ⇒ ไม่ได้ทำให้เลขซ้ำ (ค่าฝั่งเบราว์เซอร์ชนะเสมอ กลไกกันส่งซ้ำจึงยังดี)
        แต่เป็น error จริงในคอนโซล ซึ่งกลบ error อื่นที่ควรเห็น และทำให้ทั้งหน้าเรนเดอร์ใหม่
     ⚠️ **ห้ามเปลี่ยนกลไกกันส่งซ้ำ** — ยังต้องสร้างครั้งเดียวต่อการเปิดหน้าหนึ่งครั้ง
        (deps ว่าง) ไม่ใช่สร้างใหม่ทุกครั้งที่กด ไม่งั้นกดสองครั้ง = ได้เอกสารสองใบใน ZORT ที่ลบไม่ได้ */
  const [ref, setRef] = useState('')
  useEffect(() => {
    setRef(เลขอ้างอิงเอกสาร('QT'))
  }, [])

  const clean = useMemo(() => lines
    .map((l) => ({ sku: l.sku.trim(), qty: Number(l.qty), price: l.price.trim() === '' ? null : Number(l.price) }))
    .filter((l) => l.sku && Number.isFinite(l.qty) && l.qty > 0), [lines])
  /** ใบเปล่าจริง (ไม่มีช่องสินค้าที่พิมพ์ค้างแม้แต่ตัวเดียว) — ใช้ตัดสินโชว์ 0.00 แบบ ZORT · วงจรตรวจ 19b67cc: clean ตัดบรรทัดกรอกค้างทิ้ง จึงใช้แทนไม่ได้ */
  const ใบเปล่า = lines.every((l) => Object.values(l).every((v) => typeof v !== 'string' || !v.trim()))
  /** บรรทัดที่พิมพ์อะไรไว้แต่ไม่ผ่าน clean (ไม่มีรหัส/จำนวน ≤ 0) — มี = ยอดสุทธิยังไม่ครบ ⇒ — (วงจรตรวจ 6a6586e · เกณฑ์เดียวกับ incomplete ของจอขาย) */
  const บรรทัดค้าง = lines.filter((l) => Object.values(l).some((v) => typeof v === 'string' && v.trim())).length - clean.length

  /** ลายเซ็นของเนื้อหา — ใช้ตัดสินว่า "ซ้อมผ่านแล้ว" ยังใช้กับของที่เห็นตรงหน้าอยู่ไหม */
  const sig = useMemo(
    () => JSON.stringify({ customer: customer.trim(), phone: phone.trim(), note: note.trim(), reference: reference.trim(), clean }),
    [customer, phone, note, reference, clean],
  )
  const dryOk = okDry !== '' && okDry === sig

  const total = clean.reduce((s, l) => s + (l.price ?? 0) * l.qty, 0)
  const priced = clean.filter((l) => l.price !== null).length

  /** คืน true = ทดลองผ่าน / ส่งจริงสำเร็จ (ok && !dryRun) — ตรรกะ/ด่านเดิมไม่เปลี่ยน แค่บอกผลให้ ZortSaveBar */
  /* 31 ธ.ค. c14 แถว97 (ส้ม e33316f5): ตัวเลือกคลัง/สาขา = ชื่อคลังจริงจาก list=warehouses (GET เดิม) · อ่านไม่ได้ ⇒ มีแค่ 'ไม่ระบุ' แบบค่าตั้งต้น ZORT */
  const [ชื่อคลังทั้งหมด, setชื่อคลังทั้งหมด] = useState<string[]>([])
  useEffect(() => {
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null)
      .then((j) => setชื่อคลังทั้งหมด(Object.values(ชื่อคลังจากคำตอบ(j).names)))
  }, [])
  const send = useCallback(async (confirm: boolean): Promise<boolean> => {
    setErr(''); setRes(null)
    if (!customer.trim()) { setErr('ต้องมีชื่อลูกค้า'); return false }
    /* ช่องที่ ZORT เปิดแต่ท่อยังไม่รับ (ช่องเปิดZ) — แก้ไว้ ⇒ เตือนก่อนส่งจริง ไม่ทิ้งค่าเงียบ ๆ */
    if (confirm && !ยืนยันช่องที่ไม่ส่ง()) return false
    if (!clean.length) { setErr('ต้องมีรายการสินค้าอย่างน้อย 1 บรรทัด (จำนวนต้องมากกว่า 0)'); return false }
    /* ⚠️ รหัสซ้ำในใบเดียว — เราไม่รู้ว่า ZORT รวมให้หรือทิ้งบรรทัดหลัง ⇒ กันไว้ก่อน ให้คนรวมเอง
       (บทเรียนจากจอรับสินค้า: ตาข่ายกันซ้ำที่ปลายทางกลืนบรรทัดที่สองแบบเงียบ ๆ) */
    const dup = clean.map((l) => l.sku).filter((v, i, a) => a.indexOf(v) !== i)
    if (dup.length) { setErr(`รหัสสินค้าซ้ำกันในใบเดียว: ${Array.from(new Set(dup)).join(', ')} — รวมเป็นบรรทัดเดียวก่อน`); return false }
    setBusy(true)
    try {
      const r: WriteResp = await fetch('/api/web/core?addquotation=1', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ref,
          customer: customer.trim(),
          phone: phone.trim() || undefined,
          note: note.trim() || undefined,
          reference: reference.trim() || undefined,
          items: clean.map((l) => ({ sku: l.sku, qty: l.qty, ...(l.price === null ? {} : { price: l.price }) })),
          ...(confirm ? { confirm: true } : {}),
        }),
      }).then((x) => x.json())
      setRes(r)
      // ซ้อมผ่าน = จำลายเซ็นของเนื้อหาไว้ · แก้อะไรหลังจากนี้ ปุ่มส่งจริงจะปิดเอง
      if (!confirm && r?.dryRun && r?.ok !== false) setOkDry(sig)
      if (confirm && r?.ok) setOkDry('')
      return confirm ? !!(r?.ok && !r?.dryRun) : !!(r?.dryRun && r?.ok !== false)
    } catch (e) {
      setErr(String(e instanceof Error ? e.message : e))
      return false
    } finally { setBusy(false) }
  }, [customer, phone, note, reference, clean, ref, sig])

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'max-w-[1240px] lg:!pr-[39px] md:!pb-[26px] relative' : 'max-w-[900px]'}`}>{/* ภาพ ZORT 19 ธ.ค. 14:0x (อ่านอย่างเดียว): การ์ด/ปุ่มจบขวา x1395 (ของเรา 1410) ⇒ โหมด ZORT เว้นขวา 39 แบบหน้า /Contact/list */}
      {/* 19 ธ.ค. ส้ม-ZORT/OpenBot · ภาพ qa: ZORT มีปุ่มกลม นำเข้าไฟล์ มุมขวาบน (125×42 ขอบ #adb5bd พื้นเทา) — ของเรายังนำเข้าใบเสนอราคาจากไฟล์ไม่ได้ ⇒ วาดไว้แต่กดไม่ได้ บอกเหตุใน title */}
      {เหมือนZORT && <span aria-disabled="true" title="ยังทำไม่ได้ — นำเข้าใบเสนอราคาจากไฟล์ยังไม่รองรับ (สร้างทีละใบในจอนี้)" className="hidden md:flex absolute right-6 lg:right-[39px] top-[24px] w-[125px] h-[42px] items-center justify-center rounded-full border border-[#adb5bd] bg-[#f1f3f5] font-['Kanit',sans-serif] text-[16px] text-[#868e96] cursor-not-allowed select-none">นำเข้าไฟล์</span>}
      {/* โหมด ZORT (ภาพ /Quotation/Add 5 ธ.ค.): ลิงก์ย้อนกลับเหนือหัวจอ · หัวจอไม่มีบรรทัดสรุป */}
      {เหมือนZORT && <Link href="/core/quotations" className="text-[14px] text-[#337ab7] hover:underline">‹ ใบเสนอราคา</Link>}
      <PageHead
        title="สร้างใบเสนอราคา"
        summary={เหมือนZORT ? undefined :
          <>
            สร้างใบใน ZORT โดยตรง
            {' | '}
            <span className="text-gray-400">เลขอ้างอิงใบนี้: <b>{ref}</b> (กันการส่งซ้ำ)</span>
          </>
        }
        actions={เหมือนZORT ? undefined : <Link href="/core/quotations" className="text-[12.5px] text-[#337ab7] hover:underline">← กลับรายการใบเสนอราคา</Link>}
      />

      {/* 🔴 คำเตือนอยู่เหนือฟอร์ม ไม่ใช่ใต้ปุ่ม — คนอ่านก่อนกรอก ไม่ใช่หลังกด
             📐 โหมด ZORT: ย่อเป็นบรรทัดสรุปที่เห็นเสมอ (เรื่องหลักครบ) กดอ่านเต็ม — หัวจอ ZORT ไม่มีกล่องใต้ชื่อ */}
      {/* โซนบรรทัดเตือน (คลาส CEO 1206-080900 · 6 ธ.ค.) — กล่อง = บรรทัดพับ */}
      <div data-zone={เหมือนZORT ? 'บรรทัดเตือนส่งแล้วแก้/ลบไม่ได้ (CEO 1206-080900 · 6 ธ.ค.)' : undefined} className={เหมือนZORT ? 'w-fit -mt-[3px]' /* 19 ธ.ค.: ขึ้นไปอยู่ในช่องว่างใต้หัวจอ ⇒ การ์ดข้อมูลอยู่ y เดียวกับ ZORT */ : ''}>
      <ZortLookFold tone="amber" สรุป={<>⚠️ ส่งแล้ว <b>แก้/ยกเลิก/ลบใบผ่านระบบไม่ได้</b> · ต้องทดลองส่งผ่านก่อน · หลังส่งใบแรกดูยอดใน ZORT · เลขอ้างอิง {ref}</>}>
      <div className="text-[12.5px] text-red-900 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-4 leading-relaxed">
        🔴 <b>ZORT ไม่เปิดช่องทางให้ลบใบเสนอราคา</b> (ยิงตรวจ 6 ก.ย. 2569) —
        ส่งพลาดแล้วต้องเข้าไปจัดการในหน้าจอ ZORT เอง
        <br />
        จอนี้จึงบังคับให้ <b>ทดลองส่งผ่านก่อน</b> แล้วปุ่มส่งจริงถึงจะกดได้ ·
        แก้อะไรหลังทดลองส่ง <b>ต้องทดลองใหม่</b>
        <br />
        ⚠️ <b>&ldquo;ยิงผ่าน&rdquo; ไม่พอ</b> — ฝั่งท่อยิงจริงแล้ว (6 ก.ย. 2569) พบว่า ZORT
        <b>ไม่คำนวณยอดเงินให้เลยสักชั้น</b> ⇒ ใบที่ออกมาเป็น <b>฿0</b> ทั้งที่ส่งราคาไป
        และมันได้เลขที่ใบจริงตามปกติ <b>ไม่มีอะไรฟ้องสักคำ</b> (แก้ที่ท่อแล้ว)
        ⇒ หลังส่งจริงใบแรก <b>ต้องดึงใบกลับมาดูว่ายอดเข้าถูกช่อง</b> ก่อนใช้กับงานจริง
        🚫 <b>แก้ใบหรือยกเลิกใบที่ส่งไปแล้ว ทำไม่ได้</b> — ยิงจริงแล้ว ZORT ตอบ
        {' '}<code>Invalid ID</code> ทุกแบบ (6 ก.ย. 2569) ทั้งที่เลขเดียวกันนั้นอ่านได้ปกติ
        {' '}⇒ <b>ไม่ใช่ &ldquo;ยังไม่ได้ทดสอบ&rdquo; แต่คือทดสอบแล้วไม่ผ่าน</b>
        {' '}⇒ <b>ทำใบให้ถูกตั้งแต่แรก</b> ส่งผิดแล้วต้องเข้าไปยกเลิกในหน้าจอ ZORT เอง
      </div>
      </ZortLookFold>
      </div>

      {เหมือนZORT ? (
        /* 📐 โหมดเหมือน ZORT: ผังฟอร์ม /Quotation/Add (ภาพ ZORT ถ่ายใหม่ 5 ธ.ค. 2569 zort-ui/20261205/qa.png · ผังเดียวกับ /Sell/Add)
             การ์ดเดียวสองคอลัมน์ — ซ้าย ข้อมูล: รายการ · วันที่ · อ้างอิง · ช่องทางการขาย · ประเภทภาษี · คลัง/สาขา
             ขวา ลูกค้า: ประเภทผู้เสียภาษี · ชื่อลูกค้า(+ปุ่มค้น) · รหัสลูกค้า · เบอร์ · อีเมล · ที่อยู่
           ช่องที่ท่อสร้างใบ (addquotation) ยังส่งไม่ได้ = ปิดพร้อมเหตุ · ช่องที่ใช้ได้ (ชื่อ · เบอร์ · อ้างอิง · หมายเหตุ) state เดิม body เดิม */
        <div className={`${การ์ด} !mt-0 mb-[29px] grid lg:grid-cols-2 xl:grid-cols-[553px_1fr] gap-x-6 xl:!pl-[50px] xl:!pt-[10px] xl:!pb-[20px]`}>{/* 19 ธ.ค. ภาพ qa: บรรทัดเตือนขึ้นไปใต้หัวจอ ⇒ ปรับระยะการ์ดให้ขอบล่าง y640 การ์ดสินค้า y670 ตาม ZORT */}{/* DOM ZORT 5 ธ.ค.: ช่องแรก y233 · ตารางสินค้า y789 */}
          <div>
            <div className="-mt-[4px] pb-[4px]"><หัวมีไอคอน วงฟอร์ม รูป="📄">ข้อมูล</หัวมีไอคอน></div>
            <แถวZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="รายการ" required>{/* 29 ธ.ค. ส้ม-ZORT วัด3 แถว97: ภาพ ZORT ช่องนี้เป็น "ค่าในช่อง" สีเข้ม (ตัวปิดออกจุดเข้ม 12 จุด) ไม่ใช่ placeholder จาง ⇒ ค่าในช่องสีเข้มแบบเดียวกับ c9 แถว26 /purchases/new · ยังคงรูป QT-ปีเดือน+xxx ไม่เดาเลขจริง · ZORT ออกเลขจริงให้ตอนบันทึก บอกใน title */}
              <input disabled readOnly value={เลขจาง} title={`รายการ: ZORT ออกเลขเอกสารให้เองตอนบันทึก — ${เลขจาง} คือรูปเลข ไม่ใช่เลขจริง`} aria-label="รายการ (ZORT ออกเลขให้อัตโนมัติ)" className="border border-[#adb5bd] rounded-[4px] bg-white cursor-not-allowed w-full h-[40px] px-3 text-[14px] text-[#3e3e3e]" />
            </แถวZ>{/* ใบสั่ง 1219-1940 ของคุณ1: ค่าตั้งต้นแบบ ZORT เป็นข้อความจางเท่านั้น · รูปแบบ QT-ปีเดือน + xxx (ไม่เดาเลขลำดับจริง ZORT ออกให้ตอนบันทึก) */}
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={21} ช่องกว้าง={315} label="วันที่" ชนิด="วันที่" วันนี้ required />
            <แถวZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="อ้างอิง"><input value={reference} onChange={(e) => setReference(e.target.value)} className={`${FORM_INPUT} !h-[40px]`} title="เช่น เลขใบเสนอราคาเดิม" />{/* ภาพ ZORT: ช่องอ้างอิงว่าง ไม่มีข้อความจาง — คำแนะนำย้ายไป title */}</แถวZ>
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={26} ช่องกว้าง={315} label="ช่องทางการขาย" ชนิด="เลือก" />
            <ช่องเปิดZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="ประเภทภาษี" ชนิด={{ select: ['ไม่มีภาษี', 'แยกภาษีมูลค่าเพิ่ม 7%', 'รวมภาษีมูลค่าเพิ่ม 7%'], ค่าตั้งต้น: 'รวมภาษีมูลค่าเพิ่ม 7%' }} />{/* ค่าตั้งต้นที่จอ ZORT โชว์ (ภาพ qa_z) · จาง ไม่ใช่ค่าที่ส่ง */}
            <ช่องเปิดZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={0} ช่องกว้าง={315} label="คลัง/สาขา" ชนิด={{ select: ['ไม่ระบุ', ...ชื่อคลังทั้งหมด], ค่าตั้งต้น: 'ไม่ระบุ' }} />
          </div>
          <div>
            <div className="-mt-[4px] pb-[4px]"><หัวมีไอคอน วงฟอร์ม รูป="👤">ลูกค้า</หัวมีไอคอน></div>
            <ช่องเปิดZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={19} ช่องกว้าง={315} label="ประเภทผู้เสียภาษี" ชนิด={{ วิทยุ: ['ไม่ระบุ', 'บุคคลธรรมดา', 'นิติบุคคล'] }} />
            <แถวZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="ชื่อลูกค้า">{/* ภาพ ZORT: ป้ายชื่อลูกค้าไม่มีดอกจัน (ยังบังคับตอนกดบันทึกเหมือนเดิม) · ZORT: ช่องค้น 274 + ปุ่มค้นผู้ติดต่อ 41 — ของเราพิมพ์ชื่อตรง ๆ ⇒ ปุ่มปิด */}
              <span className="flex items-start">{/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z97: ปุ่มแยกกล่อง ⇒ แบบ ZORT ช่อง 249 แล้วกล่องปุ่มติด กว้าง 66 สูง 32 ลง 4 ไอคอนชิดล่าง · กดแล้วแจ้ง ไม่ยิงคำขอ */}<input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="พิมพ์ ชื่อ,รหัส" className={`${FORM_INPUT} !h-[40px] !w-[249px]`} />
                <button type="button" onClick={() => window.alert('ค้นจากรายชื่อผู้ติดต่อยังไม่มีในจอนี้ — พิมพ์ชื่อลูกค้าในช่องได้เลย')} title="ค้นจากรายชื่อผู้ติดต่อ — ยังไม่มีในจอนี้ พิมพ์ชื่อลูกค้าในช่องได้เลย" aria-label="ค้นจากรายชื่อผู้ติดต่อ"
                  className="w-[66px] h-[32px] mt-[4px] shrink-0 inline-flex justify-center pt-[17px] border border-[#cccccc] bg-white overflow-visible"><ไอคอนสมุดติดต่อ /></button></span></แถวZ>
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="รหัสลูกค้า" />
            <แถวZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="เบอร์โทรศัพท์ลูกค้า"><input value={phone} onChange={(e) => setPhone(e.target.value)} className={`${FORM_INPUT} !h-[40px]`} /></แถวZ>
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="อีเมลลูกค้า" />
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ป้ายลง={0} ห่างล่าง={0} ช่องกว้าง={315} label="ที่อยู่ลูกค้า" ชนิด="ข้อความยาว" />
          </div>
          <p className="zort-note lg:col-span-2 mt-3 text-[11.5px] text-gray-500">ช่องที่กดไม่ได้ = ยังส่งไม่ได้ · {เหตุช่องที่ท่อยังไม่รับ}</p>
        </div>
      ) : (
      <div className="bg-white border border-gray-200 rounded-md p-4 mb-3 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className={FORM_LABEL}>ชื่อลูกค้า <span className="text-red-600">*</span></span>
            <input value={customer} onChange={(e) => setCustomer(e.target.value)}
              className={`${FORM_INPUT} mt-1`} placeholder="ชื่อ-นามสกุล หรือชื่อบริษัท" />
          </label>
          <label className="block">
            <span className={FORM_LABEL}>เบอร์โทร</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)}
              className={`${FORM_INPUT} mt-1`} placeholder="ไม่ใส่ก็ได้" />
          </label>
          <label className="block">
            <span className={FORM_LABEL}>เลขอ้างอิงของร้าน</span>
            <input value={reference} onChange={(e) => setReference(e.target.value)}
              className={`${FORM_INPUT} mt-1`} placeholder="เช่น เลขใบเสนอราคาเดิม" />
          </label>
          <label className="block">
            <span className={FORM_LABEL}>หมายเหตุในใบ</span>
            <input value={note} onChange={(e) => setNote(e.target.value)}
              className={`${FORM_INPUT} mt-1`} placeholder="ไม่ใส่ก็ได้" />
          </label>
        </div>
      </div>
      )}

      {เหมือนZORT ? (
      /* 📐 การ์ดสินค้าแบบ ZORT /Quotation/Add (ผังเดียวกับ /Sell/Add): ตาราง 9 คอลัมน์ + ใต้ตาราง ซ้าย ช่องทางจัดส่ง/หมายเหตุ · ขวา ส่วนลด/ค่าส่ง/ภาษี/ยอด
            ท่อ addquotation รับแค่ รหัส · จำนวน · ราคา ต่อบรรทัด ⇒ ชื่อสินค้า/ส่วนลดต่อหน่วย/เลือก ปิด · ยอดก่อนภาษี/ภาษี '—' (ไม่รู้ประเภทภาษี)
            รวมสุทธิ = ผลรวมเฉพาะเมื่อทุกบรรทัดมีราคา ไม่ครบ '—' (ZORT ไม่คิดราคาให้ — คำเตือนเดิมด้านล่าง) */
      <div className={`${การ์ด} !mt-0 !px-[20px] !pb-[14px]`}>
        <div className="flex items-center justify-between mb-[2px]"><หัวมีไอคอน วงฟอร์ม รูป="📦">สินค้า</หัวมีไอคอน>
          <button type="button" disabled title="เลือกสินค้าจากรายการ — ยังไม่มีในจอนี้ พิมพ์รหัสในตารางได้เลย"
            className="h-[34px] px-3 mb-4 border border-[#ced4da] rounded-[4px] bg-white text-[14px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</button></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] table-fixed text-[14px] text-[#3e3e3e]">
            <colgroup>{[24, 77, 174, 248, 129, 127, 138, 164, 44].map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
            <thead className="bg-[#e8ecef] text-[15px] [&_th:not(:first-child)]:!font-medium">{/* ภาพ ZORT 8 ธ.ค. 00:30: หัวตาราง 15 น้ำหนักกลาง */}
              <tr className="h-[36px] text-left">
                {/* ภาพ ZORT 23:08: หัวตัวหนา · ดอกจันเฉพาะช่องที่จอนี้บังคับจริง (จำนวน · ชื่อ/ราคาไม่บังคับ ⇒ ไม่ติด แม้ ZORT ติด — กติกาผู้ตรวจ 18:37) · จำนวน/มูลค่า/ส่วนลด ชิดขวา */}
                <th className="pl-[11px] pr-0 text-[12px] font-normal text-[#868e96]">#</th><th /><th className="px-1 font-semibold">รหัส</th><th className="px-1 font-semibold">ชื่อสินค้า<span className="text-[#f87171] text-[13px] ml-[4px]" title="ZORT ติดดอกจันที่หัวคอลัมน์นี้">*</span></th>
                <th className="px-1 font-semibold text-right">จำนวน<span className="text-[#f87171] text-[13px] ml-[4px]" title="ZORT ติดดอกจันที่หัวคอลัมน์นี้">*</span></th><th className="px-1 font-semibold text-right">มูลค่าต่อหน่วย<span className="text-[#f87171] text-[13px] ml-[4px]" title="ZORT ติดดอกจันที่หัวคอลัมน์นี้">*</span></th>
                <th className="px-1 font-semibold text-right">ส่วนลดต่อหน่วย</th><th className="px-1 text-right font-semibold">รวม</th><th />
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const q = Number(l.qty), pr = Number(l.price)
                const รวมบรรทัด = l.qty.trim() && l.price.trim() && Number.isFinite(q) && Number.isFinite(pr) ? q * pr : null
                return (
                  <tr key={i} className="align-top [&>td]:pt-[9px] [&>td]:pb-[8px]">{/* ภาพ ZORT z2812c/z97: ช่อง y789–828 + ปุ่มขึ้นลงใต้ช่องจำนวน y827–866 ⇒ ช่องทั้งแถวชิดบน */}
                    <td className="!align-middle pl-[14px] pr-0 text-left text-[12px] text-[#868e96]">{i + 1}</td>{/* ภาพ ZORT 19 ธ.ค.: # และเลขบรรทัดสีเทา x262/265 · ปุ่มเลือก x291 กว้าง 43 · ✕ x1346 */}
                    <td className="!align-middle pl-[16px] pr-0"><button type="button" disabled title="เลือกสินค้าจากรายการ — ยังไม่มีในจอนี้" className="relative -top-[3px] h-[28px] w-[43px] px-0 border border-[#adb5bd] rounded-[4px] bg-white text-[12px] cursor-not-allowed">เลือก</button></td>
                    <td className="px-1"><input value={l.sku} onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, sku: e.target.value } : x))} className={`${FORM_INPUT} !h-[40px]`} aria-label="รหัสสินค้า" /></td>
                    <td className="px-1"><input disabled title={`ชื่อสินค้า — ${เหตุช่องที่ท่อยังไม่รับ} (ZORT ใช้ชื่อตามรหัส)`} aria-label="ชื่อสินค้า (ยังส่งไม่ได้)" className="w-full h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 cursor-not-allowed" /></td>
                    <td className="px-1"><input value={l.qty} inputMode="numeric" onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, qty: e.target.value } : x))} className={`${FORM_INPUT} !h-[40px] text-right`} placeholder="0.00" aria-label="จำนวน" />
                      <span className="flex gap-[4px]">{/* ZORT: ปุ่มเพิ่ม/ลดจำนวนทีละ 1 อยู่ใต้ช่อง 35×39 · 34×39 ขอบ #ccc · 1 ม.ค. c14: ลูกศรสามเหลี่ยมทึบ 9×5 แบบ ZORT (เดิม ▲ 8px เล็ก) */}
                        {([['▲', 1, 'w-[35px]', 'เพิ่มจำนวน 1'], ['▼', -1, 'w-[34px]', 'ลดจำนวน 1']] as const).map(([ป้าย, ทีละ, กว้าง, ชื่อ]) => (
                          <button key={ป้าย} type="button" aria-label={ชื่อ} title={ชื่อ}
                            onClick={() => setLines((v) => v.map((x, j) => { if (j !== i) return x; const n = Number(x.qty); const ใหม่ = Math.max(0, (x.qty.trim() && Number.isFinite(n) ? n : 0) + ทีละ); return { ...x, qty: String(ใหม่) } }))}
                            className={`${กว้าง} h-[39px] border border-[#cccccc] rounded-[4px] bg-white grid place-items-center text-[8px] leading-none text-[#333]`}><ลูกศรจำนวน ขึ้น={ทีละ > 0} /></button>
                        ))}
                      </span></td>
                    <td className="px-1"><input value={l.price} inputMode="decimal" onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, price: e.target.value } : x))} className={`${FORM_INPUT} !h-[40px] text-right`} placeholder="0.00" aria-label="มูลค่าต่อหน่วย" /></td>
                    <td className="px-1"><input disabled title={`ส่วนลดต่อหน่วย — ${เหตุช่องที่ท่อยังไม่รับ}`} aria-label="ส่วนลดต่อหน่วย (ยังส่งไม่ได้)" placeholder="จำนวนเงิน หรือ %" className="w-full h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 cursor-not-allowed" /></td>
                    <td className="!align-middle px-1 text-right tabular-nums">{รวมบรรทัด === null ? (Object.values(l).every((v) => typeof v !== 'string' || !v.trim()) ? <span title="บรรทัดว่าง = 0 แบบ ZORT">0.00</span> : <span title="ใส่ทั้งจำนวนและมูลค่าต่อหน่วยก่อน">—</span>) : fmtMoney(รวมบรรทัด)}</td>
                    <td className="pl-[9px] pr-0 !pt-[22px] text-left">{/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z97: ✕ ZORT อยู่ระดับกลางช่อง y802–810 สีฟ้าเข้ม (เดิมกลางทั้งแถวรวมปุ่มขึ้นลง ต่ำไป 22) */}<button type="button" onClick={() => setLines((v) => v.length <= 1 ? [{ ...BLANK }] : v.filter((_, j) => j !== i))}
                      className="block leading-none" aria-label="ลบบรรทัด" title={lines.length <= 1 ? 'ล้างบรรทัดนี้ (ต้องมีอย่างน้อย 1 บรรทัด)' : 'ลบบรรทัด'}><กากบาทลบ /></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setLines((v) => [...v, { ...BLANK }])} className="mt-[14px] ml-1 text-[15px] text-[#868e96]">＋ เพิ่มสินค้า</button>{/* ภาพ ZORT 8 ธ.ค.: ปุ่มต่ำลงและตัวใหญ่ขึ้นตาม ZORT (ค่าอยู่ในคลาส) */}
        <div className="grid xl:grid-cols-[570px_1fr] gap-x-6 mt-[27px] border-t border-[#e9ecef] pt-[20px] text-[16px] text-[#3e3e3e]">{/* ภาพ ZORT 9 ธ.ค. 09:07: เส้นคั่น · ป้าย 16px ตัวหนา x30 (ไม่เยื้องซ้าย) */}
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-[129px_minmax(0,403px)] gap-x-[15px] items-start mb-[26px]">
              <span className="pt-1 font-semibold">ช่องทางจัดส่ง</span>
              <span aria-disabled="true" className="flex items-center justify-between h-[34px] mt-[5px] px-3 border border-[#ced4da] rounded-[4px] bg-white cursor-not-allowed" title={`ช่องทางจัดส่ง — ${เหตุช่องที่ท่อยังไม่รับ}`}>ไม่ระบุ<span aria-hidden className="w-0 h-0 border-x-[4px] border-x-transparent border-t-[5px] border-t-[#343a40]" /></span>
            </div>
            <label className="grid grid-cols-1 sm:grid-cols-[129px_minmax(0,403px)] gap-x-[15px] items-start">
              <span className="pt-0 font-semibold">หมายเหตุ</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} className={`${FORM_INPUT} !h-[130px] resize-y`} />
            </label>
          </div>
          <div className="xl:pl-[49px] xl:pr-[13px]" title={เหตุช่องที่ท่อยังไม่รับ}>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_246px] gap-x-[30px] items-start mt-[6px] mb-[20px]">
              <span className="sm:text-right font-semibold leading-[22px]">ส่วนลด</span>
              <input disabled aria-label="ส่วนลด (ยังส่งไม่ได้)" placeholder="จำนวนเงิน หรือ %" className="h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 text-right cursor-not-allowed" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_246px] gap-x-[30px] items-start">
              <span className="sm:text-right pt-0.5 relative -top-[3px]"><b>ค่าส่ง</b> <span className="text-[14px] text-[#868e96]">(ที่เรียกเก็บจากลูกค้า)</span>
                <label title={`ภาษีมูลค่าเพิ่มของค่าส่ง — ติ๊กได้แบบ ZORT แต่${เหตุช่องที่ท่อยังไม่รับ} (กดบันทึกจะเตือน)`} className="flex items-center justify-end gap-1 mt-1 text-[14px] cursor-pointer"><input type="checkbox" data-ยังไม่ส่ง="ภาษีมูลค่าเพิ่มของค่าส่ง" className="w-[13px] h-[13px]" />ภาษีมูลค่าเพิ่ม</label></span>
              <input disabled aria-label="ค่าส่ง (ยังส่งไม่ได้)" placeholder="0.00" className="h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 text-right cursor-not-allowed" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_246px] gap-x-[30px] mt-[17px] leading-[34px] text-[16px]" title="ประเภทภาษีของใบยังส่งเข้า ZORT ไม่ได้ ⇒ จอไม่รู้ยอดก่อนภาษี/ภาษี — ดูเลขจริงที่ ZORT หลังบันทึก">
              {/* ไม่มีบรรทัดสินค้า = ยอดศูนย์แน่นอนทุกประเภทภาษี ⇒ 0.00 แบบ ZORT · มีบรรทัดแล้วประเภทภาษีส่งไม่ได้ ⇒ — */}
              <span className="sm:text-right">มูลค่ารวมก่อนภาษี</span><span className="text-right pr-0">{ใบเปล่า ? '0.00' : '—'}</span>
              <span className="sm:text-right">ภาษีมูลค่าเพิ่ม (7%)</span><span className="text-right pr-0">{ใบเปล่า ? '0.00' : '—'}</span>
            </div>
            <div className="flex justify-between items-center bg-[#e8ecef] h-[52px] px-4 mt-[14px] mb-[3px] sm:-ml-[61px] sm:-mr-[16px] text-[16px] font-medium" title="ยอดที่จอคิดเอง = ผลรวม จำนวน × มูลค่าต่อหน่วย · ใบจริงเชื่อเลขของ ZORT">
              <span className="ml-auto mr-[40px] sm:mr-[160px] font-semibold text-[18px]">มูลค่ารวมสุทธิ</span>{/* ภาพ ZORT 8 ธ.ค. 00:30: ป้ายห่างค่า ~165 ตัวหนา */}
              <span className="tabular-nums text-[21px] font-semibold w-[120px] text-right">{ใบเปล่า ? '0.00' : clean.length && priced === clean.length && บรรทัดค้าง === 0 ? fmtMoney(total) : '—'}</span>
            </div>
          </div>
        </div>
      </div>
      ) : (
      <TableWrap>
        <table className="w-full min-w-[560px]">
          <thead className="bg-white border-b border-gray-200">
            <tr>
              <th className={TH}>รหัสสินค้า (SKU)</th>
              <th className={THR} style={{ width: 120 }}>จำนวน</th>
              <th className={THR} style={{ width: 160 }}>ราคา/หน่วย</th>
              <th className={TH} style={{ width: 56 }}></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i} className="border-b border-[#e8ecf8] last:border-0">
                <td className={TD}>
                  <input value={l.sku} onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, sku: e.target.value } : x))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-[12.5px]" placeholder="รหัสสินค้า" />
                </td>
                <td className={TDR}>
                  <input value={l.qty} inputMode="numeric"
                    onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, qty: e.target.value } : x))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-[12.5px] text-right" placeholder="0" />
                </td>
                <td className={TDR}>
                  <input value={l.price} inputMode="decimal"
                    onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, price: e.target.value } : x))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-[12.5px] text-right" placeholder="ไม่ใส่ = ให้ ZORT คิดเอง" />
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
      )}

      <div className={`flex flex-wrap items-center justify-between gap-3 mt-3 ${เหมือนZORT ? 'hidden' : ''}`}>{/* โหมด ZORT: เพิ่มสินค้า+ยอดรวมอยู่ในการ์ดสินค้าแล้ว */}
        <BtnGhost onClick={() => setLines((v) => [...v, { ...BLANK }])}>+ เพิ่มบรรทัด</BtnGhost>
        {/* ⚠️ ยอดรวมต้องประกาศขอบเขตตัวเอง — บรรทัดที่ไม่ใส่ราคาไม่ได้ถูกนับ
            ถ้าเขียนแค่ "รวม ฿X" คนจะนึกว่านั่นคือยอดทั้งใบ */}
        <span className={FORM_LABEL}>
          {clean.length === 0
            ? <span className="text-gray-400">ยังไม่มีบรรทัดที่ใช้ได้</span>
            : priced === clean.length
              ? <>รวม <b>{fmtMoney(total)}</b> ({clean.length} บรรทัด)</>
              : <>รวมเฉพาะ <b>{priced}</b> บรรทัดที่ใส่ราคา = <b>{fmtMoney(total)}</b></>}
        </span>
      </div>

      {/* 🔴 **ข้อความเดิมตรงนี้เขียนว่า "ปล่อยให้ ZORT คิดราคาเอง" ซึ่งไม่จริง** (แก้ 14 ก.ย. 2569)
          กฎที่พิสูจน์แล้ว [[zort-sends-all-money-fields]]: **ZORT ไม่คิดเงินให้เลยสักชั้น**
          ต้องส่งเองครบสามชั้น pricepernumber → totalprice → amount · ขาดชั้นไหนใบเป็น 0 บาทเงียบ ๆ
          ยิงโหมดซ้อมดูของจริง 14 ก.ย.:
            บรรทัดที่ใส่ราคา  → {'{'}pricepernumber:100, totalprice:100{'}'}
            บรรทัดที่ไม่ใส่ → {'{'}sku, number{'}'} เท่านั้น **ไม่มีช่องราคาเลย**
            และทั้งใบ **ไม่มี amount หัวใบ** (ท่อจงใจไม่ส่ง ดีกว่าส่งศูนย์)
          ⇒ ใบที่ออกมาจะมีบรรทัดราคา 0 และยอดหัวใบหาย — ส่งให้ลูกค้าไม่ได้
          🔴 หน้านี้ **เขียนเข้า ZORT จริง** และ ZORT **ลบใบผ่าน API ไม่ได้** ⇒ ต้องเตือนก่อนกด ไม่ใช่หลังกด */}
      {clean.length > 0 && priced < clean.length && (
        <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mt-3 leading-relaxed">
          ⚠️ <b>มี {clean.length - priced} บรรทัดที่ยังไม่ใส่ราคา</b> — <b>ZORT ไม่คิดราคาให้เอง</b>
          {' '}ถ้าส่งตอนนี้ บรรทัดพวกนั้นจะกลายเป็น <b>0 บาท</b> และใบนี้จะ<b>ไม่มียอดรวมหัวใบ</b>
          {' '}· ใบที่ส่งผิดแล้ว <b>ลบผ่าน API ไม่ได้</b> ต้องเข้าไปจัดการใน ZORT เอง
        </div>
      )}

      {err && (
        <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mt-3">{err}</div>
      )}

      {/* 🔴 เทียบยอดที่ท่อคิดกับยอดที่จอคิด — ZORT ไม่คิดเงินให้สักชั้น
          จอนี้ปล่อยให้บรรทัดไม่มีราคาได้ ⇒ linesTotal:null เป็นเรื่องปกติ **ไม่ใช่ความผิด**
          จึงไม่ส่ง requiresPrice (ต่างจากจอขาย/จอคืนของที่บังคับราคาทุกบรรทัด) */}
      <LinesTotalCheck res={res} ourTotal={total} />

      <WriteResult r={res} />

      {/* 🔴 ปุ่มส่งจริงปิดอยู่จนกว่าจะซ้อม "เนื้อหาชุดเดียวกัน" ผ่าน — ไม่ใช่แค่ "เคยกดซ้อม" */}
      {เหมือนZORT ? (
        /* ฟอร์มเขียนเข้า ZORT คลาสเดียวกับ 06/12/17 (CEO 1206-082600 ทาง 2) — ทดลองก่อนเสมอ แล้วยืนยันในกล่อง
           ref สร้างครั้งเดียวตอนเปิดจอ (useEffect deps ว่าง · ตรวจแล้ว 6 ธ.ค.) */
        <ZortSaveBar backHref="/core/quotations" busy={busy || !ref} dryOk={dryOk} err={err}
          runDry={() => send(false)} sendReal={() => send(true)}
          realBlocked={!REAL_SEND_ENABLED ? <><b>ยังไม่เปิดให้ส่งจริง</b> — {เหตุที่ยังไม่เปิด('quotations/new')}</> : undefined}
          summary={<>
            <p>ลูกค้า: <b>{customer.trim() || '—'}</b> · {clean.length.toLocaleString('th-TH')} บรรทัด · ยอด <b>{fmtMoney(total)}</b></p>
            <p className="text-gray-500 mt-1">เลขอ้างอิง (กันส่งซ้ำ): {ref}</p>
            <div className="mt-2"><WriteResult r={res} /></div>
          </>} />
      ) : (
      <div className="flex flex-wrap items-center gap-3 mt-4">
        <button onClick={() => send(false)} disabled={busy || !ref}
          className="text-[14px] font-semibold text-gray-800 bg-white border-2 border-gray-300 rounded-full px-6 py-2 disabled:opacity-50 hover:bg-gray-50">
          {busy ? 'กำลังส่ง…' : '🧪 ทดลองส่ง (ยังไม่เข้า ZORT)'}
        </button>
        <PillSend พร้อมส่งจริง={!!ref && dryOk && REAL_SEND_ENABLED} กำลังส่ง={busy}
          onClick={() => send(true)}>ส่งจริงเข้า ZORT</PillSend>
        {!REAL_SEND_ENABLED ? (
          <span className="text-[12.5px] text-amber-800">
            {/* 🔴 เดิมพิมพ์เหตุด้วยมือว่า "รอผลยิงใบทดสอบใบแรกแบบควบคุมก่อน" ⇒ เป็นเท็จตั้งแต่
                6 ก.ย. 2569 (ยิงแล้วและเปิดแล้ว) **แต่ไม่มีใครเห็น เพราะกิ่งนี้เดินไม่ถึง**
                ⇒ อ่านเหตุจากทะเบียน `lib/real-send.ts` · ใบ S4 20 ก.ย. 2569 */}
            <b>ยังไม่เปิดให้ส่งจริง</b> — {เหตุที่ยังไม่เปิด('quotations/new')}
            {' '}(ทดลองส่งใช้ได้ตามปกติ ตรวจข้อมูลได้เต็มที่)
          </span>
        ) : !dryOk && (
          <span className="text-[12.5px] text-gray-500">
            {okDry === '' ? 'ต้องกดทดลองส่งให้ผ่านก่อน' : 'เนื้อหาเปลี่ยนหลังทดลองส่ง — ต้องทดลองใหม่'}
          </span>
        )}
      </div>
      )}

      {/* 6 ธ.ค.: โหมด ZORT ย่อหน้านี้อยู่หลัง ⓘ — คำเตือนหลัก (แก้/ยกเลิก/ลบไม่ได้) เห็นเสมอที่บรรทัดพับบนหัวจอแล้ว */}
      <p className={`text-[11.5px] text-gray-400 mt-3 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
        {/* 🔴 ท่าที่พิสูจน์แล้วว่าประหยัดเอกสารจริง — ซ้อมดูตัวเลขก่อน ถึงยอมเสียใบจริง */}
        💡 <b>ก่อนกดส่งจริง ให้ดูยอดใน &ldquo;ทดลองส่ง&rdquo; ก่อนทุกครั้ง</b> —
        ถ้ายอดในนั้นยังไม่ถูก ส่งจริงไปก็ได้ใบผิดที่ลบไม่ได้ ·
        เสียเวลา 5 วินาที ประหยัดเอกสารจริงหนึ่งใบทุกครั้งที่เดาผิด
        <br />
        เลขอ้างอิง <b>{ref}</b> สร้างครั้งเดียวตอนเปิดหน้า และใช้เป็นตัวกันการส่งซ้ำ —
        กดส่งจริงสองครั้งจะไม่ได้ใบสองใบ · <b>อยากสร้างใบใหม่ให้เปิดหน้านี้ใหม่</b>
        <br />
        ⚠️ <b>ไม่มีปุ่มแก้ใบ/ยกเลิกใบโดยตั้งใจ</b> — เส้นของ ZORT มีอยู่จริงแต่ยิงแล้วไม่ผ่าน
        (Invalid ID ทุกแบบ) ⇒ ใส่ปุ่มไปก็จะได้ปุ่มที่กดแล้วขึ้น error ตลอดกาล ·
        {/* 🔴 **ข้อความนี้กลายเป็นเท็จไปครึ่งหนึ่งวันนี้** (แก้ 18 ก.ย. 2569 · ใบ S4 ไล่คำกล่าวอ้างหมดอายุ)
            เดิมเขียนว่า "เพิ่มสินค้ากับใบสั่งซื้อยังไม่เปิด" — แต่ท่านประธานเปิด **เพิ่มสินค้า** และ **ใบขาย**
            ให้แล้ววันนี้ ⇒ จอนี้จะบอกคนใช้ว่าทำไม่ได้ ทั้งที่ทำได้แล้ว
            🔑 คลาส stale-state: ประโยคที่เล่า "สภาพตอนนี้" โดยไม่มีวันที่ จะกลายเป็นคำโกหกเงียบ ๆ
               ⇒ เขียนเป็นเหตุการณ์+วันที่ แทนการเล่าสภาพลอย ๆ */}
        <b> จอนี้สร้างได้เฉพาะใบเสนอราคา</b> (ขอบเขตของจอนี้เอง) — จอเขียนจริงที่เปิดแล้ว:
        {' '}ใบเสนอราคา (6 ก.ย. 2569) · <Link href="/core/stock/new" className="text-[#337ab7] hover:underline">เพิ่มสินค้า</Link>
        {' '}และ <Link href="/core/sales/new" className="text-[#337ab7] hover:underline">สร้างใบขาย</Link> (18 ก.ย. 2569)
        {' '}และ <Link href="/core/purchases/new" className="text-[#337ab7] hover:underline">สร้างใบสั่งซื้อ</Link> (เปิดส่งจริงแล้ว — ตรวจทะเบียน realSend 6 ธ.ค. 2569) ·
        ดูสิ่งที่ ZORT เปิดให้ทำได้ที่{' '}
        <Link href="/core/zort-noapi" className="text-[#337ab7] hover:underline">ZORT เปิดให้ทำอะไรผ่าน API</Link>
      </p>
    </div>
  )
}
