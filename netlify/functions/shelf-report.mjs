/* 🔐 **ไม่เปิดสาธารณะโดยตั้งใจ:** scheduled function ⇒ Netlify เรียกภายใน ไม่ผ่าน URL สาธารณะ
 *
 * 🔴🔴 **ของค้างที่ยังไม่แก้ และคำกำกับนี้ไม่ได้แปลว่าไฟล์นี้ปลอดภัย** (พบ 26 ก.ย. 2569)
 *    ด่านในไฟล์นี้ **ถูกข้ามได้ด้วยฟิลด์ที่ผู้เรียกกำหนดเอง**:
 *      `scheduled = "next_run" in body` ⇒ `if (!scheduled) { …ตรวจ secret… }`
 *    ⇒ `POST {"next_run":1}` = ข้ามด่าน + **ส่งรายงานเข้า Telegram ของท่านจริง** + **คืนข้อมูลกลับไป**
 *    ⇒ คลาสเดียวกับรู webhook: **เอาสิ่งที่ผู้เรียกควบคุมได้ มาเป็นหลักฐานว่าผู้เรียกคือใคร**
 *
 * ⚠️ **ห้ามนับ 307 จากกำแพงเป็นชั้นป้องกันของเส้นนี้** (ฝั่งท่อชี้ 26 ก.ย. 2569)
 *    มันไม่ใช่ด่านของเส้นนี้ · ความเสี่ยงที่เหลือจริงคือ **คนที่อยู่หลังกำแพงแล้ว**
 *    (พนักงานถูกกันด้วย `STAFF_ALLOWED_PREFIXES` ⇒ เหลือผู้ล็อกอินระดับแอดมิน)
 *
 * 📌 ทางแก้ที่ตกลงกันได้แล้วว่า **ไม่เอา** (บันทึกไว้กันเสนอซ้ำ):
 *    · ส่งได้แต่ไม่คืนข้อมูล ⇒ เก็บผลข้างเคียงที่แพงที่สุดไว้ แล้วตัดแค่ของถูก = สลับลำดับความแพง
 *    · กันยิงซ้ำต่อวัน ⇒ คนนอกยิงก่อน กินโควตาของวัน ⇒ **รายงานจริงของท่านไม่ถูกส่ง** = ปิดปากระบบตัวเอง
 *    ⇒ ทิศที่เหลือ: ผลข้างเคียงต้องเกิด **เฉพาะเมื่อผ่านด่าน** · ไม่ผ่าน = 401 เปล่า ไม่ทำอะไรเลย
 *      ⇒ แต่ต้องตอบก่อนว่า **ตัวตั้งเวลาจะผ่านด่านได้ยังไง** ⇒ ยังไม่แก้จนกว่าจะตอบข้อนี้ได้
 */
