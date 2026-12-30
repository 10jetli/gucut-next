'use client'
/* 📐 ตาราง "สินค้าเคลื่อนไหวย้อนหลัง N วัน" แบบ ZORT (/Dashboard/Main · ภาพ ZORT 5 ธ.ค. 2569 zort-ui/20261205/01.png)
 *  คอลัมน์ ZORT: รหัสสินค้า · ชื่อสินค้า · เข้า · ราคาซื้อรวม · ออก · ราคาขายรวม · เปลี่ยนแปลง · คงเหลือ · 10 แถว/หน้า · เลขหน้า · Download Excel
 *  ท่อ: GET list=stockmovement&days&store=z1&limit&offset (CEO 5 ธ.ค. ใบ 1205-184825)
 *  🔴 ต่างจาก ZORT โดยรู้ตัว: เข้า = ใบซื้อเท่านั้น · ออก = ใบขายเท่านั้น (ZORT รวมโอน/ปรับ/คืน) ⇒ ป้ายขอบเขตจาก scope ของท่อ **เห็นบนจอเสมอ**
 *  🔴 null = ไม่รู้ ⇒ '—' ห้าม 0 · คงเหลือ = ณ รอบซิงก์ balanceAsOfUtc (UTC → +7 ก่อนโชว์)
 *  🔑 เดินหน้าด้วยเลขหน้า → offset = หน้า × 10 (หน้าละ 10 ตายตัว ไม่บวก limit ที่ท่ออาจบีบ — ใช้ nextOffset ตรวจว่ามีต่อ)
 */
import { useEffect, useState } from 'react'
import { fmtMoney, fmtNum } from '@/lib/format'
import ExportButton from './ExportButton'

interface แถว { sku: string; name: string; inQty: number | null; inAmount: number | null; outQty: number | null; outAmount: number | null; change: number | null; balance: number | null }
const ต่อหน้าปกติ = 10
const เลข = (v: number | null | undefined) => (typeof v === 'number' ? fmtNum(v) : '—')
const เงิน = (v: number | null | undefined) => (typeof v === 'number' ? fmtMoney(v) : '—')
const เวลาไทย = (utc: string) => {
  const d = new Date(utc.replace(' ', 'T') + 'Z'); if (Number.isNaN(d.getTime())) return utc
  const t = new Date(d.getTime() + 7 * 3600e3).toISOString(); return `${Number(t.slice(8, 10))}/${Number(t.slice(5, 7))}/${Number(t.slice(0, 4)) + 543} ${t.slice(11, 16)} น.`
}
/** warehouse = กรองคลัง (CEO ใบ 1205-211736) — ส่งคลังแล้ว **ไม่ส่ง store** ให้ท่อเดาร้านจากใบจริง (NEW=z1 · KLD/ANJ=z2) */
const url = (days: number, limit: number, offset: number, warehouse?: string) => `/api/web/core?${new URLSearchParams({ list: 'stockmovement', days: String(days), ...(warehouse ? { warehouse } : { store: 'z1', sort: 'recent' }), limit: String(limit), offset: String(offset) })}`
/* 6 ธ.ค. (CEO ใบ 1206-065234 ข): ภาพรวม (ไม่ระบุคลัง) เรียง sort=recent = "ใกล้เคียง" ลำดับจอ ZORT (ตรง 8/10 แถวแรก) — ไม่ใช่ลำดับ ZORT เป๊ะ กุญแจเรียงจริงยังไม่รู้ · ของในสินค้าชุด/โซ่ตัดแบ่งยังนับต่างจาก ZORT */

