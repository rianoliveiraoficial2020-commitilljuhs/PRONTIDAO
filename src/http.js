'use strict';

const fs = require('node:fs');
const path = require('node:path');

const MAX_BODY = 1024 * 1024; // 1 MB

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    try {
      out[k] = decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      out[k] = part.slice(i + 1).trim();
    }
  }
  return out;
}

function readBody(req, max = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > max) {
        reject(Object.assign(new Error('Corpo muito grande'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function parseBody(req, max) {
  if (req.method !== 'POST') return { raw: '', data: {} };
  const raw = await readBody(req, max);
  const type = (req.headers['content-type'] || '').split(';')[0].trim();
  let data = {};
  if (type === 'application/json') {
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      data = {};
    }
  } else if (type === 'application/x-www-form-urlencoded') {
    data = Object.fromEntries(new URLSearchParams(raw));
  }
  return { raw, data };
}

function setCookie(res, name, value, opts = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (opts.maxAge !== undefined) parts.push(`Max-Age=${opts.maxAge}`);
  if (opts.secure) parts.push('Secure');
  const prev = res.getHeader('Set-Cookie');
  const list = prev ? (Array.isArray(prev) ? prev : [prev]) : [];
  res.setHeader('Set-Cookie', list.concat(parts.join('; ')));
}

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function send(res, status, body, type) {
  if (res.headersSent) return;
  // páginas são pessoais: nunca guardar em CDN ou cache compartilhado
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'private, no-store', ...SECURITY_HEADERS });
  res.end(body);
}

const html = (res, body, status = 200) => send(res, status, body, 'text/html; charset=utf-8');
const json = (res, obj, status = 200) => send(res, status, JSON.stringify(obj), 'application/json; charset=utf-8');

function redirect(res, to, status = 303) {
  if (res.headersSent) return;
  res.writeHead(status, { Location: to, 'Cache-Control': 'private, no-store', ...SECURITY_HEADERS });
  res.end();
}

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

// Envia um arquivo respeitando o cabeçalho Range (o Safari do iPhone exige isso para vídeo e áudio).
function sendFile(req, res, file, stat, headers) {
  headers['Accept-Ranges'] = 'bytes';
  const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || '').trim());
  if (range && (range[1] || range[2])) {
    let start = range[1] ? parseInt(range[1], 10) : stat.size - parseInt(range[2], 10);
    let end = range[1] && range[2] ? parseInt(range[2], 10) : stat.size - 1;
    if (start < 0) start = 0;
    if (end >= stat.size) end = stat.size - 1;
    if (start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, 'Content-Length': stat.size });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Serve arquivos de public/ com proteção contra "../".
function serveStatic(req, res, pathname) {
  const rel = pathname === '/sw.js' ? '/sw.js' : pathname.replace(/^\/static/, '');
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) return false;
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    return false;
  }
  if (!stat.isFile()) return false;
  const ext = path.extname(file);
  const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', ...SECURITY_HEADERS };
  headers['Cache-Control'] = pathname === '/sw.js' ? 'no-cache' : 'public, max-age=3600';
  sendFile(req, res, file, stat, headers);
  return true;
}

module.exports = { parseCookies, parseBody, setCookie, html, json, redirect, serveStatic, sendFile, MIME, SECURITY_HEADERS };