// ── รายงาน "ใบที่ยังไม่ได้ส่ง" ทุกเช้า → กลุ่ม Telegram เดิมของร้าน ───────────────
//
// ท่านประธานสั่งเอง (ผ่าน CEO 12 ก.ย. 2569) — "สำคัญมาก" · ท่านจะเอาไปสั่งพนักงานนับสต็อก
//
// 🔴 **เปิดส่งอัตโนมัติแล้วตั้งแต่ 12 ก.ย. 2569** — `export const config` ท้ายไฟล์
//    ตั้ง `schedule: "0 0 * * *"` (UTC) = **ตี 7 ตามเวลาไทย** · รอบที่ Netlify ยิงเองจะ `send` เสมอ
//    ⇒ **ของจริงเข้ากลุ่ม Telegram ของท่านประธานทุกเช้า** ไม่ใช่โหมดซ้อมอีกต่อไป
//    ⚠️ ข้อความที่เข้ากลุ่มแล้ว **เอาคืนไม่ได้** และท่านประธานอ่านทุกใบ (เหตุผลเดิมจาก CEO)
//       ⇒ แก้ถ้อยคำในไฟล์นี้ = แก้ของที่ส่งถึงท่านประธานพรุ่งนี้เช้า · ซ้อมด้วยการ **ไม่ใส่** `?send=1`
//    🔴 คอมเมนต์ตรงนี้เคยเขียนว่า "ยังไม่เปิดส่ง ไม่มี config.schedule" **ค้างอยู่ 1 วันหลังเปิดจริง**
//       (แก้ 13 ก.ย. 2569) — คำอธิบายที่บอกว่า "ยังไม่ส่ง" บนของที่ส่งอยู่ ทำให้คนถัดไป
//       ทดลองแบบไม่ระวังแล้วข้อความจริงเข้ากลุ่ม · คอมเมนต์ผิดบนเส้นที่ย้อนกลับไม่ได้ = บั๊ก
//
// ⚠️ เรียกที่ `/.netlify/functions/shelf-report?secret=…` (ไม่ประกาศ path เพราะ middleware
//    ของ Next คุมล็อกอินทุกเส้น /api/ ที่ไม่อยู่ใน allowlist — เหตุผลเดียวกับ shelf-ask)
import { MIN_AGE, MAX_AGE, thaiToday, pickStuckOrders, groupBySku } from "./lib-shelf.mjs";
import { วัดเวลางาน, อ่านผลจาก } from "./lib-jobtime.mjs";
import { buildShelfReport, PICK } from "./lib-shelf-report.mjs";
import { notify } from "./lib-notify.mjs";

const PIPE = "https://gucut.com/api/core";
/* 🔴 **เพดานนี้เคยทำให้ "อันดับ" ผิด — วัดของจริง 12 ก.ย. 2569**
   เดิมตั้งไว้ 25 ใบ แล้ววันนั้นมีใบค้าง 65 ใบ ⇒ อ่านได้ 25 ใบ จัดอันดับจาก 25 ใบนั้น
   ผลที่ออกมา: สามอันดับแรกเป็น 00449 / 00040 / 00540 และ **รหัส 00313 ที่ค้างมากที่สุด
   (10 ใบ · เก่าสุด 28 วัน) หลุดออกจากรายการไปเลย** — ซึ่งเป็นรหัสเดียวกับที่ท่านประธานห่วง
   ⇒ เลขที่ตั้งไว้ "เพื่อไม่ให้เกินเวลา" ถูกเอาไปใช้ **ตัดสินว่าจะสั่งใครไปนับของ**
   (กฎ display-limits-cant-decide) ⇒ ต้องครอบให้ครบ ไม่ใช่สุ่มมาจัดอันดับ
   วัดจริง: 65 ใบ ใช้เวลา 9.6–11.3 วินาที (concurrency 5) ⇒ ยังอยู่ในงบ 26 วินาทีของ Netlify */
const ITEMS_CAP = 120;
/* วัดจริง 12 ก.ย.: 65 ใบที่ concurrency 5 ใช้ 13.8 วินาที (รวมทั้งรอบ 17.7 วิ) ซึ่งชิดงบ 26 วิเกินไป
   ⇒ เพิ่มเป็น 8 · ปลายทางเป็นท่อของเราเอง ไม่ใช่ของนอกที่มีเพดานต่อวินาที */
const CONCURRENCY = 8;
/* ⏱️ **งบเวลาเป็นของใช้ร่วมกัน** — หยุดเปิดใบเพิ่มเมื่อใช้เวลาเกินนี้ แล้ว **รายงานว่าเหลืออีกกี่ใบ**
   ดีกว่าปล่อยให้ฟังก์ชันตายกลางทางแล้วไม่มีรายงานเลย ([[time-budget-is-shared]]) */
const TIME_BUDGET_MS = 15_000;
const PAGE = 200;         // เพดานแถวต่อคำขอของท่อ
const MAX_PAGES = 8;

const json = (o, s = 200) =>
  new Response(JSON.stringify(o, null, 2), { status: s, headers: { "content-type": "application/json" } });

