// Weird World multiplayer on Cloudflare (free plan): static assets + one SQLite-backed Durable Object per room.
// WebSockets use the Hibernation API, so idle players cost nothing; "ping" is auto-answered for free.
import { DurableObject } from 'cloudflare:workers';

const MAX_PLAYERS = 16, MAX_MSG = 1024, MAX_RATE = 15; // messages per second per socket
const clean = t => String(t || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').replace(/\s+/g, ' ').trim();
const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 10000;
const word = (v, n = 24) => typeof v === 'string' && /^[a-zA-Z0-9_-]{0,40}$/.test(v) ? v.slice(0, n) : null;

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rate = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  others(ws) { return this.ctx.getWebSockets().filter(s => s !== ws); }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch {} }
  broadcast(o, except) { const s = JSON.stringify(o); for (const w of this.ctx.getWebSockets()) if (w !== except) { try { w.send(s); } catch {} } }
  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    const full = this.ctx.getWebSockets().length >= MAX_PLAYERS;
    this.ctx.acceptWebSocket(server);
    if (full) { this.send(server, { t: 'full' }); server.close(4001, 'room full'); return new Response(null, { status: 101, webSocket: client }); }
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    server.serializeAttachment({ id, nm: '', d: null });
    const peers = this.others(server).map(w => w.deserializeAttachment()).filter(a => a && a.d).map(a => ({ id: a.id, nm: a.nm, d: a.d }));
    const count = this.ctx.getWebSockets().length;
    this.send(server, { t: 'welcome', id, count, peers });
    this.broadcast({ t: 'count', n: count }, server);
    return new Response(null, { status: 101, webSocket: client });
  }
  allowed(ws) {
    const now = Date.now(); let r = this.rate.get(ws);
    if (!r || now - r.t > 1000) { r = { t: now, n: 0 }; this.rate.set(ws, r); }
    return ++r.n <= MAX_RATE;
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MSG) return;
    if (!this.allowed(ws)) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    const a = ws.deserializeAttachment(); if (!a) return;
    if (m.t === 'hi') {
      const nm = clean(m.nm).slice(0, 16); if (nm) a.nm = nm;
      ws.serializeAttachment(a);
      if (a.d) this.broadcast({ t: 'p', id: a.id, nm: a.nm, d: a.d }, ws);
    } else if (m.t === 'p' && m.d && typeof m.d === 'object') {
      const p = m.d;
      if (![p.x, p.y, p.z, p.ry].every(num)) return;
      const d = { kind: 'pose', x: p.x, y: p.y, z: p.z, ry: p.ry, gravity: p.gravity === -1 ? -1 : 1, charId: word(p.charId) || 'dave', mount: word(p.mount), parachute: !!p.parachute, realm: word(p.realm, 40), active: !!p.active };
      a.d = d; ws.serializeAttachment(a);
      this.broadcast({ t: 'p', id: a.id, nm: a.nm, d }, ws);
    } else if (m.t === 'tp') {
      // "I just teleported next to <to>": tell everyone (for the flash effect) and the target (for the toast). 1.5 s cooldown per player.
      const to = word(m.to, 24), now = Date.now();
      if (!to || now - (a.tp || 0) < 1500) return;
      a.tp = now; ws.serializeAttachment(a);
      this.broadcast({ t: 'tp', id: a.id, nm: a.nm, to }, ws);
    } else if (m.t === 'chat') {
      const text = clean(m.text).slice(0, 200); const now = Date.now();
      if (!text || now - (a.chat || 0) < 700) return;
      a.chat = now; ws.serializeAttachment(a);
      this.broadcast({ t: 'chat', id: a.id, text }, ws);
    }
  }
  leave(ws) {
    this.rate.delete(ws);
    const a = ws.deserializeAttachment();
    const n = this.ctx.getWebSockets().filter(w => w !== ws).length;
    if (a && a.id) this.broadcast({ t: 'leave', id: a.id }, ws);
    this.broadcast({ t: 'count', n }, ws);
  }
  async webSocketClose(ws, code) { this.leave(ws); try { ws.close(1000, 'bye'); } catch {} }
  async webSocketError(ws) { this.leave(ws); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
      const room = (url.searchParams.get('room') || 'village').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'village';
      const n = Math.max(0, Math.min(7, parseInt(url.searchParams.get('n'), 10) || 0));
      return env.ROOMS.get(env.ROOMS.idFromName(room + '#' + n)).fetch(request);
    }
    if (url.pathname === '/api/multiplayer') return new Response(JSON.stringify({ offline: true, peers: [], messages: [], cursor: 0 }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    return env.ASSETS.fetch(request);
  }
};
