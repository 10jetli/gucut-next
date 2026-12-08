'use client'
import { useEffect, useState } from 'react'

/** วันนี้ตามเวลาไทย รูปแบบช่องวันที่ของ ZORT (ว/ด/ปปปป พ.ศ. เช่น 8/12/2569)
 *  ⚠️ คิดหลัง mount เท่านั้น — หน้าถูก build ล่วงหน้า ถ้าคิดตอน render แรกจะได้วันที่ตอน build และ hydrate ไม่ตรง
 *  CEO ใบ 1208-145743: ช่องวันที่ของฟอร์มสร้างเอกสารโชว์ 'วันนี้' ได้ — ตรงกับที่ ZORT บันทึกจริงเมื่อเราไม่ส่งวันที่ */
export function useวันนี้ไทย(): string {
  const [v, setV] = useState('')
  useEffect(() => {
    const t = new Date(Date.now() + 7 * 3600 * 1000)
    setV(`${t.getUTCDate()}/${t.getUTCMonth() + 1}/${t.getUTCFullYear() + 543}`)
  }, [])
  return v
}
