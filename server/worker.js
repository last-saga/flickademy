// Flickademy online: the server runs the physics, so nobody can cheat and both players always see the same shot.
import { H, W, R, GW, VMAX, HARD, HERR, DT, GOALS, SHOTS, NEED, KM, kickCoins, isFree, makeShot, step, handOK } from './core.js';

const TURN_MS = 30000, AWAY_MS = 30000, KEEPER = 430, num = x => typeof x === 'number' && isFinite(x);
const json = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
const nick = s => /^\d{1,2}\.\d{1,2}\.\d{1,2}$/.test(s || '') ? s : '0.0.1';        // players pick from word lists, never free text
const own = s => (s || '').replace(/[^\p{L}\p{M}\p{N} ]/gu, '').trim().slice(0, 12);        // typed names are shown only among friends, in games joined by code
const okId = s => /^[a-z0-9]{12,40}$/.test(s || '');
const send = (ws, o) => { try { ws && ws.send(JSON.stringify(o)); } catch {} };

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api/ping') return json({ ok: 'flickademy', v: 1 });
    if (u.pathname === '/ws') {
      if (req.headers.get('upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      const k = u.searchParams.get('k'), code = u.searchParams.get('c') || '';
      if (!okId(u.searchParams.get('id'))) return new Response('bad id', { status: 400 });
      if (k === 'quick') return env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(req);
      if (k === 'room' && /^[A-Za-z0-9-]{4,60}$/.test(code)) return env.ROOM.get(env.ROOM.idFromName(code)).fetch(req);
      if (k === 'cup' && /^([A-Z]{4}|public-\d{1,9})$/.test(code)) return env.CUP.get(env.CUP.idFromName(code)).fetch(req);
      if (k === 'cup' && code === 'public') return env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(req);
      return new Response('bad request', { status: 400 });
    }
    if (u.hostname === 'api.flickademy.com') return Response.redirect('https://flickademy.com/', 302);
    return env.ASSETS.fetch(req);
  }
};

function open(onMsg, onClose) {
  const [client, ws] = Object.values(new WebSocketPair());
  ws.accept();
  let n = 0, t = Date.now();
  ws.addEventListener('message', e => {
    if (Date.now() - t > 1000) { t = Date.now(); n = 0; }
    if (++n > 60 || typeof e.data !== 'string' || e.data.length > 600) return;
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m && typeof m === 'object') onMsg(m, ws);
  });
  const end = () => onClose(ws);
  ws.addEventListener('close', end); ws.addEventListener('error', end);
  return { ws, res: new Response(null, { status: 101, webSocket: client }) };
}

/* pairs up players who are looking for a match, and points them at the open public cup */
export class Lobby {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.q = []; }
  async fetch(req) {
    const u = new URL(req.url), id = u.searchParams.get('id');
    if (u.pathname === '/cup-closed') { const n = +u.searchParams.get('n'); if (n >= (await this.cup())) await this.ctx.storage.put('cup', n + 1); return json({}); }
    if (u.searchParams.get('k') === 'cup') { const n = await this.cup(), { ws, res } = open(() => {}, () => {}); send(ws, { t: 'goto', c: 'public-' + n }); return res; }
    const { ws, res } = open(() => {}, w => { this.q = this.q.filter(p => p.ws !== w); });
    this.q = this.q.filter(p => p.id !== id || (send(p.ws, { t: 'gone' }), false));
    const other = this.q.shift();
    if (other) { const c = 'Q-' + crypto.randomUUID(); send(other.ws, { t: 'match', c }); send(ws, { t: 'match', c }); }
    else { this.q.push({ id, ws }); send(ws, { t: 'wait' }); }
    return res;
  }
  async cup() { return (await this.ctx.storage.get('cup')) || 1; }
}

