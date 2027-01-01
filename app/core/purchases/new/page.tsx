'use client'
// รายการซื้อ → สร้างใบสั่งซื้อ (เขียนทะลุไป ZORT) — ปิดแถว 12
//
// ✅ **ส่งจริงได้แล้วเฉพาะใบปกติ** (ท่านประธานสั่งผ่านใบ t_mu1bh3s7 · เปิด 14 ก.ย. 2569 · 7c0902b)
//    โหมดอย่างง่าย (?quick=1 · สถานะ Success รับของเข้าคลังทันที) ยังปิด
//    ⚠️ ข้อความบนจอเคยค้างว่า "ยังกดส่งจริงไม่ได้" + "ZORT ไม่มีเส้นลบใบ" หลังเปิดปุ่มแล้ว (codex จับได้ 14 ก.ย. ในใบ t_mu1dfgj7)
//       ⇒ ต้นเหตุ: เปิดสวิตช์แล้วแก้แค่ข้อความข้างปุ่ม ไม่ได้ค้นทั้งไฟล์ · แก้ 15 ก.ย. 2569
//
// 🔴 **ZORT ไม่มีเส้นแก้ใบสั่งซื้อ** (ยิงตรวจ 6 ก.ย. 2569 — UpdatePurchaseOrder = 404 · EditPurchaseOrder มีชื่อแต่ยังไม่เคยยิงจริง)
// ✅ **ยกเลิกใบได้** — VoidPurchaseOrder ผ่านท่อ gucut-web POST ?voidpo (ยิงจริง 14 ก.ย. 2569: PO-202609001 → อ่านกลับ Voided)
//    ⚠️ จอนี้ยังไม่มีปุ่มยกเลิก ⇒ ใบที่ส่งผิดต้องให้คนมีสิทธิ์ยกเลิกผ่านท่อ หรือเข้าจัดการใน ZORT
//    ⇒ จอนี้จึงบังคับซ้อมก่อนเหมือนจอใบเสนอราคา และผูกสถานะซ้อมกับ "เนื้อหา" ไม่ใช่ "การกดปุ่ม"
import { แถวZ, ยังส่งไม่ได้, หัวมีไอคอน } from '@/components/zort/ZortForm'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { useวันนี้ไทย } from '@/components/zort/useวันนี้ไทย'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { fmtMoney, เลขอ้างอิงเอกสาร } from '@/lib/format'
import { FORM_INPUT, FORM_LABEL, PageHead, BtnGhost, TableWrap, TH, THR, TD, TDR, WriteResult } from '@/components/zort'
import { LinesTotalCheck } from '@/components/zort/LinesTotalCheck'
import type { WriteResp } from '@/components/zort'
import { ส่งจริงได้, เหตุที่ยังไม่เปิด } from '@/lib/real-send'
import PillSend from '@/components/ui/PillSend'
import ZortSaveBar from '@/components/zort/ZortSaveBar'

interface Line { sku: string; name: string; qty: string; price: string }
const BLANK: Line = { sku: '', name: '', qty: '', price: '' }

/** 🟢 สวิตช์ปุ่มส่งจริง — **เปิดแล้ว 14 ก.ย. 2569 ท่านประธานสั่งผ่านใบกระดาน t_mu1bh3s7**
 *  ("เปิดปุ่มส่งจริง: สร้างรายการซื้อ · ทดสอบด้วยใบจริงมูลค่าน้อย แล้วยกเลิกใน ZORT ทันที")
 *  เหตุผลเดิมที่เคยปิด: ใบสั่งซื้อผูกกับคู่ค้าและของที่จะเข้าคลังจริง ⇒ ใบผิดที่ค้างอยู่ อาจทำให้มีคนสั่งของตามใบนั้น
 *  ⇒ ท่อมีทางยกเลิกใบแล้ว (gucut-web POST ?voidpo · อ่านกลับยืนยัน Voided) ใบผิดจึงไม่ค้าง
 *  ⚠️ เปิดเฉพาะใบปกติ (Pending) · โหมดอย่างง่าย ?quick=1 ส่ง Success (รับของเข้าคลังทันที) **ยังปิด** ดูเงื่อนไขที่ปุ่ม */
/* ⚠️ ค่าอยู่ที่ `lib/real-send.ts` ที่เดียว — **ห้ามเขียนค่าตายตรงนี้**
   เพราะค่านี้คือ *สถานะการอนุมัติของท่านประธาน* ไม่ใช่ค่าคงที่ของโค้ด
   (เขียนซ้ำหลายที่มาแล้ว 12 ไฟล์ ⇒ จอรายการซื้อพูดเท็จอยู่ 5 วัน · ใบ S4 19 ก.ย. 2569) */
