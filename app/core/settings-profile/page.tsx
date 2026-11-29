'use client'
// ตั้งค่า → ข้อมูลส่วนตัว (ปิดแถว 37)
//
// ✅ ได้ภาพจอ ZORT แล้ว 7 ก.ย. 2569 (`zort-ui/103`) — ผังคือการ์ดฟอร์มกลางจอ:
//    ข้อมูลส่วนตัว (ชื่อผู้ใช้ · อีเมล+ยืนยัน · รหัสผ่าน+เปลี่ยน · สวิตช์ 2FA ปิดอยู่)
//    + ตั้งค่าอื่นๆ (ลายเซ็นดิจิทัล · ภาษา) + ปุ่มบันทึก
//    ⇒ ใส่การ์ดฟอร์มตามผังไว้บนสุด แต่ละแถวตอบด้วยของจริงของเรา — แถวที่เราไม่มี
//      เขียนเหตุผลตรง ๆ (ห้ามทำช่องกรอก/สวิตช์หลอกที่กดแล้วไม่บันทึก)
//
// ZORT เมนูนี้ = โปรไฟล์ของคนที่ล็อกอินอยู่ (ชื่อ อีเมล เปลี่ยนรหัส ตั้งการแจ้งเตือน)
// ของเรา **ไม่มีบัญชีผู้ใช้จริง** — ล็อกอินด้วยรหัสผ่านล้วน ไม่มีชื่อผู้ใช้ ไม่มีอีเมล
// ⇒ จอนี้ตอบเท่าที่มีจริง: **ตอนนี้คุณล็อกอินเป็นใคร · เข้าได้ถึงไหน · จะเปลี่ยนรหัสยังไง**
//
// 🔴 **ห้ามทำฟอร์ม "เปลี่ยนรหัสผ่าน" บนจอนี้เด็ดขาด**
//    รหัสอยู่ใน env ที่ Netlify ฟอร์มบนเว็บเปลี่ยนไม่ได้จริง
//    ⇒ ฟอร์มที่กดแล้วไม่มีอะไรเกิดขึ้น อันตรายกว่าไม่มีฟอร์ม เพราะคนเชื่อว่าเปลี่ยนไปแล้ว
//       แล้วเดินจากไปโดยที่รหัสเดิมยังใช้ได้อยู่
//
// 🔴 **ห้ามแสดงค่าคุกกี้ `gucut_auth` ไม่ว่ากรณีใด**
//    (แก้แล้ว 6 ก.ย. 2569: ตอนนี้เก็บ "ลายนิ้วมือของรหัส" ไม่ใช่ตัวรหัส — lib/auth-token.ts
//     ก่อนหน้านั้นเก็บตัวรหัสเองจริง ๆ) จอนี้ถาม /api/auth/whoami ซึ่งคืนแค่ role กับชื่อ
import { useEffect, useState } from 'react'
import Link from 'next/link'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import { PageHead, Pill } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { การ์ด, ปิด, แถวZ, หัวมีไอคอน } from '@/components/zort/ZortForm'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

interface Who { role?: 'admin' | 'staff' | 'account' | null; name?: string; error?: string }