/* one match between two players */
export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.ps = []; this.G = null; this.S = null; this.meta = null; ctx.blockConcurrencyWhile(async () => { this.meta = await ctx.storage.get('meta') || null; }); }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === '/init') { this.meta = await req.json(); await this.ctx.storage.put('meta', this.meta); await this.ctx.storage.setAlarm(Date.now() + 45000); return json({}); }
    const id = u.searchParams.get('id'), nm = nick(u.searchParams.get('nm')), code = u.searchParams.get('c'), make = u.searchParams.get('make') === '1';
    const { ws, res } = open((m, w) => this.msg(m, w), w => this.drop(w));
    let p = this.ps.find(p => p.id === id);
    const no = r => { send(ws, { t: 'no', r }); try { ws.close(1000, r); } catch {} return res; };
    if (!p) {
      if (this.meta?.done) return no('over');
      if (this.meta?.ids && !this.meta.ids.includes(id)) return no('full');
      if (/^[A-Z]{4}$/.test(code)) { if (make && this.ps.length) return no('taken'); if (!make && !this.ps.length) return no('nocode'); }
      if (this.ps.length >= 2) return no('full');
      p = { id, nm, un: own(u.searchParams.get('un')), av: Math.min(11, Math.max(0, parseInt(u.searchParams.get('av')) || 0)) }; this.ps.push(p);
    } else if (p.ws) { const old = p.ws; p.ws = null; send(old, { t: 'gone' }); try { old.close(1000, 'moved'); } catch {} }
    this.friends = /^[A-Z]{4}$/.test(code) || /^[A-Z]{4}$/.test(this.meta?.cup || '');
    p.ws = ws; clearTimeout(p.away);
    if (this.ps.length < 2) send(ws, { t: 'wait', c: code });
    else if (!this.G) this.start(0);
    else { this.all({ t: 'back' }); this.state(); }
    return res;
  }
  start(first) {
    if (this.meta?.ids) this.ctx.storage.deleteAlarm();
    this.first = first; this.again = new Set(); this.kt = this.k = 0;
    this.G = { score: [0, 0], turn: first, shots: 0, passes: 0, hu: 0, kick: true, c: kickCoins(first), over: false, st: [0, 1].map(() => ({ shots: 0, passes: 0, saves: 0, banks: 0 })) };
    this.clock(); this.state();
  }
  all(o) { for (const p of this.ps) send(p.ws, o); }
  state() { this.ps.forEach((p, i) => send(p.ws, { t: 'state', you: i, nm: this.ps.map(p => p.nm), av: this.ps.map(p => p.av), un: this.friends ? this.ps.map(p => p.un) : null, g: this.G, ms: Math.max(0, this.until - Date.now()), cup: !!this.meta?.cup })); }
  clock() {
    clearTimeout(this.tt); this.until = Date.now() + TURN_MS; if (this.G.over) return;
    this.tt = setTimeout(() => { if (this.S || this.G.over) return; this.give(false); this.all({ t: 'end', r: 'late', g: this.G, ms: TURN_MS }); }, TURN_MS + 1500);
  }
  msg(m, ws) {
    const i = this.ps.findIndex(p => p.ws === ws), G = this.G; if (i < 0) return; const foe = this.ps[1 - i];
    if (m.t === 'bye') { this.leave(i); return; }
    if (!G) return;
    if (m.t === 'e' && [0, 1, 2, 3].includes(m.e)) { if (Date.now() - (this.ps[i].et || 0) > 700) { this.ps[i].et = Date.now(); send(foe?.ws, { t: 'e', e: m.e }); } }
    else if (m.t === 'q' && Number.isInteger(m.q) && m.q > 0 && m.q <= 12) { if (Date.now() - (this.ps[i].qt || 0) > 1500) { this.ps[i].qt = Date.now(); send(foe?.ws, { t: 'q', q: m.q }); } }        // ready-made lines by number, never typed text
    else if (m.t === 'k' && num(m.x) && i !== G.turn) { this.kt = Math.max(-KM, Math.min(KM, m.x)); if (!this.S) { this.k = this.kt; } send(foe?.ws, { t: 'k', x: this.kt }); }
    else if (m.t === 'aim' && i === G.turn && !this.S) { const w = this.hand(m.w); send(foe?.ws, { t: 'aim', i: [0, 1, 2].includes(m.i) ? m.i : -1, an: num(m.an) ? m.an : 0, v: num(m.v) ? Math.min(VMAX * HARD, Math.max(0, m.v)) : 0, w }); }
    else if (m.t === 'shot' && i === G.turn && !this.S && !G.over && [0, 1, 2].includes(m.i) && num(m.an) && num(m.v) && m.v > 150) this.shot(m);
    else if (m.t === 're' && i === G.turn && G.re && !this.S && !G.over) { G.re = false; if (m.y) { G.c = kickCoins(G.turn); G.kick = true; } this.clock(); this.all({ t: 'pick', y: m.y ? 1 : 0, g: G, ms: TURN_MS }); }
    else if (m.t === 'again' && G.over && !this.meta?.cup) { this.again.add(this.ps[i].id); send(foe?.ws, { t: 'again' }); if (this.again.size > 1) this.start(1 - this.first); }
  }
  hand(w) { return w && num(w.x) && num(w.y) && num(w.a) ? { x: Math.max(20, Math.min(W - 20, w.x)), y: Math.max(170, Math.min(H - 170, w.y)), a: w.a } : null; }
  shot(m) {
    const G = this.G, w = this.hand(m.w); if (w && !handOK(w, G.c)) return;
    // the power flick: one per attack, faster, and the server decides how far it slips
    const h = !!m.h && !G.hu && !G.kick, rnd = () => (Math.random() + Math.random() + Math.random()) * 2 / 3 - 1; let v = Math.min(h ? VMAX * HARD : VMAX, m.v), an = m.an;
    if (h) { an += rnd() * HERR * v / (VMAX * HARD); v *= 1 + rnd() * .06; G.hu = 1; }
    clearTimeout(this.tt); if (G.re) { G.re = false; this.all({ t: 'pick', y: 0, g: G, ms: 0 }); } G.shots++; G.st[G.turn].shots++;
    const S = this.S = makeShot(G.c, m.i, Math.cos(an) * v, Math.sin(an) * v, G.turn, G.kick, G.passes >= NEED, w); S.k = this.k;
    let ev = []; const f = x => Math.round(x * 10) / 10;
    S.ev = (k, v, o, n) => { if (k === 'wall' && !S.bk) { S.bk = 1; G.st[G.turn].banks++; } if (k === 'save' && v > 120 && G.passes >= NEED && !S.sv) { S.sv = 1; G.st[1 - G.turn].saves++; } if (ev.length < 12) ev.push(o ? [k, 0, n, f(o.x), f(o.y), f(o.vx), f(o.vy)] : [k, Math.round(v)]); };
    this.all({ t: 'go', i: m.i, w, v, h });
    const frame = () => { this.all({ t: 'f', p: S.c.flatMap(o => [f(o.x), f(o.y)]), o: S.c.map(o => o.off), k: f(S.k), e: ev }); ev = []; };
    let moving = true;
    this.loop = setInterval(() => {
      const near = this.near(S), n = near ? 3 : 8;
      S.k += Math.max(-KEEPER * n * DT, Math.min(KEEPER * n * DT, this.kt - S.k)); this.k = S.k;
      for (let j = 0; j < n && moving; j++) moving = step(S);
      frame(); if (!moving) { clearInterval(this.loop); this.finish(S); }
    }, 1000 / 30);
  }
  near(S) { const o = S.c[S.i], y = S.p ? H - o.y : o.y, v = S.p ? o.vy : -o.vy; if (o.off || !S.open || S.hit || !S.pass || v < 120 || y > 330) return false; return Math.abs(o.x + o.vx * y / v - W / 2) < GW + 10; }
  give(kick) { const G = this.G; G.turn = 1 - G.turn; G.shots = G.passes = G.hu = 0; G.kick = kick; G.re = !kick; this.kt = this.k = 0; if (kick) G.c = kickCoins(G.turn); this.clock(); }
  finish(S) {
    const G = this.G; this.S = null; let r = '', c = null;
    if (S.goal) { r = 'goal'; if (++G.score[G.turn] >= GOALS) G.over = true; else this.give(true); }
    else if (S.fell) { r = S.nog || 'off'; this.give(true); }
    else {
      c = G.c = S.c.map(o => ({ x: o.x, y: o.y }));
      if (!S.free && (S.foul || !S.pass)) { r = S.foul ? 'hit' : 'miss'; this.give(false); }
      else { if (!G.kick && S.pass && !S.hit) { G.st[G.turn].passes++; if (++G.passes === NEED) r = 'open'; } G.kick = false; if (G.shots >= SHOTS) { r = 'lim'; this.give(false); } else { if (isFree(G.c, false)) r = 'free'; this.clock(); } }
    }
    this.all({ t: 'end', r, c, g: G, ms: TURN_MS });
    if (G.over) { clearTimeout(this.tt); this.report(this.ps[G.score[0] > G.score[1] ? 0 : 1].id); }
  }
  leave(i) {
    const p = this.ps[i], foe = this.ps[1 - i]; clearTimeout(p.away); const ws = p.ws; p.ws = null; try { ws?.close(1000, 'bye'); } catch {}
    if (this.G && !this.G.over) { clearInterval(this.loop); clearTimeout(this.tt); this.S = null; this.G.over = true; this.G.score[1 - i] = GOALS; this.all({ t: 'end', r: 'left', g: this.G, ms: 0 }); if (foe) this.report(foe.id); }
    else if (this.G) this.all({ t: 'left' });
    else this.ps.splice(i, 1);
    if (this.ps.every(p => !p.ws)) { this.ps = []; this.G = null; }
  }
  drop(ws) {
    const i = this.ps.findIndex(p => p.ws === ws); if (i < 0) return; const p = this.ps[i]; p.ws = null;
    if (!this.G || this.G.over) { this.leave(i); return; }
    this.all({ t: 'away' }); p.away = setTimeout(() => { const j = this.ps.indexOf(p); if (j >= 0 && !p.ws) this.leave(j); }, AWAY_MS);
  }
  async report(id) { if (!this.meta?.cup || this.meta.done) return; this.meta.done = true; await this.ctx.storage.put('meta', this.meta); await this.ctx.storage.setAlarm(Date.now() + 3600e3); /* an hour later the room forgets who played */ await this.env.CUP.get(this.env.CUP.idFromName(this.meta.cup)).fetch('https://x/result', { method: 'POST', body: JSON.stringify({ m: this.meta.m, id }) }); }
  async alarm() { if (this.meta?.done) { await this.ctx.storage.deleteAll(); return; } if (this.G || !this.meta?.ids) return; const here = this.ps.find(p => p.ws); const id = here ? here.id : this.meta.ids[0]; if (here) send(here.ws, { t: 'walk' }); await this.report(id); }
}