const REAL_SEND_ENABLED = ส่งจริงได้('purchases/new')
function NewPurchaseOrderInner() {
  const วันนี้ = useวันนี้ไทย() // ว/ด/ปปปป พ.ศ. หลัง mount
  const [, ดือน, ปี] = วันนี้.split('/')
  const เลขจาง = ปี ? `PO-${Number(ปี) - 543}${ดือน.padStart(2, '0')}xxx` : 'ZORT ออกเลขให้อัตโนมัติ'
  // รับรหัสสินค้ามาจากเมนู ⋮ ของจอสินค้า/ลูกค้าได้ ("ซื้อสินค้า" → เปิดใบพร้อมบรรทัดแรก)
  // เติมตั้งแต่ตอนสร้าง state ไม่ใช่ใน effect — กติกาเดียวกับจอ moves (กันช่องกระพริบว่าง)
  const sp = useSearchParams()
  /* ── "สร้างอย่างง่าย" (soon: buy-create-quick · งานกระดาน t_mu0tx40g · 14 ก.ย. 2569) ──
     ZORT **ไม่มีเส้นแยก** สำหรับแบบง่าย (เอกสาร V4) ⇒ ใบเดิม + สถานะ "Success" + จ่ายเงินในคำขอเดียว
     ขาเข้าจากจอ → ท่อ ?addpo=1 เพิ่ม: status "Pending"|"Success" · paid (ตัวเลข) · paymentMethod (ชื่อวิธีชำระที่มีใน ZORT)
     🔴 **"Success" น่าจะรับของเข้าคลังทันที** — ยังไม่เคยยิง ⇒ ต้องเขียนเตือนบนจอ
     ⚠️ จ่ายเงินพร้อมกันได้เฉพาะเมื่อ**ทุกบรรทัดมีราคา** (ท่อตีกลับถ้าไม่ครบ — ตรวจที่จอก่อนให้ชัด) */
  const quick = sp.get('quick') === '1'
  const [paid, setPaid] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  // ?vendor= มาจากเมนู ⋮ "ซื้อเข้า" ของจอผู้ติดต่อ (คนนั้นคือคู่ค้าของใบนี้)
  const [vendor, setVendor] = useState(() => (sp.get('vendor') ?? '').trim())
  const [note, setNote] = useState('')
  const [lines, setLines] = useState<Line[]>(() => {
    const sku = (sp.get('sku') ?? '').trim()
    return [sku ? { ...BLANK, sku } : { ...BLANK }]
  })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  /* ⚠️ ท่อคืน linesTotal มาในโหมดซ้อม (gucut-web 994f84b) — ต้องรับไว้ในชนิดด้วย
     ไม่งั้นตัวเทียบยอดจะไม่เห็นค่า แล้วขึ้นว่า "ท่อรุ่นก่อน" ทั้งที่ท่อส่งมาให้แล้ว */
  const [res, setRes] = useState<(WriteResp & { linesTotal?: number | null }) | null>(null)
  const [okDry, setOkDry] = useState('')
  /** เลขอ้างอิงของใบนี้ — ตัวกันยิงซ้ำที่ฝั่งเซิร์ฟเวอร์ใช้ (UNIQUE กับ ref)
   *  ⚠️ **สร้างครั้งเดียวตอนเปิดหน้า** — สร้างใหม่ตอนกด = กดสองครั้งได้ใบสองใบ
   *  🔴 **ต้องสร้างใน effect ไม่ใช่ใน lazy initializer** (แก้ 12 ก.ย. 2569)
   *     หน้านี้ถูกวาดล่วงหน้าฝั่งเซิร์ฟเวอร์ด้วย ⇒ Math.random ทำให้สองฝั่งได้คนละเลข
   *     React เตือน hydration mismatch ทุกครั้งที่เปิดหน้า · ของจริงไม่พังเพราะสุดท้าย
   *     ยึดค่าฝั่งเบราว์เซอร์ **แต่คำเตือนที่ไม่กระทบอะไรคือของอันตราย**:
   *     สะสมไว้นาน ๆ คนจะเลิกอ่าน console แล้ววันที่มีของจริงโผล่มาจะไม่มีใครเห็น
   *     (คลาสเดียวกับตาข่ายที่เขียวตลอดกาล — เสียงเตือนที่ไม่มีความหมายทำให้เสียงจริงถูกกลบ)
   *  ⚠️ ว่างระหว่างเฟรมแรก = ปุ่มส่งยังกดไม่ได้อยู่แล้ว (ต้องกดทดลองส่งก่อน) จึงไม่มีช่องโหว่ */
  const [ref, setRef] = useState('')
  useEffect(() => {
    setRef(เลขอ้างอิงเอกสาร('PO'))
  }, [])

  const clean = useMemo(() => lines
    .map((l) => ({ sku: l.sku.trim(), name: l.name.trim(), qty: Number(l.qty), price: l.price.trim() === '' ? null : Number(l.price) }))
    .filter((l) => l.sku && Number.isFinite(l.qty) && l.qty > 0), [lines])
  /** ใบเปล่าจริง (ไม่มีช่องสินค้าที่พิมพ์ค้างแม้แต่ตัวเดียว) — ใช้ตัดสินโชว์ 0.00 แบบ ZORT · วงจรตรวจ 19b67cc: clean ตัดบรรทัดกรอกค้างทิ้ง จึงใช้แทนไม่ได้ */
  const ใบเปล่า = lines.every((l) => Object.values(l).every((v) => typeof v !== 'string' || !v.trim()))
  /** บรรทัดที่พิมพ์อะไรไว้แต่ไม่ผ่าน clean (ไม่มีรหัส/จำนวน ≤ 0) — มี = ยอดสุทธิยังไม่ครบ ⇒ — (วงจรตรวจ 6a6586e · เกณฑ์เดียวกับ incomplete ของจอขาย) */
  const บรรทัดค้าง = lines.filter((l) => Object.values(l).some((v) => typeof v === 'string' && v.trim())).length - clean.length
  const sig = useMemo(
    () => JSON.stringify({ vendor: vendor.trim(), note: note.trim(), clean, quick, paid: paid.trim(), paymentMethod: paymentMethod.trim() }),
    [vendor, note, clean, quick, paid, paymentMethod])
  const dryOk = okDry !== '' && okDry === sig
  const priced = clean.filter((l) => l.price !== null).length
  const total = clean.reduce((s, l) => s + (l.price ?? 0) * l.qty, 0)

  /** คืน true = ทดลองผ่าน (confirm=false) / ส่งจริงสำเร็จ (confirm=true) — ตรรกะ/ด่านเดิมไม่เปลี่ยน แค่บอกผลให้ ZortSaveBar */
  const send = useCallback(async (confirm: boolean): Promise<boolean> => {
    setErr(''); setRes(null)
    if (!clean.length) { setErr('ต้องมีรายการสินค้าอย่างน้อย 1 บรรทัด (จำนวนต้องมากกว่า 0)'); return false }
    const dup = clean.map((l) => l.sku).filter((v, i, a) => a.indexOf(v) !== i)
    if (dup.length) { setErr(`รหัสสินค้าซ้ำกันในใบเดียว: ${Array.from(new Set(dup)).join(', ')} — รวมเป็นบรรทัดเดียวก่อน`); return false }
    /* แบบง่าย: ตรวจที่จอก่อนให้ข้อความชัด (ท่อตีกลับอยู่แล้วถ้าผิด) */
    let quickFields: Record<string, string | number> = {}
    if (quick) {
      if (priced < clean.length) { setErr('แบบง่ายต้องใส่ราคาครบทุกบรรทัด — ZORT ไม่คิดราคาให้ และจ่ายเงินพร้อมกันต้องรู้ยอดใบ'); return false }
      quickFields = { status: 'Success' }
      if (paid.trim() !== '') {
        const n = Number(paid)
        if (!Number.isFinite(n) || n <= 0) { setErr('ยอดที่จ่ายต้องเป็นตัวเลขมากกว่า 0'); return false }
        if (n > Math.round(total * 100) / 100) { setErr(`ยอดที่จ่าย ${n} มากกว่ายอดใบ ${Math.round(total * 100) / 100}`); return false }
        if (!paymentMethod.trim()) { setErr('ใส่ยอดจ่ายแล้วต้องระบุวิธีชำระ (ชื่อที่มีใน ZORT)'); return false }
        quickFields = { ...quickFields, paid: n, paymentMethod: paymentMethod.trim() }
      }
    }
    setBusy(true)
    try {
      const r: WriteResp = await fetch('/api/web/core?addpo=1', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ref,
          vendor: vendor.trim() || undefined,
          note: note.trim() || undefined,
          items: clean.map((l) => ({ sku: l.sku, ...(l.name ? { name: l.name } : {}), qty: l.qty, ...(l.price === null ? {} : { price: l.price }) })),
          ...quickFields,
          ...(confirm ? { confirm: true } : {}),
        }),
      }).then((x) => x.json())
      setRes(r)
      if (!confirm && r?.dryRun && r?.ok !== false) setOkDry(sig)
      if (confirm && r?.ok) setOkDry('')
      return confirm ? !!(r?.ok && !r?.dryRun) : !!(r?.dryRun && r?.ok !== false) /* ผู้ตรวจ 0844 P3-1: ส่งจริงนับสำเร็จเมื่อไม่ใช่ผลทดลอง */
    } catch (e) { setErr(String(e instanceof Error ? e.message : e)); return false } finally { setBusy(false) }
  }, [vendor, note, clean, ref, sig, quick, priced, total, paid, paymentMethod])

  /* 🔴 คำเตือนส่งจริง (ห้ามซ่อน) — โหมด ZORT วางท้ายแถวหัวจอ (หัวจอ ZORT ไม่มีบรรทัดใต้ชื่อ) · โหมดปกติอยู่ใต้หัวจอเหมือนเดิม */
  const คำเตือนใบซื้อ = (
      <ZortLookFold tone="amber" สรุป={<>🔴 ใบที่ส่งเข้า ZORT แล้วแก้ไม่ได้ ต้องกดทดลองส่งให้ผ่านก่อนทุกครั้ง · เลขอ้างอิง {ref} (กันส่งซ้ำ)</>}>
      <div className="text-[12.5px] text-red-900 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-4 leading-relaxed">
        🔴 <b>ZORT ไม่มีเส้นแก้ใบสั่งซื้อที่ส่งแล้ว</b> — ส่งพลาดแก้ไม่ได้ ต้อง<b>ยกเลิกทั้งใบ</b>แล้วทำใหม่
        {' '}(ยกเลิกผ่านท่อได้จริง ทดสอบแล้ว 14 ก.ย. 2569 · <b>จอนี้ยังไม่มีปุ่มยกเลิก</b> ต้องแจ้งคนที่มีสิทธิ์ หรือยกเลิกในหน้าจอ ZORT)
        <br />
        ⚠️ <b>&ldquo;ยิงผ่าน&rdquo; ไม่พอ</b> — ฝั่งท่อยิงจริงแล้วพบว่า ZORT
        <b>ไม่คำนวณยอดเงินให้เลยสักชั้น</b> ⇒ ใบที่ออกมาเป็น <b>฿0</b> ทั้งที่ส่งราคาไป
        และมันได้เลขที่ใบจริงตามปกติ <b>ไม่มีอะไรฟ้องสักคำ</b> (แก้ที่ท่อแล้ว)
        ⇒ ใบทดสอบจริงใบแรก (14 ก.ย. 2569 · ฿1) ดึงกลับมาแล้ว ยอดเข้าถูกช่อง
        <br />
        ✅ <b>ใบปกติส่งจริงเข้า ZORT ได้แล้ว</b> — ต้องกดทดลองส่งให้ผ่านก่อนทุกครั้ง ·
        {' '}<b>โหมดอย่างง่ายยังปิด</b> (บันทึกเป็นสำเร็จ รับของเข้าคลังทันที)
      </div>
      </ZortLookFold>
  )
  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'max-w-[1240px] lg:!pr-[39px] md:!pb-[23px] relative' : 'max-w-[900px]'}`}>{/* 19 ธ.ค. 23:5x: ท้ายหน้า ZORT ข้อความท้ายถึงขอบล่าง 214px ของเรา 215 ⇒ pb 23 */}{/* ภาพ ZORT 19 ธ.ค. 14:0x (อ่านอย่างเดียว): การ์ด/ปุ่มจบขวา x1395 (ของเรา 1410) ⇒ โหมด ZORT เว้นขวา 39 แบบหน้า /Contact/list */}
      {/* ZORT มีลิงก์ย้อนกลับเหนือหัวจอ (อ่านจอจริง 29 พ.ย. 2569) */}
      {/* 19 ธ.ค. ส้ม-ZORT/OpenBot · ภาพ ba: ZORT มีปุ่มกลม นำเข้าไฟล์ มุมขวาบน (แบบเดียวกับ /Quotation/Add) — ของเรายังนำเข้าใบซื้อจากไฟล์ไม่ได้ ⇒ วาดไว้แต่กดไม่ได้ บอกเหตุใน title */}
      {เหมือนZORT && <span aria-disabled="true" title="ยังทำไม่ได้ — นำเข้าใบซื้อจากไฟล์ยังไม่รองรับ (สร้างทีละใบในจอนี้)" className="hidden md:flex absolute right-6 lg:right-[39px] top-[24px] w-[125px] h-[42px] items-center justify-center rounded-full border border-[#adb5bd] bg-[#f1f3f5] font-['Kanit',sans-serif] text-[16px] text-[#868e96] cursor-not-allowed select-none">นำเข้าไฟล์</span>}
      {เหมือนZORT && <Link href="/core/purchases" className="text-[14px] leading-[18px] text-[#337ab7] hover:underline">‹ รายการซื้อ</Link>}
      <PageHead
        title={quick ? (เหมือนZORT ? 'สร้างรายการซื้ออย่างง่าย' : 'สร้างใบสั่งซื้ออย่างง่าย') : (เหมือนZORT ? 'สร้างรายการซื้อ' : 'สร้างใบสั่งซื้อ')}
        summary={เหมือนZORT ? undefined : <>สร้างใบใน ZORT โดยตรง{' | '}<span className="text-gray-400">เลขอ้างอิงใบนี้: <b>{ref}</b> (กันการส่งซ้ำ)</span></>}
        actions={เหมือนZORT ? undefined : <Link href="/core/purchases" className="text-[12.5px] text-[#337ab7] hover:underline">← กลับรายการซื้อ</Link>}
      />

      {/* โหมด ZORT: มุมขวาบนเป็นปุ่ม นำเข้าไฟล์ แบบ ZORT ⇒ บรรทัดเตือนส่งจริง (เห็นเสมอ กดอ่านเต็ม) + เลขอ้างอิง + ทางลัดอย่างง่าย ย้ายลงช่องว่างใต้หัวจอแบบ /Quotation/Add */}
      {เหมือนZORT && (
        <div data-zone="เลขอ้างอิงกันส่งซ้ำ + คำเตือนส่งจริง + ทางลัดแบบง่ายของเรา (ZORT ไม่มี · ชั้นคำเตือนอนุมัติล่วงหน้า · 7 ธ.ค.)" className="w-fit max-w-full -mt-[3px] -mb-[11px] flex flex-wrap items-start gap-x-2">{/* -mb 11: บรรทัดนี้อยู่ในช่องว่างใต้หัวจอ การ์ดข้อมูลคง y เดิมเท่า ZORT */}
          {คำเตือนใบซื้อ}
          {!quick && <Link href="/core/purchases/new?quick=1" className="text-[11.5px] text-[#337ab7] hover:underline">สร้างอย่างง่าย</Link>}
        </div>
      )}

      {!เหมือนZORT && คำเตือนใบซื้อ}

      {quick ? (
        <div className="bg-amber-50 border border-amber-300 rounded-md p-4 mb-3">
          <div className="text-[12.5px] text-amber-900 leading-relaxed mb-3">
            ⚡ <b>แบบง่าย = ใบสำเร็จทันที + จ่ายเงินในใบเดียว</b> (ZORT ไม่มีเส้นแยก ใช้ใบสั่งซื้อเดิมตั้งสถานะ &ldquo;สำเร็จ&rdquo;)
            <br />
            🔴 <b>สถานะสำเร็จน่าจะรับของเข้าคลังทันที</b> — ยังไม่เคยยิงจริง ใบแรกต้องดูสต็อกก่อน/หลัง ·
            ต้องใส่<b>ราคาครบทุกบรรทัด</b> · ไม่อยากให้ของเข้าคลังตอนนี้ ใช้{' '}
            <Link href="/core/purchases/new" className="underline">สร้างแบบปกติ</Link> แล้วรับของทีหลัง
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className={FORM_LABEL}>ยอดที่จ่ายแล้ว</span>
              <input value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal"
                className={`${FORM_INPUT} mt-1`} placeholder="ไม่ใส่ = ยังไม่บันทึกการจ่าย" />
            </label>
            <label className="block">
              <span className={FORM_LABEL}>วิธีชำระ</span>
              <input value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
                className={`${FORM_INPUT} mt-1`} placeholder="ต้องเป็นชื่อที่มีใน ZORT เช่น โอน" />
            </label>
          </div>
        </div>
      ) : (
        เหมือนZORT ? null : <p className="text-[12.5px] text-gray-500 mb-3">
          อยากบันทึกว่าได้ของและจ่ายเงินแล้วในใบเดียว ใช้{' '}
          <Link href="/core/purchases/new?quick=1" className="text-[#337ab7] hover:underline">สร้างอย่างง่าย</Link>
        </p>
      )}

      {เหมือนZORT ? (
        /* 📐 โหมดเหมือน ZORT: ผังฟอร์ม /Buy/Add (อ่านช่องจากจอจริง 20 ต.ค. 2569 · ไม่กรอก ไม่กดบันทึก)
             ซ้าย ข้อมูล: รายการ · วันที่ · อ้างอิง · ประเภทภาษี  ·  ขวา ผู้ติดต่อ: ชื่อ · รหัส · เบอร์ · อีเมล · ที่อยู่
           ช่องที่ใช้ได้เป็น state ตัวเดิม (vendor · note) — body ที่ส่ง addpo ไม่เปลี่ยน · ช่องที่ยังส่งไม่ได้วาดไว้แต่ปิด */
        <div className="mb-[15px] xl:mb-[30px]">{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดข้อมูล 163–640 · ห่าง 30 · การ์ดสินค้า 670–1211 */}
          {/* 📐 ภาพ 29 พ.ย.: ZORT /Buy/Add วาง ข้อมูล | ผู้ติดต่อ ในการ์ดเดียวสองคอลัมน์ (ผังเดียวกับ /Sell/Add) · ป้ายเริ่ม 50 · ขวาเริ่ม ~634 */}
          <section className="bg-white rounded-[6px] p-6 xl:!pl-[50px] xl:!pt-[17px] xl:!pb-[1px] xl:!-mt-[3px] shadow-[0_3px_6px_#4165ed1a] grid lg:grid-cols-2 xl:grid-cols-[553px_1fr] gap-x-6">
          <div>
            <div className="pb-[5px]"><หัวมีไอคอน วงฟอร์ม รูป="📄">ข้อมูล</หัวมีไอคอน></div>{/* 19 ธ.ค. ภาพ ZORT: หัวขึ้น 5 แถวที่เดิม */}
            <แถวZ ป้ายกว้าง={173} ห่างล่าง={22} ช่องกว้าง={315} label="ประเภท"><span className="block pt-0 text-[16px] leading-[22px]">ซื้อสินค้าเข้า</span></แถวZ>
            <แถวZ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} label="รายการ" required>{/* 29 ธ.ค. ส้ม-ZORT วัด3: ภาพ ZORT ช่องนี้เป็น "ค่าในช่อง" สีเข้ม (ตัวปิดออกจุดเข้ม 12 จุด) ไม่ใช่ placeholder จาง ⇒ วาดเป็นค่าในช่องสีเข้มแบบ ZORT · ยังคงรูป PO-ปีเดือน+xxx ไม่เดาเลขจริง (ใบ 1219-1940) · ZORT ออกเลขจริงให้ตอนบันทึก บอกใน title */}
              <input disabled readOnly value={เลขจาง} title={`รายการ: ZORT ออกเลขเอกสารให้เองตอนบันทึก — ${เลขจาง} คือรูปเลข ไม่ใช่เลขจริง`} aria-label="รายการ (ZORT ออกเลขให้อัตโนมัติ)" className="border border-[#adb5bd] rounded-[4px] bg-white cursor-not-allowed w-full h-[40px] px-3 text-[14px] text-[#3e3e3e]" />
            </แถวZ>{/* ใบสั่ง 1219-1940 จากคุณหนึ่ง: ค่าตั้งต้นแบบ ZORT เป็นข้อความจาง · PO-ปีเดือน + xxx (ไม่เดาเลขจริง) */}
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} label="วันที่" required ชนิด="วันที่" วันนี้ />
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} label="อ้างอิง" />
            <แถวZ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} label="ประเภทภาษี">{/* 31 ธ.ค. วัด3: select disabled ทั้งกล่องจาง ภาพ ZORT ขอบ/ลูกศรเข้ม ⇒ กรอบและลูกศรแบบปกติ · ตัวหนังสือยังจาง = ค่าตั้งต้นของ ZORT ยังไม่ใช่ค่าที่ส่ง (ห้ามทำเป็นค่าจริง) · กดแล้วบอกเหตุ */}
              <span role="button" tabIndex={0} aria-disabled="true" aria-label="ประเภทภาษี (ยังส่งไม่ได้)" title="ประเภทภาษี: ค่านี้ยังไม่ส่งไป ZORT — รวมภาษีมูลค่าเพิ่ม 7% คือค่าตั้งต้นของ ZORT ระบบยังส่งช่องนี้ไม่ได้ ตรวจ/แก้ที่ ZORT หลังบันทึก" onClick={() => alert('ประเภทภาษี: ค่านี้ยังไม่ส่งไป ZORT และยังเปลี่ยนจากจอนี้ไม่ได้ — ตรวจ/แก้ที่ ZORT หลังบันทึก')}
                className="flex items-center justify-between w-full h-[40px] px-3 border border-[#adb5bd] rounded-[4px] bg-white text-[14px] text-[#3e3e3e] cursor-pointer">{/* 1 ม.ค. ส้มตัดสิน (แนว c14 VAT ค่าส่ง แถว 20/97): ตัวหนังสือเข้มแบบ ZORT + ⓘ บอกว่าค่านี้ยังไม่ส่ง · เปลี่ยนค่าไม่ได้ (กดแล้วบอกเหตุ) จึงไม่มีค่าที่ผู้ใช้เปลี่ยนแล้วหายตอนบันทึก */}<span>รวมภาษีมูลค่าเพิ่ม 7%</span><span className="ml-auto mr-[10px] text-[12px] text-[#868e96]" title="ค่านี้ยังไม่ส่งไป ZORT — เป็นค่าตั้งต้นของ ZORT ระบบยังส่งประเภทภาษีไม่ได้ ตรวจ/แก้ที่ ZORT หลังบันทึก" aria-label="ค่านี้ยังไม่ส่งไป ZORT">ⓘ</span><svg aria-hidden width="8" height="5" viewBox="0 0 8 5" fill="none" stroke="#343a40" strokeWidth="1.8"><path d="M.8.8 4 4 7.2.8" /></svg></span>
            </แถวZ>
            {/* หมายเหตุย้ายไปใต้ตารางสินค้า ตำแหน่งเดียวกับ ZORT (5 ธ.ค.) */}
          </div>
          <div>
            <div className="pb-[5px]"><หัวมีไอคอน วงฟอร์ม รูป="👤">ผู้ติดต่อ</หัวมีไอคอน></div>
            <แถวZ ป้ายกว้าง={173} ป้ายลง={6} ห่างล่าง={16} ช่องกว้าง={315} label="ประเภทผู้เสียภาษี">{/* 31 ธ.ค. c21 ภาพ s2200: ช่องชื่อผู้ติดต่อ ZORT y288 เรา 289 ⇒ ห่างล่าง 17→16 */}{/* 29 ธ.ค. ส้ม-ZORT วัด3: ปุ่มเลือกเป็นสีเทาทั้งแถว ภาพ ZORT ตัวที่เลือกเป็นวงน้ำเงิน ⇒ "ไม่ระบุ" คือค่าที่ใบนี้ส่งจริง (ไม่ส่งช่องนี้ = ZORT ตั้งไม่ระบุ) จึงวาดวงน้ำเงินตามจริง · อีกสองตัวยังเลือกไม่ได้ เทาเหมือนเดิม */}
              <span className="flex flex-wrap items-center gap-x-[13px] h-[37px]" title="ประเภทผู้เสียภาษี: ใบนี้ส่งเป็น ไม่ระบุ — ระบบยังส่งบุคคลธรรมดา/นิติบุคคลเข้า ZORT ไม่ได้ กรอกที่ ZORT" aria-label="ประเภทผู้เสียภาษี: ไม่ระบุ (ยังเปลี่ยนไม่ได้)">
                <span className="inline-flex items-center gap-1 text-[16px] text-[#3e3e3e]"><span aria-hidden className="w-[13px] h-[13px] rounded-full border border-[#0075ff] bg-white grid place-items-center"><span className="w-[7px] h-[7px] rounded-full bg-[#0075ff]" /></span>ไม่ระบุ</span>
                {['บุคคลธรรมดา', 'นิติบุคคล'].map((o) => <span key={o} className="inline-flex items-center gap-1 text-[16px] text-[#3e3e3e]"><วิทยุ on={false} เหตุ={`${o}: ยังเลือกไม่ได้ — ระบบยังส่งประเภทผู้เสียภาษีเข้า ZORT ไม่ได้ (ใบนี้ส่งเป็น ไม่ระบุ) กรอกที่ ZORT`} />{o}</span>)}
              </span>
            </แถวZ>
            <แถวZ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} label="ชื่อผู้ติดต่อ">{/* ZORT: ช่องค้น 228 + ปุ่มค้น/เพิ่มผู้ติดต่อ — ของเราพิมพ์ชื่อตรง ๆ ⇒ สองปุ่มปิด */}
              <span className="flex items-start">{/* 31 ธ.ค. ภาพ ZORT s2200: ช่อง 183 แล้วกล่องปุ่มติดกัน 2 ช่อง กว้าง 66/67 สูง 32 ต่ำกว่าช่อง 4 ไอคอนชิดล่าง · ปุ่มสีปกติ กดแล้วบอกเหตุ */}<input value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="พิมพ์ ชื่อ,รหัส" className={`${FORM_INPUT} !w-[183px]`} />
                {['ค้นจากรายชื่อผู้ติดต่อ', 'เพิ่มผู้ติดต่อใหม่'].map((t, i) => <button key={t} type="button" onClick={() => alert(`${t} — ยังไม่มีในจอนี้ พิมพ์ชื่อในช่องได้เลย`)} title={`${t} — ยังไม่มีในจอนี้ พิมพ์ชื่อในช่องได้เลย`} aria-label={t}
                  className={`${i ? 'w-[67px] -ml-px' : 'w-[66px]'} h-[32px] mt-[4px] shrink-0 inline-flex justify-center pt-[18px] border border-[#ced4da] bg-white text-[#868e96] overflow-visible`}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>{i ? <><path d="M3 1.5h7l3 3v10H3z" /><path d="M5.5 7h5M5.5 9.5h3" /></> : <><rect x="2.5" y="1.5" width="11" height="13" rx="1.5" /><circle cx="8" cy="6.5" r="2" /><path d="M4.8 11.5c.6-1.5 1.8-2.2 3.2-2.2s2.6.7 3.2 2.2" /></>}</svg></button>)}</span></แถวZ>
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} ห่อ label="รหัสผู้ติดต่อ" />
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} ห่อ label="เบอร์โทรศัพท์ผู้ติดต่อ" />
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} ห่อ label="อีเมลผู้ติดต่อ" />
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} ห่อ label="ที่อยู่ผู้ติดต่อ" ชนิด="ข้อความยาว" />
          </div>
          </section>
          <p className="zort-note mt-2 text-[11.5px] text-gray-500">ช่องสีเทา = ยังส่งไม่ได้ · {เหตุช่องใบซื้อ} · ช่องทางจัดส่ง/วันที่ส่งสินค้า/Tracking No./ส่วนลด/ภาษีมูลค่าเพิ่ม ของ ZORT ก็ยังส่งไม่ได้ด้วยเหตุเดียวกัน</p>
        </div>
      ) : (
      <div className="bg-white border border-gray-200 rounded-md p-4 mb-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block">
          <span className={FORM_LABEL}>คู่ค้า / ผู้ขาย</span>
          <input value={vendor} onChange={(e) => setVendor(e.target.value)}
            className={`${FORM_INPUT} mt-1`} placeholder="ไม่ใส่ก็ได้" />
        </label>
        <label className="block">
          <span className={FORM_LABEL}>หมายเหตุในใบ</span>
          <input value={note} onChange={(e) => setNote(e.target.value)}
            className={`${FORM_INPUT} mt-1`} placeholder="ไม่ใส่ก็ได้" />
        </label>
      </div>
      )}

      {เหมือนZORT ? (<>
      {/* 📐 การ์ดสินค้าแบบ ZORT /Buy/Add (5 ธ.ค. ภาพ ZORT ถ่ายใหม่ · ผังเดียวกับ /Sell/Add): ตาราง 9 คอลัมน์ + ผังซ้าย/ขวาใต้ตาราง
            ท่อ addpo รับแค่ ผู้ขาย · หมายเหตุ · บรรทัด (รหัส ชื่อ จำนวน ราคา) ⇒ ช่องอื่นปิด เหตุใน title · ยอดก่อนภาษี/ภาษี '—' (ไม่รู้ประเภทภาษี) */}
      <div className="bg-white rounded-[6px] p-6 !px-[20px] !pb-[17px] xl:!pb-[24px] shadow-[0_3px_6px_#4165ed1a]">
        <div className="flex items-center justify-between mb-[1px]"><หัวมีไอคอน วงฟอร์ม รูป="กล่องหน้าตรง">สินค้า</หัวมีไอคอน>{/* 1 ม.ค. 2570 c20: ภาพ ZORT s0745/z26 หัวการ์ดสินค้าเป็นกล่องหน้าตรง */}
          <button type="button" disabled title="เลือกสินค้าจากรายการ — ยังไม่มีในจอนี้ พิมพ์รหัส/ชื่อในตารางได้เลย"
            className="h-[34px] px-3 mb-4 border border-[#ced4da] rounded-[4px] bg-white text-[14px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</button></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] table-fixed text-[14px] text-[#3e3e3e]">
            {/* 19 ธ.ค. ส้ม-ZORT/OpenBot ขอบช่องภาพ ZORT ba: รหัส 355-522 · ชื่อ 531-770 · จำนวน 779-900 · ราคา 909-1028 · ส่วนลด 1037-1167 ⇒ คอลัมน์ +2 +0 +1 +1 +1 หักจากช่องรวม */}<colgroup>{[24, 77, 176, 248, 130, 128, 139, 159, 44].map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
            <thead className="bg-[#e8ecef] text-[14px] [&_th:not(:first-child)]:font-['Kanit',sans-serif] [&_th:not(:first-child)]:!font-normal">{/* c21 31 ธ.ค. ภาพ s2200/z26: หัวคอลัมน์ ZORT = Kanit 14 ปกติ (หมึก "ชื่อสินค้า" 46px = Kanit-Regular 14 · เดิม Boon 15 หนา) */}
              <tr className="h-[36px] text-left">
                <th className="pl-[11px] pr-0 text-[12px] font-normal text-[#868e96]">#</th><th /><th className="px-1 font-semibold">รหัส</th><th className="px-1 font-semibold">ชื่อสินค้า<span className="text-[#f87171] text-[13px] ml-[4px]" title="ZORT ติดดอกจันที่หัวคอลัมน์นี้">*</span></th>{/* คุณ1 19 ธ.ค.: ดอกจันหัวตารางแก้ตาม ZORT (แทนกติกาตรวจ 18:37) · ตรรกะบังคับเดิมไม่เปลี่ยน — ชื่อ/ราคายังไม่บังคับ (ดูคำอธิบายที่ title) */}
                <th className="px-1 font-semibold text-right">จำนวน<span className="text-[#f87171] text-[13px] ml-[4px]" title="ZORT ติดดอกจันที่หัวคอลัมน์นี้">*</span></th><th className="px-1 font-semibold text-right">มูลค่าต่อหน่วย<span className="text-[#f87171] text-[13px] ml-[4px]" title="ZORT ติดดอกจันที่หัวคอลัมน์นี้">*</span></th>
                <th className="px-1 font-semibold text-right">ส่วนลดต่อหน่วย</th><th className="px-1 text-right font-semibold">รวม</th><th />
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const q = Number(l.qty), pr = Number(l.price)
                const รวมบรรทัด = l.qty.trim() && l.price.trim() && Number.isFinite(q) && Number.isFinite(pr) ? q * pr : null
                return (
                  <tr key={i} className="h-[58px] align-top [&>td]:pt-[8px] [&>td]:pb-[16px]">{/* 31 ธ.ค. c21 ภาพ s2200: เส้นล่างแถว ZORT ต่ำกว่าเรา 6 ⇒ pb 10→16 · ปุ่มเพิ่มสินค้า mt 14→9 */}{/* ZORT: ช่องชิดบน · ใต้ช่องจำนวนมีปุ่ม ▲▼ เลื่อนบรรทัด ⇒ แถวสูง ~96 · เลขลำดับอยู่กลางแถว */}
                    <td className="pl-[14px] pr-0 text-left text-[12px] text-[#868e96] !align-middle">{i + 1}</td>
                    <td className="pl-[16px] pr-0"><button type="button" disabled title="เลือกสินค้าจากรายการ — ยังไม่มีในจอนี้" className="h-[30px] w-[43px] px-0 border border-[#adb5bd] rounded-[4px] bg-white text-[12px] cursor-not-allowed">เลือก</button></td>
                    <td className="px-1"><input value={l.sku} onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, sku: e.target.value } : x))} className={`${FORM_INPUT} !h-[40px]`} aria-label="รหัสสินค้า" /></td>
                    <td className="px-1"><input value={l.name} onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} className={`${FORM_INPUT} !h-[40px]`} title="ไม่ใส่ = ใช้ชื่อใน ZORT" aria-label="ชื่อสินค้า" />{/* ภาพ ZORT: ช่องชื่อว่าง ไม่มีข้อความจาง — คำแนะนำย้ายไป title */}</td>
                    <td className="px-1"><input value={l.qty} inputMode="numeric" onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, qty: e.target.value } : x))} className={`${FORM_INPUT} !h-[40px] text-right`} placeholder="0.00" aria-label="จำนวน" />
                      <div className="flex gap-[5px] mt-[2px]">{([[-1, "เลื่อนบรรทัดขึ้น"], [1, "เลื่อนบรรทัดลง"]] as const).map(([d, t]) => (
                        <button key={d} type="button" aria-label={t} title={t} onClick={() => setLines((v) => { const j = i + d; if (j < 0 || j >= v.length) return v; const n = [...v]; [n[i], n[j]] = [n[j], n[i]]; return n })}
                          className="flex items-center justify-center w-[34px] h-[36px] border border-[#ced4da] rounded-[4px] bg-white">
                          <span aria-hidden className={`w-0 h-0 border-x-[4px] border-x-transparent ${d < 0 ? "border-b-[5px] border-b-[#343a40]" : "border-t-[5px] border-t-[#343a40]"}`} /></button>))}</div></td>
                    <td className="px-1"><input value={l.price} inputMode="decimal" onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, price: e.target.value } : x))} className={`${FORM_INPUT} !h-[40px] text-right`} placeholder="0.00" aria-label="มูลค่าต่อหน่วย" /></td>
                    <td className="px-1"><input disabled title="ส่วนลดต่อหน่วย — ระบบยังส่งช่องนี้เข้า ZORT ไม่ได้" aria-label="ส่วนลดต่อหน่วย (ยังส่งไม่ได้)" placeholder="จำนวนเงิน หรือ %" className="w-full h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 cursor-not-allowed" /></td>
                    {/* บรรทัดกรอกไม่ครบ = '—' ห้าม 0 (0 อ่านว่าของฟรี) */}
                    <td className="px-1 !pt-[18px] text-right tabular-nums">{รวมบรรทัด === null ? (Object.values(l).every((v) => typeof v !== 'string' || !v.trim()) ? <span title="บรรทัดว่าง = 0 แบบ ZORT">0.00</span> : <span title="ใส่ทั้งจำนวนและมูลค่าต่อหน่วยก่อน">—</span>) : fmtMoney(รวมบรรทัด)}</td>
                    <td className="pl-[9px] pr-0 !pt-[16px] text-left"><button type="button" onClick={() => setLines((v) => v.length <= 1 ? [{ ...BLANK }] : v.filter((_, j) => j !== i))}
                      className="text-[16px] text-[#4165ed] disabled:opacity-30" aria-label="ลบบรรทัด" title={lines.length <= 1 ? 'ล้างบรรทัดนี้ (ต้องมีอย่างน้อย 1 บรรทัด)' : 'ลบบรรทัด'}>✕</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setLines((v) => [...v, { ...BLANK }])} className="mt-[9px] ml-1 text-[15px] text-[#868e96]">＋ เพิ่มสินค้า</button>
        <div className="grid xl:grid-cols-[570px_1fr] gap-x-6 mt-[27px] border-t border-[#e9ecef] pt-[20px] text-[16px] text-[#3e3e3e]">{/* ภาพ ZORT 9 ธ.ค. 08:28: เส้นคั่น · ป้าย 16px ตัวหนา ไม่เยื้องซ้าย (สูตรเดียวกับสร้างใบเสนอราคา) */}
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-[129px_minmax(0,403px)] gap-x-[15px] items-start mb-[26px]">
              <span className="pt-1 font-semibold">ช่องทางจัดส่ง</span>
              <span aria-disabled="true" className="flex items-center justify-between h-[34px] mt-[5px] px-3 border border-[#ced4da] rounded-[4px] bg-white cursor-not-allowed" title={`ช่องทางจัดส่ง — ${เหตุช่องใบซื้อ}`}>ไม่ระบุ<span aria-hidden className="w-0 h-0 border-x-[4px] border-x-transparent border-t-[5px] border-t-[#343a40]" /></span>
            </div>
            <label className="grid grid-cols-1 sm:grid-cols-[129px_minmax(0,403px)] gap-x-[15px] items-start">
              <span className="pt-0 font-semibold">หมายเหตุ</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} className={`${FORM_INPUT} !h-[130px] resize-y`} />
            </label>
          </div>
          <div className="xl:pl-[49px] xl:pr-[13px]" title={เหตุช่องใบซื้อ}>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_246px] gap-x-[30px] items-start mt-[6px] mb-[20px]">
              <span className="sm:text-right font-semibold leading-[22px]">ส่วนลด</span>
              <input disabled aria-label="ส่วนลด (ยังส่งไม่ได้)" placeholder="จำนวนเงิน หรือ %" className="h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 text-right cursor-not-allowed" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_246px] gap-x-[30px] items-start">
              <span className="sm:text-right pt-0.5 relative -top-[3px]"><b>ค่าส่ง</b> <span className="text-[14px] text-[#868e96]">(ที่ถูกเก็บจากผู้ติดต่อ)</span>{/* ข้อความตามจอ ZORT /Buy/Add (เหมือน /Buy/Edit) */}
                <span aria-disabled="true" title={`ภาษีมูลค่าเพิ่มของค่าส่ง — ${เหตุช่องใบซื้อ}`} className="flex items-center justify-end gap-1 mt-1 text-[14px] cursor-not-allowed"><span role="checkbox" aria-checked="false" aria-disabled="true" onClick={() => alert(`ภาษีมูลค่าเพิ่มของค่าส่ง — ${เหตุช่องใบซื้อ}`)} className="w-[13px] h-[13px] shrink-0 border border-[#767676] rounded-[2px] bg-white cursor-pointer" />{/* 31 ธ.ค. วัด3 rc21m: ขอบเข้มแบบ ZORT (เดิม disabled จาง) */}ภาษีมูลค่าเพิ่ม</span></span>
              <input disabled aria-label="ค่าส่ง (ยังส่งไม่ได้)" placeholder="0.00" className="h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 text-right cursor-not-allowed" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_246px] gap-x-[30px] mt-[18px] leading-[34px]" title="ประเภทภาษีของใบยังส่งเข้า ZORT ไม่ได้ ⇒ จอไม่รู้ยอดก่อนภาษี/ภาษี — ดูเลขจริงที่ ZORT หลังบันทึก">
              {/* ไม่มีบรรทัดสินค้า = ยอดเป็นศูนย์แน่นอนทุกประเภทภาษี (ไม่ใช่ "ไม่รู้") ⇒ 0.00 แบบ ZORT · มีบรรทัดแล้วประเภทภาษีส่งไม่ได้ ⇒ — */}
              <span className="sm:text-right">มูลค่ารวมก่อนภาษี</span><span className="text-right pr-0">{ใบเปล่า ? '0.00' : '—'}</span>
              <span className="sm:text-right">ภาษีมูลค่าเพิ่ม (7%)</span><span className="text-right pr-0">{ใบเปล่า ? '0.00' : '—'}</span>
            </div>
            {/* รวมสุทธิ: เฉพาะเมื่อทุกบรรทัดใส่ราคา — ไม่ครบ = '—' (บรรทัดไม่มีราคา ZORT ไม่คิดให้ จะเป็น 0 ในใบจริง ดูคำเตือนด้านล่าง) */}
            <div className="flex justify-between items-center bg-[#e8ecef] h-[52px] px-4 mt-[12px] -mb-[4px] sm:-ml-[61px] sm:-mr-[16px] text-[16px] font-medium" title="ยอดที่จอคิดเอง = ผลรวม จำนวน × มูลค่าต่อหน่วย · ใบจริงเชื่อเลขของ ZORT">
              <span className="ml-auto mr-[40px] sm:mr-[160px] font-semibold text-[18px]">มูลค่ารวมสุทธิ</span>
              <span className="tabular-nums text-[21px] font-semibold w-[120px] text-right">{ใบเปล่า ? '0.00' : clean.length && priced === clean.length && บรรทัดค้าง === 0 ? fmtMoney(total) : '—'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* การ์ดข้อมูลการจัดส่งสินค้า (ZORT ใบซื้อมีแค่ วันที่ส่งสินค้า · Tracking No.) — ท่อยังไม่รับ ⇒ ปิด */}
      <div className="bg-white rounded-[6px] p-6 xl:!pl-[50px] xl:!pt-[18px] xl:!pb-[19px] mt-[30px] shadow-[0_3px_6px_#4165ed1a]">{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดนี้สูง 184 · 19 ธ.ค. หัว/ช่องลง 2 (pt 18 pb 19) */}
        <div className="pb-[3px]"><หัวมีไอคอน วงฟอร์ม รูป="🚚">ข้อมูลการจัดส่งสินค้า</หัวมีไอคอน></div>
        <div className="max-w-[560px]">
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} label="วันที่ส่งสินค้า" ชนิด="วันที่" />
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={0} ช่องกว้าง={315} label="Tracking No." />
        </div>
      </div>

      {/* การ์ดการชำระเงิน | คลังสินค้า/สาขา แบบ ZORT — ใบปกติส่งสถานะรอโอน (Pending) · แบบอย่างง่าย (?quick=1) = โอนทันที (Success) ⇒ วิทยุแสดงค่าที่ส่งจริง ปิดไว้ เปลี่ยนที่ลิงก์ สร้างอย่างง่าย */}
      <div className="bg-white rounded-[6px] p-6 xl:!pl-[50px] xl:!pt-[16px] xl:!pb-[20px] mt-[31px] shadow-[0_3px_6px_#4165ed1a] grid lg:grid-cols-2 xl:grid-cols-[523px_1fr] gap-x-6 text-[16px] text-[#3e3e3e]">{/* 6 ธ.ค. DOM ZORT /Buy/Add: การ์ดนี้ Boon 16 · บรรทัดอธิบาย 14 กว้าง 315 */}
        <div>
          <div className="pb-[3px]"><หัวมีไอคอน วงฟอร์ม รูป="฿">การชำระเงิน</หัวมีไอคอน></div>{/* 19 ธ.ค. ภาพ ZORT: หัวขึ้น 2 ป้ายลง 1 */}
          <div className="grid grid-cols-[161px_1fr] gap-x-3">
            <span className="font-medium">การชำระเงิน</span>
            <div>
              <p>{quick && paid.trim() ? <>จ่ายแล้ว {paid} ({paymentMethod || 'ยังไม่ระบุวิธี'}) — กรอกในกล่องสีเหลืองด้านบน</> : 'ไม่มี'}</p>
              <button type="button" disabled title="เพิ่มการชำระเงิน — ใบปกติยังส่งการจ่ายไม่ได้ · ใช้ สร้างอย่างง่าย (กล่องสีเหลือง) ถ้าจ่ายแล้ว"
                className="mt-[14px] h-[28px] w-[150px] border border-[#adb5bd] rounded-[4px] bg-white text-[12px] cursor-not-allowed">เพิ่มการชำระเงิน</button>
              <p className="mt-[12px] text-[14px] leading-[20px] text-[#868e96] max-w-[315px]">ใช้สำหรับบันทึกการชำระเงิน เพื่อแสดงสถานะการชำระเงินของรายการซื้อ</p>
            </div>
          </div>
        </div>
        <div>
          <div className="pb-[3px]"><หัวมีไอคอน วงฟอร์ม รูป="กล่องหน้าตรง">คลังสินค้า/สาขา</หัวมีไอคอน>{/* 1 ม.ค. 2570 c20: ภาพ ZORT s0745/z26 กล่องหน้าตรงเหมือนหัวสินค้า */}</div>
          <div className="grid grid-cols-[154px_1fr] xl:grid-cols-[181px_1fr] gap-x-3" title={`ค่าที่ส่งให้ ZORT: ${quick ? 'Success (โอนทันที)' : 'Pending (รอโอน)'} · คลังที่รับของ ${เหตุช่องใบซื้อ}`}>
            <span className="font-medium">การโอนสินค้า</span>
            <div>
              <label className="flex items-center gap-2"><วิทยุ on={!quick} เหตุ={`การโอนสินค้า: ใบนี้ส่งเป็น ${quick ? 'โอนทันที (Success)' : 'รอโอน (Pending)'} — เปลี่ยนได้ที่ลิงก์ สร้างอย่างง่าย`} />รอโอนสินค้า</label>
              <span aria-disabled="true" title={`คลังที่รับของ — ${เหตุช่องใบซื้อ}`} className="flex items-center justify-between w-[200px] h-[34px] mt-[7px] mb-[26px] ml-[25px] pl-[7px] pr-[10px] text-[14px] border border-[#ced4da] rounded-[4px] bg-white cursor-not-allowed">ไม่ระบุ<span aria-hidden className="w-0 h-0 border-x-[4px] border-x-transparent border-t-[5px] border-t-[#343a40]" /></span>
              <label className="flex items-center gap-2"><วิทยุ on={quick} เหตุ={`การโอนสินค้า: ใบนี้ส่งเป็น ${quick ? 'โอนทันที (Success)' : 'รอโอน (Pending)'} — เปลี่ยนได้ที่ลิงก์ สร้างอย่างง่าย`} />โอนทันทีเข้าคลังสินค้า</label>
            </div>
          </div>
        </div>
      </div>
      </>) : (
      <div>
      <TableWrap>
        <table className="w-full min-w-[640px]">
          <thead className="bg-white border-b border-gray-200">
            {/* 🔴 **ลอกหัวคอลัมน์จาก ZORT ของจริง** — อ่าน DOM สด `/Buy/Add` 4 ต.ค. 2569 ได้
                `รหัส` · `ชื่อสินค้า*` · `จำนวน*` · `มูลค่าต่อหน่วย*` · `ส่วนลดต่อหน่วย` · `รวม`
                ⇒ ของเราเคยใช้ "ราคาต่อหน่วย" (คนละคำ) และ **ไม่มีคอลัมน์ "รวม" เลย**
                🔄 เพิ่ม "รวม" แล้ว — คิดจาก จำนวน × มูลค่าต่อหน่วย ของบรรทัดนั้น (คำนวณบนจอ)
                ⚠️ **ส่วนลดต่อหน่วย ยังไม่ทำ** — ท่อส่งใบเข้า ZORT ยังไม่มีช่องส่วนลดรายบรรทัด
                   ใส่ช่องให้กรอกแล้วค่าไม่ถูกส่ง = ช่องหลอก ซึ่งแย่กว่าไม่มีช่อง
                   ⇒ เขียนบอกใต้ตารางแทน (ดูบรรทัด "ที่ยังไม่มีเทียบกับ ZORT")
                ⚠️ คงคำว่า "(SKU)" ต่อท้ายไว้ เพราะช่องนี้ต้องพิมพ์เอง — คนกรอกต้องรู้ว่าใส่อะไร */}
            <tr>
              <th className={TH}>รหัส (SKU)</th>
              <th className={TH}>ชื่อสินค้า*</th>
              <th className={THR} style={{ width: 110 }}>จำนวน*</th>
              <th className={THR} style={{ width: 150 }}>มูลค่าต่อหน่วย*</th>
              <th className={THR} style={{ width: 120 }}>รวม</th>
              <th className={TH} style={{ width: 52 }}></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i} className="border-b border-[#e8ecf8] last:border-0">
                <td className={TD}>
                  <input value={l.sku} onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, sku: e.target.value } : x))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-[12.5px]" placeholder="รหัสสินค้า" />
                </td>
                <td className={TD}>
                  <input value={l.name} onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, name: e.target.value } : x))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-[12.5px]" placeholder="ไม่ใส่ = ใช้ชื่อใน ZORT" />
                </td>
                <td className={TDR}>
                  <input value={l.qty} inputMode="numeric" onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, qty: e.target.value } : x))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-[12.5px] text-right" placeholder="0" />
                </td>
                <td className={TDR}>
                  <input value={l.price} inputMode="decimal" onChange={(e) => setLines((v) => v.map((x, j) => j === i ? { ...x, price: e.target.value } : x))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-[12.5px] text-right" placeholder="ไม่ใส่ = ZORT คิดเอง" />
                </td>
                {/* 🔴 **"รวม" ของบรรทัดที่กรอกไม่ครบต้องว่าง ห้ามเป็น 0**
                    0 อ่านว่า "ของฟรี" ซึ่งพาไปตัดสินใจผิด · ว่างอ่านว่า "ยังไม่ได้กรอก"
                    (กฎของโปรเจกต์: ไม่รู้ห้ามกลายเป็นศูนย์ที่ชั้นจอ) */}
                <td className={TDR}>
                  {(() => {
                    const q = Number(l.qty); const p2 = Number(l.price)
                    if (!l.qty.trim() || !l.price.trim() || !Number.isFinite(q) || !Number.isFinite(p2)) {
                      return <span className="text-[12.5px] text-gray-300" title="ใส่ทั้งจำนวนและมูลค่าต่อหน่วยก่อน จึงคิดยอดรวมได้">—</span>
                    }
                    return <span className="text-[12.5px] text-gray-700">{fmtMoney(q * p2)}</span>
                  })()}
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
      </div>
      )}

      {/* 🔴 **สี่ชิ้นที่ฟอร์ม ZORT มีแต่เรายังไม่มี — ต้องเขียน ไม่ใช่เงียบ**
          อ่าน DOM สด `/Buy/Add` 4 ต.ค. 2569: นอกจากคอลัมน์ ส่วนลดต่อหน่วย ยังมี
            · select `vattypeid` = ไม่มีภาษี · แยกภาษีมูลค่าเพิ่ม 7% · รวมภาษีมูลค่าเพิ่ม 7%
            · select `shippingchannelid` = ไม่ระบุ · Flash (เก็บเงินปลายทาง COD) · Flash express · ลูกค้ารับเอง
            · select `warehouseid0` = ไม่ระบุ · โกดัง · KLD · ANJ
          ⚠️ **ห้ามใส่ช่องพวกนี้ก่อนท่อรับ** — กรอกแล้วค่าไม่ถูกส่งเข้า ZORT คือช่องหลอก
             และเป็นช่องหลอกที่อันตราย เพราะคนจะเชื่อว่าตั้งภาษี/คลังไปแล้ว
          🔑 เขียนบนจอว่า ZORT ตั้งค่าอะไรได้ที่เราตั้งไม่ได้ ⇒ คนรู้ว่าต้องไปตั้งที่ ZORT */}
      <ZortLookFold tone="gray" สรุป="ⓘ ช่องที่ฟอร์มนี้ยังตั้งไม่ได้เทียบกับ ZORT">
      <p className="text-[11.5px] text-gray-500 mt-2 leading-relaxed">
        ℹ️ <b>ที่ฟอร์มนี้ยังตั้งไม่ได้เทียบกับ ZORT</b> (วัดจอ `/Buy/Add` เมื่อ 4 ต.ค. 2569) —
        {' '}<b>ส่วนลดต่อหน่วย</b> (รายบรรทัด) · <b>ชนิดภาษี</b> (ไม่มีภาษี / แยก VAT 7% / รวม VAT 7%)
        {' '}· <b>ช่องทางจัดส่ง</b> · <b>คลังที่รับของ</b>
        {' '}⇒ ท่อส่งใบเข้า ZORT ยังไม่รับสี่ช่องนี้ · <b>ใส่ช่องให้กรอกแล้วค่าไม่ถูกส่ง = ช่องหลอก</b>
        {' '}· ใบที่ต้องระบุค่าเหล่านี้ให้สร้างที่ ZORT โดยตรง
      </p>
      </ZortLookFold>

      <div className={`flex flex-wrap items-center justify-between gap-3 mt-3 ${เหมือนZORT ? 'hidden' : ''}`}>{/* โหมด ZORT: เพิ่มสินค้า+ยอดรวมอยู่ในการ์ดสินค้าแล้ว */}
        <BtnGhost onClick={() => setLines((v) => [...v, { ...BLANK }])}>+ เพิ่มบรรทัด</BtnGhost>
        {/* ⚠️ ยอดรวมประกาศขอบเขต — บรรทัดที่ไม่ใส่ราคาไม่ถูกนับ */}
        <span className={FORM_LABEL}>
          {clean.length === 0 ? <span className="text-gray-400">ยังไม่มีบรรทัดที่ใช้ได้</span>
            : priced === clean.length ? <>รวม <b>{fmtMoney(total)}</b> ({clean.length} บรรทัด)</>
              : <>รวมเฉพาะ <b>{priced}</b> บรรทัดที่ใส่ราคา = <b>{fmtMoney(total)}</b></>}
        </span>
      </div>

      {/* 🔴 ข้อความเดิมตรงนี้เขียนว่า "ปล่อยให้ ZORT คิดเอง" — **ไม่จริง** (แก้ 14 ก.ย. 2569)
          กฎที่พิสูจน์แล้ว [[zort-sends-all-money-fields]]: ZORT ไม่คิดเงินให้สักชั้น
          ต้องส่งครบ pricepernumber → totalprice → amount · ขาดชั้นไหนใบเป็น 0 บาทเงียบ ๆ
          (ยิงโหมดซ้อมของจริงดูแล้ว 14 ก.ย. — บรรทัดที่ไม่ใส่ราคาถูกส่งไปโดยไม่มีช่องราคาเลย
           และทั้งใบไม่มี amount หัวใบ · ท่อจงใจไม่ส่ง ดีกว่าส่งศูนย์)
          ⚠️ ปุ่มส่งจริงเปิดแล้ว (14 ก.ย. 2569) ⇒ คำเตือนนี้คือด่านสุดท้ายก่อนส่งใบ 0 บาทเข้า ZORT
             ใบที่ส่งแล้วแก้ไม่ได้ ต้องยกเลิกทั้งใบ */}
      {clean.length > 0 && priced < clean.length && (
        <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mt-3 leading-relaxed">
          ⚠️ <b>มี {clean.length - priced} บรรทัดที่ยังไม่ใส่ราคา</b> — <b>ZORT ไม่คิดราคาให้เอง</b>
          {' '}ถ้าส่งจริง บรรทัดพวกนั้นจะกลายเป็น <b>0 บาท</b> และใบนี้จะ<b>ไม่มียอดรวมหัวใบ</b>
          {' '}· ZORT <b>ไม่มีเส้นแก้ใบสั่งซื้อ</b> ใบที่ผิดต้องยกเลิกทั้งใบแล้วทำใหม่
        </div>
      )}

      {err && <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mt-3">{err}</div>}
      {/* 🔴 เทียบยอดที่ท่อคิดกับยอดที่จอคิด — ZORT ไม่คิดเงินให้สักชั้น
          จอนี้ปล่อยให้บรรทัดไม่มีราคาได้ ⇒ linesTotal:null เป็นเรื่องปกติ **ไม่ใช่ความผิด**
          จึงไม่ส่ง requiresPrice (ต่างจากจอขาย/จอคืนของที่บังคับราคาทุกบรรทัด) */}
      <LinesTotalCheck res={res} ourTotal={total} />

      <WriteResult r={res} />

      {/* 6 ธ.ค.: บรรทัดเตือนแก้ไม่ได้ อยู่เหนือปุ่มบันทึก — อ่านก่อนส่ง และแถบเหลืองที่ลอยเหนือท้ายเว็บไม่ทับ (เดิมใต้ปุ่มแล้วโดนทับ) */}
      <div data-zone={เหมือนZORT ? 'บรรทัดเตือนใบซื้อส่งแล้วแก้ไม่ได้ (CEO 1206-080900 · 6 ธ.ค.)' : undefined} className={เหมือนZORT ? 'w-fit' : ''}>
      <ZortLookFold tone="amber" สรุป="⚠️ ใบสั่งซื้อที่ส่งแล้วแก้ผ่านระบบไม่ได้ ทำให้ถูกตั้งแต่แรก">
      <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
        เลขอ้างอิง <b>{ref}</b> สร้างครั้งเดียวตอนเปิดหน้า ใช้เป็นตัวกันส่งซ้ำ — อยากสร้างใบใหม่ให้เปิดหน้านี้ใหม่ ·
        ⚠️ ZORT <b>ไม่มีเส้นแก้ใบสั่งซื้อที่ยืนยันแล้ว</b> (ยิงตรวจ 6 ก.ย. 2569: UpdatePurchaseOrder ตอบ 404
        {' '}· พบชื่อ EditPurchaseOrder อยู่จริงแต่ยังไม่มีใครยิงจริง) ⇒
        ระหว่างนี้ถือว่า <b>ทำใบให้ถูกตั้งแต่แรก</b>
      </p>
      </ZortLookFold>
      </div>
      {เหมือนZORT ? (
        /* CEO 1206-082600 ทาง 2: ท้ายฟอร์มแบบ ZORT — ข้างในทดลองส่งก่อนเสมอ แล้วยืนยันในกล่อง (ดู ZortSaveBar) */
        <ZortSaveBar backHref="/core/purchases" ห่างบน={12} busy={busy} dryOk={dryOk}
          runDry={() => send(false)} sendReal={() => send(true)} err={err}
          realBlocked={!REAL_SEND_ENABLED ? <><b>ยังไม่เปิดให้ส่งจริง</b> — {เหตุที่ยังไม่เปิด('purchases/new')}</>
            : quick ? <><b>แบบอย่างง่ายยังไม่เปิดส่งจริง</b> — ใบนี้บันทึกเป็น &ldquo;สำเร็จ&rdquo; (รับของเข้าคลังทันที) · ใช้แบบปกติแทน</> : undefined}
          summary={<>
            <p>ผู้ขาย: <b>{vendor.trim() || '—'}</b> · {clean.length.toLocaleString('th-TH')} บรรทัด
              {' '}· ยอดตามราคาที่ใส่ <b>{total.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
              {priced < clean.length && <span className="text-amber-800"> · ⚠️ ไม่ใส่ราคา {clean.length - priced} บรรทัด (จะเป็น 0 บาทใน ZORT)</span>}</p>
            {note.trim() && <p className="text-gray-600 mt-1">หมายเหตุ: {note.trim()}</p>}
            <p className="text-gray-500 mt-1">เลขอ้างอิง (กันส่งซ้ำ): {ref}</p>
            <div className="mt-2"><WriteResult r={res} /></div>
          </>} />
      ) : null}
      {/* ภาพ ZORT 19 ธ.ค.: ปุ่ม→ท้ายเว็บยาวกว่าของเรา 3px (ปุ่มขึ้นมา 4 ตาม ZORT แล้ว ท้ายเว็บไม่ตาม) */}
      {เหมือนZORT ? <div aria-hidden className="h-[3px]" /> : (
      <div className="flex flex-wrap items-center gap-3 mt-4">
        <button onClick={() => send(false)} disabled={busy}
          className="text-[14px] font-semibold text-gray-800 bg-white border-2 border-gray-300 rounded-full px-6 py-2 disabled:opacity-50 hover:bg-gray-50">
          {busy ? 'กำลังส่ง…' : '🧪 ทดลองส่ง (ยังไม่เข้า ZORT)'}
        </button>
        {/* 🔴 ส่งจริงได้เฉพาะใบปกติ (Pending) — โหมดอย่างง่าย (?quick=1) ส่ง status Success = รับของเข้าคลังทันที
            ยังไม่เคยยิงจริงและยกเลิกใบที่รับของแล้วผ่านท่อไม่ได้ ⇒ ปิดไว้แยก (งานกระดาน t_mu1bh3s7 · 14 ก.ย. 2569) */}
        <PillSend พร้อมส่งจริง={dryOk && REAL_SEND_ENABLED && !quick} กำลังส่ง={busy}
          onClick={() => send(true)}>ส่งจริงเข้า ZORT</PillSend>
        {!REAL_SEND_ENABLED
          ? <span className="text-[12.5px] text-amber-800"><b>ยังไม่เปิดให้ส่งจริง</b> — {เหตุที่ยังไม่เปิด('purchases/new')}</span>
          : quick
            ? <span className="text-[12.5px] text-amber-800"><b>แบบอย่างง่ายยังไม่เปิดส่งจริง</b> — ใบนี้บันทึกเป็น &ldquo;สำเร็จ&rdquo; ซึ่งรับของเข้าคลังทันทีและยกเลิกจากที่นี่ไม่ได้ · ใช้ <a href="/core/purchases/new" className="underline">สร้างใบสั่งซื้อแบบปกติ</a> แทน</span>
            : !dryOk && <span className="text-[12.5px] text-gray-500">{okDry === '' ? 'ต้องกดทดลองส่งให้ผ่านก่อน' : 'เนื้อหาเปลี่ยนหลังทดลองส่ง — ต้องทดลองใหม่'}</span>}
      </div>
      )}

      {/* โซนบรรทัดเตือน (คลาส CEO 1206-080900 · 6 ธ.ค.) — กล่อง = ตัวบรรทัด */}

    </div>
  )
}

