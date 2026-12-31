'use client'
/* 🏠 หน้าแรกโหมดเหมือน ZORT = ผัง /Dashboard/Initial (ZORT ย้าย /Dashboard/Main มาที่นี่ · ภาพ z15 28 ธ.ค. 2569)
   คำตัดสินคุณ1-ZORT 29 ธ.ค. (ทางเลือก ข):
   ① 3 การ์ดใช้ข้อมูลจริงของเรา · ดึงไม่ได้/ไม่รู้ = "—" **ห้ามเขียน 0 ห้ามแต่งเลข**
   ② ทางลัด 6 ปุ่มลิงก์ไปหน้าของเราที่ความหมายตรง · ปุ่ม "ดูรายงาน" → /dashboard-overview (แดชบอร์ดเดิมทั้งหน้า ย้ายไปไว้ที่นั่น ไม่ได้ลบ)
   ③ แบนเนอร์/บทความ/Tips ของ ZORT เป็นโฆษณาและเนื้อหาของเขา ⇒ **ไม่ลอก** วาดเป็นกรอบว่างขนาดเท่ากัน หัวข้อกลาง ๆ
   📐 30 ธ.ค. c4 ภาพ z2812c/z15: หัวข้อ Kanit 20 (ตัวอักษรสูง 11 กว้าง ×1.09 ของ 18) ห่างล่าง 17 · แบนเนอร์ขวา 230 · บทความใบ 2 สูง 131 · คู่มือแถว 57/57/75/57
   📐 ตำแหน่งวัดจากภาพ z15 (กว้าง 1440): เนื้อหา x230–1395 · แบนเนอร์ y82–311 · การ์ด y374–446 · ทางลัด y508–848 · บทความ y940–1202 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { fmtMoney2, fmtNum } from '@/lib/format'
import StockPushAlert from '@/components/zort/StockPushAlert'
import { IconCartPlus, IconDollarCircle, IconBoxOpen } from '@/components/zort/CardIcons'

const thaiToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)

/** undefined = กำลังโหลด · null = ไม่รู้ (ขึ้น "—") · number = เลขจริงจากท่อ */
type เลข = number | null | undefined

function Card3({ icon, bg, fg, label, value, tone }: { icon: React.ReactNode; bg: string; fg: string; label: string; value: string; tone: string }) {
  return (
    <div className="bg-white rounded-[4px] h-[72px] pl-5 pr-[13px] flex items-center">
      <span className="w-[46px] h-[46px] rounded-full flex items-center justify-center shrink-0" style={{ background: bg, color: fg }}>{icon}</span>
      <span className="ml-auto text-right min-w-0">
        <span className="block font-['Kanit','Boon',sans-serif] text-[12.5px] leading-[18px] text-[#868e96] truncate">{label}</span>
        <span className="block font-['Kanit','Boon',sans-serif] text-[24px] leading-[30px] font-medium" style={{ color: tone }}>{value}</span>
      </span>
    </div>
  )
}

/** ภาพประกอบทางลัด — วาดเอง (ไม่ใช้ภาพของ ZORT) ขนาดเท่ากรอบภาพในจอ ZORT */
function ShortcutTile({ href, w, emoji, label }: { href: string; w: number; emoji: string; label: string }) {
  return (
    <Link href={href} className="bg-white rounded-[4px] h-[155px] flex flex-col items-center pt-5 hover:shadow-sm transition-shadow">
      <svg width={w} height={75} viewBox={`0 0 ${w} 75`} aria-hidden>
        <rect x="0" y="0" width={w} height="75" rx="8" fill="#eef3ff" />
        <text x={w / 2} y="40" fontSize="34" textAnchor="middle" dominantBaseline="middle">{emoji}</text>
      </svg>
      <span className="mt-5 h-[28px] px-[9px] rounded-full border border-[#adb5bd] font-['Kanit','Boon',sans-serif] text-[12px] leading-[26px] text-[#3e3e3e]">{label}</span>
    </Link>
  )
}

const หัวข้อ = "font-['Kanit','Boon',sans-serif] text-[20px] leading-[27px] font-semibold text-[#3e3e3e]"
const เส้นว่าง = (w: string) => <span className="block h-[10px] rounded bg-[#e9ecef]" style={{ width: w }} />

