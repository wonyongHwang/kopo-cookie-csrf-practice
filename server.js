// Local classroom demo only. No real money or personal data.
const http = require('node:http');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const BANK = 'http://127.0.0.1:3000';
const sessions = new Map();
function reply(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}
function page(res, file) {
  reply(res, 200, fs.readFileSync(path.join(__dirname, file)), 'text/html; charset=utf-8');
}
function getSession(req) {
  const cookie = req.headers.cookie || '';
  const match = /(?:^|;\s*)sid=([a-f0-9]{32})(?:;|$)/.exec(cookie);
  return match ? sessions.get(match[1]) : undefined;
}
http.createServer((req, res) => {
  const url = new URL(req.url, BANK);
  const route = url.pathname;
  if (route === '/' && req.method === 'GET') return page(res, 'bank.html');
  if (route === '/login' && req.method === 'POST') {
    if (req.headers.origin !== BANK) return reply(res, 403, 'Origin rejected');
    const sid = randomBytes(16).toString('hex');
    sessions.set(sid, { count: 0 });
    const sameSite = url.searchParams.get('site') === 'Strict' ? 'Strict' : 'Lax';
    const httpOnly = url.searchParams.get('httpOnly') !== 'false';
    res.setHeader('Set-Cookie', `sid=${sid}; Path=/; Max-Age=600; SameSite=${sameSite}${httpOnly ? '; HttpOnly' : ''}`);
    return reply(res, 200, 'Demo login OK');
  }
  if (route === '/logout' && req.method === 'POST') {
    if (req.headers.origin !== BANK) return reply(res, 403, 'Origin rejected');
    const session = getSession(req);
    for (const [id, value] of sessions) if (value === session) sessions.delete(id);
    res.setHeader('Set-Cookie', 'sid=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax');
    return reply(res, 200, 'Logged out');
  }
  const session = getSession(req);
  if (!session) return reply(res, 401, 'No valid session');
  if (route === '/api/count' && req.method === 'GET') {
    return reply(res, 200, JSON.stringify(session), 'application/json');
  }
  // Deliberately vulnerable: changes state using GET. Local demo only.
  if (route === '/legacy/add' && req.method === 'GET') {
    session.count++;
    return reply(res, 200, `Count = ${session.count} (legacy GET)`);
  }
  // Safer version: POST + exact Origin verification.
  if (route === '/api/add' && req.method === 'POST') {
    if (req.headers.origin !== BANK) return reply(res, 403, 'Origin rejected');
    session.count++;
    return reply(res, 200, JSON.stringify(session), 'application/json');
  }
  reply(res, 404, 'Not found');
}).listen(3000, '127.0.0.1', () => console.log('Bank: ' + BANK));
http.createServer((req, res) => page(res, 'other.html'))
  .listen(4000, '127.0.0.1', () => console.log('Other: http://localhost:4000'));
