// Сервер сайта: проверяет вход, хранит правки и историю.
// Посетитель без входа не получает ФИО, примечания и историю изменений.
import { DurableObject } from "cloudflare:workers";

const TASK = { t: 400, n: 20, st: 20, g: 1, o: 120, p: 160, k: 1500, s: 10, e: 10, a: 10 };
const PROJ = { name: 120, w: 200, o: 160, s: 10, e: 10 };
// Запись в отчёт Word: проект d, графа c, текст t, дата s.
const ENTRY = { c: 2, t: 600, s: 10 };
const PRIVATE = ["p", "k"];
const DAY = 864e5, SESSION = DAY / 2;
// PDF лежат частями в отдельных хранилищах: на бесплатном тарифе одно хранилище вмещает 1 ГБ, весь аккаунт 5 ГБ.
const PDF_MAX = 25 * 1048576, PART = 1.5 * 1048576, SHARDS = 4, SHARD_MAX = 900 * 1048576, PER_TASK = 20;
const TASK_ID = /^(t\d-\d{1,3}|n[a-z0-9]{6,24})$/;

const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...h } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async s => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const rnd = n => { const A = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789", o = []; while (o.length < n) for (const x of crypto.getRandomValues(new Uint8Array(n))) if (x < 216 && o.length < n) o.push(A[x % 54]); return o.join(""); };
const same = async (a, b) => { const [x, y] = await Promise.all([sha("cmp:" + a), sha("cmp:" + b)]); let d = 0; for (let i = 0; i < 64; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; };
const cookie = (v, age) => `sid=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

function clean(id, v) {
  const spec = id[0] === "p" ? PROJ : id[0] === "r" ? ENTRY : TASK, o = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  for (const [k, x] of Object.entries(v)) {
    if (k === "d" && spec !== PROJ) { if (!Number.isInteger(x) || x < 0 || x > 6) return null; }
    else if (k === "del" && spec !== PROJ) { if (typeof x !== "boolean") return null; }
    else {
      if (!Object.hasOwn(spec, k) || typeof x !== "string" || x.length > spec[k]) return null;
      if ("sea".includes(k) && x && !/^\d{4}-\d\d-\d\d$/.test(x)) return null;
      if (k === "c" && !["pl", "fa", "nx"].includes(x)) return null;
      if (k === "g" && !["i", "p"].includes(x)) return null;
      if (k === "st" && !["В плане", "В работе", "Риск", "Выполнено"].includes(x)) return null;
      if ((k === "t" || k === "name") && !x.trim()) return null;
    }
    o[k] = x;
  }
  return o;
}

export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS docs(id TEXT PRIMARY KEY, data TEXT NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS users(login TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, login TEXT NOT NULL, main INTEGER NOT NULL, stamp TEXT NOT NULL, exp INTEGER NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS fails(ip TEXT NOT NULL, at INTEGER NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, task TEXT NOT NULL, name TEXT NOT NULL, size INTEGER NOT NULL, shard INTEGER NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS parts(file TEXT NOT NULL, n INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(file, n))");
  }
  // Вызываются только из главного хранилища, снаружи недоступны.
  partPut(file, n, data) { this.sql.exec("INSERT INTO parts VALUES(?,?,?)", file, n, data); }
  partGet(file, n) { return this.one("SELECT data FROM parts WHERE file=? AND n=?", file, n)?.data ?? null; }
  partDrop(file) { this.sql.exec("DELETE FROM parts WHERE file=?", file); }
  shard(k) { return this.env.STORE.get(this.env.STORE.idFromName("files-" + k)); }
  files() {
    const o = {};
    for (const { task, ...f } of this.sql.exec("SELECT id, task, name, size, by, at FROM files ORDER BY at")) (o[task] ??= []).push(f);
    return o;
  }
  note(task, was, now, by) { // запись о документе в историю задачи
    const row = this.one("SELECT data FROM docs WHERE id=?", task), d = row ? JSON.parse(row.data) : { v: {}, h: [] };
    d.h = [...d.h, { by, at: Date.now(), f: { doc: [was, now] } }].slice(-50);
    this.sql.exec("INSERT INTO docs VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data", task, JSON.stringify(d));
  }
  async upload(req, url, w) {
    const task = url.searchParams.get("task") || "", len = +req.headers.get("content-length") || 0;
    const name = (url.searchParams.get("name") || "").replace(/[\u0000-\u001f\u007f\\/:*?"<>|]/g, " ").trim().slice(-150) || "document.pdf";
    if (!TASK_ID.test(task) || !req.body || (task[0] === "n" && !this.one("SELECT 1 FROM docs WHERE id=?", task))) return json({ error: "bad" }, 400);
    if (len > PDF_MAX) return json({ error: "size" }, 413);
    if (this.one("SELECT COUNT(*) c FROM files WHERE task=?", task).c >= PER_TASK) return json({ error: "many" }, 400);
    let k = 0;
    while (k < SHARDS && this.one("SELECT COALESCE(SUM(size),0) c FROM files WHERE shard=?", k).c + PDF_MAX > SHARD_MAX) k++;
    if (k === SHARDS) return json({ error: "space" }, 507);
    const id = rnd(24), st = this.shard(k), buf = new Uint8Array(PART);
    let at = 0, n = 0, size = 0, err = "";
    try {
      for await (let c of req.body) {
        size += c.length;
        if (size > PDF_MAX) { err = "size"; break; }
        while (c.length) {
          const x = c.subarray(0, PART - at);
          buf.set(x, at); at += x.length; c = c.subarray(x.length);
          if (n === 0 && at >= 5 && new TextDecoder().decode(buf.subarray(0, 5)) !== "%PDF-") { err = "pdf"; break; }
          if (at === PART) { await st.partPut(id, n++, buf.slice()); at = 0; }
        }
        if (err) break;
      }
      if (!err && size < 5) err = "pdf";
      if (!err && at) await st.partPut(id, n++, buf.slice(0, at));
    } catch (e) { err = /full/i.test(String(e)) ? "space" : "upload"; }
    if (err) { await st.partDrop(id).catch(() => { }); return json({ error: err }, err === "size" ? 413 : err === "space" ? 507 : 400); }
    this.sql.exec("INSERT INTO files VALUES(?,?,?,?,?,?,?)", id, task, name, size, k, w.login, Date.now());
    this.note(task, "", name, w.login);
    return json({ ok: true });
  }
  download(id) {
    const f = this.one("SELECT name, size, shard FROM files WHERE id=?", id);
    if (!f) return json({ error: "path" }, 404);
    const st = this.shard(f.shard); let n = 0, left = f.size;
    const body = new ReadableStream({
      async pull(c) {
        const d = left > 0 ? await st.partGet(id, n++) : null;
        if (!d) return left > 0 ? c.error(new Error("part")) : c.close();
        left -= d.byteLength; c.enqueue(new Uint8Array(d));
      },
    });
    return new Response(body, { headers: { "content-type": "application/pdf", "content-length": String(f.size), "content-disposition": "inline; filename*=UTF-8''" + encodeURIComponent(f.name).replace(/['()*]/g, x => "%" + x.charCodeAt(0).toString(16)), "cache-control": "private, no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" } });
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }
  ready() { return !!this.env.ADMIN_LOGIN && (this.env.ADMIN_PASSWORD || "").length >= 10; }
  // Меняется вместе с паролем: после смены пароля старые входы перестают действовать.
  async stamp(login, main) {
    if (main) return this.ready() && login === this.env.ADMIN_LOGIN ? sha("main:" + login + ":" + this.env.ADMIN_PASSWORD) : "";
    return this.one("SELECT hash FROM users WHERE login=?", login)?.hash || "";
  }
  async who(req) {
    const m = /(?:^|;\s*)sid=([A-Za-z0-9]{40})(?:;|$)/.exec(req.headers.get("cookie") || "");
    if (!m) return null;
    const s = this.one("SELECT login, main, stamp FROM sessions WHERE id=? AND exp>?", await sha(m[1]), Date.now());
    if (!s) return null;
    const now = await this.stamp(s.login, !!s.main);
    return now && now === s.stamp ? { login: s.login, main: !!s.main } : null;
  }
  docs(full) {
    const o = {};
    for (const r of this.sql.exec("SELECT id, data FROM docs")) {
      const d = JSON.parse(r.data);
      if (full) o[r.id] = d;
      else { const v = { ...d.v }; if (r.id[0] !== "p") PRIVATE.forEach(k => delete v[k]); if (Object.keys(v).length) o[r.id] = { v }; }
    }
    return o;
  }
  async login(req, b) {
    if (!this.ready()) return json({ error: "setup" }, 503);
    const ip = req.headers.get("cf-connecting-ip") || "local", t = Date.now(), from = t - 15 * 6e4;
    this.sql.exec("DELETE FROM fails WHERE at<?", from);
    if (this.one("SELECT COUNT(*) c FROM fails WHERE ip=?", ip).c >= 7 || this.one("SELECT COUNT(*) c FROM fails").c >= 200) return json({ error: "wait" }, 429);
    // Попытка засчитывается до проверки, чтобы параллельные запросы не обходили предел.
    this.sql.exec("INSERT INTO fails VALUES(?,?)", ip, t);
    const login = String(b.login ?? "").trim().slice(0, 60), pass = String(b.password ?? "").slice(0, 200);
    const u = this.one("SELECT salt, hash FROM users WHERE login=?", login);
    const main = (await same(login, this.env.ADMIN_LOGIN)) & (await same(pass, this.env.ADMIN_PASSWORD));
    const ok = main || (await same(await sha((u?.salt || "-") + ":" + pass), u?.hash || "-"));
    if (!ok) return json({ error: "login" }, 401);
    this.sql.exec("DELETE FROM fails WHERE ip=?", ip);
    this.sql.exec("DELETE FROM sessions WHERE exp<?", t);
    const sid = rnd(40);
    this.sql.exec("INSERT INTO sessions VALUES(?,?,?,?,?)", await sha(sid), login, main ? 1 : 0, await this.stamp(login, !!main), t + SESSION);
    return json({ ok: true }, 200, { "set-cookie": cookie(sid, SESSION / 1e3) });
  }
  async fetch(req) {
    const url = new URL(req.url), path = url.pathname.slice(5), m = req.method;
    if (m === "GET" && path === "data") {
      const w = await this.who(req);
      return json({ app: "seti", docs: this.docs(!!w), login: w?.login || "", main: !!w?.main, files: w ? this.files() : {}, used: w ? this.one("SELECT COALESCE(SUM(size),0) c FROM files").c : 0, room: SHARDS * SHARD_MAX, users: w?.main ? this.sql.exec("SELECT login FROM users ORDER BY login").toArray().map(x => x.login) : [] });
    }
    if (m === "GET" && path === "file") return await this.who(req) ? this.download(url.searchParams.get("id") || "") : json({ error: "auth" }, 401);
    if (m !== "POST") return json({ error: "method" }, 405);
    if (path === "file") {
      if (req.headers.get("origin") !== url.origin) return json({ error: "origin" }, 403);
      const w = await this.who(req);
      return w ? this.upload(req, url, w) : json({ error: "auth" }, 401);
    }
    if (req.headers.get("origin") !== url.origin || !(req.headers.get("content-type") || "").startsWith("application/json")) return json({ error: "origin" }, 403);
    const raw = await req.text();
    if (raw.length > 5e5) return json({ error: "size" }, 413);
    let b; try { b = JSON.parse(raw); } catch { }
    if (!b || typeof b !== "object") return json({ error: "bad" }, 400);
    if (path === "login") return this.login(req, b);
    const w = await this.who(req);
    if (!w) return json({ error: "auth" }, 401);
    if (path === "logout") {
      const sid = /sid=([A-Za-z0-9]{40})/.exec(req.headers.get("cookie"))[1];
      this.sql.exec("DELETE FROM sessions WHERE id=?", await sha(sid));
      return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });
    }
    if (path === "save") {
      const id = String(b.id ?? "");
      if (!/^(t\d-\d{1,3}|[nr][a-z0-9]{6,24}|p[0-6])$/.test(id)) return json({ error: "bad" }, 400);
      const v = clean(id, b.v), was = clean(id, Object.fromEntries(Object.entries(b.was || {}).filter(([, x]) => x !== ""))) || {};
      if (!v || !Object.keys(v).length) return json({ error: "bad" }, 400);
      const row = this.one("SELECT data FROM docs WHERE id=?", id), d = row ? JSON.parse(row.data) : { v: {}, h: [] };
      if (!row && "nr".includes(id[0]) && (!v.t || (id[0] === "r" && (!v.c || !v.s)))) return json({ error: "bad" }, 400);
      if (!row && this.one("SELECT COUNT(*) c FROM docs").c >= 5000) return json({ error: "full" }, 507);
      const h = { by: w.login, at: Date.now() };
      if (!row && "nr".includes(id[0])) h.new = true;
      else h.f = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, [d.v[k] ?? was[k] ?? (k === "del" ? false : ""), x]]));
      if (id[0] === "p") h.pr = 1;
      d.v = { ...d.v, ...v }; d.h = [...d.h, h].slice(-50);
      this.sql.exec("INSERT INTO docs VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data", id, JSON.stringify(d));
      return json({ doc: d });
    }
    if (path === "file-del") {
      const f = this.one("SELECT id, task, name, shard FROM files WHERE id=?", String(b.id ?? ""));
      if (!f) return json({ error: "path" }, 404);
      await this.shard(f.shard).partDrop(f.id);
      this.sql.exec("DELETE FROM files WHERE id=?", f.id);
      this.note(f.task, f.name, "удалён", w.login);
      return json({ ok: true });
    }
    if (!w.main) return json({ error: "main" }, 403);
    if (path === "notes") { // загрузка примечаний из файла; уже заполненные не меняются
      let n = 0;
      for (const [id, x] of Object.entries(b.notes || {})) {
        const v = /^t\d-\d{1,3}$/.test(id) && clean(id, { k: x });
        if (!v) return json({ error: "bad" }, 400);
        const row = this.one("SELECT data FROM docs WHERE id=?", id), d = row ? JSON.parse(row.data) : { v: {}, h: [] };
        if ("k" in d.v) continue;
        d.v.k = v.k; n++;
        this.sql.exec("INSERT INTO docs VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data", id, JSON.stringify(d));
      }
      return json({ n });
    }
    if (path === "user-add") {
      const login = String(b.login ?? "").trim();
      if (!/^[\p{L}\d._@ -]{3,40}$/u.test(login) || login === this.env.ADMIN_LOGIN) return json({ error: "name" }, 400);
      const password = rnd(16), salt = rnd(16);
      this.sql.exec("INSERT INTO users VALUES(?,?,?) ON CONFLICT(login) DO UPDATE SET salt=excluded.salt, hash=excluded.hash", login, salt, await sha(salt + ":" + password));
      return json({ login, password });
    }
    if (path === "user-del") {
      const login = String(b.login ?? "");
      this.sql.exec("DELETE FROM users WHERE login=?", login);
      this.sql.exec("DELETE FROM sessions WHERE login=? AND main=0", login);
      return json({ ok: true });
    }
    return json({ error: "path" }, 404);
  }
}

export default {
  fetch(req, env) {
    if (new URL(req.url).pathname.startsWith("/api/")) return env.STORE.get(env.STORE.idFromName("main")).fetch(req);
    return env.ASSETS.fetch(req);
  },
};
