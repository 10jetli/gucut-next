'use client'
// จัดการรูปภาพสินค้า — ลอกผังจอ ZORT `/Product/AddPicturelist`
// (ภาพต้นแบบ ~/claude-shared/zort-ui/20261129/sub-AddPicturelist.png · ป๊อปอัปภาษีกลางจอเป็นของ ZORT ไม่ทำ)
//
// ผังที่ลอกมา: ชื่อจอ → "จำนวน N รายการ" → ช่องค้นหาแคปซูล + ลิงก์ ค้นหาขั้นสูง
//              → การ์ด 4 คอลัมน์ (กรอบเส้นประ: รูป หรือ ไอคอน + "Drag & drop image here")
//                ใต้กรอบ = รหัสสินค้า + ชื่อสินค้าบรรทัดเดียว → แบ่งหน้า
// ⚠️ **อ่านอย่างเดียว** — ZORT รับลากวางอัปโหลดตรงการ์ด แต่จอนี้ **ไม่รับไฟล์**
//    การ์ดกดแล้วไปหน้าแก้ไขสินค้า (`/core/stock/<sku>/edit`) ซึ่งอัปรูปได้อยู่แล้ว
//    ⇒ บอกตรง ๆ ใน title ของการ์ด ไม่ให้คนลากไฟล์มาวางแล้วนึกว่าขึ้นแล้ว
// ⚠️ รูปใช้ลำดับกลางใน `lib/sku-images.ts` (allowRaw=false) — จอนี้มีหลายสิบการ์ด ห้ามดึงไฟล์ดิบ 2 MB
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
import { useSkuImages, pickImage, noImageReason } from '@/lib/sku-images'
import { PageHead, SearchRow, LinkText, PageNav } from '@/components/zort'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

interface Row {
  sku: string
  /** โหมด ZORT: กุญแจการ์ดของสินค้าไม่มีรหัส */
  zortId?: string | null
  name?: string | null
  imageFile?: string | null
  imagePath?: string | null
}
interface Resp {
  skip?: string
  error?: string
  /** จำนวนรหัสในคลังเงา (มีรหัสเท่านั้น) */
  total?: number
  /** จำนวนสินค้าทั้งหมดที่ ZORT มี (รวมตัวที่ไม่มีรหัส) — ตรงกับเลขหัวจอ ZORT */
  zortTotal?: number
  noSkuInZort?: number
  /** แถวที่เข้าเงื่อนไขทั้งหมด (หลังกรองคำค้น) — ใช้ทำเลขหน้า */
  rowsMatched?: number
  shown?: number
  advancedFiltersSupported?: string[] | null
  rows?: Row[]
}

/** การ์ด 4 คอลัมน์ ⇒ หน้าละ 20 = 5 แถวเต็ม (ตัวเลือก 10/20/50/100 มาจาก PageNav) */
const PER = 20

function ImageIcon() {
  /* ไอคอนรูปภาพวาดเอง (SVG เส้นง่าย ๆ) — ไม่เอาไอคอนของ ZORT มาใช้ */
  /* 28 ธ.ค. c2 (ภาพ z91): ขนาด/สีเทียบภาพ ZORT — กรอบ 55×42 · หน้าเข้ม #3379b7 · หลังอ่อน #acc9e2 (วาดเองจากรูปทรงพื้นฐาน)
     29 ธ.ค. c6: วาดเป็นพื้นหลัง CSS ของ <span> แทนแท็ก <svg> — ไอคอนของ ZORT ไม่ใช่ <img>/<svg> (ตัวปิดข้อมูล zmask ไม่ปิดฝั่ง ZORT)
     แต่ของเราเป็น <svg> กว้าง 56 ⇒ โดนปิดเป็นสีเทาฝั่งเดียว ทั้งที่เป็นไอคอนตกแต่ง ไม่ใช่รูปสินค้า · รูปสินค้าจริงยังเป็น <img> ⇒ ยังโดนปิดเท่ากันสองฝั่ง */
  return <span aria-hidden className="block w-[56px] h-[42px]" style={{ backgroundImage: `url("${ICON_SRC}")` }} />
}

const ICON_SRC = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="42" viewBox="0 0 56 42" fill="none">'
  + '<rect x="0.5" y="9.5" width="45" height="32" rx="4" fill="#acc9e2"/>'
  + '<rect x="10.5" y="0.5" width="44" height="33" rx="4" fill="#3379b7" stroke="#fff" stroke-width="3" paint-order="stroke"/>'
  + '<circle cx="20.5" cy="9.5" r="4.5" fill="#fff"/>'
  + '<path d="M16 27V23l6-6 5 5 12-13 10 9v9z" fill="#acc9e2" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>'
  + '</svg>')

