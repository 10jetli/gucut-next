'use client'
// ไฟล์ — ลอกผังจาก ZORT `/FileUpload/list` (อ่านจอจริง: # · ไฟล์ · ประเภท · รายการ · โดย · วันที่อัพโหลด · หน้าละ 20)
//
// 📦 แหล่งข้อมูล: `?list=files` อ่านจาก **คลังสลิปของเราเอง** (ถังปิด gucut-zort-slips · งาน slips-sync เติมทุกชั่วโมง)
//    ZORT ไม่มีเส้นรายการไฟล์ทั้งร้าน (ท่อกวาด 10 ชื่อ ไม่พบ · 17 ต.ค. 2569)
//
// 🔴 สามเรื่องที่ท่อกำชับว่าต้องอยู่บนจอ ไม่ใช่ในหัว (จดหมายท่อ 17 ต.ค. 2569 ~02:5x)
//   ① uploadedAt / uploadedBy = null เสมอ — **ท่อ ZORT ไม่ส่งมา** (วันที่อัพโหลดอ่านจากชื่อไฟล์ UUID รุ่น 7 แทน · ดู วันจากชื่อไฟล์) (แถวไฟล์ของ ZORT มี 6 ช่อง · วัด 8 ใบคร่อม มี.ค. 68 → ต.ค. 69)
//      ⇒ คอลัมน์ "โดย" กับ "วันที่อัพโหลด" คงไว้ตามผัง ZORT แต่เขียน "ZORT ไม่ได้บันทึก" ไม่ใช่ "ไม่รู้"
//      ⇒ archivedAt = วันที่ **เราดึงมาเก็บ** ⇒ แยกคอลัมน์ "วันที่เก็บเข้าคลัง" ห้ามวางใต้หัววันที่อัพโหลด
//   ② q ค้นได้แค่ **เลขที่ใบ** (ชื่อไฟล์อยู่ใน metadata ที่อ่านเฉพาะหน้าที่โชว์) ⇒ ช่องค้นเขียนว่า "ค้นเลขที่ใบ"
//   ③ docType ตอนนี้เป็น order ตายตัว (ยังไม่ได้ดึงไฟล์ของใบซื้อ/ใบเสนอ/ใบคืนมาเก็บ) ⇒ ไม่ทำตัวกรองชนิดที่ได้ 0 แถว
//   + อ่านคลังไม่ได้ ⇒ ท่อตอบ 503 + unknown:true และ **ไม่มีคีย์ files** ⇒ "ยังไม่รู้" ห้ามเขียนว่าไม่มีไฟล์
//   + filename อาจมีชื่อคนได้ (สุ่มดู 8/393 ไม่เจอ แต่ไม่ใช่ทั้งชุด) ⇒ จอนี้อยู่หลังล็อกอินพนักงานเท่านั้น
import { useCallback, useEffect, useState } from 'react'

/* 📅 วันที่อัพโหลดแบบ ZORT (ตรวจ4 21 ธ.ค. 2569): ZORT ตั้งชื่อไฟล์ที่อัพโหลดเป็น UUID รุ่น 7 ซึ่ง 48 บิตแรก = เวลาอัพโหลด (มิลลิวินาที)
   เทียบภาพ ZORT /FileUpload/list (zort-ui/20261219/37.png) ตรงทั้ง 19/19 แถวที่ชื่อเป็น UUID (16 ธ.ค. → 2 พ.ย. 2569)
   ⇒ อ่านวันที่จากชื่อไฟล์ได้จริง ไม่ใช่เดา · ชื่อไฟล์แบบอื่น (เช่น สลิปเทศบาล.jpg) ไม่มีเวลาในชื่อ = ขึ้น "-" เหมือนเดิม */
function วันจากชื่อไฟล์(name?: string | null): string | null {
  const m = /^([0-9a-f]{8})-([0-9a-f]{4})-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\./i.exec(String(name ?? ''))
  if (!m) return null
  const ms = parseInt(m[1] + m[2], 16)
  /* กันชื่อที่บังเอิญรูปเหมือน: ต้องอยู่หลัง 1 ม.ค. 2020 และไม่ล้ำอนาคตเกิน 1 วัน */
  if (!Number.isFinite(ms) || ms < Date.UTC(2020, 0, 1) || ms > Date.now() + 864e5) return null
  return new Date(ms).toISOString()
}
import Link from 'next/link'
import { fmtNum } from '@/lib/format'
import { ลิงก์ใบขาย } from '@/lib/sale-link'
import { TH_NO, TD_NO, PageHead, SearchRow, TableWrap, TH, TD, EmptyState, thaiDate, Tabs, RowCheck, BulkBar, TH_CHECK, TD_CHECK, RowMenu, กว้างช่องติ๊ก, PageNav } from '@/components/zort'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { useRowPick, useCopyList, CopyBtn } from '@/components/zort/RowPick'
import { fetchAllPages, exportBlocked, downloadCsv, exportFilename, coverageText, thaiTimeCell } from '@/lib/csv-export'