/** เหตุของช่องที่ปิดในโหมดเหมือน ZORT — ที่เดียว (อ่านจาก body ที่จอนี้ส่ง addpo: vendor · note · items · และ status/paid/paymentMethod ในแบบง่าย) */
const เหตุช่องใบซื้อ = 'ท่อสร้างใบสั่งซื้อ (addpo) ส่งได้แค่ ชื่อผู้ขาย · หมายเหตุ · รายการสินค้า (แบบง่ายส่งสถานะกับยอดจ่ายเพิ่ม) — ช่องนี้ยังส่งเข้า ZORT ไม่ได้'

/** วิทยุหน้าตาปกติแบบ ZORT (31 ธ.ค. วัด3: ของเดิม disabled เป็นสีเทา ภาพ ZORT ขาว/น้ำเงิน) · เปลี่ยนค่าไม่ได้ ⇒ กดแล้วบอกเหตุ ไม่ยิงอะไร */
function วิทยุ({ on, เหตุ }: { on: boolean; เหตุ: string }) {
  return <span role="radio" aria-checked={on} aria-disabled="true" title={เหตุ} onClick={() => alert(เหตุ)} className={`w-[13px] h-[13px] shrink-0 rounded-full border bg-white grid place-items-center cursor-pointer ${on ? 'border-[#0075ff]' : 'border-[#767676]'}`}>{on && <span className="w-[7px] h-[7px] rounded-full bg-[#0075ff]" />}</span>
}

export default function NewPurchaseOrderPage() {
  // useSearchParams ต้องอยู่ใน Suspense ไม่งั้น build ของ Next ตก (กติกาเดียวกับจอ moves)
  return (
    <Suspense fallback={<div className="p-6 text-[12.5px] text-gray-500">กำลังโหลด...</div>}>
      <NewPurchaseOrderInner />
    </Suspense>
  )
}