export default function SettingsProfilePage() {
  const [w, setW] = useState<Who | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetch('/api/auth/whoami')
      .then((r) => r.json())
      .then((d: Who) => { if (alive) { setW(d); setLoading(false) } })
      .catch((e) => { if (alive) { setError(String(e?.message ?? e)); setLoading(false) } })
    return () => { alive = false }
  }, [])

  /* ⚠️ สามสถานะ ไม่ใช่สอง — โหลดไม่สำเร็จ ≠ ยังไม่ล็อกอิน
     ถ้ายุบรวม จอจะเขียนว่า "ยังไม่ล็อกอิน" ตอนที่จริง ๆ แค่เน็ตสะดุด */
  const role = w?.role ?? null

  return (
    <div className="p-4 md:p-6">
      <PageHead
        title="ข้อมูลส่วนตัว"
        /* มติ CEO 30 พ.ย. 2569: ต้องบอกบนจอว่าเป็นบัญชีหลังร้านของเรา ไม่ใช่บัญชี ZORT */
        summary={เหมือนZORT ? <span className="text-[12.5px] text-gray-500">บัญชีหลังร้าน admin.gucut.com (ไม่ใช่บัญชีผู้ใช้ใน ZORT)</span> :
          <>
            ตอนนี้คุณล็อกอินเป็นใคร และเข้าได้ถึงไหน
            {' | '}
            <span className="text-gray-400">อ่านจากคุกกี้จริงของคุณ ไม่ใช่ค่าที่พิมพ์ไว้</span>
          </>
        }
      />

      {error && <ErrorBox title="ถามสิทธิ์ของคุณไม่ได้">{error}</ErrorBox>}
      {loading && <LoadingState />}

      {!loading && !error && เหมือนZORT && (
        /* ผังตาม ZORT /User/Profile (อ่านจอจริง 29 พ.ย. 2569) — ระบบเราอ่านอย่างเดียว ปุ่มและช่องจึงปิด */
        <div className={`${การ์ด} max-w-[1100px] !mt-0`}>
          <div className="max-w-[520px] mx-auto py-4">
            <div className="text-center text-[42px] font-bold text-[#1d7fc4] mb-8">ST</div>
            <หัวมีไอคอน รูป="👤">ข้อมูลส่วนตัว</หัวมีไอคอน>
            <แถวZ label="ชื่อผู้ใช้งาน"><input className={ปิด} readOnly value={role === 'admin' ? 'แอดมิน (เจ้าของร้าน)' : w?.name || (role === 'staff' ? 'พนักงาน' : role === 'account' ? 'ฝ่ายบัญชี' : '—')} /></แถวZ>
            <แถวZ label="อีเมล"><span className="block pt-2 text-[13px] text-gray-400" title="บัญชีระบบเราผูกกับรหัสผ่าน ไม่ใช่อีเมล">ไม่มีในระบบเรา</span></แถวZ>
            <แถวZ label="รหัสผ่าน"><span className="block pt-2 text-[13px]">******</span></แถวZ>
            <แถวZ label="รหัสยืนยันสองขั้นตอน"><input type="checkbox" disabled className="mt-2.5" title="ไม่มีในระบบเรา" /></แถวZ>
            <หัวมีไอคอน รูป="☰" ห่างบน>ตั้งค่าอื่นๆ</หัวมีไอคอน>
            <แถวZ label="ลายเซ็นอิเล็กทรอนิกส์"><span className="block pt-2 text-[13px] text-gray-400">ไม่มีในระบบเรา</span></แถวZ>
            <แถวZ label="ภาษา"><select className={ปิด} disabled><option>ภาษาไทย</option></select></แถวZ>
            <div className="text-center mt-6">
              <button type="button" disabled title="จอนี้อ่านอย่างเดียว" className="rounded-full px-8 py-2 text-[13px] text-white bg-[#4165ed] opacity-40 cursor-not-allowed">บันทึก</button>
            </div>
          </div>
        </div>
      )}

      {!loading && !error && (
        <ZortLookFold tone={role === null ? 'amber' : 'gray'} เปิดไว้={role === null}
          สรุป={role === null ? '⚠️ ยังไม่ได้ล็อกอิน หรือรหัสในเครื่องนี้ใช้ไม่ได้แล้ว' : 'ⓘ สิทธิ์ของคุณ การเข้าสู่ระบบครั้งนี้ และวิธีเปลี่ยนรหัส'}>
        <>
          <div className="bg-white border border-gray-200 rounded-md p-4 mb-4">
            <p className="text-[12.5px] text-gray-400 mb-1">ตอนนี้เข้าระบบเป็น</p>
            {role === 'admin' && (
              <>
                <p className="text-[17px] font-semibold text-gray-900 flex items-center gap-2">
                  👑 แอดมิน <Pill tone="green">เข้าได้ทุกหน้า</Pill>
                </p>
                <p className="text-[12.5px] text-gray-600 mt-1.5 leading-relaxed">
                  เห็นยอดขาย ต้นทุน คูปอง และการตั้งค่าทั้งหมด
                </p>
              </>
            )}
            {role === 'staff' && (
              <>
                <p className="text-[17px] font-semibold text-gray-900 flex items-center gap-2">
                  🧑‍🔧 {w?.name || 'พนักงาน'} <Pill tone="blue">เฉพาะโอนสินค้า</Pill>
                </p>
                <p className="text-[12.5px] text-gray-600 mt-1.5 leading-relaxed">
                  {w?.name
                    ? <>ล็อกอินด้วย<b>รหัสรายคน</b> ระบบจึงรู้ว่าเป็นคุณ</>
                    /* ⚠️ ไม่มีชื่อ = ใช้รหัสรวมรุ่นเก่า ⇒ ระบบแยกไม่ออกว่าใคร ต้องบอกตรง ๆ */
                    : <>ล็อกอินด้วย<b>รหัสรวมรุ่นเก่า</b> — ระบบ<b>แยกไม่ออกว่าเป็นใคร</b>
                      {' '}ขอรหัสรายคนจากเจ้าของร้านจะดีกว่า</>}
                </p>
              </>
            )}
            {/* ชั้นที่สาม เพิ่ม 14 ก.ย. 2569 (งานกระดาน t_mu1bkqy4)
                ⚠️ ต้องเขียนให้ชัดว่า **แก้อะไรไม่ได้** ไม่งั้นคนกดปุ่มบันทึกแล้วเจอ 403 โดยไม่รู้ว่าทำไม */}
            {role === 'account' && (
              <>
                <p className="text-[17px] font-semibold text-gray-900 flex items-center gap-2">
                  🧮 {w?.name || 'ฝ่ายบัญชี'} <Pill tone="green">เฉพาะการเงิน · ดูอย่างเดียว</Pill>
                </p>
                <p className="text-[12.5px] text-gray-600 mt-1.5 leading-relaxed">
                  เห็นหน้าการเงิน (ภาพรวมการเงิน · รายได้/รายจ่ายอื่น · โอนเงิน · กระเป๋าเงิน ·
                  เอกสารบัญชี · รวมบิลทุกเจ้า · สะพาน PEAK) — เปิดหน้าอื่นจะถูกพามาที่หน้าการเงิน
                  <br />
                  ⚠️ <b>บันทึกหรือแก้อะไรไม่ได้เลย</b> ปุ่มที่ต้องเขียนข้อมูลจะขึ้นว่าไม่มีสิทธิ์
                  {' '}— เป็นความตั้งใจของชั้นนี้ ไม่ใช่ระบบพัง
                </p>
              </>
            )}
            {role === null && (
              <p className="text-[15px] text-amber-800">
                ⚠️ ยังไม่ได้ล็อกอิน หรือรหัสในเครื่องนี้ใช้ไม่ได้แล้ว —{' '}
                <Link href="/login" className="text-[#337ab7] hover:underline">เข้าสู่ระบบ</Link>
              </p>
            )}
          </div>

          {/* ── ผังตามภาพ 103: การ์ดฟอร์มโปรไฟล์ของ ZORT — แถวไหนเราไม่มี บอกเหตุผลแทน ── */}
          <div className="bg-white border border-gray-200 rounded-md p-4 md:p-5 mb-4">
            <p className="text-[12.5px] font-semibold text-gray-800 mb-3">👤 ข้อมูลส่วนตัว <span className="text-[11.5px] font-normal text-gray-400">(ผังตาม ZORT)</span></p>
            {([
              ['ชื่อผู้ใช้งาน',
                role === 'admin' ? 'แอดมิน (เจ้าของร้าน)'
                  : role === 'account' ? (w?.name || 'ฝ่ายบัญชี')
                    : role === 'staff' ? (w?.name || 'พนักงาน (รหัสรวมรุ่นเก่า — ระบบแยกไม่ออกว่าใคร)') : '—', ''],
              ['อีเมล', '', 'ไม่มีในระบบเรา — บัญชีผูกกับรหัสผ่าน ไม่ใช่อีเมล (ZORT ผูกกับอีเมล)'],
              ['รหัสผ่าน', '******', ''],
              ['รหัสยืนยันสองขั้นตอน', '', 'ไม่มีในระบบเรา — ZORT ของร้านก็ปิดสวิตช์นี้อยู่ (ภาพจอจริง 7 ก.ย. 2569)'],
              ['ลายเซ็นดิจิทัล', '', 'ไม่มีในระบบเรา — ไม่มีเอกสารที่ต้องใช้ลายเซ็นบนจอฝั่งนี้'],
              ['ภาษา', 'ภาษาไทย', ''],
            ] as Array<[string, string, string]>).map(([label, value, why]) => (
              <div key={label} className="flex items-start gap-3 mb-2.5">
                <span className="w-[170px] shrink-0 text-[12.5px] text-gray-500 pt-1.5">{label}</span>
                {value
                  ? <span className="flex-1 max-w-[420px] text-[12.5px] text-gray-800 bg-gray-50 border border-gray-200 rounded px-3 py-1.5">{value}</span>
                  : <span className="flex-1 max-w-[420px] text-[12.5px] text-gray-400 bg-gray-50/60 border border-dashed border-gray-200 rounded px-3 py-1.5">{why}</span>}
              </div>
            ))}
            <p className="text-[11.5px] text-gray-400 mt-3">
              ไม่มีปุ่ม &ldquo;บันทึก&rdquo; ของ ZORT — จอนี้อ่านอย่างเดียว
              (เปลี่ยนรหัสดูกล่อง &ldquo;เปลี่ยนรหัสผ่าน&rdquo; ข้างล่าง)
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-gray-200 rounded-md p-4">
              <p className="text-[14px] font-semibold text-gray-900 mb-1.5">การเข้าสู่ระบบครั้งนี้</p>
              <dl className="text-[12.5px] space-y-1.5">
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">อยู่ได้นาน</dt>
                  <dd className="text-gray-800">90 วัน นับจากวันที่ล็อกอิน</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">เก็บที่</dt>
                  <dd className="text-gray-800">คุกกี้ <code className="text-[11.5px]">gucut_auth</code></dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">สคริปต์ในหน้าอ่านได้ไหม</dt>
                  <dd className="text-emerald-700">ไม่ได้ (httpOnly)</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">ส่งผ่านเน็ตแบบเข้ารหัส</dt>
                  <dd className="text-emerald-700">ใช่ (secure)</dd>
                </div>
              </dl>
              {/* 🔴 ข้อเท็จจริงที่คนใช้ควรรู้ — ไม่ใช่รายละเอียดทางเทคนิคที่ซ่อนได้
                  คุกกี้ = ตัวรหัสผ่านเอง ⇒ เปลี่ยนรหัสที่ Netlify = ทุกเครื่องหลุดพร้อมกันทันที
                  ซึ่งเป็นเรื่องดีเวลาต้องไล่คนออก แต่ต้องรู้ล่วงหน้าว่าตัวเองก็หลุดด้วย */}
              <p className="text-[11.5px] text-gray-500 mt-2.5 leading-relaxed">
                ⚠️ ระบบนี้<b>ไม่มีบัญชีผู้ใช้</b> — ล็อกอินด้วยรหัสผ่านล้วน
                คุกกี้เก็บ<b>ลายนิ้วมือของรหัส</b> ไม่ใช่ตัวรหัส (แก้ 6 ก.ย. 2569) ·
                ผลตามมาที่ควรรู้: <b>เปลี่ยนรหัสเมื่อไหร่ ทุกเครื่องที่ใช้รหัสนั้นหลุดพร้อมกันทันที
                รวมเครื่องคุณเอง</b> — ตั้งใจให้เป็นแบบนี้ เวลาต้องตัดสิทธิ์ใครจะได้ตัดได้จริง
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-md p-4">
              <p className="text-[14px] font-semibold text-gray-900 mb-1.5">เปลี่ยนรหัสผ่าน</p>
              <p className="text-[12.5px] text-gray-600 leading-relaxed">
                รหัสอยู่ในไฟล์ตั้งค่าบนเครื่อง Linode (ไม่ใช่บนเว็บ) แล้วต้องรีสตาร์ตจอหลังร้าน ·
                รหัสแอดมินคือ <code className="text-[11.5px]">SITE_PASSWORD</code> ·
                รหัสพนักงานรายคนคือ <code className="text-[11.5px]">STAFF_PASS_1..8</code>
              </p>
              {/* 🔴 อธิบายว่าทำไมไม่มีปุ่ม — ไม่งั้นคนรอบหน้าจะ "เติมให้ครบ" แล้วได้ฟอร์มหลอก */}
              <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-2.5 leading-relaxed">
                ⚠️ <b>ไม่มีปุ่มเปลี่ยนรหัสบนจอนี้โดยตั้งใจ</b> — รหัสอยู่ใน env
                ฟอร์มบนเว็บเปลี่ยนไม่ได้จริง ปุ่มที่กดแล้วไม่มีอะไรเกิดขึ้นอันตรายกว่าไม่มีปุ่ม
                เพราะคนจะเชื่อว่าเปลี่ยนแล้ว ทั้งที่รหัสเดิมยังใช้ได้อยู่
              </p>
              <p className="text-[12.5px] mt-2.5">
                <Link href="/core/settings-users" className="text-[#337ab7] hover:underline">
                  ดูรายชื่อผู้ใช้ทั้งหมดและสิทธิ์ →
                </Link>
              </p>
            </div>
          </div>

          <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
            {/* 🔴 ข้อความเดิม "ของเรายังไม่มีบัญชีผู้ใช้จริง" **เท็จแล้ว** (เจอ 15 ก.ย. 2569)
                มีทะเบียนผู้ใช้จริงที่ lib/staff-users.ts + ฟอร์มเพิ่มที่ /core/settings-users/add
                ที่ยังไม่มีคือ **การตั้งค่ารายคน** (อีเมล · การแจ้งเตือน) ผูกกับบัญชีเหล่านั้น
                ⇒ เขียนให้ตรงว่าขาดอะไร ไม่ใช่บอกว่าไม่มีบัญชีเลย */}
            ZORT เมนูนี้มีชื่อ อีเมล และการแจ้งเตือน<b>รายคน</b> — ของเรามีบัญชีผู้ใช้แล้ว
            {' '}(<Link href="/core/settings-users" className="text-[#337ab7] hover:underline">ตั้งค่า → ผู้ใช้งาน</Link>)
            {' '}แต่<b>ยังไม่มีการตั้งค่ารายคนผูกกับบัญชี</b> จึงมีได้เท่านี้ (ยังไม่ได้ทำ ไม่ใช่ทำไม่ได้) ·
            อยากออกจากระบบเครื่องนี้เครื่องเดียว ใช้ปุ่ม{' '}
            <Link href="/login" className="text-[#337ab7] hover:underline">เข้าสู่ระบบ</Link>{' '}
            แล้วออกจากระบบที่นั่น
          </p>
        </>
        </ZortLookFold>
      )}
    </div>
  )
}