export default function MovementZ({ days, warehouse, perPage = ต่อหน้าปกติ }: { days: number; warehouse?: string; /** แถวต่อหน้า (ZORT /Warehouse/Details = 5 · ภาพปล่อย POST 7 ธ.ค.) */ perPage?: number }) {
  const ต่อหน้า = perPage
  const [หน้า, setหน้า] = useState(0)
  const [ข้อมูล, setข้อมูล] = useState<{ rows: แถว[]; total: number | null; มีต่อ: boolean; asOf: string; scope: Record<string, string>; skuMissing: number | null; days: number } | null>(null)
  const [เหตุ, setเหตุ] = useState('')
  /** ตรวจ 19:37 P3: จำนวนหน้าของช่วง days เดียวกันเก็บแยก — ล้างแค่แถวตอนเปลี่ยนหน้า แถบเลขหน้าไม่หด/ไม่หายตอนโหลดหรือพลาด */
  const [จำนวนเดิม, setจำนวนเดิม] = useState<{ days: number; total: number | null; มีต่อสูงสุด: number } | null>(null)
  useEffect(() => { setหน้า(0); setจำนวนเดิม(null) }, [days, warehouse])
  useEffect(() => {
    let dead = false
    setเหตุ(''); setข้อมูล(null) /* ตรวจ 19:13 P3: ล้างชุดเก่า ไม่ให้เห็นแถวช่วง/หน้าเก่าใต้ตัวเลือกใหม่ */
    fetch(url(days, ต่อหน้า, หน้า * ต่อหน้า, warehouse)).then((r) => r.json()).then((d) => {
      if (dead) return
      if (d?.error || !Array.isArray(d?.rows)) throw new Error(String(d?.error ?? 'ท่อยังไม่ส่งตารางสินค้าเคลื่อนไหว (list=stockmovement)'))
      /* ตรวจ 21:38 P3: กรองคลังแล้วท่อต้องยืนยันคลังเดียวกัน — ไม่งั้นไม่ติดป้าย 'คลัง X' บนข้อมูลที่ไม่ได้กรอง */
      if (warehouse && String(d.applied?.warehouse ?? '') !== warehouse) throw new Error(`ท่อไม่ได้ยืนยันว่ากรองคลัง ${warehouse} (applied.warehouse = ${d.applied?.warehouse ?? 'ไม่มี'})`)
      setจำนวนเดิม((o) => ({ days, total: typeof d.total === 'number' ? d.total : (o?.days === days ? o.total : null), มีต่อสูงสุด: typeof d.nextOffset === 'number' ? Math.max(o?.days === days ? o.มีต่อสูงสุด : 0, หน้า + 2) : (d.rows.length === 0 && หน้า > 0 ? หน้า : หน้า + 1) /* ตรวจ 20:38: หน้าเลยท้ายข้อมูล (ว่าง) ไม่นับเป็นหน้า */ /* ตรวจ 20:12 P3: ไม่มีต่อแล้ว = เพดานลดได้ */ }))
      setข้อมูล({ rows: d.rows, total: typeof d.total === 'number' ? d.total : null, มีต่อ: typeof d.nextOffset === 'number', days, asOf: typeof d.balanceAsOfUtc === 'string' ? d.balanceAsOfUtc : '', scope: d.scope && typeof d.scope === 'object' ? d.scope : {}, skuMissing: typeof d.skuMissing === 'number' ? d.skuMissing : null })
    }).catch((e) => { if (!dead) { setข้อมูล(null); setเหตุ(String(e instanceof Error ? e.message : e)) } })
    return () => { dead = true }
  }, [days, หน้า, warehouse, ต่อหน้า])

  /* ตรวจ 19:13 P3: ไม่มี total ⇒ ใช้ nextOffset บอกว่ามีหน้าถัดไป (ไม่ติดอยู่หน้าเดียว) */
  const รู้จำนวน = จำนวนเดิม?.days === days ? จำนวนเดิม : null
  const หน้าทั้งหมด = รู้จำนวน?.total ? Math.ceil(รู้จำนวน.total / ต่อหน้า) : Math.max(รู้จำนวน?.มีต่อสูงสุด ?? 1, หน้า + 1)
  const ปุ่มหน้า = (() => {
    const n = หน้าทั้งหมด; if (n <= 9) return Array.from({ length: n }, (_, i) => i)
    const s = new Set([0, 1, 2, 3, 4, 5, 6, n - 2, n - 1, หน้า - 1, หน้า, หน้า + 1].filter((i) => i >= 0 && i < n))
    return Array.from(s).sort((a, b) => a - b)
  })()
  const TH = 'py-[10px] px-2 font-normal text-[14px]'

  return (
    <div>
      {/* ป้ายขอบเขต (เห็นเสมอ): ตัวเลขนับคนละฐานกับ ZORT บางส่วน — ข้อความมาจาก scope ของท่อ ไม่เขียนเอง */}
      {warehouse ? (
      /* 7 ธ.ค. ภาพปล่อย POST /Warehouse/Details: ZORT ไม่มีบรรทัดนี้ ⇒ ย่อเหลือบรรทัดเดียว (คำเตือนยังเห็น) · ขอบเขตเต็มอยู่ใน title */
      <p className="text-[11.5px] leading-[16px] text-amber-800 px-4 md:px-5 whitespace-nowrap overflow-hidden text-ellipsis"
        title={[...Object.entries(ข้อมูล?.scope ?? {}).map(([k, v]) => `${k}: ${v}`), ข้อมูล?.asOf ? `คงเหลือ ณ ${เวลาไทย(ข้อมูล.asOf)}` : '', ข้อมูล?.skuMissing ? `มี ${ข้อมูล.skuMissing} บรรทัดขายที่ไม่มีรหัสสินค้า ไม่อยู่ในตาราง` : ''].filter(Boolean).join(' · ') || undefined}>
          ⚠️ ⓘ {warehouse ? <><b>คลัง {warehouse}</b>{ข้อมูล?.scope['คลัง'] ? ` (${ข้อมูล.scope['คลัง']})` : ''} · </> : <><b>ร้าน z1 เท่านั้น</b> (ตารางสินค้า/ราคา/คงเหลือเป็นของร้าน z1 — ไม่รวมร้านอื่น) · </>}เข้า = {ข้อมูล?.scope['เข้า'] ?? 'ใบซื้อเท่านั้น'} · ออก = {ข้อมูล?.scope['ออก'] ?? 'ใบขายเท่านั้น'}
          {ข้อมูล?.asOf ? <> · คงเหลือ ณ {เวลาไทย(ข้อมูล.asOf)}</> : null}
          {ข้อมูล?.skuMissing ? <> · มี {fmtNum(ข้อมูล.skuMissing)} บรรทัดขายที่ไม่มีรหัสสินค้า ไม่อยู่ในตาราง</> : null}
        </p>
      ) : (
        /* 📐 6 ธ.ค. ภาพรวม: ZORT ไม่มีบรรทัดนี้ ⇒ เหลือบรรทัดเดียว (คำเตือนยังเห็น) · รายละเอียดขอบเขตอยู่หลัง ⓘ */
        <p className="text-[11.5px] text-amber-800 px-4 md:px-5 -mt-1 whitespace-nowrap overflow-hidden text-ellipsis"
          title={`ตารางสินค้า/ราคา/คงเหลือเป็นของร้าน z1 — ไม่รวมร้านอื่น · เข้า = ${ข้อมูล?.scope['เข้า'] ?? 'ใบซื้อเท่านั้น'} · ออก = ${ข้อมูล?.scope['ออก'] ?? 'ใบขายเท่านั้น'} · ลำดับ = ใกล้เคียงจอ ZORT (sort=recent) ไม่ใช่ลำดับเป๊ะ · สินค้าชุด/โซ่ตัดแบ่ง ZORT นับต่างจากเรา`}>
          ⚠️ <b>ร้าน z1 เท่านั้น</b> · ลำดับใกล้เคียง ZORT{ข้อมูล?.asOf ? <> · คงเหลือ ณ {เวลาไทย(ข้อมูล.asOf)}</> : null}{ข้อมูล?.skuMissing ? <> · {fmtNum(ข้อมูล.skuMissing)} บรรทัดไม่มีรหัส</> : null} <span className="text-gray-400">ⓘ</span>
        </p>
      )}
      {เหตุ ? (
        <p className="px-4 md:px-5 py-4 text-[12.5px] text-amber-800">⚠️ <b>ยังดึงตารางไม่ได้</b> — {เหตุ} · ไม่ใช่ว่าไม่มีความเคลื่อนไหว</p>
      ) : !ข้อมูล ? (
        <p className="px-4 md:px-5 py-4 text-[12.5px] text-gray-400">กำลังโหลด…</p>
      ) : ข้อมูล.rows.length === 0 ? (
        <p className="px-4 md:px-5 py-4 text-[12.5px] text-gray-500">ช่วงนี้ยังไม่มีสินค้าเคลื่อนไหว (ตามขอบเขตด้านบน)</p>
      ) : (
        <div className={`overflow-x-auto ${warehouse ? 'px-5' : 'mt-3'}`}>{/* คลัง (ภาพ z111 dep0600): ตัวเลือกจบ 434 หัวตาราง 450 ⇒ บรรทัดเตือนสูง 16 ชิดหัวตาราง ไม่เว้นเพิ่ม */}{/* ภาพ ZORT wd_z (คลัง): ตารางเว้นขอบการ์ด 20 · หัว 43 · แถว 36 สลับพื้น ไม่มีเส้น */}
          <table className={`w-full ${warehouse ? 'min-w-[600px] leading-[20px]' : 'min-w-[900px] table-fixed'} text-[14px] text-[#3e3e3e]`}>{/* คลัง (ภาพ z111 dep0600): หัว 44 · แถว 36 พอดี (เดิมสูงบรรทัดตามตัวแม่ ⇒ แถว 37) */}
            {warehouse ? (<>
            {/* 📐 แบบคลัง (ZORT /Warehouse/Details): # · ชื่อสินค้า · เข้า · ออก · เปลี่ยน · คงเหลือ (ไม่มีคอลัมน์เงิน) */}
            <thead>
              <tr className="bg-[#e8ecef] [&>th]:h-[44px] [&>th]:font-['Kanit',sans-serif] [&>th]:!font-medium [&>th]:!text-[15px]">{/* ภาพ z111 dep0600: หัวตารางตัวหนาแบบ Kanit 15/500 เหมือนตารางเคลื่อนไหวทั้งหมด */}
                <th className={`${TH} text-left pl-[15px] w-[37px]`}>#</th><th className={`${TH} text-left`}>ชื่อสินค้า</th>
                <th className={`${TH} text-right text-[#4165ed]`}>เข้า</th><th className={`${TH} text-right text-[#4165ed]`}>ออก</th>
                <th className={`${TH} text-right text-[#4165ed]`}>เปลี่ยน</th><th className={`${TH} text-right pr-2`}>คงเหลือ</th>
              </tr>
            </thead>
            <tbody>
              {ข้อมูล.rows.map((r, k) => (
                <tr key={r.sku} className="align-top even:bg-[#f7f8fa] [&>td]:!py-[8px]">
                  <td className="py-[9px] px-2 pl-[15px] text-[12px] text-[#868e96]">{หน้า * ต่อหน้า + k + 1}</td>
                  <td className="py-[9px] px-2"><span className="text-[#4165ed]">{r.sku}</span> {r.name}</td>
                  <td className="py-[9px] px-2 text-right">{เลข(r.inQty)}</td>
                  <td className="py-[9px] px-2 text-right">{เลข(r.outQty)}</td>
                  <td className="py-[9px] px-2 text-right">{เลข(r.change)}</td>
                  <td className="py-[9px] px-2 pr-2 text-right text-[#13af82]">{เลข(r.balance)}</td>
                </tr>
              ))}
            </tbody>
            </>) : (<>
            {/* 📐 11 ธ.ค. zrows ZORT /Dashboard/Main: คอลัมน์กว้าง 117 · 350 · 116 · 117 · 116 · 117 · 117 · ที่เหลือ (รหัสยาวขึ้นบรรทัดใหม่)
                  28 ธ.ค. ภาพ z15: ขอบขวาตัวเลข ZORT 582 · 700 · 818 · 936 · 1054 · 1172 (ห่าง 118 ทุกช่อง) ⇒ 118 · 354 · 118 ×5 · ที่เหลือ
                  หัว Kanit 14/400 พื้น #e8ecef · เข้า/ออก/เปลี่ยนแปลง เป็นลิงก์สี #337ab7 · รหัส/ชื่อ #337ab7 */}
            <colgroup><col className="w-[118px]" /><col className="w-[354px]" /><col className="w-[118px]" /><col className="w-[118px]" /><col className="w-[118px]" /><col className="w-[118px]" /><col className="w-[118px]" /><col /></colgroup>
            <thead>
              <tr className="bg-[#e8ecef] [&>th]:h-[44px] [&>th]:font-['Kanit',sans-serif] [&>th]:font-normal">
                <th className={`${TH} text-left pl-2`}>รหัสสินค้า</th><th className={`${TH} text-left`}>ชื่อสินค้า</th>
                <th className={`${TH} text-right text-[#337ab7]`}>เข้า</th><th className={`${TH} text-right`}>ราคาซื้อรวม</th>
                <th className={`${TH} text-right text-[#337ab7]`}>ออก</th><th className={`${TH} text-right`}>ราคาขายรวม</th>
                <th className={`${TH} text-right text-[#337ab7]`}>เปลี่ยนแปลง</th><th className={`${TH} text-right pr-5`}>คงเหลือ</th>
              </tr>
            </thead>
            <tbody>
              {ข้อมูล.rows.map((r, k) => (
                <tr key={r.sku} className={`align-top [&>td]:!py-[8px] ${k % 2 ? 'bg-[#f7f8fa]' : ''}`}>
                  <td className="py-[9px] px-2 text-[#337ab7] break-words">{r.sku}</td>
                  <td className="py-[9px] px-2 text-[#337ab7]">{r.name}</td>
                  <td className="py-[9px] px-2 text-right">{เลข(r.inQty)}</td>
                  <td className="py-[9px] px-2 text-right">{เงิน(r.inAmount)}</td>
                  <td className="py-[9px] px-2 text-right">{เลข(r.outQty)}</td>
                  <td className="py-[9px] px-2 text-right" title="ออก × ราคาขายสินค้าตอนนี้ (สูตรเดียวกับ ZORT)">{เงิน(r.outAmount)}</td>
                  <td className="py-[9px] px-2 text-right font-semibold">{เลข(r.change)}</td>
                  <td className="py-[9px] px-2 text-right font-semibold text-[#13af82]">{เลข(r.balance)}</td>
                </tr>
              ))}
            </tbody>
            </>)}
          </table>
        </div>
      )}
      <div className={`flex items-center justify-between px-4 md:px-5 ${warehouse ? 'pt-[20px] pb-[24px]' : 'pt-[20px] pb-[24px]'}`}>{/* ภาพ ZORT wd_z (คลัง): ปุ่มเลขหน้า 25×27 ห่าง 8 · ภาพ z15 (หน้าแรก): ปุ่ม 24×28 ห่าง 9 · แถวท้ายถึงปุ่ม 20 · ปุ่มถึงขอบการ์ด 24 */}
        <div className={`flex ${warehouse ? 'gap-[8px]' : 'gap-[9px]'}`}>
          {ปุ่มหน้า.map((i, k) => (
            <span key={i} className={`flex ${warehouse ? 'gap-[8px]' : 'gap-[9px]'}`}>
              {k > 0 && i - ปุ่มหน้า[k - 1] > 1 && <span className="px-1 text-[12px] text-gray-400">…</span>}
              <button type="button" onClick={() => setหน้า(i)} className={`${warehouse ? 'min-w-[25px] h-[27px] border-[#ced4da]' : 'min-w-[24px] h-[28px] border-[#b7bfc6] text-[#3e3e3e]'} px-1 text-[12px] border rounded-[3px] ${i === หน้า ? (warehouse ? 'bg-[#e9ecef]' : 'bg-[#dee2e6]') : 'bg-white'}`}>{i + 1}</button>
            </span>
          ))}
        </div>
        <ExportButton เมนูZORT label="Download Excel" spec={{
          filename: `สินค้าเคลื่อนไหว${warehouse ? `-คลัง${warehouse}` : ''}-${days}วัน`,
          title: `สินค้าเคลื่อนไหวย้อนหลัง ${days} วัน`,
          scope: `${warehouse ? `คลัง ${warehouse}` : 'ร้าน z1'} · ${ข้อมูล?.days === days ? ข้อมูล.scope['ช่วง'] ?? `${days} วัน` : `${days} วัน`} · เข้า=${ข้อมูล?.scope['เข้า'] ?? 'ไม่ทราบ (ยังโหลดขอบเขตจากท่อไม่สำเร็จ)'} · ออก=${ข้อมูล?.scope['ออก'] ?? 'ไม่ทราบ (ยังโหลดขอบเขตจากท่อไม่สำเร็จ)'}`,
          /* ตรวจ 19:13 P2: ไล่หน้าผ่าน fetchAllPages (หน้าละ 500) — ท่อบีบเพดานได้ ⇒ เชื่อ rows ที่ได้จริง + nextOffset · ไม่ยิงครั้งเดียว 5000 */
          limit: 500,
          fetchPage: async (offset: number, limit: number) => {
            const d = await fetch(url(days, limit, offset, warehouse)).then((r) => r.json())
            if (d?.error || !Array.isArray(d?.rows)) throw new Error(String(d?.error ?? 'ดึงตารางไม่สำเร็จ'))
            return { rows: d.rows as แถว[], total: typeof d.total === 'number' ? d.total : null, done: typeof d.nextOffset !== 'number' }
          },
          note: 'ราคาซื้อรวม = เข้า × ราคาทุนของสินค้าตอนนี้ · ราคาขายรวม = ออก × ราคาขายของสินค้าตอนนี้ (สูตรเดียวกับจอ ZORT — ไม่ใช่ยอดขายจริงของบรรทัด) · ช่องว่าง = ไม่รู้',
          header: ['รหัสสินค้า', 'ชื่อสินค้า', 'เข้า', 'ราคาซื้อรวม', 'ออก', 'ราคาขายรวม', 'เปลี่ยนแปลง', 'คงเหลือ'],
          toRow: (r: แถว) => [r.sku, r.name, r.inQty ?? null, r.inAmount ?? null, r.outQty ?? null, r.outAmount ?? null, r.change ?? null, r.balance ?? null],
        }} />
      </div>
    </div>
  )
}
