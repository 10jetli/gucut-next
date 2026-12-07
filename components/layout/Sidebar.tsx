'use client'
// Sidebar เดสก์ท็อป — **ลอกจาก ZORT ของจริง** (ภาพ ~/claude-shared/zort-ui/)
//
// สิ่งที่ต้องเหมือนและห้ามเปลี่ยนกลับ:
//   · พื้นแถบขาว เส้นแบ่งขวาสีเทาอ่อน กว้าง **200px** (วัดจาก DOM ของ ZORT 15 ต.ค. 2569
//     — ของเดิมเขียน ~165px ซึ่งมาจากการวัดภาพโดยไม่ได้หาร dpr 1.25 · ค่าจริงอยู่ที่ AppShell)
//   · เมนูย่อย **กางลงมาในแถบเดียวกัน ไม่ใช่ flyout ลอยออกมา**
//   · **กลุ่มที่กางอยู่กลายเป็นบล็อกน้ำเงินเข้มทั้งก้อน** ตั้งแต่หัวข้อลงมาถึงลูกทุกตัว
//     หัวข้อกลุ่มมีเส้นน้ำเงินสว่างคาดใต้ · ลูกที่เลือกอยู่พื้นสว่างกว่าพื้นบล็อก
//   · ลูกศรชี้ขึ้นตอนกาง ชี้ลงตอนพับ · เมนูหลักมีไอคอนหน้าทุกอัน
//
// ⚠️ **รอบแรกผมสรุปผิดว่าเมนูย่อยเป็นพื้นขาว** เพราะอ่านจากภาพเต็มความละเอียดต่ำ
//    เจ้าของร้านส่งภาพครอปมาให้ถึงเห็นว่าเป็นบล็อกน้ำเงินเข้ม
//    ⇒ บทเรียน: สีกับพื้นหลังต้องดูจากภาพครอปที่ชัดพอ อย่าสรุปจากภาพย่อทั้งหน้า
import { เมนูZORT } from '@/lib/เมนูเรียงแบบzort'
const กลุ่มของZORT = new Set([...เมนูZORT.map(([g]) => g), 'แพ็คเกจ'])
import Link from 'next/link'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import NavIcon from './NavIcon'
import CreditBadge from '@/components/ui/CreditBadge'
// (เดิม import useEffect/useState ไว้ใช้กับป้ายเครดิต — ย้ายไป CreditBadge แล้ว 18 ก.ย. 2569)
import type { NavItem } from '@/lib/nav-config'
import { ป้ายของเส้นทาง } from '@/lib/zort-ready'

// ลิงก์ไปไฟล์ static (เช่น /catalog/index.html#trf) ต้องเปิดแบบโหลดหน้าจริง
// ไม่ใช้ Next <Link> เพราะ client-router ของ Next จะตัด hash (#trf) ทิ้งระหว่างนำทาง
const isStaticLink = (href: string) => href.startsWith('/catalog/')

// สีจาก ZORT ของจริง (ภาพครอปที่เจ้าของร้านส่งมา 2 ก.ย. 2569 — ชัดกว่าภาพเต็มมาก)
// ⚠️ รอบแรกผมอ่านจากภาพเต็มความละเอียดต่ำแล้วสรุปผิดว่าเมนูย่อยเป็นพื้นขาว
//    ของจริงคือ **บล็อกน้ำเงินเข้มทั้งก้อน** ตั้งแต่หัวข้อลงมาถึงลูกทุกตัว
// ⚠️ **ทั้งแถบเป็นน้ำเงินเข้ม** ไม่ใช่พื้นขาว — เห็นชัดจากภาพความละเอียดสูง 2 ก.ย. 2569
//    รอบก่อนผมทำพื้นขาวแล้วให้เฉพาะกลุ่มที่กางเป็นน้ำเงิน ซึ่งผิดทั้งคู่
//    บทเรียนซ้ำรอบที่สอง: **สีต้องดูจากภาพที่ชัดพอ** ภาพย่อทั้งหน้าอ่านสีพื้นไม่ได้
/* 📏 **วัดจาก DOM ของ ZORT 17 ต.ค. 2569** (computed style ที่ 1280px · แทนค่าที่เคยวัดจากพิกเซลภาพ)
   พื้น rgb(34,40,90) · หัวกลุ่ม Kanit 16 น้ำหนัก 300 สี #ced4da สูง 41 (กลุ่มที่กาง = 400 สีขาว)
   ลูก Boon 14 น้ำหนัก 300 สีขาว สูง 38 · ลูกที่เลือก พื้น rgb(65,101,237) */