interface FileRow {
  fileid: string; docno?: string; docType?: string; filename?: string | null; kind?: string | null
  /** ประเภทไฟล์ของ ZORT เช่น 'Slip' (ท่อเพิ่ม 30 พ.ย. 2569) · ไม่มีค่า = ท่อไม่ส่ง ⇒ จอเขียน "-" ห้ามเดา */
  zortUploadType?: string | null
  /** ชนิดไฟล์ JPG/PNG ตามที่ ZORT บอก */
  zortType?: string | null
  bytes?: number | null; archivedAt?: string | null; uploadedAt?: string | null; uploadedBy?: string | null
}
interface FilesResp {
  ok?: boolean; total?: number; totalAll?: number; offset?: number; limit?: number; nextOffset?: number | null
  files?: FileRow[]; applied?: { q?: string | null; limit?: number; offset?: number }
  qScope?: string; sortScope?: string; docTypeScope?: string; metaFailed?: number; unknown?: boolean; error?: string
}

/* ZORT ให้เลือก 10/20/50/100 ต่อหน้า (ตั้งต้น 20) · ท่อรับ limit ≤ 200 */
const ต่อหน้าที่เลือกได้ = [10, 20, 50, 100]
const ชนิดเอกสาร = (t?: string) => (t === 'order' ? 'รายการขาย' : t || '—')
/* 📐 โหมดเหมือน ZORT (สเปก 30 พ.ย. 2569): แท็บบนการ์ดขาว ไม่มีตัวเลข · ข้อความตามจอ ZORT ตัวต่อตัว
   🔴 ท่อ `list=files` รับแค่ q/limit/offset (applied มีแค่นั้น) และ docType ตอนนี้เป็น order ตายตัว ⇒ **ยังกรองชนิดไฟล์ไม่ได้**
      ⇒ ทุกแท็บยกเว้น ทั้งหมด ปิดพร้อมเหตุ · ห้ามกรองในเครื่องแล้วอ้างว่าเป็นทั้งชุด (กรองได้แค่หน้าที่โหลดมา) */
/* 🔄 30 พ.ย. 2569: ท่อส่ง zortUploadType ต่อแถวแล้ว (ยังไม่มีตัวกรองประเภท) · วัดแล้ว: ไฟล์ทั้งคลังเป็น 'Slip' ทั้งหมด
     เพราะตัวดึงเก็บเฉพาะไฟล์แนบของใบขาย ⇒
     · แท็บ Slip ใช้คำขอเดียวกับ ทั้งหมด (คลังมีแต่ Slip) — เจอแถวไม่ใช่ Slip ในหน้าที่โหลด ⇒ ขึ้นคำเตือนว่ากรองไม่ได้จริง
     · แท็บประเภทอื่น กดได้ แต่ตารางบอกว่า **ยังไม่ได้เก็บไฟล์ประเภทนี้จาก ZORT** (ไม่ใช่ 0 รายการ / ไม่มีข้อมูล — เราไม่รู้ว่า ZORT มีกี่ไฟล์)
   ⚠️ ห้ามกรองหน้าเดียวในเครื่องแล้วอ้างว่าเป็นทั้งชุด */
