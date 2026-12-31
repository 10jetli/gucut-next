'use client'
// ใบโอนรายใบ — เปิดจากเลขที่ใบในจอรายการโอน (กวาดคลาส "ZORT กดได้เราไม่" 8 ก.ย. 2569)
// เส้น: ?transfer=<id ZORT ไม่ใช่เลขที่ใบ> → {live, number, status, date, from, to, tracking,
//   lines:[{sku,name,qty}]|null, fields} — โครงจากซอร์สท่อจริง getTransferDetail
// ⚠️ สามสถานะบรรทัดสินค้า: null = ZORT ไม่ส่งช่องบรรทัดมา · [] = ใบนี้ไม่มีของ — คนละคำ
import ZortChatCard from '@/components/zort/ZortChatCard'
import ZortCardTitle, { ลายในวง } from '@/components/zort/ZortCardTitle'
import { useSkuImages, pickImage, type SkuImageFields } from '@/lib/sku-images'
import AttachLinkOff from '@/components/zort/AttachLinkOff'
import { DETAIL_BTN_OFF } from '@/components/zort/headBtn'
import PrintSheet, { PrintBlocked } from '@/components/zort/PrintSheet'
import { ชื่อคลังจากคำตอบ } from '@/lib/warehouse-names'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { TRANSFER_STATUS, zortWord } from '@/lib/zort-words'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
import { docErrorView, isDocFail, type DocFail, type DocErrorView } from '@/lib/doc-error'
import { PageHead, Pill, TableWrap, TH, TD, TH_NO, TD_NO, thaiDate, RowMenu, PILL_ZORT_CLASS , ZORT_ICON_BG, ZORT_BLUE, DETAIL_BTN } from '@/components/zort'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ไอคอนZ from '@/components/zort/ZortIcon'

interface Line {
  unit?: string | null; sku?: string; name?: string; qty?: number }
interface Resp {
  live?: boolean; number?: string; status?: string; date?: string
  from?: string; to?: string; tracking?: string
  /** ท่อ ?transfer= ส่ง note (description ของ ZORT) แล้ว — 4cbecd7c · ไม่มี/ว่าง = ไม่รู้ */
  note?: string | null
  lines?: Line[] | null; fields?: string[]; error?: string; skip?: string
}

/** รหัสคลัง → ชื่อคลัง (กติกาเดียวกับจอรายการโอน)
 *  ไม่มีค่า = "—" (ปกติของใบประเภท "ปรับ") · แปลงไม่ได้ = โชว์รหัสเดิมพร้อมวงเล็บบอกว่าเป็นรหัส */
function wh(code: string | undefined, names: Record<string, string>) {
  const c = String(code ?? '').trim()
  if (!c) return <span className="text-gray-400">—</span>
  const n = names[c]
  /* โหมดเหมือน ZORT: ชื่อคลังอย่างเดียว (จอ ZORT ไม่ต่อท้ายรหัส) · รหัสยังดูได้จาก title */
  return <span className="text-gray-800" title={c}>{n ? (เหมือนZORT ? n : `${n} (${c})`) : c}</span>
}

