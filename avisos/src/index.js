import { newKeys, vapid, encrypt, unb64 } from './push.js';

const ORIGEN = 'https://joswe3333.github.io', APP = ORIGEN + '/publico/inventario/';
const FS = 'https://firestore.googleapis.com/v1/projects/finanzas-50168/databases/(default)/documents/empresas/milsabores/';
const PUSH = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;
const DIA = 864e5, MAX = 40;
const CORS = { 'Access-Control-Allow-Origin': ORIGEN, 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
const out = (o, status = 200) => Response.json(o, { status, headers: CORS });

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    try { return await env.AVISOS.get(env.AVISOS.idFromName('kaizen')).fetch(req); }
    catch (e) { console.error(e); return out({ error: 'interno' }, 500); }
  }
};

// Firestore valida la sesión y aplica las mismas reglas de la app.
const read = (path, auth) => fetch(FS + path, { headers: { authorization: auth } });
const esBodega = async auth => { const r = await read('config/equipo', auth); if (r.status >= 500 || r.status === 429) throw new Error('firestore ' + r.status); return r.ok || r.status === 404; };
const correo = auth => { try { return JSON.parse(new TextDecoder().decode(unb64(auth.split('.')[1]))).email || ''; } catch { return ''; } };
const okSub = s => { try { const u = new URL(s.endpoint); return u.protocol === 'https:' && !u.port && PUSH.test(u.hostname) && s.endpoint.length < 1000 && unb64(s.keys.p256dh).length === 65 && unb64(s.keys.auth).length === 16; } catch { return false; } };

export class Avisos {
  constructor(ctx) { this.st = ctx.storage; }
  async keys() { let k = await this.st.get('vapid'); if (!k) { const n = await newKeys(); k = await this.st.get('vapid'); if (!k) { k = n; await this.st.put('vapid', k); } } return k; }
  async fetch(req) {
    const p = new URL(req.url).pathname;
    if (req.method === 'GET') return p === '/clave' ? out({ clave: (await this.keys()).pub }) : out({ servicio: 'Avisos de Kaizen', estado: 'funcionando' });
    if (req.method !== 'POST') return out({ error: 'método' }, 405);
    const auth = req.headers.get('authorization') || '';
    if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(auth)) return out({ error: 'sesión' }, 401);
    const txt = await req.text(); if (txt.length > 4000) return out({ error: 'tamaño' }, 413);
    let b; try { b = JSON.parse(txt); } catch { return out({ error: 'datos' }, 400); }

    if (p === '/pedido') {
      const id = String(b?.id || ''); if (!/^[a-z0-9]{6,40}$/.test(id)) return out({ error: 'datos' }, 400);
      const r = await read('orders/' + id, auth);
      if (!r.ok) return out({ error: 'pedido' }, r.status === 404 ? 404 : r.status === 401 || r.status === 403 ? 403 : 502);
      const f = (await r.json()).fields || {}, ts = +(f.ts?.integerValue ?? f.ts?.doubleValue ?? 0);
      if (f.status?.stringValue !== 'pendiente' || Date.now() - ts > DIA) return out({ enviados: 0 });
      if (await this.st.get('p:' + id)) return out({ enviados: 0, repetido: true });
      await this.st.put('p:' + id, Date.now());
      const n = f.items?.arrayValue?.values?.length || 0, em = f.em?.booleanValue === true, local = f.local?.stringValue || 'Un local';
      const enviados = await this.send(await this.subs(), { title: em ? '🚨 Emergencia: ' + local : 'Pedido de ' + local, body: `${local} hizo un pedido${em ? ' de emergencia' : ''}, ${n} producto${n === 1 ? '' : 's'}.`, tag: 'pedido-' + id, url: APP + '?t=ped' });
      await this.clean();
      return out({ enviados });
    }

    if (!await esBodega(auth)) return out({ error: 'permiso' }, 403);
    if (p === '/activar') {
      if (!okSub(b?.sub)) return out({ error: 'datos' }, 400);
      const { endpoint, keys: { p256dh, auth: a } } = b.sub, sub = { endpoint, keys: { p256dh, auth: a } }, k = await this.key(endpoint);
      if (!await this.st.get(k) && (await this.subs()).length >= MAX) return out({ error: 'límite' }, 409);
      await this.st.put(k, { sub, email: correo(auth), ts: Date.now() });
      if (b.prueba) return out({ enviados: await this.send([[k, { sub }]], { title: 'Avisos activados', body: 'Este teléfono recibirá los pedidos de los locales.', tag: 'prueba', url: APP + '?t=ped' }) });
      return out({ ok: true });
    }
    if (p === '/desactivar') { if (typeof b?.endpoint === 'string') await this.st.delete(await this.key(b.endpoint)); return out({ ok: true }); }
    if (p === '/quitar') { const m = String(b?.email || '').toLowerCase(); for (const [k, v] of await this.subs()) if (m && v.email.toLowerCase() === m) await this.st.delete(k); return out({ ok: true }); }
    return out({ error: 'ruta' }, 404);
  }
  async key(e) { return 's:' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(e)))].map(x => x.toString(16).padStart(2, '0')).join(''); }
  async subs() { return [...await this.st.list({ prefix: 's:' })]; }
  // Borra registros viejos: pedidos ya avisados y teléfonos que no abren Kaizen hace 60 días.
  async clean() { const t = Date.now(); for (const [k, v] of await this.st.list({ prefix: 'p:' })) if (t - v > 3 * DIA) await this.st.delete(k); for (const [k, v] of await this.subs()) if (t - v.ts > 60 * DIA) await this.st.delete(k); }
  async send(list, msg) {
    const keys = await this.keys(), sig = {}, text = JSON.stringify(msg);
    const r = await Promise.all(list.map(async ([k, { sub }]) => {
      try {
        const o = new URL(sub.endpoint).origin, a = await (sig[o] ||= vapid(keys, o, APP));
        const x = await fetch(sub.endpoint, { method: 'POST', headers: { authorization: a, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '14400', urgency: 'high' }, body: await encrypt(sub, text) });
        if (x.status === 404 || x.status === 410) await this.st.delete(k); else if (!x.ok) console.error('push', o, x.status, await x.text());
        return x.ok;
      } catch (e) { console.error('push', e); return false; }
    }));
    return r.filter(Boolean).length;
  }
}
