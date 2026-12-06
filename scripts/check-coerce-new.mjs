#!/usr/bin/env node
/* กัน "ไม่รู้ค่า แต่จอขึ้น 0/ไม่มี" ตัวใหม่ — ดู **เฉพาะบรรทัดที่เพิ่ม** ใน app/ + components/ + lib/ (lib เพิ่มตามผู้ตรวจ 1456)
 * (CEO 6 ธ.ค. 2569: สถิติผู้ตรวจ 103 รอบ คลาสนี้โดนติ ~58 ครั้ง 35 รอบ ทุกวัน · ตัวช่วยที่ถูกมีอยู่แล้วแต่ไม่มีใครใช้
 *  ⇒ ผิดซ้ำต้องแก้ที่ระบบ ไม่ใช่เพิ่มคำสั่ง)
 *
 * ตก (ในบรรทัดที่เพิ่ม):
 *   · Number(<ไม่ใช่ตัวเลขตายตัว>)   — Number(null)=0 · Number('')=0 ⇒ ค่าที่ท่อไม่ส่งกลายเป็น 0 บนจอ
 *   · parseFloat(                     — parseFloat('1,234')=1 เงียบ ๆ
 *   · Array.isArray(X) ? X : []       — ท่อส่งรูปผิด ⇒ จอขึ้น "ไม่มีรายการ" แทน "อ่านไม่ได้"
 *   · X ?? []                         — เหมือนข้างบน
 * ทางแก้: ใช้ `เลขหรือไม่รู้()` (lib/format.ts) แล้วแสดง "—" เมื่อได้ null · รายการ: แยก "ไม่รู้" ออกจาก "ว่าง"
 * หลบได้ทีละบรรทัดด้วยคอมเมนต์ `// coerce-ok: <เหตุ>` (หรือ `/* coerce-ok: <เหตุ> *\/`) — ต้องมีเหตุ
 *
 * ⚠️ ขอบเขต: ด่านนี้ดูแค่บรรทัดที่เพิ่มในช่วง BASE..HEAD · ของเดิมในรีโปไม่ถูกนับ (ไม่ใช่ "รีโปสะอาด")
 *
 * วิธีใช้: node scripts/check-coerce-new.mjs [BASE] [--self-test]   (BASE ไม่ระบุ = HEAD~1)
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))

const กฎ = [
  ['Number(<ไม่ใช่ตัวเลขตายตัว>)', /(?<![\w$.])Number\(\s*(?!-?\d[\d_.]*\s*\))(?=[^)\s])/],
  ['parseFloat(', /(?<![\w$])parseFloat\(/],
  ['Array.isArray(X) ? X : []', /Array\.isArray\(\s*([^)]+?)\s*\)\s*\?\s*\1\s*:\s*\[\s*\]/],
  ['X ?? []', /\?\?\s*\[\s*\]/],
]
const หลบ = /(?:\/\/|\/\*)\s*coerce-ok:\s*\S/

/** ตัดสินบรรทัดเดียว — คืนชื่อกฎที่ตก (ไม่ตก = null) */
export function ตรวจบรรทัด(บรรทัด) {
  if (หลบ.test(บรรทัด)) return null
  // ไม่นับคอมเมนต์ล้วน (บรรทัดที่ขึ้นต้นด้วย // หรือ * ของบล็อกคอมเมนต์)
  if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(บรรทัด)) return null
  for (const [ชื่อ, re] of กฎ) if (re.test(บรรทัด)) return ชื่อ
  return null
}

if (process.argv.includes('--self-test')) {
  /* แต่ละเคสประกาศทิศเอง (ควรจับ true/false) — ต้องมีทั้งสองทิศจึงพิสูจน์ว่าแยกแยะได้ */
  const เคส = [
    ['const a = Number(row.amount)', true],
    ["rows: Array.isArray(j.rows) ? j.rows : []", true],
    ['const x = parseFloat(v)', true],
    ['const list = d.items ?? []', true],
    ['  const n = Number( s )', true],
    ['const a = เลขหรือไม่รู้(row.amount)', false],
    ['const five = Number(5)', false],
    ['const neg = Number(-2.5)', false],
    ['const a = Number(row.amount) // coerce-ok: ท่อรับประกันว่าเป็นตัวเลขเสมอ (สคีมา)', false],
    ['// ห้ามใช้ Number(x) กับค่าจากท่อ', false],
    ['const big = Number.MAX_SAFE_INTEGER', false],
    ['const ok = Number.isFinite(n)', false],
    ['const s = x ?? ""', false],
  ]
  let ผิด = 0
  for (const [บรรทัด, ควรจับ] of เคส) {
    const ได้ = ตรวจบรรทัด(บรรทัด) !== null
    if (ได้ !== ควรจับ) { ผิด++; console.log(`❌ self-test: ${ควรจับ ? 'ควรจับแต่ไม่จับ' : 'ไม่ควรจับแต่จับ'} — ${บรรทัด}`) }
  }
  if (ผิด) process.exit(1)
  console.log(`✅ check-coerce-new self-test: ${เคส.length} เคส (ควรจับ ${เคส.filter((c) => c[1]).length} · ต้องไม่จับ ${เคส.filter((c) => !c[1]).length}) ผ่านทั้งหมด`)
  process.exit(0)
}

const BASE = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'HEAD~1'
const r = spawnSync('git', ['diff', '-U0', '--no-color', `${BASE}..HEAD`, '--', 'app', 'components', 'lib'], { encoding: 'utf8', maxBuffer: 64 << 20 })
if (r.status !== 0) { console.error(`❌ check-coerce-new: git diff ${BASE}..HEAD ไม่สำเร็จ — ${r.stderr.trim()}`); process.exit(2) }

const เจอ = []
let ไฟล์ = '', เลข = 0
for (const l of r.stdout.split('\n')) {
  if (l.startsWith('+++ ')) { ไฟล์ = l.slice(4).replace(/^b\//, ''); continue }
  const h = /^@@ -\S+ \+(\d+)(?:,\d+)? @@/.exec(l)
  if (h) { เลข = Number(h[1]); continue } // coerce-ok: เลขบรรทัดจาก git ตัวเลขเสมอ
  if (l.startsWith('+') && !l.startsWith('+++')) {
    if (/\.(tsx?|jsx?|mjs)$/.test(ไฟล์)) { const ก = ตรวจบรรทัด(l.slice(1)); if (ก) เจอ.push(`${ไฟล์}:${เลข}  [${ก}]  ${l.slice(1).trim().slice(0, 140)}`) }
    เลข++
  }
}
if (เจอ.length) {
  console.log(`❌ check-coerce-new (${BASE}..HEAD): บรรทัดใหม่ที่ทำให้ "ไม่รู้" กลายเป็น 0/ไม่มี ${เจอ.length} จุด`)
  for (const x of เจอ) console.log('   ' + x)
  console.log('   ทางแก้: ใช้ เลขหรือไม่รู้() จาก lib/format.ts แล้วแสดง "—" เมื่อได้ null · รายการ: แยก "ไม่รู้" ออกจาก "ว่าง"')
  console.log('   ตั้งใจจริง: ต่อท้ายบรรทัดด้วย // coerce-ok: <เหตุ>')
  process.exit(1)
}
console.log(`✅ check-coerce-new (${BASE}..HEAD): ไม่มีบรรทัดใหม่ที่แปลง "ไม่รู้" เป็น 0/ไม่มี`)