export default function HomeInitialZ() {
  const [today, setToday] = useState<เลข>(undefined)
  const [ค้างชำระ, setค้างชำระ] = useState<เลข>(undefined)
  const [ค้างโอน, setค้างโอน] = useState<เลข>(undefined)

  useEffect(() => {
    let ยัง = true
    const d0 = thaiToday()
    /* ยอดขายวันนี้ = ร้าน z1 รวมใบ Pending ไม่นับ Voided (กติกาเดียวกับการ์ดของแดชบอร์ดเดิม · CEO ใบ 1206-065234) */
    fetch(`/api/web/core?list=orders&from=${d0}&to=${d0}&limit=1&store=z1`).then((r) => r.ok ? r.json() : null)
      .then((d) => { if (ยัง) setToday(d && !d.error && typeof d.totalAmount === 'number' ? d.totalAmount : null) })
      .catch(() => { if (ยัง) setToday(null) })
    /* ค้างชำระเงิน / ค้างโอนสินค้า = `?cards=1&store=z1` (ท่อเดียวกับแดชบอร์ดเดิม) · การ์ดที่ท่อตอบ null = ไม่รู้ */
    fetch('/api/web/core?cards=1&store=z1').then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (!ยัง) return
        const c = d && typeof d === 'object' && d['การ์ด'] && typeof d['การ์ด'] === 'object' ? d['การ์ด'] : null
        const n = (x: unknown) => (x && typeof x === 'object' && typeof (x as { orders?: unknown }).orders === 'number' ? (x as { orders: number }).orders : null)
        setค้างชำระ(n(c?.['ค้างชำระเงิน'])); setค้างโอน(n(c?.['ค้างโอนสินค้า']))
      })
      .catch(() => { if (ยัง) { setค้างชำระ(null); setค้างโอน(null) } })
    return () => { ยัง = false }
  }, [])

  const แสดง = (v: เลข, f: (n: number) => string) => (v === undefined ? '…' : v === null ? '—' : f(v))

  return (
    <div className="relative p-4 md:p-6 md:pr-[39px] md:pb-[41px]">
      {/* 🚨 คำเตือนดันสต็อก (ของเราเกิน ZORT) — คงให้เห็นก่อนทุกอย่าง วางในช่องว่างเหนือแบนเนอร์ ไม่ดันผัง */}
      <div className="md:absolute md:right-[39px] md:top-[4px]"><StockPushAlert ในหัวจอ /></div>

      {/* แบนเนอร์: ซ้าย 2 ช่อง (99 + 100) · ขวา 1 ช่อง 229 — กรอบว่าง (ไม่ลอกโฆษณา ZORT) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[30px]">
        <div className="flex flex-col gap-[30px]">
          <div className="h-[99px] bg-[#d9d9d9]" aria-hidden />
          <div className="h-[100px] bg-[#d9d9d9]" aria-hidden />
        </div>
        <div className="h-[230px] bg-[#d9d9d9]" aria-hidden />
      </div>

      <h2 className={`${หัวข้อ} mt-[18px] mb-[17px]`}>รายงาน</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-[30px]">
        <Card3 icon={<IconCartPlus />} bg="#ebf6ff" fg="#2f8dde" tone="#2f8dde" label="ยอดขายวันนี้ (บาท)" value={แสดง(today, fmtMoney2)} />
        <Card3 icon={<IconDollarCircle />} bg="#ffebeb" fg="#f25757" tone="#f25757" label="รายการขาย ค้างชำระเงิน" value={แสดง(ค้างชำระ, fmtNum)} />
        <Card3 icon={<IconBoxOpen />} bg="#ceFFF1" fg="#13af82" tone="#13af82" label="รายการขาย ค้างโอนสินค้า" value={แสดง(ค้างโอน, fmtNum)} />
      </div>

      <h2 className={`${หัวข้อ} mt-[18px] mb-[17px]`}>ทางลัดของคุณ</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-[30px]">
        <ShortcutTile href="/dashboard-overview" w={120} emoji="📊" label="ดูรายงาน" />
        <ShortcutTile href="/core/sales" w={120} emoji="🧾" label="ดูรายการขาย" />
        <ShortcutTile href="/core/sales/new" w={120} emoji="📝" label="สร้างรายการขาย" />
        <ShortcutTile href="/core/branches" w={131} emoji="🏬" label="คลังสินค้า/สาขา" />
        <ShortcutTile href="/core/stock" w={115} emoji="📦" label="ดูสินค้า" />
        <ShortcutTile href="/core/logistics" w={137} emoji="🚚" label="ดูบริการขนส่ง" />
      </div>

      {/* บทความ / คู่มือ — ZORT ใส่เนื้อหาของเขาเอง ⇒ เราวาดกรอบว่างขนาดเท่ากัน (คำตัดสิน ④) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[30px] mt-[48px]" aria-hidden>
        <div>
          <h2 className={`${หัวข้อ} mb-[17px]`}>บทความที่จะช่วยทำให้ธุรกิจคุณดีขึ้น</h2>{/* 31 ธ.ค. c2 แถว 15: หัวข้อตามภาพ z2812c/z15 (ZORT หมึก x231–513 · เดิมเรา "บทความ" x231–298) — หัวข้อเป็นป้ายผัง ไม่ใช่เนื้อหาบทความ (เนื้อหายังไม่ลอกตามคำตัดสิน ④) */}
          <div className="bg-white h-[120px] flex">
            <div className="w-[230px] shrink-0 bg-[#d9d9d9]" />
            <div className="flex-1 p-5 space-y-[10px]">{เส้นว่าง('90%')}{เส้นว่าง('45%')}</div>
          </div>
          <div className="bg-white h-[131px] flex mt-3">
            <div className="w-[250px] shrink-0 bg-[#d9d9d9]" />
            <div className="flex-1 p-5 space-y-[10px]">{เส้นว่าง('90%')}{เส้นว่าง('30%')}</div>
          </div>
        </div>
        <div>
          <h2 className={`${หัวข้อ} mb-[17px]`}>คู่มือการใช้งาน Tips สำหรับคุณ</h2>{/* 31 ธ.ค. c2 แถว 15: หัวข้อตามภาพ z15 (ZORT หมึก x829–1077 · เดิมเรา x829–945) */}
          <div className="bg-white">
            {[57, 57, 75, 57].map((h, i) => (
              <div key={i} className="px-5 flex items-center border-b border-[#dee2e6]" style={{ height: h }}>{เส้นว่าง(['70%', '80%', '85%', '75%'][i])}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