const แท็บที่ยังไม่เก็บ = ['ใบแปะกล่อง', 'ใบเสร็จรับเงิน', 'ใบกำกับภาษี', 'ใบแจ้งหนี้', 'ใบเสนอราคา', 'ใบหัก ณ ที่จ่าย']
const แท็บไฟล์ = [
  { id: 'Slip', label: 'Slip' },
  ...แท็บที่ยังไม่เก็บ.map((label) => ({ id: label, label })),
]
const ขนาด = (b?: number | null) => (typeof b !== 'number' ? '—' : b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

export default function FilesPage() {
  const [q, setQ] = useState('')
  /** ⓘ บนแถวหัวจอ (CEO 02:37): คอลัมน์ 'วันที่เก็บเข้าคลัง' ของเรา (ZORT ไม่มี) — กดแล้วโชว์คอลัมน์ ไม่ลบข้อมูล */
  const [ดูวันเก็บ, setดูวันเก็บ] = useState(false)
  const โชว์วันเก็บ = !เหมือนZORT || ดูวันเก็บ
  const [คำค้น, setคำค้น] = useState('')
  const [ต่อหน้า, setต่อหน้า] = useState(20)
  const [offset, setOffset] = useState(0)
  const [data, setData] = useState<FilesResp | null>(null)
  const [สถานะ, setสถานะ] = useState<'loading' | 'ok' | 'unknown' | 'error'>('loading')
  const [ผิด, setผิด] = useState('')

  const load = useCallback(async (off: number, per: number, needle: string) => {
    setสถานะ('loading'); setผิด('')
    try {
      const qs = new URLSearchParams({ list: 'files', limit: String(per), offset: String(off) })
      if (needle.trim()) qs.set('q', needle.trim())
      const r = await fetch(`/api/web/core?${qs}`)
      const d: FilesResp = await r.json().catch(() => ({}))
      /* สามสถานะ: ไม่มีคีย์ files = ยังไม่รู้ (อ่านคลังไม่ได้ / ท่อรุ่นที่ยังไม่มีเส้นนี้) · อาร์เรย์ = รู้แล้ว (ว่างได้) */
      if (!Array.isArray(d.files)) {
        setData(null); setสถานะ(d.unknown ? 'unknown' : 'error')
        setผิด(d.unknown ? 'อ่านคลังไฟล์ไม่ได้รอบนี้' : 'ระบบหลังบ้านยังไม่พร้อมสำหรับจอนี้ หรือตอบผิดพลาดรอบนี้')
        return
      }
      /* ท่อสะท้อน q เป็นตัวพิมพ์เล็ก (เช่น so-202610026) ⇒ เทียบแบบไม่สนตัวพิมพ์ · เดิมเทียบตรงตัว ⇒ ค้นทุกครั้งขึ้นว่าผิดเงื่อนไข (เจอตอนทดสอบกับของจริง 17 ต.ค.) */
      if (d.applied && ((d.applied.offset ?? off) !== off || (needle.trim() && String(d.applied.q ?? '').toLowerCase() !== needle.trim().toLowerCase()))) {
        setData(null); setสถานะ('error'); setผิด('ระบบหลังบ้านไม่ได้ใช้เงื่อนไขที่ขอ — ไม่แสดงเพื่อไม่ให้ผิดชุด'); return
      }
      setData(d); setสถานะ('ok')
    } catch (e) {
      setData(null); setสถานะ('error'); setผิด(String(e instanceof Error ? e.message : e))
    }
  }, [])
  useEffect(() => { load(offset, ต่อหน้า, คำค้น) }, [load, offset, ต่อหน้า, คำค้น])

  /** โหมดเหมือน ZORT: แท็บประเภทไฟล์ที่เลือก (all/Slip ใช้คำขอเดียวกัน · ประเภทอื่นยังไม่ได้เก็บ) */
  const [แท็บ, setแท็บ] = useState('all')
  const แท็บยังไม่เก็บ = เหมือนZORT && แท็บที่ยังไม่เก็บ.includes(แท็บ)
  const rows = แท็บยังไม่เก็บ ? [] : (data?.files ?? [])
  const total = แท็บยังไม่เก็บ ? null : typeof data?.total === 'number' ? data.total : null
  /** แท็บ Slip: หน้าที่โหลดมีแถวที่ไม่ใช่ Slip / ไม่รู้ประเภท ⇒ แท็บนี้กรองไม่ได้จริง ต้องบอก */
  const ไม่ใช่Slip = rows.filter((f) => typeof f.zortUploadType === 'string' && f.zortUploadType && f.zortUploadType !== 'Slip').length
  const ไม่รู้ประเภท = rows.filter((f) => !f.zortUploadType).length
  /* ☑️ โหมดเหมือน ZORT: ช่องติ๊กรายแถว — ทำได้แค่คัดลอกชื่อไฟล์ (คำสั่งอื่นของ ZORT เช่นลบ = เขียนกลับ ห้ามทำ) */
  const เลือก = useRowPick(rows, (f) => f.fileid, data)
  const { msg: copyMsg, copy: คัดลอก } = useCopyList()
  /* 📤 โหมดเหมือน ZORT: ลิงก์ "Export Excel" ต่อท้ายบรรทัดสรุป — ส่งออก **รายการไฟล์** (ชื่อ ประเภท รายการ โดย วันที่) ไม่มีตัวไฟล์
     ใช้ชิ้นกลางเดียวกับ ExportButton (ไล่ทุกหน้า · ไม่ครบ = ไม่ให้ไฟล์ออก · หัวไฟล์บอกเวลา/ขอบเขต/ความครบ) แต่วาดเป็นลิงก์แบบ ZORT */
  const [ส่งออก, setส่งออก] = useState<{ busy: boolean; got: number; err: string }>({ busy: false, got: 0, err: '' })
  const ส่งออกรายการไฟล์ = async () => {
    setส่งออก({ busy: true, got: 0, err: '' })
    const needle = คำค้น.trim()
    try {
      const { rows: all, coverage } = await fetchAllPages<FileRow>(async (off, limit) => {
        const qs = new URLSearchParams({ list: 'files', limit: String(limit), offset: String(off) })
        if (needle) qs.set('q', needle)
        const r = await fetch(`/api/web/core?${qs}`)
        const d: FilesResp = await r.json().catch(() => ({}))
        if (!Array.isArray(d.files)) throw new Error(d.unknown ? 'อ่านคลังไฟล์ไม่ได้รอบนี้' : `ระบบหลังบ้านตอบผิดพลาด (HTTP ${r.status})`)
        return { rows: d.files, total: typeof d.total === 'number' ? d.total : null, done: d.nextOffset === null }
      }, { limit: 200, onProgress: (got) => setส่งออก((o) => ({ ...o, got })) })
      const ห้าม = exportBlocked(coverage)
      if (ห้าม) { setส่งออก({ busy: false, got: 0, err: ห้าม }); return }
      const เวลา = new Date()
      const ขอบเขต = needle ? `ค้นเลขที่ใบ "${needle}"` : 'ทุกไฟล์ในคลัง'
      downloadCsv({
        filename: exportFilename('รายการไฟล์', ขอบเขต, เวลา),
        preamble: [
          ['รายการไฟล์ (ส่งออกจาก admin.gucut.com)'],
          ['เวลาที่ดึงข้อมูล', thaiTimeCell(เวลา.toISOString())],
          ['ขอบเขตข้อมูล', ขอบเขต],
          ['ความครบถ้วน', coverageText(coverage)],
          ['หมายเหตุ', 'มีแต่รายชื่อไฟล์ ไม่มีตัวไฟล์ · ชื่อไฟล์อาจมีชื่อคน — ใช้ภายในร้านเท่านั้น · โดย: ZORT ไม่ได้บันทึก · วันที่อัพโหลด อ่านจากชื่อไฟล์ (UUID รุ่น 7) ชื่อแบบอื่นว่าง'],
          [''],
        ],
        /* ประเภท = zortUploadType ของ ZORT (ไม่มี = ว่าง ห้ามเดา) · ชนิดเอกสารที่ไฟล์ผูกอยู่แยกคอลัมน์ */
        header: ['ชื่อไฟล์', 'ประเภท', 'ชนิดไฟล์', 'ชนิดเอกสาร', 'รายการ', 'โดย', 'วันที่อัพโหลด', 'วันที่เก็บเข้าคลัง'],
        rows: all.map((f) => [f.filename ?? null, f.zortUploadType || null, f.zortType || null, ชนิดเอกสาร(f.docType), f.docno ?? null, f.uploadedBy ?? null,
          (f.uploadedAt || วันจากชื่อไฟล์(f.filename)) ? thaiDate(f.uploadedAt || วันจากชื่อไฟล์(f.filename)) : null, f.archivedAt ? thaiDate(f.archivedAt) : null]),
      })
      // ตรวจแล้ว: บันทึกการส่งออกล้ม ต้องไม่ทำให้จอบอกว่าส่งออกไม่สำเร็จ — ไฟล์ถึงมือผู้ใช้แล้ว (แบบเดียวกับ ExportButton)
      void fetch('/api/export-log', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ screen: 'รายการไฟล์', scope: ขอบเขต, rows: all.length }) }).catch(() => {})
      setส่งออก({ busy: false, got: 0, err: '' })
    } catch (e) {
      setส่งออก({ busy: false, got: 0, err: `ส่งออกไม่สำเร็จ: ${e instanceof Error ? e.message : String(e)}` })
    }
  }
  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? "md:!pr-[39px]" : ""}`}>{/* ตรวจ4 28 ธ.ค. ภาพ ZORT z51 (r2112): กล่องตารางจบขวา x1395 ของเรา x1410 ⇒ คอลัมน์ขวาเลื่อน 4–13px ทุกแถว · เว้นขวา 39 เหมือน /core/purchases/edit */}
      <PageHead
        title={เหมือนZORT ? 'จัดการไฟล์' : 'ไฟล์'}
        summary={แท็บยังไม่เก็บ
          ? <span className="text-gray-500">ยังไม่ได้เก็บไฟล์ประเภท {แท็บ} จาก ZORT</span>
          : total !== null
          ? <><span>จำนวน <b className={เหมือนZORT ? 'font-normal' : undefined}>{fmtNum(total)}</b> รายการ{คำค้น && typeof data?.totalAll === 'number' ? ` (จากทั้งหมด ${fmtNum(data.totalAll)})` : ''}
              {/* 📐 โหมดเหมือน ZORT: "| Export Excel" เป็นลิงก์สีฟ้าต่อท้ายบรรทัดสรุป */}
              {เหมือนZORT && (
                <>
                  {' | '}
                  <button type="button" onClick={() => { void ส่งออกรายการไฟล์() }} disabled={ส่งออก.busy}
                    className="text-[#337ab7] hover:underline disabled:opacity-60" title="ส่งออกรายการไฟล์ (ชื่อไฟล์ ประเภท รายการ โดย วันที่) — ไม่มีตัวไฟล์">
                    {ส่งออก.busy ? `กำลังส่งออก… (${fmtNum(ส่งออก.got)} รายการ)` : 'Export Excel'}
                  </button>
                  {ส่งออก.err && <span className="block text-[12.5px] text-amber-800 mt-1">⚠️ {ส่งออก.err}</span>}
                </>
              )}
            </span>
            {/* ตรวจ 06:38 P3: บอกขอบเขตบนหัวจอ (คำอธิบายเต็มอยู่หลัง ⓘ) · ตรวจ4 27 ธ.ค.: ZORT ไม่มีข้อความนี้ ⇒ ซ่อนในโหมด ZORT เปิดดูได้ด้วยปุ่มโน้ต (show-notes)
                · ส้ม 30 ธ.ค. แถว 51: ย้ายออกมานอกกล่องบรรทัดสรุป ให้กล่องมีแค่ "จำนวน n รายการ | Export Excel" แบบ span.font-kanit ของ ZORT (โน้ตที่ซ่อนอยู่ข้างในทำให้กล่องยาวกว่า ZORT) */}
            {เหมือนZORT && <span className="zort-note-inline ml-1 text-[12px] text-amber-800">(เฉพาะไฟล์แนบของรายการขาย)</span>}
            </>
          : undefined}
        actions={เหมือนZORT ? <button type="button" onClick={() => setดูวันเก็บ((v) => !v)} aria-expanded={ดูวันเก็บ} data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37" className="text-[12.5px] text-gray-500 hover:underline">ⓘ วันที่เก็บเข้าคลัง</button> : undefined}
      />

      {/* ② ท่อค้นได้แค่เลขที่ใบ — คนพิมพ์ชื่อไฟล์แล้วได้ 0 จะได้ไม่สรุปว่าไม่มีไฟล์ (โหมดเหมือน ZORT บอกในช่องค้นเอง) */}
      {เหมือนZORT ? (
        <SearchRow value={q} onChange={setQ} onSubmit={() => { setOffset(0); setคำค้น(q) }}
          placeholder="ค้นได้เฉพาะเลขที่ใบ" zortPlaceholder="พิมพ์คำค้นหา" /* c10 1 ม.ค. 2570: คำในช่องตาม ZORT (z51 s0745) · ท่อค้นได้แค่เลขที่ใบ (ตรวจ4 21 ธ.ค.: q=ชื่อไฟล์ได้ 0) ⇒ คำเตือนนี้ SearchRow ย้ายไปเป็น title/ชื่อช่อง ไม่หาย */ advanced={<span role="img" tabIndex={0} title="ค้นได้เฉพาะเลขที่ใบ ยังค้นชื่อไฟล์ไม่ได้" aria-label="ค้นได้เฉพาะเลขที่ใบ ยังค้นชื่อไฟล์ไม่ได้" data-zone-ink="1" data-zone="ⓘ คำเตือนช่องค้นหาของเรา (ZORT ไม่มี)" className="text-[14px] text-gray-500 cursor-help">ⓘ</span>} /* c10 ส้ม 1 ม.ค.: คำเตือนต้องมองเห็นได้ ⇒ ⓘ ข้างช่องค้น ข้อความเตือนอยู่ใน title */ />
      ) : (
        <form className="flex flex-wrap items-center gap-2 mb-3" onSubmit={(e) => { e.preventDefault(); setOffset(0); setคำค้น(q) }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นเลขที่ใบ"
            className="text-[12.5px] border border-gray-300 rounded px-2.5 py-1.5 w-[220px] max-w-full" />
          <button type="submit" className="text-[12.5px] font-medium text-white rounded px-3 py-1.5" style={{ background: '#4165ed' }}>ค้นหา</button>
          {/* ② ท่อค้นได้แค่เลขที่ใบ — เขียนตรงนี้ คนพิมพ์ชื่อไฟล์แล้วได้ 0 จะได้ไม่สรุปว่าไม่มีไฟล์ */}
          <span className="text-[11.5px] text-gray-400">ค้นได้เฉพาะเลขที่ใบ ยังค้นชื่อไฟล์ไม่ได้</span>
        </form>
      )}

      {/* 📐 โหมดเหมือน ZORT: การ์ดขาวมีแท็บชนิดไฟล์ (ไม่มีตัวเลข) — ทุกแท็บยกเว้น ทั้งหมด ปิดพร้อมเหตุ เพราะท่อยังกรองชนิดไม่ได้ */}
      {เหมือนZORT && (
        <div className="[&_[role=tab]]:!py-[10px]">{/* DOM ZORT /FileUpload/list 6 ธ.ค.: แท็บสูง 47 (ของกลาง 49) */}
        <Tabs แถบขาว active={แท็บ} onChange={(id) => { setแท็บ(id); เลือก.ล้าง() }}
          tabs={[{ id: 'all', label: 'ทั้งหมด' }, ...แท็บไฟล์]} />
        </div>
      )}
      {เหมือนZORT && แท็บ === 'Slip' && สถานะ === 'ok' && (
        /* แท็บ Slip ใช้คำขอเดียวกับ ทั้งหมด — ถ้าหน้านี้มีของที่ไม่ใช่ Slip/ไม่รู้ประเภท ต้องบอก (ห้ามกรองหน้าเดียวแล้วอ้างทั้งชุด) */
        ไม่ใช่Slip > 0 ? (
          <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3 py-2 mt-2">
            ⚠️ <b>แท็บ Slip กรองไม่ได้จริง</b> — หน้านี้มีไฟล์ที่ไม่ใช่ Slip {fmtNum(ไม่ใช่Slip)} ไฟล์ · ท่อยังไม่มีตัวกรองประเภท ⇒ ตารางข้างล่างคือ<b>ทุกประเภท</b>
          </p>
        ) : ไม่รู้ประเภท > 0 ? (
          <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3 py-2 mt-2">
            ⚠️ หน้านี้มี {fmtNum(ไม่รู้ประเภท)} ไฟล์ที่ท่อไม่ได้ส่งประเภทมา ⇒ <b>ยังยืนยันไม่ได้ว่าเป็น Slip</b> · แท็บนี้ใช้คำขอเดียวกับ ทั้งหมด
          </p>
        ) : rows.length === 0 ? null : (
          <p className="zort-note text-[11.5px] text-gray-400 mt-1">หน้านี้พบแต่ Slip (ยังยืนยันทั้งคลังไม่ได้ — ตรวจได้เฉพาะหน้าที่โหลด) · แท็บนี้ใช้คำขอเดียวกับ ทั้งหมด เพราะท่อยังไม่มีตัวกรองประเภท</p>
        )
      )}
      <TableWrap>
        <table className={`w-full min-w-[820px] ${เหมือนZORT ? '-mt-px [&_tbody_tr]:!h-[41.15px]' : ''}`}>{/* 31 ธ.ค. c3: แถว ZORT ห่างกัน 41.15 (แถว1 y327 แถว20 y1109) ของเรา 41.3 เลื่อนสะสม 2px */}
          <thead className="bg-white border-b border-gray-200">
            <tr>
              {/* 📏 ความกว้างจากภาพ ZORT /FileUpload/list 29 พ.ย. (ตำแหน่งหัวคอลัมน์ · DOM อ่านไม่ได้ — zguard บล็อก URL ที่มีคำ upload โดยตั้งใจ) */}
              <th className={`${TH_NO} ${เหมือนZORT ? "relative top-[3px] left-[11px]" : ""}`} style={{ width: เหมือนZORT ? 28 : 44 }}>#</th>{/* 1 ม.ค. 09:xx c9 (ส้ม · ภาพ ZORT s0745/z51 ข้อมูลตรงกับเว็บเรา ช่อง โดย เป็น - ทุกแถว · ตัวปิด zmask-c1): ZORT จัดกว้างตามเนื้อหา รอบนี้ ช่องติ๊ก x258 ไฟล์ x285 ประเภท x635 รายการ x832 โดย x1029 วันที่ x1263 (เรา 274/298/616/830/1042/1257) ⇒ 28·16·351·197·198·234·103·40 (รวม 1167) */}{/* 1 ม.ค. c6 แถว 51 (ส้ม · ภาพ s2200/z51 ตัวปิด c2g): ZORT ช่องติ๊ก x275-287 ทั้งหัวและแถว (เดิมเรา 254) · หัว ไฟล์ x295 · จุดเลขแถว x240-268 ⇒ # กว้าง 44 · หัว ประเภท/รายการ/โดย/วันที่ ZORT 614/828/1041/1256 ⇒ 319·214·213·215·108·40 (รวม 1166 เท่าเดิม) */}{/* 31 ธ.ค. c3 (ส้ม · ตัวปิด c2c ภาพ s2200/z51): หัว # ZORT x250 เรา x239 ⇒ เลื่อนขวา 11 · คอลัมน์ ZORT ไฟล์·ประเภท·รายการ·โดย·วันที่·⋮ เริ่ม 275·614·828·1041·1256·1375 ⇒ 325·218·218·219·109·39 (รวมเท่าเดิม 1128 · ใกล้ DOM 6 ธ.ค. 326/218/218/218/111/38) */}{/* c11 30 ธ.ค. ภาพ ZORT v1415/z51: # หัวตารางต่ำกว่าเรา 3 */}
              {เหมือนZORT && <th className={`${TH_CHECK} !text-left [&_*]:!min-w-0`} style={กว้างช่องติ๊ก(16)}><RowCheck label="เลือกทั้งหน้า" checked={เลือก.ติ๊กทั้งหน้า} indeterminate={เลือก.ติ๊กบางส่วน} onChange={เลือก.ทั้งหน้า} /></th>}
              <th className={`${TH} ${เหมือนZORT ? '!pl-[8px]' : ''}`} style={เหมือนZORT ? { width: 351 } : undefined}>ไฟล์</th>{/* DOM ZORT 6 ธ.ค.: 24/13/326/218/218/218/111/38 · c11 30 ธ.ค. ภาพ ZORT v1415/z51 ที่ 1440 (หัว ไฟล์ x276 = เรา 268 ⇒ pl 8 · กล่อง 230→1395 เท่ากัน): ข้อความหัวคอลัมน์ 598/812/1026/1240 ห่าง 214 · ⋯ 1351 ⇒ 24/13/323/214/214/214/111/52 (เดิมเรา 601/818/1035/1253 ⋯1365) */}
              <th className={TH} style={เหมือนZORT ? { width: 197 } : undefined}>ประเภท</th>
              <th className={TH} style={เหมือนZORT ? { width: 198 } : undefined}>รายการ</th>
              <th className={TH} style={เหมือนZORT ? { width: 234 } : undefined}>โดย</th>
              <th className={TH} style={เหมือนZORT && !ดูวันเก็บ ? { width: 103 } : undefined}>วันที่อัพโหลด</th>
              {/* ① คอลัมน์ที่ ZORT ไม่มี — วันที่ "เรา" เก็บไฟล์เข้าคลัง (ตอบคนละคำถามกับวันที่อัพโหลด) */}
              {โชว์วันเก็บ && <th className={TH}>วันที่เก็บเข้าคลัง</th>}
              {เหมือนZORT && <th className={TH} style={{ width: 40 }}></th>}
            </tr>
          </thead>
          <tbody>
            {แท็บยังไม่เก็บ && (
              <tr><td colSpan={เหมือนZORT ? (ดูวันเก็บ ? 9 : 8) : 7} className="py-10 text-center text-[13px] text-gray-500">
                ยังไม่ได้เก็บไฟล์ประเภท <b>{แท็บ}</b> จาก ZORT
                <span className="block text-[11.5px] text-gray-400 mt-1">ตอนนี้ระบบเราดึงเก็บเฉพาะไฟล์แนบของใบขาย (Slip) — ไม่ได้แปลว่า ZORT ไม่มีไฟล์ประเภทนี้</span>
              </td></tr>
            )}
            {!แท็บยังไม่เก็บ && สถานะ === 'loading' && <tr><td colSpan={เหมือนZORT ? (ดูวันเก็บ ? 9 : 8) : 7} className="py-6 text-center text-[12.5px] text-gray-400">กำลังโหลด…</td></tr>}
            {!แท็บยังไม่เก็บ && (สถานะ === 'unknown' || สถานะ === 'error') && (
              <EmptyState cols={เหมือนZORT ? (ดูวันเก็บ ? 9 : 8) : 7} icon="⚠️" title="ยังไม่รู้ว่ามีไฟล์อะไรบ้าง" detail={`ตารางนี้ว่างเพราะ${ผิด} — ไม่ได้แปลว่าไม่มีไฟล์`} />
            )}
            {!แท็บยังไม่เก็บ && สถานะ === 'ok' && rows.length === 0 && (
              <EmptyState cols={เหมือนZORT ? (ดูวันเก็บ ? 9 : 8) : 7} icon="📁" title={คำค้น ? 'ไม่พบเลขที่ใบที่ค้น' : 'ยังไม่มีไฟล์ในคลัง'} detail={คำค้น ? 'ค้นได้เฉพาะเลขที่ใบ ลองพิมพ์เลขให้ครบ' : 'งานดึงสลิปเติมคลังทุกชั่วโมง'} />
            )}
            {สถานะ === 'ok' && rows.map((f, i) => (
              <tr key={f.fileid} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]">
                <td className={เหมือนZORT ? TD_NO : `${TD} text-gray-500`}>{fmtNum((data?.offset ?? offset) + i + 1)}</td>
                {เหมือนZORT && <td className={`${TD_CHECK} !text-left [&_*]:!min-w-0`}><RowCheck label={`เลือก ${f.filename || f.fileid}`} checked={เลือก.เลือกอยู่(f)} onChange={(v) => เลือก.สลับ(f, v)} /></td>}
                <td className={`${TD} ${เหมือนZORT ? '!pl-[9px]' : ''}`}>{/* DOM ZORT 6 ธ.ค.: ชื่อไฟล์ห่างช่องติ๊ก ~9px สีลิงก์ฟ้า */}
                  {/* โหมด ZORT: ชื่อไฟล์สีฟ้าแบบ ZORT — แต่ไม่เป็นลิงก์ (เรามีแค่รายชื่อ ไม่มีตัวไฟล์) · title บอกว่าเปิดดูที่ ZORT */} {/* ตรวจ4 28 ธ.ค.: โหมด ZORT ชื่อไฟล์ไม่ตัดบรรทัด (ZORT แถวเดียว) · เดิม break-all ตัดเมื่อช่องแคบลง */}
                  <span aria-disabled="true" className={`${เหมือนZORT ? "whitespace-nowrap text-[#337ab7] cursor-help" : "break-all"}`} title={เหมือนZORT ? 'ระบบเรามีแค่รายชื่อไฟล์ — เปิดดูตัวไฟล์ได้ที่หน้ารายละเอียดใบขาย (กดเลขที่ใบ) หรือที่ ZORT' : undefined}>{f.filename || <span className="text-gray-400">(ไม่มีชื่อไฟล์)</span>}</span>
                  <span className={`block text-[11px] text-gray-400 ${เหมือนZORT ? 'zort-note' : ''}`}>{f.kind || '—'} · {ขนาด(f.bytes)}</span>
                </td>
                {/* 📐 โหมดเหมือน ZORT: ประเภท = ประเภทไฟล์ของ ZORT (zortUploadType) · ชนิดเอกสารที่ผูก (รายการขาย) + JPG/PNG อยู่ใน title */}
                {เหมือนZORT
                  ? <td className={TD} title={f.zortUploadType
                      ? `ชนิดเอกสาร: ${ชนิดเอกสาร(f.docType)}${f.zortType ? ` · ไฟล์ ${f.zortType}` : ''}`
                      : `ท่อไม่ได้ส่งประเภทไฟล์มา · ชนิดเอกสาร: ${ชนิดเอกสาร(f.docType)}`}>
                      {f.zortUploadType || <span className="text-gray-400">-</span>}
                    </td>
                  : <td className={TD}>{ชนิดเอกสาร(f.docType)}</td>}
                <td className={TD}>
                  {f.docno
                    ? <Link href={ลิงก์ใบขาย(f.docno)} className="text-[#337ab7] hover:underline whitespace-nowrap">{f.docno}</Link>
                    : '—'}
                </td>
                <td className={`${TD} ${เหมือนZORT ? 'text-[#3e3e3e]' : 'text-gray-400'} text-[12px]`} title={f.uploadedBy ? undefined : 'ZORT ไม่ได้บันทึก'}>{/* c11 30 ธ.ค.: ขีด - ช่อง โดย ใน ZORT สีเข้ม (ภาพ z51 จุดเข้มสุด 86) ของเราเทา-400 (172) ⇒ โหมด ZORT ใช้สีตัวหนังสือปกติ · ค่าเหมือนกันทั้งสองฝั่ง (ZORT ไม่บันทึกผู้อัพโหลด) */}{f.uploadedBy || (เหมือนZORT ? '-' : 'ZORT ไม่ได้บันทึก')}</td>
                {(() => {
                  const วัน = f.uploadedAt || วันจากชื่อไฟล์(f.filename)
                  return <td className={วัน ? `${TD} whitespace-nowrap` : `${TD} text-gray-400 text-[12px]`}
                    title={f.uploadedAt ? undefined : วัน ? 'อ่านจากชื่อไฟล์ (UUID รุ่น 7 ของ ZORT เก็บเวลาอัพโหลดไว้ในชื่อ)' : 'API ของ ZORT ไม่ได้ส่งวันที่อัพโหลดมา และชื่อไฟล์ไม่มีเวลาในตัว'}>
                    {วัน ? thaiDate(วัน) : เหมือนZORT ? '-' : 'ZORT ไม่ได้บันทึก'}</td>
                })()}
                {โชว์วันเก็บ && <td className={`${TD} whitespace-nowrap`}>{f.archivedAt ? thaiDate(f.archivedAt) : '—'}</td>}
                {/* 📐 โหมดเหมือน ZORT: เมนู ⋮ ท้ายแถว — มีแค่คัดลอก (คำสั่งอื่นของ ZORT เช่นลบ เขียนกลับไปที่ ZORT ห้ามทำ) */}
                {เหมือนZORT && (
                  <td className={TD}>
                    <RowMenu items={[
                      { label: 'คัดลอกชื่อไฟล์', disabled: f.filename ? undefined : 'ไฟล์นี้ไม่มีชื่อไฟล์ให้คัดลอก',
                        onClick: () => { void คัดลอก([String(f.filename)], 'ชื่อไฟล์') } },
                      { label: 'คัดลอกเลขที่รายการ', disabled: f.docno ? undefined : 'ไฟล์นี้ไม่ได้ผูกกับเลขที่รายการ',
                        onClick: () => { void คัดลอก([String(f.docno)], 'เลขที่รายการ') } },
                    ]} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>

      {เหมือนZORT && (เลือก.ที่เลือก.length > 0 || copyMsg) && (
        <BulkBar>
          {เลือก.ที่เลือก.length > 0 && <b>เลือก {fmtNum(เลือก.ที่เลือก.length)} ไฟล์</b>}
          {เลือก.ที่เลือก.length > 0 && <span className="text-gray-500">(เฉพาะหน้านี้)</span>}
          {เลือก.ที่เลือก.length > 0 && (
            <CopyBtn label="คัดลอกชื่อไฟล์" values={เลือก.ที่เลือก.map((f) => String(f.filename ?? '')).filter(Boolean)}
              onCopy={(v) => { void คัดลอก(v, 'ชื่อไฟล์') }} emptyWhy="ไฟล์ที่เลือกไม่มีชื่อไฟล์" />
          )}
          {เลือก.ที่เลือก.length > 0 && <button type="button" onClick={เลือก.ล้าง} className="text-blue-600 hover:underline">ล้างที่เลือก</button>}
          {copyMsg && <span className="text-gray-600">{copyMsg}</span>}
        </BulkBar>
      )}

      {/* 📐 โหมด ZORT: แถบเลขหน้าแบบ ZORT (เลขหน้าซ้าย · N รายการ | จำนวนต่อหน้า) ห่างตาราง 20 — ผังเดียวกับจอรายการอื่นที่ผ่านแล้ว */}
      {เหมือนZORT && !แท็บยังไม่เก็บ && (
        <div className="mt-[17px] mb-[35px]">{/* DOM ZORT 6 ธ.ค.: เลขหน้า y1158 → ท้ายหน้า y1274 (ไม่มีปุ่ม Export ในจอนี้) */}
          <PageNav ผังZORT ไม่มีคำว่าจำนวน offset={data?.offset ?? offset} perPage={ต่อหน้า} rowsOnPage={rows.length}
            total={total} disabled={สถานะ === 'loading' || แท็บยังไม่เก็บ}
            onGo={(off) => setOffset(off)} onPerPage={(n) => { setOffset(0); setต่อหน้า(n) }} />
        </div>
      )}
      {/* แถบท้ายตารางตามผัง ZORT: จำนวน N รายการ | จำนวนต่อหน้า */}
      {!เหมือนZORT && <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-[12.5px] text-gray-500">
        <span>
          {total !== null && rows.length > 0 && <>แสดง {fmtNum((data?.offset ?? offset) + 1)}–{fmtNum((data?.offset ?? offset) + rows.length)} จาก {fmtNum(total)} รายการ</>}
        </span>
        <span className="flex items-center gap-2">
          <button type="button" disabled={offset <= 0 || สถานะ === 'loading' || แท็บยังไม่เก็บ} onClick={() => setOffset(Math.max(0, offset - ต่อหน้า))}
            className="px-2.5 py-1 rounded border border-gray-300 bg-white disabled:opacity-40">← ก่อนหน้า</button>
          <button type="button" disabled={typeof data?.nextOffset !== 'number' || สถานะ === 'loading' || แท็บยังไม่เก็บ} onClick={() => { if (typeof data?.nextOffset === 'number') setOffset(data.nextOffset) }}
            className="px-2.5 py-1 rounded border border-gray-300 bg-white disabled:opacity-40">ถัดไป →</button>
          <label className="ml-2">จำนวนต่อหน้า</label>
          <select value={ต่อหน้า} onChange={(e) => { setOffset(0); setต่อหน้า(Number(e.target.value)) }}
            className="border border-gray-300 rounded px-2 py-1 bg-white">
            {ต่อหน้าที่เลือกได้.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </span>
      </div>}

      {/* โหมด ZORT: คำอธิบายแหล่งข้อมูล (ของเราเสริม) หลัง ⓘ — เหตุที่ "โดย/วันที่อัพโหลด" ว่าง อยู่ใน title ของช่องแล้ว */}
      <p className={`text-[11.5px] text-gray-400 mt-3 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
        ไฟล์ที่ระบบเราดึงจาก ZORT มาเก็บไว้เอง (ตอนนี้มีเฉพาะไฟล์แนบของ<b>รายการขาย</b> — ใบซื้อ/ใบเสนอราคา/ใบคืน ยังไม่ได้ดึงมาเก็บ)
        {' '}· เรียงตามเลขที่ใบใหม่→เก่า · <b>โดย</b> กับ <b>วันที่อัพโหลด</b>: ZORT ไม่ได้บันทึกข้อมูลสองช่องนี้ไว้เลย
        {' '}· เปิดดูตัวไฟล์ได้ที่หน้ารายละเอียดของใบขาย (กดเลขที่ใบ)
        {typeof data?.metaFailed === 'number' && data.metaFailed > 0 && <> · ⚠️ อ่านชื่อไฟล์ไม่ได้ {fmtNum(data.metaFailed)} ไฟล์ในหน้านี้</>}
      </p>
    </div>
  )
}