/** ยิงท่อกลาง — แยกออกมาเพื่อ **แทนที่ได้เฉพาะขอบเครือข่าย** ตอนทดสอบ
 *  (ตัวไล่หน้า · ตัวคัดใบ · ตัวจัดกลุ่ม · ตัวประกอบข้อความ เดินของจริงทั้งหมด) */
async function pipeFetch(qs) {
  const key = process.env.GUCUT_WEB_ADMIN_KEY;
  if (!key) throw new Error("ยังไม่ได้ตั้ง GUCUT_WEB_ADMIN_KEY");
  /* 🔁 ฐาน D1 มีเพดาน "ทรัพยากรต่อ 10 วินาที" — งานนี้ยิงคำถามหนักติดกันสิบกว่าครั้ง แล้วครั้งท้าย ๆ โดน
        `D1 429: DB is overloaded` (ท่อห่อมาเป็น 500) **ทุกวัน ที่จุดเดิม** ⇒ เปิดใบค้างไม่ได้สักใบ
        แล้วรายงานว่า "ไม่มีของค้าง" ทั้งที่มีใบค้าง 2 ใบ (เจอ 29 พ.ย. 2569 · itemsFailed=2 · state=empty)
        ⇒ โดนเพดานเมื่อไหร่ รอให้พ้นหน้าต่าง 10 วิ แล้วถามใหม่ (สูงสุด 3 รอบ) · ผิดแบบอื่นไม่ลองซ้ำ */
  let ล่าสุด = "";
  for (let รอบ = 0; รอบ < 4; รอบ++) {
    if (รอบ) await new Promise((ok) => setTimeout(ok, 11000));
    const r = await fetch(`${PIPE}?${qs}`, { headers: { "x-admin-key": key }, signal: AbortSignal.timeout(20000) });
    const d = await r.json().catch(() => null);
    if (r.ok && d && !d.error) return d;
    ล่าสุด = `ท่อตอบ ${r.status}: ${d?.error ?? "อ่าน body ไม่ได้"}`;
    const เพดาน = r.status === 429 || /D1 429|overloaded|7429/i.test(String(d?.error ?? ""));
    if (!เพดาน) break;
  }
  throw new Error(ล่าสุด);
}

/** เดินงานจริง — คืนผลของ buildShelfReport พร้อมตัวเลขดิบให้ตรวจได้
 *  @param pipe (qs) => object  ขอบเครือข่าย (แทนที่ได้ตอนทดสอบ) */
