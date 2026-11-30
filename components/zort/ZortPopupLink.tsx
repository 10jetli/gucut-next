'use client'
import Link from 'next/link'
import { useState } from 'react'
import { HEAD_BTN } from '@/components/zort/headBtn'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ZortPreviewModal from '@/components/zort/ZortPreviewModal'
import { ป๊อปอัปZORT } from '@/lib/zort-popups'

/** ปุ่มน้ำเงินหัวจอที่ ZORT เปิดเป็นป๊อปอัป — โหมดเหมือน ZORT: เปิดป๊อปอัปโหมดดูตัวอย่าง · โหมดปกติ: ลิงก์เดิม */
export default function ZortPopupLink({ คีย์, href, children, หน้าเต็ม }: { คีย์: string; href: string; children: React.ReactNode; /** ลิงก์ในป๊อปอัปไปหน้าฟอร์มจริงของเรา */ หน้าเต็ม?: boolean }) {
  const [เปิด, setเปิด] = useState(false)
  const ป = ป๊อปอัปZORT[คีย์]
  if (!เหมือนZORT || !ป) return <Link href={href} className={HEAD_BTN} style={{ background: '#4165ed' }}>{children}</Link>
  return (
    <>
      <button type="button" onClick={() => setเปิด(true)} className={HEAD_BTN} style={{ background: '#4165ed' }}>{children}</button>
      {เปิด && <ZortPreviewModal title={ป.title} fields={ป.fields} onClose={() => setเปิด(false)} หน้าเต็ม={หน้าเต็ม ? href : undefined} เสริม={ป.เสริม} />}
    </>
  )
}