const BAR_BG = '#22285a'        // พื้นแถบทั้งแถบ
const GROUP_LINE = '#2f6fe0'    // เส้นสว่างคาดใต้หัวข้อกลุ่มที่กางอยู่
const CHILD_ACTIVE = '#4165ed'  // ลูกที่เลือกอยู่
const ITEM_ACTIVE = '#4165ed'   // เมนูเดี่ยวที่เลือกอยู่ — ZORT ใช้สีเดียวกับลูกที่เลือก

interface SidebarProps {
  navItems: NavItem[]
  collapsed: boolean
  openGroups: Record<string, boolean>
  anim: string
  sidebarW: string
  isActive: (href: string) => boolean
  pathname: string
  toggleGroup: (label: string) => void
  toggleCollapse: () => void
  /* 🙈 กลุ่มที่ถูกซ่อน + ตัวสลับ — ซ่อนแล้วมีป้ายกดคืนที่ท้ายแถบเสมอ */
  hiddenGroups?: Record<string, boolean>
  toggleHidden?: (label: string) => void
}

export default function Sidebar({
  navItems, collapsed, openGroups, anim, sidebarW, isActive, pathname, toggleGroup, toggleCollapse,
  hiddenGroups = {}, toggleHidden,
}: SidebarProps) {
  /* 🙈 กลุ่มที่ซ่อนได้มีเฉพาะ JET — กันเผลอซ่อนเมนูหลักของ ZORT จนหาไม่เจอ */
  const ซ่อนได้ = (label: string) => label === 'JET'
  const หัวสูงแบบแอปเซลเพจ = เหมือนZORT && (pathname ?? '').startsWith('/core/salepages')
  const กลุ่มที่ซ่อนอยู่ = navItems.filter((i) => i.children && hiddenGroups[i.label])
  /* 📍 เครดิต Netlify ย้ายไปเป็นชิ้นเดียวที่ components/ui/CreditBadge.tsx (18 ก.ย. 2569)
     เดิมโค้ดชุดนี้ถูกคัดลอกไว้ทั้งที่นี่และใน MobileNav.tsx **พร้อมเกณฑ์เตือนที่คัดลอกไปด้วย** */

  const กล่องท้ายเมนู = (
          <Link
            href="/web/status"
            className={เหมือนZORT ? 'relative block rounded-[10px] bg-[#eff2fa] p-[10px] h-[160px] hover:bg-[#e6eaf6]' : 'block rounded-lg bg-white px-3 py-2.5 hover:bg-gray-50 transition-colors shadow-sm'}
          >
            {/* 📐 ผังกล่องท้ายเมนูแบบ ZORT (ปุ่ม แจ้งเตือน | อัพเดต) — หุ่นนิ่ง · เนื้อหาเป็นสถานะระบบของเรา ไม่เขียนว่า 'ทุกระบบปกติ' เพราะไม่ได้ตรวจ */}
            {เหมือนZORT && (
              <span className="flex gap-1 mb-2" title="เครื่องมือของ ZORT — ไม่ได้ใช้ในระบบนี้">
                <span className="flex-1 h-[29px] grid place-items-center text-[13px] font-light rounded-full bg-[#1f2a5c] text-white">แจ้งเตือน</span>
                <span className="flex-1 h-[29px] grid place-items-center text-[13px] font-light rounded-full bg-[#d9dde8] text-[#666]">อัพเดต</span>
              </span>
            )}
            {/* data-zone: ข้อความสถานะต่างจาก ZORT โดยตั้งใจ (CEO 30 พ.ย. 11:32) — ห้ามเขียน "ทุกระบบปกติ" เพราะไม่ได้ตรวจ */}
            {/* ZORT: ลิงก์ "ดูทั้งหมด" ฟ้า 10px กลางล่างกล่อง (วัด DOM 30 พ.ย.: ห่างปุ่ม 124px) — ทั้งกล่องเป็นลิงก์ไปจอสถานะอยู่แล้ว จึงเป็นตัวหนังสือ */}
            {เหมือนZORT && <span className="absolute left-[60px] right-[60px] bottom-[12px] text-center text-[10px] font-light text-[#007bff]">ดูทั้งหมด</span>}
            <span data-zone="ข้อความสถานะ (ต่างโดยตั้งใจ — ไม่เขียนว่าปกติโดยไม่ได้ตรวจ)" className={เหมือนZORT ? "block h-[66px]" : "block"}>{/* สูงเท่าพื้นที่ข้อความสถานะ 3 บรรทัดของ ZORT ⇒ โซนครอบข้อความของทั้งสองฝั่ง ไม่เกินนั้น */}
            <p className="text-[12.5px] font-semibold text-gray-700">สถานะระบบ</p>
            {/* 🔴 **ห้ามเขียนจำนวนเรื่องที่ตรวจตายตัวตรงนี้** (แก้ 6 ก.ย. 2569)
                เดิมเขียน "24 เรื่อง" · ของจริงตอนนี้ 33 (นับ `check(` ใน status.mjs ฝั่งท่อ)
                เลขนี้เพิ่มทุกครั้งที่ฝั่งท่อเพิ่มตัวตรวจ **โดยไม่มีใครมาแก้ตรงนี้**
                ⇒ ตัวเลขที่คนอ่านเห็นจะต่ำกว่าความจริงลงเรื่อย ๆ และไม่มีอะไรฟ้อง
                ⚠️ CLAUDE.md เตือนเรื่องนี้ไว้ตรง ๆ แล้วว่าเคยค้างที่ 24 ทั้งที่ของจริง 30
                   ⇒ ตัดตัวเลขทิ้ง ดีกว่าใส่เลขที่ต้องมีคนคอยตามแก้
                   (จอสถานะระบบนับเองจากผลจริงอยู่แล้วตอนกดเข้าไป) */}
            <p className="text-[11.5px] text-gray-400 leading-snug mt-0.5">
              กดเพื่อตรวจของจริง
            </p>
            </span>
          </Link>
  )

  return (
    <aside
      className={`hidden md:flex fixed inset-y-0 left-0 ${sidebarW} flex-col z-30 ${anim}`}
      style={{ background: BAR_BG }}
    >
      {/* โลโก้ + ปุ่มพับเมนู — ZORT วางโลโก้ซ้าย ปุ่มพับขวา
          📏 จอเซลเพจของ ZORT เป็นแอปแยก หัวเมนูสูงกว่าจออื่น ~27px (ภาพ 29 พ.ย.: แถวเมนูแรก y115 vs 88)
             ⇒ หัวสูงขึ้นเฉพาะหน้านี้ ให้แถวเมนูตรง (CEO ตัดสิน 1 ธ.ค. 05:51 ข้อ 1 ก — เหมือนจริงดีกว่าซ่อน) */}
      {/* data-zone โลโก้: ย้ายจาก tools/โซนยกเว้น.json มาไว้ที่หน้า (CEO 13:32 · ไฟล์โซนแหล่งเดียว) */}
      <div data-zone={เหมือนZORT ? 'โลโก้ (ท่านอนุมัติ: ใช้โลโก้ของเรา ไม่ลอกโลโก้ ZORT)' : undefined} className={`${หัวสูงแบบแอปเซลเพจ ? 'h-[83px]' : 'h-14'} px-3 flex items-center gap-2 shrink-0`}>
        <div className="w-7 h-7 rounded-md bg-white/15 flex items-center justify-center shrink-0">
          <span className="text-[12.5px] font-black text-white leading-none">G</span>
        </div>
        {!collapsed && (
          <>
            <span className="text-[17px] font-black tracking-tight text-white">gucut <span className="text-orange-500">Ai</span></span>
            <button
              onClick={toggleCollapse}
              title="ย่อเมนู"
              className="ml-auto w-7 h-7 rounded-md flex items-center justify-center text-white/60 hover:bg-white/10 hover:text-white transition-colors"
            >
              ☰
            </button>
          </>
        )}
        {collapsed && (
          <button
            onClick={toggleCollapse}
            title="ขยายเมนู"
            className="absolute left-1/2 -translate-x-1/2 top-11 w-6 h-6 rounded-md flex items-center justify-center text-[11.5px] text-white/60 hover:bg-white/10"
          >
            »
          </button>
        )}
      </div>

      {/* 🔴 **มาตรวัดที่หายไปเงียบตอนตัวเองพัง หน้าตาเหมือน "ทุกอย่างปกติ" เป๊ะ** (แก้ 13 ก.ย. 2569)
          ของเดิมล้มแล้วซ่อนป้ายทิ้ง ⇒ วันที่เส้นเครดิตพัง เจ้าของร้านจะไม่รู้ว่าเลิกเฝ้าแล้ว
          ⇒ อ่านไม่ได้ ให้ขึ้น ⚡? ไว้ **ไม่ใช่หายไป และไม่ใช่โชว์เลขมั่ว** */}
      {/* 🎯 โหมดเหมือน ZORT: แถบเมนู ZORT ไม่มีป้ายเครดิต — ตัวเลขเดียวกันดูได้ที่เมนู การใช้งาน Netlify (/core/usage) */}
      {!collapsed && !เหมือนZORT && (
        <div className="px-3 pt-2 pb-1"><CreditBadge dark /></div>
      )}

      <nav className={`flex-1 overflow-y-auto ${เหมือนZORT ? 'pt-[10px] pb-2' : 'py-2'}`}>
        {(() => {
          /* 📐 โหมด ZORT: กล่องท้ายเมนูอยู่ "ต่อจากเมนูสุดท้ายของ ZORT (แพ็คเกจ)" ไม่ได้ติดก้นจอ — วัดหน้า 14/19 30 พ.ย.:
             เมนูสั้นกล่องก็ขึ้นสูง · เมนูเสริมของเราอยู่ใต้กล่อง (โซนยกเว้น) */
          const vis = navItems.filter((i) => !hiddenGroups[i.label])
          const cut = เหมือนZORT && !collapsed ? vis.findIndex((i) => i.label === 'แพ็คเกจ') + 1 : 0
          const R = (item: NavItem) =>
          item.children ? (
            (() => {
              const open = !!openGroups[item.label] && !collapsed
              return (
                /* data-zone: กลุ่มที่ ZORT ไม่มี (เมนูเสริม GUCUT · JET) = โซนยกเว้นที่ CEO อนุมัติ 30 พ.ย. 10:54 */
                <div key={item.label} data-zone={!เหมือนZORT ? undefined : !กลุ่มของZORT.has(item.label) ? `เมนูที่ท่านสั่งเพิ่ม: ${item.label}` : item.label === 'วางแผนธุรกิจ' ? 'เมนูที่ ZORT สลับซ่อน/แสดงเอง (CEO ใบ 1207-014353)' : item.label === 'ตั้งค่า' ? 'แถวใต้กลุ่ม วางแผนธุรกิจ (เลื่อนตามเมนูที่ ZORT สลับซ่อน/แสดง · CEO ใบ 1207-014353)' : undefined}>{/* CEO ใบ 1207-014353: คงกลุ่มไว้ (ห้ามลบเมนู) + โซนจำกัดในแถบเมนูซ้าย */}
                  <button
                    onClick={() => toggleGroup(item.label)}
                    title={item.label}
                    className={`w-full flex items-center ${เหมือนZORT ? 'gap-[13px] py-[9px]' : 'gap-2.5 py-[8.5px]'} text-[16px] leading-6 transition-colors ${
                      collapsed ? 'justify-center px-0' : 'px-3'
                    } ${open ? 'text-white font-normal' : 'text-[#ced4da] font-extralight hover:bg-white/10'}`}
                    style={open && !เหมือนZORT ? { borderBottom: `2px solid ${GROUP_LINE}`, paddingBottom: '6.5px' } /* เส้น 2px กินความสูง ⇒ ลด padding ล่างให้รวม 41 เท่า ZORT */ : undefined} aria-expanded={open}
                  >
                    {/* 📐 โหมดเหมือน ZORT: ไอคอนเส้น 20 สีตามตัวหนังสือ (วาดเอง · NavIcon) · โหมดปกติคงอีโมจิ */}
                    <span data-zone={เหมือนZORT ? 'ไอคอนเมนูซ้าย (ลายไอคอนเป็นของ ZORT — ตกลงไม่ลอกรูป/ไอคอน ZORT)' : undefined} className={เหมือนZORT ? 'w-5 h-5 grid place-items-center shrink-0 mr-1' : 'text-[16px] w-5 text-center shrink-0'}>{เหมือนZORT ? <NavIcon k={item.icon} /> : item.icon}</span>
                    {!collapsed && (
                      <>
                        <span className="truncate flex-1 text-left">{item.label}</span>
                        {/* 🙈 ปุ่มซ่อนกลุ่ม — ท่านประธานสั่ง 22 พ.ย. 2569 ให้หน้าตาเหมือน ZORT
                            กดแล้วกลุ่มหายจากแถบ แต่มีป้ายค้างที่ท้ายแถบให้กดคืน (ซ่อน ≠ ลบ) */}
                        {ซ่อนได้(item.label) && toggleHidden && (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => { e.stopPropagation(); toggleHidden(item.label) }}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); toggleHidden(item.label) } }}
                            title={`ซ่อนเมนู ${item.label} (กดคืนได้ที่ท้ายแถบ)`}
                            className="text-[11px] px-1 rounded text-white/40 hover:text-white hover:bg-white/15"
                          >
                            ✕
                          </span>
                        )}
                        {/* ZORT ใช้ลูกศรชี้ขึ้นตอนกาง ชี้ลงตอนพับ */}
                        <span className={`text-[10px] ${open ? 'text-white/70' : 'text-white/50'}`}>{open ? '⌃' : '⌄'}</span>
                      </>
                    )}
                  </button>
                  {/* กางลงมาในแถบเดียวกัน — ZORT ไม่ใช้ flyout · ทั้งบล็อกเป็นพื้นน้ำเงินเข้ม */}
                  {open && (
                    <div className={เหมือนZORT ? 'pt-[2px] pb-1' : 'py-1'}>{/* ZORT ไม่มีเส้นใต้หัวกลุ่ม · ลูกแถวแรกกลางที่ y255 (วัด DOM 30 พ.ย.) */}
                      {item.children!.map((c) => {
                        const active = isActive(c.href) && !(c.href === '/bills' && pathname !== '/bills')
                        // ระยะห่าง/ขนาดวัดจากภาพซูมของ ZORT — ลูกเมนูตัวโตเกือบเท่าหัวข้อ
                        // และเว้นบรรทัดกว้าง กดด้วยนิ้วบนแท็บเล็ตได้
                        // ⚠️ เมนูที่ยังไม่ได้ทำเนื้อหา (soon) แสดง **จางกว่า** ของที่ใช้ได้จริง
                        //    เจ้าของร้านสั่งให้เมนูครบก่อน เนื้อหาใส่ทีหลัง — ถ้าดูไม่ออกว่าอันไหนพร้อม
                        //    คนใช้จะเสียเวลากดหาทีละอัน
                        const cls = `flex items-center gap-1.5 ${เหมือนZORT ? 'py-[7px] pl-[50px]' : 'py-[7px] pl-10'} pr-3 text-[14px] leading-6 font-light transition-colors ${
                          active
                            ? 'text-white'
                            : c.soon && !เหมือนZORT /* โหมด ZORT: ZORT ไม่มีเมนูจาง ⇒ สีเดียวกัน · หน้าปลายทางยังบอกเองว่ายังไม่ได้ทำ */
                              ? 'text-white/40 hover:bg-white/5'
                              : 'text-white hover:bg-white/10'
                        }`
                        const style = active ? { background: CHILD_ACTIVE } : undefined
                        // จุดเล็ก ๆ ท้ายชื่อ = ยังไม่ได้ทำ (คนตาบอดสีก็แยกออก ไม่ได้พึ่งสีอย่างเดียว)
                        const inner = (
                          <>
                            <span className="truncate">{c.label}</span>
                            {/* จุดสถานะ "ใช้แทน ZORT ได้หรือยัง" — อ่านจากทะเบียนเดียว lib/zort-ready.ts */}
                            {(() => { const r = เหมือนZORT ? null : ป้ายของเส้นทาง(c.href); return r
                              ? <span className="text-[10px] shrink-0" title={r.หัว}>{r.dot}</span>
                              : null })()}
                            {c.soon && !active && !เหมือนZORT && <span className="text-[10px] shrink-0">◦</span>}
                          </>
                        )
                        return isStaticLink(c.href) ? (
                          <a key={c.href} href={c.href} className={cls} style={style} data-sidebar-active={active ? '1' : undefined}>{inner}</a>
                        ) : (
                          <Link key={c.href} href={c.href} className={cls} style={style} data-sidebar-active={active ? '1' : undefined}>{inner}</Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })()
          ) : (
            (() => {
              const active = isActive(item.href!)
              const cls = `flex items-center gap-2.5 py-2.5 text-[12.5px] transition-colors ${
                collapsed ? 'justify-center px-0' : 'px-3'
              } ${active ? 'text-white font-semibold' : 'text-white/80 hover:bg-white/10'}`
              const style = active ? { background: ITEM_ACTIVE } : undefined
              const inner = (
                <>
                  <span data-zone={เหมือนZORT ? 'ไอคอนเมนูซ้าย (ลายไอคอนเป็นของ ZORT — ตกลงไม่ลอกรูป/ไอคอน ZORT)' : undefined} className={เหมือนZORT ? 'w-5 h-5 grid place-items-center shrink-0 mr-1' : 'text-[15px] w-5 text-center shrink-0'}>{เหมือนZORT ? <NavIcon k={item.icon} /> : item.icon}</span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </>
              )
              return isStaticLink(item.href!) ? (
                <a key={item.href} href={item.href} title={item.label} className={cls} style={style}>{inner}</a>
              ) : (
                <Link key={item.href} href={item.href!} title={item.label} className={cls} style={style}>{inner}</Link>
              )
            })()
          )
          return cut > 0
            ? (() => {
                /* 🚫 กลุ่มที่ ZORT ไม่มี (JET) คงตำแหน่งเดิมตามคำสั่งท่าน 18:12 ⇒ แถวใต้มัน (แพ็คเกจ · กล่องท้ายเมนู) เลื่อนลงจากแถวของ ZORT
                   ⇒ แก้ที่ตัววัดตามที่ CEO ตัดสิน 18:21: ห่อส่วนที่เลื่อนเป็น data-zone (ไม่ย้าย JET) */
                const j = vis.findIndex((i) => !กลุ่มของZORT.has(i.label) && i.children && vis.indexOf(i) < cut)
                if (j < 0) return <>{vis.slice(0, cut).map(R)}<div className="px-[10px] pt-[13px] pb-2">{กล่องท้ายเมนู}</div>{vis.slice(cut).map(R)}</>
                return <>{vis.slice(0, j + 1).map(R)}{vis.slice(j + 1, cut).map((i) => <div key={i.label} data-zone="แถวใต้กลุ่ม JET (เลื่อนเพราะ JET คงที่เดิมตามคำสั่งท่าน)">{R(i)}</div>)}<div className="px-[10px] pt-[13px] pb-2"><div data-zone="กล่องท้ายเมนู (ทั้งกล่องเลื่อนลงเพราะ JET คงที่เดิม — ห่อเฉพาะกล่อง ไม่รวมช่องรอบ)">{กล่องท้ายเมนู}</div></div>{vis.slice(cut).map(R)}</>
              })()
            : vis.map(R)
        })()}
      </nav>

      {/* 🙈 ป้ายของกลุ่มที่ถูกซ่อน — **ห้ามเอาออก** ไม่งั้นซ่อนแล้วหาคืนไม่เจอ
          (กฎร้าน never-remove-old-menus: ซ่อนได้ แต่ต้องมีทางกลับเสมอ) */}
      {!collapsed && กลุ่มที่ซ่อนอยู่.length > 0 && toggleHidden && (
        <div className="px-3 pb-1 flex flex-wrap gap-1 shrink-0">
          {กลุ่มที่ซ่อนอยู่.map((g) => (
            <button
              key={g.label}
              onClick={() => toggleHidden(g.label)}
              title={`แสดงเมนู ${g.label} คืน`}
              className="text-[10.5px] px-1.5 py-0.5 rounded border border-white/25 text-white/50 hover:text-white hover:bg-white/15"
            >
              {g.label} +
            </button>
          ))}
        </div>
      )}

      {/* คำอธิบายจุดท้ายชื่อเมนู — เดิมอยู่แค่ใน title ซึ่งมือถือ/จอสัมผัสไม่มี hover
          (คลาสเดียวกับจุดเขียวบนจอทะเบียนที่ท่านถาม 22 ต.ค. 2569) · โชว์เฉพาะสัญลักษณ์ที่โผล่จริงในโหมดนั้น */}
      {/* โหมด ZORT: เมนูยังไม่ทำไม่จาง ⇒ คำอธิบายจุดไม่มีความหมาย และ ZORT ไม่มีบรรทัดนี้ */}
      {!collapsed && !เหมือนZORT && (
        <p className="px-4 pb-1 text-[10px] leading-snug text-white/35 shrink-0">
          {!เหมือนZORT && <>🟢 ใช้แทน ZORT ได้ · 🟡 ดูได้ งานเขียนยังทำที่ ZORT · </>}◦ ยังไม่ได้ทำ
        </p>
      )}

      {/* การ์ดสถานะมุมล่างซ้าย — ZORT มีอันนี้ติดอยู่ทุกจอ (ภาพครอปจากเจ้าของร้าน)
          ⚠️ ของ ZORT เช็คเองอัตโนมัติ **แต่ของเราห้าม** — เจ้าของร้านสั่งไว้ว่า
             หน้าสถานะระบบต้องกดเช็คเอง (ประหยัดทรัพยากร · ตัวตรวจยิงของจริงหลายสิบเรื่อง)
             ⚠️ **ห้ามเขียนจำนวนเรื่องเป็นตัวเลขตรงนี้** — เลขนี้โตทุกครั้งที่ฝั่งท่อเพิ่มตัวตรวจ
                (เคยเขียน 24 · ของจริง 6 ก.ย. 2569 = 33) · กติกา 'ใส่วันที่กำกับ' ไม่พอกับเลขคลาสนี้
                เพราะมันโตเองโดยไม่มีใครแตะจอ ⇒ **เลขที่โตเองห้ามเขียนเป็นตัวเลข**
             การ์ดนี้จึงเป็นทางเข้าเฉย ๆ ไม่ยิงอะไรตอนโหลดหน้า และ **ห้ามเขียนว่า "ทุกระบบปกติ"**
             เพราะเราไม่ได้ตรวจ — เขียนแบบนั้นคือจอที่โกหก */}
      {!collapsed && !เหมือนZORT && (
        <div className="p-2 shrink-0">
          {กล่องท้ายเมนู}
        </div>
      )}
    </aside>
  )
}