export async function runShelfReport({ pipe = pipeFetch, today = thaiToday(), minAge = MIN_AGE, maxAge = MAX_AGE, itemsCap = ITEMS_CAP, pick = PICK } = {}) {
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - (maxAge + 1) * 864e5).toISOString().slice(0, 10);
  /* 🔴 **ไม่ส่ง store= ⇒ ข้อมูลเป็นทุกร้าน** — ป้ายต้องพูดตามนั้น (เคยเขียน "ร้าน z1" ไว้ผิด)
     วัดจริง 12 ก.ย. 2569: ช่วงนี้มี z1 607 ใบ · z2 302 ใบ · และ **z2 มีใบรอจัดส่ง 0 ใบ**
     (หน้าร้าน POS ลูกค้าหิ้วกลับ ไม่มีการจัดส่ง) ⇒ ครอบทุกร้านแล้วแยกตัวเลขให้เห็น
     ปลอดภัยกว่ากรองร้านเดียวทิ้ง เพราะวันที่ z2 เริ่มส่งของ เราจะเห็นเองทันที */
  const scope = { from, to: today, days: maxAge, minAge };

  /* ── ดึงใบในช่วง ── ไล่หน้าให้ครบ
     🔴 **หน้าไหนยิงไม่สำเร็จ = ดึงไม่สำเร็จทั้งรอบ ห้ามสรุปจากที่ได้มา**
        (บทเรียนของท่อเอง: หน้าที่ล้มแล้วตีความว่า "หมดแล้ว" ทำให้รายงานผิดทั้งใบ) */
  let rows = [], rowsTotal = null;
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const d = await pipe(`list=orders&from=${from}&to=${today}&limit=${PAGE}&offset=${page * PAGE}`);
      const part = Array.isArray(d.rows) ? d.rows : null;
      if (part === null) throw new Error("ท่อไม่ได้ส่งช่อง rows มา — ยังสรุปไม่ได้");
      rowsTotal = Number.isFinite(Number(d.total)) ? Number(d.total) : rowsTotal;
      rows = rows.concat(part);
      if (part.length < PAGE || (rowsTotal !== null && rows.length >= rowsTotal)) break;
    }
  } catch (e) {
    return { ...buildShelfReport({ today, scope, error: String(e?.message ?? e) }), scope, raw: null };
  }

  /* ── คัดใบที่ยังไม่ได้ส่ง ──
     ⚠️ เกณฑ์มาจาก `shipStatusGroup === "waiting_ship"` ซึ่งท่อคิดจาก integration_status ของ ZORT
        **ยังไม่มีใครยืนยันกับแพลตฟอร์มโดยตรง** ⇒ ข้อความต้องติดหมายเหตุนี้ไปด้วยทุกใบ
        (statusUnverified) จนกว่าจะยิง /api/lazada/order ยืนยันได้ */
  const picked = pickStuckOrders(rows, {
    today, minAge, maxAge,
    isStuck: (o) => o?.shipStatusGroup === "waiting_ship",
  });
  /* แยกตามร้านจาก **ทั้งกองที่คัดได้** ไม่ใช่จากแถวที่เอาไปแสดง
     🔴 **ต้องมีทุกร้านที่เห็นในข้อมูล รวมร้านที่เป็น 0** (CEO แก้ให้ 12 ก.ย. 2569)
        เหตุผลที่ผมไม่กรอง z2 ทิ้งคือ "จะได้เห็นวันที่ z2 เริ่มส่งของ" — แต่ถ้าไม่พิมพ์ 0 ออกมา
        เราจะไม่มีวันเห็นมันเปลี่ยน ⇒ เหตุผลของตัวเองเรียกร้องให้โชว์เลข 0 ด้วย */
  const byStore = {};
  for (const r of rows) {
    const src = String(r?.source ?? "(ไม่ระบุ)");
    if (!(src in byStore)) byStore[src] = 0;
  }
  const srcOf = new Map(rows.map((r) => [r.id, String(r?.source ?? "(ไม่ระบุ)")]));
  for (const o of picked.orders) {
    const src = srcOf.get(o.id) ?? "(ไม่ระบุ)";
    byStore[src] = (byStore[src] ?? 0) + 1;
  }
  /* ช่องทางที่รายงานนี้ "เห็น" — คนอ่านควรรู้ขอบเขตนี้ (CEO ยืนยันว่ายังต้องมี
     แต่เหตุผลเปลี่ยน: ไม่ใช่เพราะเลขเพี้ยน แต่เพราะควรรู้ว่าเห็นช่องทางไหน)
     ⚠️ ใบจากเว็บ/POS ไม่มีสถานะจากแพลตฟอร์ม ⇒ ไม่เคยเข้ากองนี้เลยตั้งแต่ต้น */
  const byChannel = {};
  for (const o of picked.orders) byChannel[o.channel] = (byChannel[o.channel] ?? 0) + 1;

  /* ① **นับใบที่เก่ากว่าช่วงตรวจ — ห้ามทิ้ง** (CEO ตีกลับ 12 ก.ย. 2569)
     🔑 นับด้วย **คำขอเดียว** ไม่ต้องไล่หน้า: ท่อคำนวณ `shipStatusGroups` จากทั้งช่วงที่กรอง
        ให้มาพร้อมกันอยู่แล้ว ⇒ ขอ limit=1 ก็ได้ยอดของทั้งช่วง (ประหยัด ~50 คำขอ)
     ⚠️ นับไม่ได้ ≠ ไม่มี ⇒ ล้มเหลวให้เป็น null แล้วข้อความจะไม่พูดถึง ไม่ใช่พูดว่าศูนย์ */
  const tailTo = new Date(Date.parse(`${from}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
  const tailFrom = new Date(Date.parse(`${today}T00:00:00Z`) - 365 * 864e5).toISOString().slice(0, 10);
  const groupOf_ = (d, group) => (Array.isArray(d?.shipStatusGroups) ? d.shipStatusGroups.find((x) => x.group === group) : null);
  const countOf = (d, group) => {
    const g = groupOf_(d, group);
    return g ? Number(g.count) || 0 : null;
  };
  let olderTail = null, tailByChannel = null;
  try {
    const tailResp = await pipe(`list=orders&from=${tailFrom}&to=${tailTo}&limit=1`);
    olderTail = countOf(tailResp, "waiting_ship");

    /* ── แยกหางใบเก่าตามช่องทาง (ท่านประธานแจ้ง 12 ก.ย. 2569 ว่าร้าน ZAMA ปิดไปแล้ว) ──
       🔑 **ไม่เขียนกติกาแปลสถานะซ้ำที่นี่** — ท่อบอกเองว่ากองนี้ประกอบจากค่าดิบอะไร (`raws`)
          แล้ว `statuscross` ให้ ช่องทาง × ค่าดิบ มาทั้งตาราง ⇒ เอามาประกบกันได้เลย
          (ถ้าเขียนตารางแปลสถานะเองที่นี่ วันที่แพลตฟอร์มเพิ่มค่าใหม่ สองฝั่งจะไม่ตรงกัน —
           คลาสเดียวกับบั๊กปุ่มหมวด POS ที่เพิ่งแก้วันนี้)
       ⚠️ ใช้ statuscross แค่เพื่อ **หาว่าช่องทางไหนน่าสนใจ** (มันเป็นยอดทั้งตาราง ไม่ใช่ของช่วงหาง)
          แล้วค่อยยิงถามเฉพาะช่องทางนั้นด้วยช่วงวันจริง ⇒ ตัวเลขที่เอาไปแสดงมีขอบเขตตรงกับที่เขียน */
    const raws = Array.isArray(groupOf_(tailResp, "waiting_ship")?.raws) ? groupOf_(tailResp, "waiting_ship").raws : null;
    if (raws?.length && olderTail) {
      const cross = await pipe(`statuscross=1`);
      const cand = new Set();
      for (const r of Array.isArray(cross?.cross) ? cross.cross : []) {
        if (raws.includes(String(r?.st)) && Number(r?.c) > 0) cand.add(String(r.ch));
      }
      const out = {};
      for (const ch of [...cand].slice(0, 8)) {     // ไม่เกิน 8 ช่องทาง — งบเวลา
        try {
          const d = await pipe(`list=orders&from=${tailFrom}&to=${tailTo}&limit=1&channel=${encodeURIComponent(ch)}`);
          const c = countOf(d, "waiting_ship");
          if (c) out[ch] = c;
        } catch { /* ช่องทางนี้ถามไม่ได้ = ไม่พูดถึง ไม่ใช่บอกว่าศูนย์ */ }
      }
      /* ⚠️ ผลบวกต้องเท่ากับยอดหาง ไม่งั้นมีช่องทางที่เรายังไม่ได้ถาม ⇒ ต้องบอก ไม่ใช่ปล่อย */
      const sum = Object.values(out).reduce((a, b) => a + b, 0);
      tailByChannel = { parts: out, sum, complete: sum === olderTail };
    }
  } catch {
    olderTail = null;
  }
  /* 🔑 **หลักฐานที่เทียบกันในบ้านเราเอง ไม่ต้องอ้างพฤติกรรมของ Lazada** (CEO ให้มา 12 ก.ย. 2569)
     ทั้งปี: กอง "รอจัดส่ง" มากกว่ากอง "สำเร็จ" ⇒ เป็นไปไม่ได้ถ้าร้านส่งของทุกวัน
     ⇒ ใช้เป็นเหตุผลว่าทำไมยังเชื่อสถานะนี้ไม่ได้ แทนเหตุผลเดิม ("จำนวนมากเกินจริง")
        ซึ่งอ่อนกว่าเพราะต้องเดาว่าแพลตฟอร์มทำตัวอย่างไร */
  let yearWaiting = null, yearDone = null;
  try {
    const d = await pipe(`list=orders&from=${tailFrom}&to=${today}&limit=1`);
    yearWaiting = countOf(d, "waiting_ship");
    yearDone = countOf(d, "done");
  } catch { /* นับไม่ได้ = ไม่พูดถึง ไม่ใช่พูดว่าศูนย์ */ }

  /* ── เปิดดูรายการสินค้าของใบที่ค้าง (ใบเก่าสุดก่อน) ──
     🔴 ใบที่อ่านไม่ได้ **ห้ามนับเป็น "ไม่มีสินค้า"** — ต้องรายงานว่าอ่านไม่ได้กี่ใบ */
  const take = picked.orders.slice(0, itemsCap);
  const itemsByOrder = {};
  let itemsFailed = 0;
  let opened = 0;
  const startedAt = Date.now();
  for (let i = 0; i < take.length; i += CONCURRENCY) {
    if (Date.now() - startedAt > TIME_BUDGET_MS) break;   // เหลือเท่าไหร่จะถูกรายงาน ไม่ใช่หายเงียบ
    const part = take.slice(i, i + CONCURRENCY);
    opened += part.length;
    await Promise.all(part.map(async (o) => {
      try {
        const d = await pipe(`order=${encodeURIComponent(o.id)}`);
        if (!Array.isArray(d.items)) throw new Error("ไม่มีช่อง items");
        itemsByOrder[o.id] = d.items;
      } catch {
        itemsFailed++;
      }
    }));
  }

  const groups = groupBySku(picked.orders, itemsByOrder);
  const built = buildShelfReport({
    today, scope, groups,
    stuckOrders: picked.orders.length,
    rowsRead: rows.length, rowsTotal,
    itemsFailed,
    ordersBeyondCap: Math.max(0, picked.orders.length - opened),
    tooOld: picked.tooOld,
    tooNew: picked.tooNew,
    byStore, byChannel,
    olderTail, olderTailFrom: tailFrom, tailByChannel,
    yearWaiting, yearDone, yearFrom: tailFrom,
    pick,
    statusUnverified: true,
  });
  return {
    ...built, scope,
    raw: {
      rowsRead: rows.length, rowsTotal, stuckOrders: picked.orders.length,
      tooOld: picked.tooOld, tooNew: picked.tooNew, badDay: picked.badDay,
      itemsRead: opened, itemsFailed, distinctSkus: groups.length,
      itemsMs: Date.now() - startedAt,
      byStore, byChannel, olderTail, olderTailRange: `${tailFrom}..${tailTo}`, tailByChannel,
      yearWaiting, yearDone,
    },
  };
}

async function งานจริง(req) {
  const url = new URL(req.url);
  const secret = process.env.DRIVESYNC_SECRET;

  /* ตัวตั้งเวลาของ Netlify เรียกด้วย POST พร้อม body { next_run } และ **ไม่มี secret ใน query**
     ⇒ ต้องรับทางนี้ด้วย ไม่งั้นงานตามเวลาจะได้ 401 ทุกเช้าแบบเงียบ ๆ
     ⚠️ ทางเรียกด้วยมือยังต้องมี secret เหมือนเดิม — เส้นนี้เปิดโล่งไม่ได้ */
  let scheduled = false;
  if (req.method === "POST") {
    const body = await req.json().catch(() => null);
    scheduled = !!body && typeof body === "object" && "next_run" in body;
  }
  if (!scheduled) {
    if (!secret) return json({ error: "ยังไม่ได้ตั้ง DRIVESYNC_SECRET — ปิดเส้นนี้ไว้" }, 503);
    if (url.searchParams.get("secret") !== secret) return json({ error: "unauthorized" }, 401);
  }

  const out = await runShelfReport();
  /* ตัวตั้งเวลา = ส่งจริงเสมอ (รวมวันที่ไม่มีใบค้าง — เงียบแยกไม่ออกจากระบบตาย)
     เรียกด้วยมือ = ต้องสั่ง send=1 เอง ไม่งั้นเป็นโหมดซ้อม */
  const wantSend = scheduled || url.searchParams.get("send") === "1";

  /* 🚫 ยังไม่ส่งอัตโนมัติ — ต้องสั่ง send=1 เองเท่านั้น (CEO ขออ่านถ้อยคำก่อน)
     ⚠️ ตอบ `sent` ตามความจริงจาก notify() เสมอ **ห้ามตอบ ok ลอย ๆ ตอนส่งไม่ออก**
        ไม่งั้นวันที่ Telegram ล่ม เราจะคิดว่าท่านประธานได้อ่านแล้ว */
  if (!wantSend) {
    return json({ ok: true, dryRun: true, sentNothing: true, state: out.state, counts: out.counts, raw: out.raw, text: out.text });
  }
  const sent = await notify(out.text);
  return json({ ok: true, dryRun: false, state: out.state, counts: out.counts, raw: out.raw, telegram: sent, text: out.text });
}

/* ⏰ ตี 7 ไทยทุกวัน (00:00 UTC) — CEO อนุมัติเปิดของจริง 12 ก.ย. 2569 หลังตรวจถ้อยคำ
   ⚠️ **มีผลหลัง deploy รอบถัดไปเท่านั้น** · รอบแรกที่จะเข้ากลุ่มคือเช้าพรุ่งนี้
   ⚠️ ส่งทุกวันแม้ไม่มีใบค้าง (บอกว่า "ไม่มี") — เงียบแยกไม่ออกจาก "งานตามเวลาไม่เคยรัน" */
/* ⏱️ ห่อด้วยตัวจับเวลา — จดลงสมุดเล่มเดียวกับฝั่งท่อ (`POST /api/core?joblog=1`)
   🔑 ตัวจับเวลา **ห้ามเปลี่ยนพฤติกรรมของงานจริง**: คืน Response เดิมทุกประการ
      ส่งสมุดไม่ได้ ⇒ กลืนไว้ · งานจริงโยน error ⇒ จด failed แล้วโยนต่อ */
export default async function handler(req) {
  /* 🏠 ย้ายไปรันบนเครื่อง Linode แล้ว (28 พ.ย. 2569 · ท่านประธานสั่ง "ย้ายเลย") — timer `gjob-next-shelf-report` รอบเวลาเดิม
     ⇒ ฝั่ง Netlify (รันบน Lambda) ไม่ทำงานซ้ำ: ถ้ารันสองที่ บิลถูกเก็บซ้ำ/รายงานเด้งสองรอบ
     ⚠️ `schedule` ข้างล่างยังคงไว้ = รอบเวลาจริงของงาน (จอ settings-jobs เทียบกับค่านี้) · `ran:false` = ไม่ได้ทำงาน ไม่ใช่ผลของงาน */
  if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return new Response(JSON.stringify({ ok: true, ran: false, moved: "linode" }), { status: 200, headers: { "content-type": "application/json" } });
  }
  const t = await วัดเวลางาน("shelf-report", () => งานจริง(req), {
    /* 🔑 ตัดสินจาก **เนื้อคำตอบ** ไม่ใช่จาก HTTP status — และเก็บตัวเลขในคำตอบเป็นหลักฐาน
       ว่ารอบนั้นแตะงานจริง (ใบ S1: `ok` ที่ไม่มีเลขประกอบ = คำรับรอง ไม่ใช่หลักฐาน) */
    อ่านผล: อ่านผลจาก,
  });
  return t.ผลลัพธ์;
}

export const config = { schedule: "0 0 * * *" };