function Inner() {
  const imgOf = useSkuImages()
  const id = useSearchParams().get('id') ?? ''
  const [d, setD] = useState<Resp | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  /* 🔴 **สาเหตุที่ล้มเหลว แยกสามแบบ** (ท่อ gucut-web 01f7b9f · 15 ก.ย. 2569)
     เดิมทุกแบบขึ้นข้อความเดียวกัน ⇒ คนอ่านเดาเองว่า "ไม่มีใบนี้" ซึ่งผิดได้ทั้งสองทาง
     ⚠️ คำตอบที่ล้มเหลว **มาเป็น HTTP 200 + ok:false** ⇒ ดูแต่ res.ok ไม่พอ (ยิงเห็นเองแล้ว) */
  const [why, setWhy] = useState<DocErrorView | null>(null)
  /* 🔴 **จอรายการโอนจดกับดักนี้ไว้เองตั้งแต่ต้น แต่จอรายละเอียดไม่ได้รับบทเรียนตามมา**
     (เจอกับของจริง 14 ก.ย. 2569 · ใบ TF-202609002)
     ท่อส่ง **รหัสคลัง** มา (NEW · KLD · ANJ) ส่วน ZORT แสดง **ชื่อคลัง** ("โกดัง")
     ⇒ จอรายการแปลงแล้วขึ้นว่า "ไป โกดัง" · จอนี้ไม่แปลง ขึ้นว่า "→ NEW"
     ⇒ **ใบเดียวกัน สองจอบอกปลายทางคนละชื่อ** คนกดสลับไปมาแล้วนึกว่าคนละใบ
     ⚠️ ดึงชื่อไม่ได้ = โชว์รหัสดิบ **แต่ต้องบอกว่านี่คือรหัส** ไม่ใช่ปล่อยให้อ่านเป็นชื่อ */
  const [names, setNames] = useState<Record<string, string>>({})
  const [whErr, setWhErr] = useState(false)
  /* 🖼️ รูปสินค้าในแถว — แผนที่ sku-images.json ไม่มีทุก SKU (เช่น Bar NW 18) ⇒ ถามแถวสต็อกของ SKU นั้น (imageFile ย่อในถังเรา เส้นเดียวกับจอสินค้า)
     ZORT วางรูปข้างชื่อสินค้า (ภาพ z2812b/z114 28 ธ.ค.) · ถามไม่ได้/ไม่มีรูป = ไม่วาดรูป (ไม่ใส่รูปอื่นแทน) */
  const [รูปสต็อก, setรูปสต็อก] = useState<Record<string, SkuImageFields>>({})
  useEffect(() => {
    const skus = Array.from(new Set((d?.lines ?? []).map((l) => String(l.sku ?? '').trim()).filter(Boolean))).filter((s) => !imgOf(s)).slice(0, 30)
    if (!skus.length) return
    let alive = true
    Promise.all(skus.map((s) => fetch(`/api/web/core?list=stock&q=${encodeURIComponent(s)}&limit=20`).then((r) => r.json()).catch(() => null)
      .then((j) => { const rows: (SkuImageFields & { sku?: string })[] = Array.isArray(j?.rows) ? j.rows : []; return [s, rows.find((r) => r.sku === s) ?? null] as const })))
      .then((คู่) => { if (alive) setรูปสต็อก(Object.fromEntries(คู่.filter(([, r]) => r).map(([s, r]) => [s, r as SkuImageFields]))) })
    return () => { alive = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d])

  const load = useCallback(async () => {
    if (!id) { setError('ไม่ได้ระบุใบ (ต้องเปิดจากจอรายการโอน)'); setLoading(false); return }
    setLoading(true); setError(''); setWhy(null)
    try {
      const res = await fetch(`/api/web/core?transfer=${encodeURIComponent(id)}`)
      const j = (await res.json().catch(() => null)) as Resp | null
      if (j === null) throw new Error(`อ่านคำตอบไม่ออก (HTTP ${res.status})`)
      if (typeof j.skip === 'string') throw new Error(SKIP + j.skip)
      if (isDocFail(j, res.ok)) {
        const v = docErrorView(j as DocFail, res.status)
        setWhy(v)
        throw new Error(v.text)
      }
      setD(j)
      const w = await fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null)
      const ชื่อ = ชื่อคลังจากคำตอบ(w)
      setNames(ชื่อ.names)
      setWhErr(ชื่อ.อ่านไม่ได้)
    } catch (e) { setError(String(e instanceof Error ? e.message : e)) } finally { setLoading(false) }
  }, [id])
  useEffect(() => { load() }, [load])

  /* 🛡️ ด่านกัน "ท่อส่งของผิดชั้น" — เก็บถาวร (เหตุผลเต็มอยู่ในจอใบเสนอราคา)
     เคยเกิดจริง 9 ก.ย. 2569: number กลายเป็นจำนวนสินค้า (37/148/11) · ท่อแก้แล้วที่ 6ab53c6 */
  const LINE_ONLY = ['sku', 'productid', 'pricepernumber', 'bundleitemid']
  const wrongLevel = (d?.fields ?? []).some((f) => LINE_ONLY.includes(String(f).toLowerCase()))
  /* 🖨 มาจากเมนู ⋮ "พิมพ์เอกสาร" ของรายการโอน (?print=1) ⇒ อ่านใบครบแล้วเปิดหน้าต่างพิมพ์ให้เลย (ครั้งเดียว) · อ่านไม่ครบ = ไม่พิมพ์ */
  const พิมพ์ทันที = useSearchParams().get('print') === '1'
  const [พิมพ์แล้ว, setพิมพ์แล้ว] = useState(false)
  const พิมพ์ได้ = !!d && !wrongLevel && Array.isArray(d.lines)
  useEffect(() => {
    if (!พิมพ์ทันที || พิมพ์แล้ว || loading || !พิมพ์ได้) return
    setพิมพ์แล้ว(true)
    const t = setTimeout(() => window.print(), 600)
    return () => clearTimeout(t)
  }, [พิมพ์ทันที, พิมพ์แล้ว, loading, พิมพ์ได้])

  return (
    <>
    {!(d && !wrongLevel && Array.isArray(d.lines)) && <PrintBlocked เหตุ={loading ? 'กำลังอ่านใบ' : !d ? 'อ่านใบไม่สำเร็จ' : wrongLevel ? 'ข้อมูลใบจากท่อผิดชั้น' : 'ท่อไม่ส่งบรรทัดสินค้ามา (ไม่รู้ ≠ ไม่มีสินค้า)'} />}
    {d && !wrongLevel && Array.isArray(d.lines) && (
      <PrintSheet สถานะ={d.status ? zortWord(TRANSFER_STATUS, d.status).text || d.status : ''} ยกเลิก={String(d.status ?? '').trim().toLowerCase() === 'voided'} title="ใบโอนสินค้า" number={d.number ?? ''} date={d.date ? thaiDate(d.date, 'เต็ม') : ''}
        party={([['จาก', d.from], ['ไป', d.to]] as const).map(([k, c]) => { const r = String(c ?? '').trim(); return [k, r ? (names[r] ? `${names[r]} (${r})` : r) : ''] as [string, string] })} money={false} note={d.note ?? null}
        rows={d.lines.map((l) => ({ sku: l.sku ?? null, name: l.name ?? null, unit: l.unit ?? null, qty: typeof l.qty === 'number' ? l.qty.toLocaleString('th-TH') : '—' }))} />
    )}
    <div className={`p-4 md:p-6 print:hidden ${เหมือนZORT ? 'md:!pr-[39px]' : 'max-w-[860px]'}`}>{/* ภาพ z2812b/z114 28 ธ.ค.: การ์ด ZORT จบที่ x1395 ของเรา x1410 */}
      {/* 📐 โหมดเหมือน ZORT (วัดเทียบ /Warehouse/TransferDetails 19 ต.ค. 2569 · TF-202610025): ลิงก์กลับ Kanit 14 · จอกว้างเต็ม */}
      <p className={เหมือนZORT ? "font-['Kanit',sans-serif] text-[14px] pt-px mb-[1px]" : 'text-[12.5px] mb-2'}><Link href="/core/transfers" className="text-[#337ab7] hover:underline"><span className={เหมือนZORT ? 'mr-[5px]' : ''}>‹</span> รายการโอนสินค้า</Link>{/* ภาพ z2812b/z114: ลิงก์กลับ y86 ตัวหนังสือเริ่ม x244 · หัวจอ y105 */}</p>
      {/* หัวจอตาม ZORT: "รายละเอียดรายการโอนสินค้า" · เลขที่ใบอยู่ในช่อง "รายการ" ข้างล่าง (อ่านจอจริง 16 ต.ค. 2569) */}
      <PageHead title="รายละเอียดรายการโอนสินค้า"
        summary={เหมือนZORT
          ? <span className="inline-flex items-center gap-3">
            {/* 📏 ZORT วางลิงก์ แนบไฟล์ ใต้หัวจอ (DOM 20 ต.ค. 2569: Kanit 12 #868e96) · ของเรายังแนบไม่ได้ (เขียนกลับ ZORT) ⇒ สีเดียวกันแต่กดไม่ได้ เหตุใน title */}
            <AttachLinkOff />
            <span className="text-gray-400 cursor-help text-[14px]" title="ดึงสดจาก ZORT รายใบ — ไม่ใช่กระจก">ⓘ</span>
          </span>
          : <span className="text-gray-400">ดึงสดจาก ZORT รายใบ — ไม่ใช่กระจก</span>}
        /* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — ZORT /Warehouse/TransferDetails ไม่มี · แถบปุ่มแบบ ZORT อยู่ข้างล่าง */ />

      {/* 🧰 แถบปุ่มแบบ ZORT /Warehouse/TransferDetails (อ่านปุ่ม+เมนูจาก HTML 16 ต.ค. 2569 · ไม่ได้กด)
          คำสั่ง ▾ (คัดลอก · เพิ่ม Tag · แก้ไข · ยกเลิกรายการ) · พิมพ์เอกสาร — ทุกข้อต้องเขียนกลับ ZORT หรือยังไม่มีหน้าพิมพ์ ⇒ สีเทาพร้อมเหตุ */}
      {d && !wrongLevel && (
        <div className={`flex flex-wrap items-center gap-2 mb-4 ${เหมือนZORT ? 'mt-[27px] [&>span:first-child>button]:!pr-[9px]' : ''}`} /* 📐 โหมดเหมือน ZORT: แถบปุ่มที่ y=194 เท่า ZORT (วัด DOM 19 ต.ค. 2569 · margin ยุบรวมกับ mb หัวจอ ⇒ ใส่ระยะเต็ม) */>
          <RowMenu label="คำสั่ง" แถวคั่น กว้าง={160} items={([
            ['คัดลอก', 'ยังทำไม่ได้ — สร้างใบโอนใหม่จากใบนี้ยังไม่มี'],
            ['เพิ่ม Tag', 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT'],
            ['แก้ไข', ''],
            ['ยกเลิกรายการ', 'ยังทำไม่ได้ — ยกเลิกใบต้องทำใน ZORT (ย้อนไม่ได้)'],
          ] as const).map(([label, disabled]) => label === 'แก้ไข'
            /* 6 ธ.ค.: แก้ไข → หน้าแก้ไขแบบ ZORT (/core/transfers/edit · ช่องปิด+เตือน เพราะแก้ต้องเขียนกลับ ZORT) */
            ? { label, onClick: () => { window.location.href = `/core/transfers/edit?id=${encodeURIComponent(id)}` } }
            : { label, disabled })} />
          {/* 📏 โหมดเหมือน ZORT: ปุ่มขนาดเดียวกับ คำสั่ง (DOM 20 ต.ค. 2569: สูง 39 Kanit 14 ช่องใน 8/12 ขอบ 0.8 #adb5bd) แต่ตัวจาง = กดไม่ได้ */}
          {/* ภาพ z2812b/z114 28 ธ.ค.: ปุ่ม คำสั่ง x230–299 · พิมพ์เอกสาร x308–423 */}
          {/* 🖨 CEO ใบ 1208-004802: พิมพ์ใบโอนจากข้อมูลที่จออ่านแล้ว (PrintSheet · ไม่มีราคา) */}
          {d && !wrongLevel && Array.isArray(d.lines)
            ? <button type="button" onClick={() => window.print()} title="พิมพ์ใบโอนสินค้าจากข้อมูลที่จออ่านมา" className={`${DETAIL_BTN} ${เหมือนZORT ? '!pl-[10px] !pr-[13px]' : ''}`}>{เหมือนZORT ? <ไอคอนพิมพ์ /> : <span>🖨</span>} พิมพ์เอกสาร</button>
            : <span aria-disabled="true" title="พิมพ์ไม่ได้ — ยังอ่านใบ/บรรทัดสินค้าไม่สำเร็จ (ไม่รู้ ≠ ไม่มีสินค้า)" className={DETAIL_BTN_OFF}>🖨 พิมพ์เอกสาร</span>}
          {/* c21 31 ธ.ค. (ส้ม แถว 114): ปุ่มที่ยังทำไม่ได้ = สีปกติ กดแล้วบอกเหตุ (ไม่ยิงอะไร) */}
          <button type="button" onClick={() => alert('ยังทำไม่ได้ — ประวัติการแก้ใบเก็บอยู่ที่ ZORT (/User/activitylog) กระจกไม่ได้เก็บ')} title="ยังทำไม่ได้ — ประวัติการแก้ใบเก็บอยู่ที่ ZORT (/User/activitylog) กระจกไม่ได้เก็บ"
            className={DETAIL_BTN}>ดูกิจกรรมของรายการ</button>
          {!เหมือนZORT && <span aria-disabled="true" title="ยังทำไม่ได้ — แนบไฟล์เข้าใบใน ZORT = เขียนกลับ"
            className="text-[12.5px] text-gray-300 cursor-not-allowed">📎 แนบไฟล์</span>}
        </div>
      )}

      {/* 🔴 กล่องนี้ต้องบอก **สามอย่างที่ต่างกัน** ไม่ใช่ประโยคเดียวคลุมทุกกรณี
             · เลขผิดรูป ⇒ ยังไม่ได้ถาม ZORT เลย  · ติดต่อ ZORT ไม่ได้ ⇒ ยังไม่รู้ว่ามีใบไหม
             · ZORT ตอบแต่ไม่ส่งใบ ⇒ อาจเลขผิดหรือไม่มีใบ — **ห้ามฟันว่า "ไม่มีใบนี้"** */}
      {error && why && (
        <ErrorBox title={why.title}>
          {why.text}
          <br /><span className="text-[12.5px] text-gray-700">⇒ {why.next}</span>
          {why.raw && why.raw !== why.text && (
            <><br /><span className="text-[11.5px] text-gray-500">ข้อความจากระบบ: {why.raw}</span></>
          )}
        </ErrorBox>
      )}
      {error && !why && <ErrorBox title={isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้' : 'ดึงใบโอนไม่ได้'}>{error}</ErrorBox>}
      {loading && <LoadingState />}

      {!loading && !error && d && wrongLevel && (
        <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2.5 mb-4 text-[12.5px] text-red-800">
          <b>ท่อส่งข้อมูลผิดชั้น — ค่าในใบนี้เชื่อไม่ได้</b>
          <p className="mt-1 text-[11.5px] text-red-700">
            สิ่งที่ได้กลับมาเป็น<b>บรรทัดสินค้าบรรทัดเดียว</b> ไม่ใช่หัวใบ (เห็นจากช่อง sku · productid
            ที่ติดมากับหัวใบ) ⇒ เลขที่ใบด้านบนคือ<b>จำนวนสินค้าในบรรทัด</b> ไม่ใช่เลขที่ใบ ·
            แจ้งฝั่งท่อทันที แล้วดูใบจริงที่ ZORT ไปก่อน
          </p>
        </div>
      )}

      {/* 🔴 ตอบ 200 แต่ไม่มีแม้แต่เลขที่ใบ = **ท่อตอบไม่ครบ ไม่ใช่ใบว่าง**
          เจอด้วยท่อปลอมโหมด partialgood (9 ก.ย. 2569): ทุกช่องขึ้นขีดสวยงาม
          อ่านแล้วเหมือนใบที่ไม่มีข้อมูล ทั้งที่ความจริงคือยังไม่ได้อะไรมาเลย */}
      {!loading && !error && d && !wrongLevel && !d.number && (
        <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2.5 mb-4 text-[12.5px] text-red-800">
          <b>ท่อตอบมาไม่ครบ — ไม่มีแม้แต่เลขที่ใบ</b>
          <p className="mt-1 text-[11.5px] text-red-700">
            ช่องที่ขึ้นขีดข้างล่างคือ &ldquo;ยังไม่ได้ข้อมูล&rdquo; ไม่ใช่ &ldquo;ใบนี้ไม่มีข้อมูล&rdquo; ·
            กดรีเฟรชอีกครั้ง ถ้ายังเหมือนเดิมให้ดูใบจริงที่ ZORT
          </p>
        </div>
      )}

      {!loading && !error && d && !wrongLevel && (
        <>
          {เหมือนZORT && (
            /* 📐 โหมดเหมือน ZORT: การ์ดสถานะ "การโอนสินค้า" (ครึ่งแถว) → การ์ดข้อมูล (หัว Kanit 20 · ป้าย/ค่า Boon 16)
               ZORT มีคอลัมน์ "ผู้ติดต่อ" (ผู้สร้างรายการ) ด้วย — ท่อไม่ส่งผู้สร้าง ⇒ 20 ต.ค. 2569 ใส่คอลัมน์แล้วแต่ค่าเป็นขีดพร้อมเหตุใน title (ไม่เดาชื่อ) */
            <>
              {/* 📏 ZORT การ์ดสถานะต่ำกว่าแถวปุ่ม 30 · ของเรา 20 (ภาพ 20 ต.ค. 2569) ⇒ เติมช่องบน 8 CSS — ใช้ padding เพราะ margin ยุบรวมกับแถวปุ่ม */}
              <div className="mb-[30px] pt-2 grid gap-[30px] md:grid-cols-2">
                <div className="bg-white rounded-[6px] p-5 flex items-center justify-between">
                  <span aria-hidden className="w-[47px] h-[47px] ml-[7px] rounded-full grid place-items-center text-[22px] font-semibold" style={{ background: ZORT_ICON_BG, color: ZORT_BLUE }}>{/* ZORT ใช้ไอคอนเหรียญในการ์ดนี้ (ภาพ TF-202610025 21 ต.ค. 2569) */}<ลายในวง><ไอคอนZ k={เหมือนZORT ? '฿' : '⇄'} size={24} /></ลายในวง></span>
                  <div className="text-right">
                    <h2 className="font-['Boon',sans-serif] text-[14px] font-medium text-[#868e96] m-0 -mt-[2px]">การโอนสินค้า</h2>
                    {/* 📏 DOM ZORT 20 ต.ค. 2569: การ์ดสูง 88 · ป้ายสถานะสูง 24 · ภาพ 9 ธ.ค.: ตัวป้าย 18 หนากลาง ช่องข้าง 13 · หัวสูงกว่า 2 · วงไอคอน 47 เยื้องขวา 7 */}
                    <div className="mt-[6px]">
                      <span className={`inline-block rounded-[24px] px-[13px] py-1 text-[18px] font-medium leading-4 ${PILL_ZORT_CLASS(d.status === 'Success' ? 'green' : 'orange')}`}>
                        {zortWord(TRANSFER_STATUS, d.status).text || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              {/* 📏 DOM /Warehouse/TransferDetails 20 ต.ค. 2569: กล่อง ช่องใน 20 · คอลัมน์ข้อมูลครึ่งกล่อง ช่องใน 15+30 ⇒ ตัวหนังสือห่างขอบกล่อง 50
                   แถว ป้าย 1/3 (104) | ค่า 2/3 ช่องในข้างละ 15 · วันที่เดือนเต็มแบบ ZORT (13 ตุลาคม 2569)
                   แถวสูง 23 ห่างกัน 31 (วัดซ้ำ 20 ต.ค. 20:3x) ⇒ py-1 */}
              {/* 📏 ภาพ 21 ต.ค. 2569: หัว ข้อมูล/ผู้ติดต่อ ZORT ห่างขอบบนกล่อง 42 ของเรา 36 ⇒ ช่องในบน 26 (เดิม 20) */}
              <section className="mb-[30px] bg-white rounded-[6px] px-5 pt-[26px] pb-[24px]">
                {/* 📐 ZORT แบ่งกล่องสองคอลัมน์: ข้อมูล | ผู้ติดต่อ (ผู้สร้างรายการ) — ภาพ TF-202610025 20 ต.ค. 2569 */}
                <div className="md:grid md:grid-cols-2">
                <div>
                <div className="flex items-center gap-3 mb-4 pl-[30px] min-h-[32px]">
                  <span aria-hidden className="w-[27px] h-[27px] ml-[4px] mr-[6px] relative top-[2.5px] rounded-full grid place-items-center text-[14px]" style={{ background: ZORT_ICON_BG }}><ลายในวง><ไอคอนZ k="📄" size={15} color="#4165ed" /></ลายในวง></span>
                  <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">ข้อมูล</h2>
                </div>
                {([
                  ['รายการ', d.number || '—'],
                  ['วันที่', thaiDate(d.date, 'เต็ม')],
                  /* 📐 ZORT แถว ไป = ชื่อคลังปลายทางอย่างเดียว (ภาพ TF-202610025 20 ต.ค. 2569: "โกดัง") · ใบที่มีต้นทาง แยกแถว จาก ไว้ก่อน */
                  ...(d.from ? [['จาก', wh(d.from, names)] as const] : []),
                  /* ZORT ไม่แสดงแถว ไป เมื่อว่างและใบมีต้นทาง (ใบปรับ) — อ่านจอ 29 พ.ย. 2569 */
                  ...(เหมือนZORT && !d.to && d.from ? [] : [['ไป', <>{d.to ? (names[String(d.to).trim()] || wh(d.to, names)) : wh(d.to, names)}{whErr && (d.from || d.to) && <span className="block text-[11.5px] text-amber-700 mt-0.5">⚠️ ดึงชื่อคลังไม่ได้ — ที่เห็นคือ<b>รหัสคลัง</b> ไม่ใช่ชื่อ</span>}</>] as const]),
                  /* ZORT ไม่มีแถวเลขพัสดุ ⇒ ขึ้นเฉพาะใบที่มีเลขจริง (ใบไม่มีเลข ข้อมูลไม่หาย — ไม่มีอะไรให้แสดง) */
                  ...(d.tracking ? [['เลขพัสดุ', <span key="t" className="font-mono">{d.tracking}</span>] as const] : []),
                ] as const).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[1fr_2fr] py-1 pl-[15px] md:pr-[45px]">
                    <span className="font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#868e96] px-[15px]">{k}</span>
                    <span className="font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#3e3e3e] px-[15px] !pl-[19px]">{v}</span>{/* ภาพคู่ 06:07: ค่า ZORT เริ่มขวากว่า 4 (การ์ดนี้อยู่ในกิ่งโหมด ZORT) */}
                  </div>
                ))}
                </div>
                <div className="mt-4 md:mt-0 md:ml-[12px]">{/* 7 ธ.ค. ภาพคู่ 03:37: คอลัมน์ผู้ติดต่อ ZORT เริ่มขวากว่า 12 */}
                  <div className="flex items-center gap-3 mb-4 pl-[30px] min-h-[32px]">
                    <span aria-hidden className="w-[27px] h-[27px] ml-[4px] mr-[6px] relative top-[2.5px] rounded-full grid place-items-center text-[14px]" style={{ background: ZORT_ICON_BG }}><ลายในวง><ไอคอนZ k="👤" size={15} color="#4165ed" /></ลายในวง></span>
                    <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">ผู้ติดต่อ</h2>
                  </div>
                  {/* ⚠️ ZORT API ไม่ส่งผู้สร้างรายการของใบโอน (ช่องที่ส่งมา: fields ในคำตอบ · ยิงดู 20 ต.ค. 2569) ⇒ ขีด + เหตุ ห้ามเดาชื่อ */}
                  <div className="grid grid-cols-[1fr_2fr] py-1 pl-[15px] md:pr-[45px]">
                    <span className="font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#868e96] px-[15px]">ผู้สร้างรายการ</span>
                    <span className="font-['Boon',sans-serif] text-[16px] leading-[23px] text-gray-300 px-[15px] cursor-help" title="ZORT API ไม่ส่งชื่อผู้สร้างรายการของใบโอนมา — ดูได้ที่จอ ZORT">—</span>
                  </div>
                </div>
                </div>
              </section>
            </>
          )}
          {!เหมือนZORT && <div className="bg-white border border-gray-200 rounded-md p-4 mb-4 grid grid-cols-2 md:grid-cols-5 gap-3 text-[12.5px]">
            <div><p className="text-gray-400 text-[11.5px]">รายการ</p><span className="font-medium">{d.number || '—'}</span></div>
            <div><p className="text-gray-400 text-[11.5px]">การโอนสินค้า</p>{/* คำตาม ZORT (เดิม "สถานะ") · เดิมโชว์ค่าดิบจากท่อ (Success/Pending) = อังกฤษบนจอ · ใบ t_mu23dljn
                  คำมาจาก lib/zort-words.ts ที่เดียว · ไม่รู้จัก = คืนค่าดิบ ไม่เดา */}
              <Pill tone={d.status === 'Success' ? 'green' : 'orange'}>
                {zortWord(TRANSFER_STATUS, d.status).text || '—'}
              </Pill></div>
            <div><p className="text-gray-400 text-[11.5px]">วันที่</p>{thaiDate(d.date)}</div>
            <div>
              <p className="text-gray-400 text-[11.5px]">ไป <span className="text-gray-300">(จากคลัง → ไปคลัง)</span></p>
              {wh(d.from, names)} → {wh(d.to, names)}
              {whErr && (d.from || d.to) && (
                <span className="block text-[10px] text-amber-700 mt-0.5">
                  ⚠️ ดึงชื่อคลังไม่ได้ — ที่เห็นคือ<b>รหัสคลัง</b> ไม่ใช่ชื่อ
                </span>
              )}
            </div>
            <div><p className="text-gray-400 text-[11.5px]">เลขพัสดุ</p>
              {d.tracking ? <span className="font-mono">{d.tracking}</span> : <span className="text-gray-300 cursor-help" title="ท่อไม่ส่งเลขพัสดุ">—</span>}</div>{/* 31 ธ.ค. c8 (คุณ1 อนุมัติ): เดิม "ไม่มี" ขัดกฎไม่รู้ห้ามเขียนไม่มี */}
          </div>}
          {/* 📐 โหมดเหมือน ZORT: หัวการ์ด "สินค้า" Kanit 20 เหนือตาราง */}
          <กล่องสินค้า>
          {เหมือนZORT && (
            <div className="flex items-center gap-3 mb-[11px]">{/* ภาพ z2812b/z114: หัวตาราง ZORT y661 ของเรา 662 */}
              <span aria-hidden className="w-8 h-8 rounded-full grid place-items-center text-[14px]" style={{ background: ZORT_ICON_BG }}><ลายในวง><ไอคอนZ k="📦" size={17} color="#4165ed" /></ลายในวง></span>
              <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">สินค้า</h2>
            </div>
          )}

          {d.lines === null || d.lines === undefined ? (
            <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2">
              ⏳ ZORT ไม่ส่งช่องบรรทัดสินค้ามากับใบนี้ — ไม่ใช่ว่าใบว่าง (ช่องที่ส่งมาจริง: {(d.fields ?? []).join(', ') || 'ไม่ทราบ'})
            </p>
          ) : d.lines.length === 0 ? (
            <p className="text-[12.5px] text-gray-400">ใบนี้ไม่มีบรรทัดสินค้า</p>
          ) : (
            <TableWrap>
              <table className="w-full min-w-[480px]">
                <thead className={`bg-white ${เหมือนZORT ? '' : 'border-b border-gray-200'}`}>{/* ZORT หัวตารางสูง 44 ไม่มีเส้นใต้ (ภาพ z2812b/z114) */}
                  {/* 📐 ผัง ZORT `/Warehouse/TransferDetails` (อ่าน 16 ต.ค. 2569): # · รหัสสินค้า · ชื่อสินค้า · จำนวน + บรรทัด จำนวนทั้งหมด */}
                  <tr><th className={เหมือนZORT ? `${TH_NO} !px-[5px] !text-center` : TH}>#</th>{/* c21 31 ธ.ค. ภาพ s2200/z114: ตาราง ZORT กว้างอัตโนมัติ คอลัมน์ # กว้างตามเนื้อ ⇒ เลิก w-[43px] */}{/* ภาพคู่ 06:21: # กึ่งกลาง x35 · รหัสเริ่ม x68 ⇒ กว้าง 50 */}<th className={TH}>รหัสสินค้า</th><th className={TH}>ชื่อสินค้า</th><th className={`${TH} text-right`}>จำนวน</th></tr>
                </thead>
                <tbody>
                  {d.lines.map((l, i) => (
                    <tr key={`${l.sku}-${i}`} className="border-b border-[#e8ecf8] last:border-0">
                      <td className={เหมือนZORT ? TD_NO : `${TD} text-gray-400`}>{i + 1}</td>
                      <td className={เหมือนZORT ? TD : `${TD} font-mono text-[12.5px]`}>{เหมือนZORT && l.sku ? <Link href={`/core/stock/${encodeURIComponent(l.sku)}`} className="text-[#337ab7] hover:underline">{l.sku}</Link> : (l.sku || '—')}</td>
                      <td className={TD}>
                        <span className={`flex gap-2.5 ${เหมือนZORT ? 'items-start' : 'items-center'}`}>{/* ภาพ z2812b/z114: ZORT ชื่อชิดบนระดับเดียวกับช่องอื่น · รูป 50 ลงจากขอบแถว 7 · แถวสูง 86 */}
                          {l.sku && pickImage(imgOf(l.sku), รูปสต็อก[l.sku] ?? null, 128, false) && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={pickImage(imgOf(l.sku), รูปสต็อก[l.sku] ?? null, 128, false) as string} alt="" loading="lazy" className={`${เหมือนZORT ? 'w-[50px] h-[50px] -mt-[2px] mb-[8px]' : 'w-12 h-12'} border border-gray-200 object-cover bg-white shrink-0`} />
                          )}
                          <span>{เหมือนZORT && l.sku && l.name ? <Link href={`/core/stock/${encodeURIComponent(l.sku)}`} className="text-[#337ab7] hover:underline">{l.name}</Link> : (l.name || '—')}</span>{/* ZORT: ชื่อสินค้าเป็นลิงก์ฟ้า */}
                        </span>
                      </td>
                      <td className={`${TD} text-right tabular-nums whitespace-nowrap`}>{typeof l.qty === 'number' ? l.qty.toLocaleString('th-TH') : '—'}{l.unit ? ` ${l.unit}` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* จำนวนทั้งหมด = ผลรวมบรรทัดที่เป็นตัวเลข · มีบรรทัดที่ไม่รู้จำนวน ⇒ บอกว่าไม่ครบ ห้ามบวกเป็น 0 เงียบ ๆ */}
              {(() => {
                const ไม่รู้ = d.lines.filter((l) => typeof l.qty !== 'number').length
                const รวม = d.lines.reduce((a, l) => a + (typeof l.qty === 'number' ? l.qty : 0), 0)
                /* 📐 โหมด ZORT (ภาพ /Warehouse/TransferDetails 5 ธ.ค.): ใต้ตาราง หมายเหตุ (ซ้าย) · จำนวนทั้งหมด ตัว 16 (ขวา) */
                if (เหมือนZORT) return (
                  <div className="flex items-start justify-between pt-5 mt-[14px] border-t border-[#e9ecef] font-['Boon',sans-serif]">{/* ภาพ z2812b/z114: หมายเหตุ ZORT ชิดซ้ายตาราง x250 · เลขรวมจบ x1361 */}
                    {/* 6 ธ.ค. ภาพ ZORT: หมายเหตุ 14 เทา · ค่าหมายเหตุ 16 เทา · จำนวนทั้งหมด 16 เริ่ม x≈1017 */}
                    <div><p className="text-[14px] text-[#868e96]">หมายเหตุ</p>{typeof d.note !== 'string'
                      ? <p className="text-[16px] text-gray-400" title="ท่อไม่ได้ส่งหมายเหตุของใบนี้ — ไม่รู้ (ไม่ใช่ว่าไม่มี)">—</p>
                      : d.note.trim() === ''
                        ? <p className="text-[14px] text-[#868e96] min-h-[21px]" title="ใบนี้ไม่มีหมายเหตุใน ZORT" />
                        : <p className="text-[14px] text-[#868e96] whitespace-pre-wrap">{d.note}</p>}</div>
                    <div className="flex items-center gap-6 xl:gap-[234px] mr-[12px] text-[#3e3e3e]"><span className="text-[16px]">จำนวนทั้งหมด</span>
                      <span className="text-[16px] tabular-nums">{รวม.toLocaleString('th-TH')}{ไม่รู้ > 0 && <span className="block text-[11.5px] text-amber-800">(ไม่รวม {ไม่รู้} บรรทัดที่ไม่รู้จำนวน)</span>}</span></div>
                  </div>
                )
                return (
                  <div className="flex justify-end gap-3 px-3 py-2.5 border-t border-gray-200 text-[12.5px]">
                    <span className="text-gray-500">จำนวนทั้งหมด</span>
                    <b className="tabular-nums">{รวม.toLocaleString('th-TH')}</b>
                    {ไม่รู้ > 0 && <span className="text-amber-800">(ไม่รวม {ไม่รู้} บรรทัดที่ไม่รู้จำนวน)</span>}
                  </div>
                )
              })()}
            </TableWrap>
          )}
          </กล่องสินค้า>
          {/* 📐 โหมด ZORT: การ์ด "การโอนสินค้า" (ป้ายสถานะ · แถบเทาวันที่ + ปุ่มพิมพ์ปิด) → การ์ดพูดคุย */}
          {เหมือนZORT && (
            <>
              <section className="bg-white rounded-[6px] px-[50px] pt-5 pb-[20px] mb-[30px]">{/* 6 ธ.ค. ขอบภาพ ZORT: สูง 176 · เนื้อในเยื้อง 50 ทั้งสองข้าง (ภาพ 22:00) */}
                <span className="block relative -top-[6px]"><ZortCardTitle รูป="⇄" วงเล็ก>การโอนสินค้า</ZortCardTitle></span>{/* ภาพคู่ 03:38: หัวการ์ด ZORT สูงกว่า 6 (ป้ายสถานะคงที่) */}
                {/* ตรวจ 22:33 P3: สำเร็จ=เขียว · ยกเลิก=แดง · ไม่มีสถานะ=เทา · อื่น=ส้ม */}
                <span className={`inline-block mt-[14px] rounded-[24px] px-3 py-0.5 text-[14px] ${PILL_ZORT_CLASS(d.status === 'Success' ? 'green' : !d.status ? 'gray' : /void|cancel/i.test(d.status) ? 'red' : 'orange')}`}>{zortWord(TRANSFER_STATUS, d.status).text || '—'}</span>
                <div className="flex items-center justify-between mt-[11px] h-[52px] pl-2 pr-2 bg-[#e9ecef] rounded text-[14px] text-[#3e3e3e]">{/* ภาพ z2812b/z114: แถบเทา y1020–1072 · วันที่ลงจากกึ่งกลาง 5 · ปุ่มพิมพ์สูง 27 */}
                  <span className="font-semibold relative top-[5px]">{d.date ? thaiDate(d.date, 'เต็ม') : '—'} <svg aria-hidden width="8" height="5" viewBox="0 0 8 5" className="inline-block align-middle" fill="none" stroke="#3e3e3e" strokeWidth="1.3"><path d="M1 1l3 3 3-3" /></svg></span>{/* ZORT: "4 ธันวาคม 2569 ˅" */}
                  <button type="button" disabled title="พิมพ์ใบโอนรายครั้ง — ยังไม่มีในจอนี้" className="h-[27px] px-[10px] border border-[#adb5bd] rounded-[4px] bg-white text-[12px] cursor-not-allowed">พิมพ์</button>
                </div>
              </section>
              <div className="[&>section]:!pb-[15px]"><ZortChatCard ห่างบน={90} ห่างล่าง={23} หัวลง={3} เส้นถึงช่อง={20} /></div><div className="h-[19px]" aria-hidden />{/* ภาพ z2812b/z114: เส้นคั่น y1302 · ช่องพิมพ์ y1323 · การ์ดพูดคุยจบ y1422 (เดิม 1425) */}{/* ภาพ ZORT 9 ธ.ค. 01:4x: หัวลง 3 · เส้นคั่นลง 10 · ช่องพิมพ์ลง 3 */}{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดพูดคุยสูง 240 · ท้ายเว็บห่าง 163 */}{/* ภาพ ZORT: การ์ดพูดคุยห่างการ์ดโอน 90 */}
            </>
          )}
        </>
      )}
    </div>
    </>
  )
}

/** 📐 โหมดเหมือน ZORT: ส่วน "สินค้า" อยู่ในกล่องขาวแบบกล่องข้อมูล (ภาพ /Warehouse/TransferDetails 20 ต.ค. 2569) · โหมดเดิมไม่ห่อ */
function กล่องสินค้า({ children }: { children: React.ReactNode }) {
  /* ภาพ z2812b/z114 28 ธ.ค.: ตารางสินค้าอยู่ในการ์ดขาวเดียวกัน ไม่มีเงากล่องตาราง */
  return เหมือนZORT ? <section className="bg-white rounded-[6px] p-5 pb-[32px] mb-[30px] [&_.zort-table]:!shadow-none">{children}</section> : <>{children}</>
}

/** ไอคอนเครื่องพิมพ์เส้นบาง (วาดเอง) แทนอีโมจิ 🖨 ในโหมด ZORT — ภาพ s2200/z114 ZORT เป็นไอคอนเส้น */
function ไอคอนพิมพ์() {
  return <svg aria-hidden width="13" height="12" viewBox="0 0 13 12" fill="none" stroke="currentColor" strokeWidth="1.1" className="inline-block mr-[1px] -mt-[2px]"><path d="M3 4V.6h7V4M3 9H1.1a.5.5 0 0 1-.5-.5V4.5a.5.5 0 0 1 .5-.5h10.8a.5.5 0 0 1 .5.5v4a.5.5 0 0 1-.5.5H10" /><rect x="3" y="7" width="7" height="4.4" /></svg>
}

export default function TransferDetailPage() {
  // useSearchParams ต้องอยู่ใน Suspense (แพตเทิร์นเดียวกับ sales/detail)
  return <Suspense fallback={<div className="p-6"><LoadingState /></div>}><Inner /></Suspense>
}