/* a knockout cup for 2 to 8 players */
export class Cup {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.ps = []; this.r = []; this.st = 'wait'; this.code = ''; }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === '/result') { const { m, id } = await req.json(); await this.result(m, this.ps.findIndex(p => p.id === id)); return json({}); }
    const id = u.searchParams.get('id'), nm = nick(u.searchParams.get('nm')), make = u.searchParams.get('make') === '1'; this.code = u.searchParams.get('c'); this.pub = this.code.startsWith('public');
    const { ws, res } = open((m, w) => this.msg(m, w), w => this.drop(w));
    const no = r => { send(ws, { t: 'no', r }); try { ws.close(1000, r); } catch {} return res; };
    let p = this.ps.find(p => p.id === id);
    if (!p) {
      if (!this.pub) { if (make && this.ps.length) return no('taken'); if (!make && !this.ps.length) return no('nocode'); }
      if (this.st !== 'wait' || this.ps.length >= (this.pub ? 4 : 8)) return no('full');
      p = { id, nm, un: own(u.searchParams.get('un')), av: Math.min(11, Math.max(0, parseInt(u.searchParams.get('av')) || 0)) }; this.ps.push(p);
    } else if (p.ws) { const old = p.ws; p.ws = null; send(old, { t: 'gone' }); try { old.close(1000, 'moved'); } catch {} }
    p.ws = ws; this.count(); this.push();
    if (this.st === 'wait' && this.pub && this.ps.length === 4) await this.begin();
    else if (this.st === 'play') this.call(this.ps.indexOf(p));
    return res;
  }
  count() { if (!this.pub || this.st !== 'wait') return; if (this.ps.length < 2) { clearTimeout(this.ct); this.at = 0; } else if (!this.at) { this.at = Date.now() + 30000; this.ct = setTimeout(() => this.begin(), 30000); } }
  push() { this.ps.forEach((p, i) => send(p.ws, { t: 'cup', c: this.pub ? '' : this.code, st: this.st, you: i, host: !this.pub && i === 0, ps: this.ps.map(p => ({ nm: p.nm, av: p.av, un: this.pub ? '' : p.un, on: !!p.ws })), r: this.r.map(x => x.map(({ a, b, w }) => ({ a, b, w }))), ms: this.at ? Math.max(0, this.at - Date.now()) : 0, max: this.pub ? 4 : 8 })); }
  async msg(m, ws) { const i = this.ps.findIndex(p => p.ws === ws); if (m.t === 'start' && i === 0 && !this.pub && this.st === 'wait' && this.ps.length > 1) await this.begin(); if (m.t === 'bye') this.drop(ws); }
  drop(ws) { const i = this.ps.findIndex(p => p.ws === ws); if (i < 0) return; this.ps[i].ws = null; if (this.st === 'wait') { this.ps.splice(i, 1); this.count(); } this.push(); if (this.ps.every(p => !p.ws)) { if (this.st !== 'play') { this.ps = []; this.r = []; this.st = 'wait'; } } }
  async begin() {
    if (this.st !== 'wait' || this.ps.length < 2) return; clearTimeout(this.ct); this.at = 0; this.st = 'play'; this.run = crypto.randomUUID().slice(0, 8);
    if (this.pub) await this.env.LOBBY.get(this.env.LOBBY.idFromName('main')).fetch('https://x/cup-closed?n=' + this.code.split('-')[1]);
    let n = 2; while (n < this.ps.length) n *= 2;
    const o = this.ps.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    const a = Array(n).fill(-1); o.forEach((p, i) => { a[i < n / 2 ? i * 2 : (i - n / 2) * 2 + 1] = p; });          // byes never meet each other
    await this.round(a);
  }
  async round(a) {
    const R = []; this.r.push(R); const k = this.r.length - 1;
    for (let i = 0; i < a.length; i += 2) { const m = { a: a[i], b: a[i + 1], w: -1, c: `C-${this.run}-${k}-${i / 2}` }; if (m.a < 0) m.w = m.b; else if (m.b < 0) m.w = m.a; R.push(m); }
    for (let i = 0; i < R.length; i++) if (R[i].w < 0) await this.env.ROOM.get(this.env.ROOM.idFromName(R[i].c)).fetch('https://x/init', { method: 'POST', body: JSON.stringify({ cup: this.code, m: [this.run, k, i], ids: [this.ps[R[i].a].id, this.ps[R[i].b].id] }) });
    this.push(); this.ps.forEach((_, i) => this.call(i)); await this.next();
  }
  call(i) { const m = this.r.at(-1)?.find(m => m.w < 0 && (m.a === i || m.b === i)); if (m) send(this.ps[i].ws, { t: 'match', c: m.c }); }
  async result([run, k, i], w) { const m = this.r[k]?.[i]; if (run !== this.run || !m || m.w >= 0 || (w !== m.a && w !== m.b)) return; m.w = w; this.push(); await this.next(); }
  async next() { const R = this.r.at(-1); if (R.some(m => m.w < 0)) return; if (R.length === 1) { this.st = 'done'; this.push(); return; } const n = this.r.length; setTimeout(() => { if (this.r.length === n) this.round(R.map(m => m.w)); }, 3500); }
}
