// ชั้นแทน @netlify/blobs ที่อ่าน/เขียน Postgres (ตาราง blobs) — ให้โค้ดฟังก์ชันเดิมรันบน Linode ได้โดยไม่แก้สักบรรทัด
// ครอบเฉพาะส่วนของ API ที่โค้ดร้านใช้จริง (สำรวจจาก netlify/functions + netlify/lib):
//   getStore(ชื่อ | {name}) · get(type json|text|arrayBuffer|blob|stream) · getWithMetadata · getMetadata
//   set(…, {metadata, onlyIfNew}) · setJSON · delete · list({prefix, paginate}) · listStores
// ⚠️ onlyIfNew ต้องเป็นอะตอมมิกจริง (ระบบรีวิว/แจ้งเตือนออเดอร์พึ่งมันกันซ้ำ) ⇒ ใช้ INSERT … ON CONFLICT DO NOTHING
//    แล้วดูว่าแทรกได้จริงไหม — ห้ามทำเป็น "อ่านก่อนแล้วค่อยเขียน" เด็ดขาด คนยิงพร้อมกันจะแทรกซ้อนกันได้
// ⚠️ consistency: ถูกเมินโดยตั้งใจ — ฐานเดียว อ่านเห็นของที่เพิ่งเขียนเสมอ (strong ทุกกรณี)
import pg from "pg";
import { randomUUID } from "node:crypto";

let pool;
const db = () => (pool ??= new pg.Pool({ connectionString: process.env.PG_URL, max: 10 }));

const toBuffer = async (v) => {
  if (v == null) return Buffer.alloc(0);
  if (typeof v === "string") return Buffer.from(v, "utf8");
  if (Buffer.isBuffer(v)) return v;
  if (v instanceof ArrayBuffer) return Buffer.from(v);
  if (ArrayBuffer.isView(v)) return Buffer.from(v.buffer, v.byteOffset, v.byteLength);
  if (typeof Blob !== "undefined" && v instanceof Blob) return Buffer.from(await v.arrayBuffer());
  return Buffer.from(String(v), "utf8");
};

const decode = (buf, type) => {
  switch (type) {
    case "json": return JSON.parse(buf.toString("utf8"));
    case "arrayBuffer": return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    case "blob": return new Blob([buf]);
    case "stream": return new Blob([buf]).stream();
    case "text":
    default: return buf.toString("utf8");
  }
};

class Store {
  constructor(name) { this.name = name; }

  async get(key, opts = {}) {
    const { rows } = await db().query("SELECT data FROM blobs WHERE store=$1 AND key=$2", [this.name, key]);
    return rows.length ? decode(rows[0].data, opts.type) : null;
  }

  async getWithMetadata(key, opts = {}) {
    const { rows } = await db().query("SELECT data, etag, metadata FROM blobs WHERE store=$1 AND key=$2", [this.name, key]);
    if (!rows.length) return null;
    return { data: decode(rows[0].data, opts.type), etag: rows[0].etag, metadata: rows[0].metadata || {} };
  }

  async getMetadata(key) {
    const { rows } = await db().query("SELECT etag, metadata FROM blobs WHERE store=$1 AND key=$2", [this.name, key]);
    return rows.length ? { etag: rows[0].etag, metadata: rows[0].metadata || {} } : null;
  }

  async set(key, value, opts = {}) {
    const buf = await toBuffer(value);
    const etag = randomUUID();
    const meta = JSON.stringify(opts.metadata || {});
    if (opts.onlyIfNew) {
      const r = await db().query(
        "INSERT INTO blobs (store,key,data,etag,metadata) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (store,key) DO NOTHING",
        [this.name, key, buf, etag, meta]);
      return r.rowCount > 0 ? { modified: true, etag } : { modified: false };
    }
    if (opts.onlyIfMatch) {
      const r = await db().query(
        "UPDATE blobs SET data=$3, etag=$4, metadata=$5 WHERE store=$1 AND key=$2 AND etag=$6",
        [this.name, key, buf, etag, meta, opts.onlyIfMatch]);
      return r.rowCount > 0 ? { modified: true, etag } : { modified: false };
    }
    await db().query(
      `INSERT INTO blobs (store,key,data,etag,metadata) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (store,key) DO UPDATE SET data=EXCLUDED.data, etag=EXCLUDED.etag, metadata=EXCLUDED.metadata`,
      [this.name, key, buf, etag, meta]);
    return { modified: true, etag };
  }

  async setJSON(key, value, opts = {}) { return this.set(key, JSON.stringify(value), opts); }

  async delete(key) { await db().query("DELETE FROM blobs WHERE store=$1 AND key=$2", [this.name, key]); }

  list(opts = {}) {
    const prefix = opts.prefix || "";
    const like = prefix.replace(/[\\%_]/g, "\\$&") + "%";
    const page = async (after) => {
      const { rows } = await db().query(
        "SELECT key, etag FROM blobs WHERE store=$1 AND key LIKE $2 AND ($3::text IS NULL OR key > $3) ORDER BY key LIMIT 1000",
        [this.name, like, after]);
      return rows.map((r) => ({ key: r.key, etag: r.etag }));
    };
    if (opts.paginate) {
      return (async function* () {
        let after = null;
        for (;;) {
          const blobs = await page(after);
          if (!blobs.length) return;
          yield { blobs, directories: [] };
          after = blobs[blobs.length - 1].key;
          if (blobs.length < 1000) return;
        }
      })();
    }
    return (async () => {
      const all = [];
      let after = null;
      for (;;) {
        const blobs = await page(after);
        all.push(...blobs);
        if (blobs.length < 1000) break;
        after = blobs[blobs.length - 1].key;
      }
      return { blobs: all, directories: [] };
    })();
  }
}

export function getStore(arg) {
  const name = typeof arg === "string" ? arg : arg?.name;
  if (!name) throw new Error("getStore: ต้องระบุชื่อ store");
  return new Store(name);
}

export async function listStores() {
  const { rows } = await db().query("SELECT DISTINCT store FROM blobs ORDER BY store");
  return { stores: rows.map((r) => r.store), directories: [] };
}