export default function ProductImagesPage() {
  const imgOf = useSkuImages(256)
  const [q, setQ] = useState('')
  const [offset, setOffset] = useState(0)
  const [perPage, setPerPage] = useState(PER)
  const [data, setData] = useState<Resp | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  /** คำค้นที่ยิงไปจริงรอบล่าสุด — หัวจอต้องพูดตามคำนี้ ไม่ใช่ตามช่องที่กำลังพิมพ์ */
  const [qSent, setQSent] = useState('')

  const load = useCallback(async (off = 0, qText = q, size = perPage) => {
    setLoading(true); setError('')
    try {
      /* 📐 โหมด ZORT: ลำดับการ์ดตามจอ ZORT = list=zortproducts (zortId มาก→น้อย · รวมสินค้าไม่มีรหัส)
         ถ่ายคู่ 18 ธ.ค. — ZORT การ์ดแรก TEST-20260918, 00657-11.8-NW … เหมือนจอ /Product/list */
      const qs = เหมือนZORT
        ? new URLSearchParams({ list: 'zortproducts', limit: String(size), offset: String(off) })
        : new URLSearchParams({ list: 'stock', limit: String(size), offset: String(off) })
      if (qText.trim()) qs.set('q', qText.trim())
      const res = await fetch(`/api/web/core?${qs}`)
      const d: (Resp & { rows?: Record<string, unknown>[] }) | null = await res.json().catch(() => null)
      if (!d) throw new Error(`อ่านคำตอบไม่ออก (HTTP ${res.status})`)
      if (!res.ok || d.error) throw new Error(String(d.error || `HTTP ${res.status}`))
      if (เหมือนZORT && Array.isArray(d.rows)) {
        const n = typeof d.total === 'number' ? d.total : undefined
        setData({
          total: n, rowsMatched: n, zortTotal: qText.trim() ? undefined : n,
          rows: d.rows.map((r) => ({
            sku: r.sku == null ? '' : String(r.sku), zortId: r.zortId == null ? null : String(r.zortId),
            name: r.name == null ? null : String(r.name),
            imagePath: typeof r.imagePath === 'string' ? r.imagePath : null,
            imageFile: typeof r.imageFile === 'string' ? r.imageFile : null,
          })),
        })
      } else setData(d as Resp)
      setOffset(off)
      setQSent(qText.trim())
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally { setLoading(false) }
  }, [q, perPage])

  useEffect(() => { void load(0) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const rows: Row[] = Array.isArray(data?.rows) ? data!.rows! : []
  /* จำนวนที่แบ่งหน้าได้จริง — แถวที่เข้าเงื่อนไข (หลังคำค้น) · ไม่รู้ = undefined ⇒ PageNav บอกเองว่าไม่รู้ */
  const matched: number | undefined =
    typeof data?.rowsMatched === 'number' ? data.rowsMatched
      : typeof data?.shown === 'number' ? data.shown
        : !qSent && typeof data?.total === 'number' ? data.total
          : undefined

  /* 🔴 ยอดหัวจอ: ไม่ค้น ⇒ ใช้ `zortTotal` (เลขเดียวกับหัวจอ ZORT) ถ้ามี · ไม่มีก็ `total`
     กำลังค้น ⇒ ใช้จำนวนที่เข้าเงื่อนไข (zortTotal เป็นของทั้งร้าน ไม่ใช่ผลค้น)
     ไม่รู้จำนวน ⇒ เขียนว่าไม่รู้ **ห้ามโชว์ 0** */
  const headCount: number | undefined = qSent
    ? matched
    : typeof data?.zortTotal === 'number' ? data.zortTotal
      : typeof data?.total === 'number' ? data.total
        : undefined

  const summary = error
    ? (isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' : 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง')
    : data?.skip ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง'
      : data ? (
        <>
          {typeof headCount === 'number'
            ? <>จำนวน {headCount.toLocaleString('th-TH')} รายการ</>
            : <>จำนวน — รายการ (เซิร์ฟเวอร์ไม่ได้ส่งจำนวนมา)</>}
          {qSent && <span className="text-gray-400"> · ค้นหา “{qSent}”</span>}
          {/* ZORT นับรวมสินค้าไม่มีรหัส แต่การ์ดของเราใช้รหัสเป็นกุญแจ ⇒ บอกส่วนต่าง ไม่ให้นับการ์ดแล้วงง */}
          {!qSent && typeof data.zortTotal === 'number' && typeof data.total === 'number' && data.zortTotal !== data.total && (
            <span className="zort-note-inline text-gray-400">
              {' '}(การ์ดข้างล่างมีเฉพาะรหัสที่มีรหัสสินค้า {data.total.toLocaleString('th-TH')} รายการ
              {typeof data.noSkuInZort === 'number' && <> · ไม่มีรหัส {data.noSkuInZort.toLocaleString('th-TH')}</>})
            </span>
          )}
        </>
      )
        : 'กำลังโหลด…'

  return (
    <div className="p-4 md:p-6">
      <PageHead title="จัดการรูปภาพสินค้า" summary={summary} />

      <SearchRow
        value={q}
        onChange={setQ}
        onSubmit={() => void load(0)}
        placeholder="ค้นหา รหัสสินค้า หรือชื่อสินค้า"
        zortPlaceholder="พิมพ์คำค้นหา"
        /* ลิงก์ค้นหาขั้นสูงพาไปจอสินค้า ซึ่งมีแผงค้นหาขั้นสูงที่ท่อกรองได้จริง — จอนี้ไม่ทำแผงซ้ำ */
        advanced={<Link href="/core/stock" className="text-[12.5px] text-blue-600 hover:underline"
          title="แผงค้นหาขั้นสูงอยู่ที่จอสินค้า — จอนี้ค้นได้ด้วยรหัสหรือชื่อเท่านั้น">ค้นหาขั้นสูง</Link>}
      />

      {error && <ErrorBox title="ดึงสินค้าไม่ได้">{error}</ErrorBox>}
      {data?.skip && <ErrorBox>{SKIP + data.skip}</ErrorBox>}
      {loading && !data && <LoadingState />}

      {data && !data.skip && (
        <>
          {rows.length === 0 ? (
            <div className="bg-white rounded px-3 py-12 text-center text-[12.5px] text-gray-500">
              {qSent ? <>ไม่พบสินค้าที่ตรงกับ “{qSent}” — <LinkText onClick={() => { setQ(''); void load(0, '') }}>ล้างคำค้น</LinkText></>
                : 'ท่อไม่ได้ส่งสินค้ามาในหน้านี้'}
            </div>
          ) : (
            /* 20 ธ.ค. c1 (ภาพ ZORT z20_apl): ZORT วางการ์ดแบบ float ซ้าย สูงตามเนื้อ ⇒ การ์ดไม่มีรหัส (เตี้ย 333) ทำให้แถวถัดไปเลื่อนไปใต้คอลัมน์ที่สั้น (masonry)
               การ์ดกว้าง 269 ห่าง 30 (x230/529/828/1126) · แถวห่าง 20 · ระยะแถว ZORT 376.5 (y224/600/1331/1707/2084) ⇒ pb 26.5 · ใช้ ml ลบที่กล่องแทน mr กันแถบเลื่อนแนวนอน */
            <div className={`${เหมือนZORT ? 'flow-root -ml-[30px]' : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5'} ${loading ? 'opacity-60' : ''}`}>
              {rows.map((r) => {
                const src = r.sku ? pickImage(imgOf(r.sku), r, 256, false) : null
                const why = noImageReason(r)
                return (
                  <Link
                    key={r.sku || `z${r.zortId}`}
                    /* สินค้าไม่มีรหัส (มีแต่ใน ZORT) ไม่มีหน้าแก้ไขของเรา ⇒ พาไปจอสินค้า */
                    href={r.sku ? `/core/stock/${encodeURIComponent(r.sku)}/edit` : '/core/stock'}
                    title={r.sku ? `อัปโหลด/เปลี่ยนรูปที่หน้าแก้ไขสินค้า ${r.sku} — จอนี้ยังไม่รับลากวางไฟล์`
                      : 'สินค้านี้ไม่มีรหัสใน ZORT — เราจึงไม่มีหน้าแก้ไขรูปให้'}
                    className={`block bg-white rounded p-5 ${เหมือนZORT ? "pb-[23.5px] float-left w-[269px] ml-[30px] mb-[20px]" : ""} hover:shadow-md transition-shadow`}
                    style={{ boxShadow: '0 3px 6px rgba(65,101,237,.1)' }}
                  >
                    <span className={`grid place-items-center h-[230px] border rounded-[3px] overflow-hidden ${เหมือนZORT ? "border-solid border-[#dee2e6]" : "border-dashed border-[#ced4da]"}`}>{/* c21 31 ธ.ค. (ส้ม · วัด3 ดูตา s2250/z91): กรอบรูป ZORT เส้นทึบ ของเราเดิมเส้นประ · สี #dee2e6 = สีกรอบที่วัดได้จากภาพ ZORT z2912 */}
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt={r.name || r.sku} loading="lazy" className="max-w-full max-h-full object-contain" />
                      ) : (
                        <span className={`flex flex-col items-center ${เหมือนZORT ? "gap-[7px]" : "gap-3"}`}
                          title={why === 'zort-none' ? 'ZORT ไม่มีรูปของรหัสนี้ — ต้องถ่ายรูปเพิ่ม'
                            : why === 'not-thumbed' ? 'ZORT มีรูปแล้ว แต่ยังไม่ได้ย่อลงถังเรา — ดูรูปได้ที่หน้าสินค้า'
                              : 'ยังไม่รู้ว่ามีรูปไหม'}>
                          <ImageIcon />
                          <span className="text-[12px] text-[#868e96]">Drag &amp; drop image here</span>
                        </span>
                      )}
                    </span>
                    {/* ZORT: การ์ดสินค้าไม่มีรหัส ไม่มีบรรทัดรหัส (การ์ดเตี้ยกว่า) — ถ่ายคู่ 18 ธ.ค. */}
                    {(r.sku || !เหมือนZORT) && <span className={`block ${เหมือนZORT ? "mt-[31px] -mx-[7px] text-[16px] leading-[22.5px]" : "mt-6 text-[15px]"} text-[#3e3e3e] truncate`}>{r.sku}</span>}{/* 30 ธ.ค. c7: ภาพ v1415/z91 หมึกรหัสกว้าง 43 (เรา 40 ที่ 15px) ชื่อกว้าง 229 (เรา 208 ที่ 13px) ⇒ ZORT 16/14 · คง leading เดิม 22.5/19.5 ไม่ให้การ์ดสูงขึ้น */}
                    <span className={`block ${r.sku || !เหมือนZORT ? (เหมือนZORT ? "mt-[10px]" : "mt-1.5") : "mt-[40.5px]"} ${เหมือนZORT ? "-mx-[7px] text-[14px] leading-[19.5px]" : "text-[13px]"} text-[#868e96] truncate`}>{/* ไม่มีรหัส: ZORT การ์ดเตี้ยกว่า 23px (356→333) */}
                      {r.name || '— ท่อไม่ส่งชื่อมา'}
                    </span>
                  </Link>
                )
              })}
            </div>
          )}

          <div className={`flex flex-wrap items-center justify-between gap-3 ${เหมือนZORT ? 'mt-[1.5px] mr-[15px] mb-[24px]' : 'mt-5'}`}>
            {/* 21 ธ.ค. c1 วัดพิกัด z20_apl: ZORT แถบเลขหน้าห่างการ์ดล่าง 22px (y2461) ขวาจบตรงการ์ด x1394 · เดิมเรา y2477 ขวา x1409 */}
            {/* 20 ธ.ค. c1 (ภาพ ZORT z20_apl): ZORT ไม่มีบรรทัด แสดง… ⇒ โหมด ZORT ใช้ผังเลขหน้าซ้าย + 'จำนวน N รายการ | จำนวนต่อหน้า' ขวา (PageNav ผังZORT) · คำบอกอัปรูปอยู่ใน title การ์ดแล้ว */}
            {!เหมือนZORT && <span className="text-[12.5px] text-gray-500">
              {rows.length === 0 ? null
                : typeof matched === 'number'
                  ? <>แสดง {(offset + 1).toLocaleString('th-TH')}–{(offset + rows.length).toLocaleString('th-TH')} จาก {matched.toLocaleString('th-TH')} รายการ</>
                  : <>แสดง {(offset + 1).toLocaleString('th-TH')}–{(offset + rows.length).toLocaleString('th-TH')}</>}
              {' '}· อัปรูปได้ที่หน้าแก้ไขสินค้า (กดการ์ด) — จอนี้ยังไม่รับลากวางไฟล์
            </span>}
            <PageNav ผังZORT offset={offset} perPage={perPage} total={matched} rowsOnPage={rows.length}
              /* เปลี่ยนหน้าใช้คำค้นที่ยิงไปแล้ว (qSent) ไม่ใช่คำที่พิมพ์ค้างในช่องแต่ยังไม่กด Enter */
              disabled={loading} onGo={(off) => void load(off, qSent)}
              onPerPage={(n) => { setPerPage(n); void load(0, qSent, n) }} />
          </div>
        </>
      )}
    </div>
  )
}
