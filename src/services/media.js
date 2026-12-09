'use strict';

// Arquivos de mídia que não ficam no repositório (ex.: narração gerada na ElevenLabs).
// Ficam numa pasta fora do site, que não é apagada a cada publicação.
// Na inicialização, o servidor baixa o que estiver faltando a partir do link de origem.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const https = require('node:https');

const MEDIA_DIR = process.env.MEDIA_DIR || path.join(os.homedir(), 'oa-media');

const SOURCES = {
  // Narração do VSL da PM-SP (ElevenLabs, voz "Mateus - Announcement, News & Explanation", 182,5 s).
  'vsl-pmsp.mp3':
    'https://elevenlabsusercontent.com/database/workspace/e7098eadc8484c75965e5e2bdee015b9/content_generation/vxR2gmt2Vb4iXe1uNhjV/UdpnM6NySz6d9hH569Hn/content.mp3?Expires=1796788800&KeyName=assets-cdn-key-1&Signature=jOczGASGF9YV7ACqpJ9-1xWd7UY=',
  // Narração do vídeo do app (ElevenLabs, voz "Mateus", 41,9 s). Link temporário: só é usado
  // enquanto o arquivo ainda não existe no servidor.
  'narracao-tour.mp3':
    'https://elevenlabsusercontent.com/database/workspace/9679e5bacb434ab186cda2721c4b0cbc/content_generation/vCd5vHLsQojthovEpVhl/KQuhAsVNZxmTheYuqUi9/content.mp3?Expires=1796428800&KeyName=assets-cdn-key-1&Signature=yybv0Ie34vjBR7aXoPQu6o2XbJY=',
};

function download(url, dest, redirects = 3) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { timeout: 30000 }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects > 0) {
          res.resume();
          return resolve(download(new URL(res.headers.location, url).toString(), dest, redirects - 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode}`));
        }
        const tmp = dest + '.part';
        const out = fs.createWriteStream(tmp);
        res.pipe(out);
        out.on('finish', () => {
          const size = fs.statSync(tmp).size;
          const head = Buffer.alloc(3);
          const fd = fs.openSync(tmp, 'r');
          fs.readSync(fd, head, 0, 3, 0);
          fs.closeSync(fd);
          const isMp3 = head.toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
          if (size < 50000 || !isMp3) {
            fs.rmSync(tmp, { force: true });
            return reject(new Error(`arquivo inválido (${size} bytes)`));
          }
          fs.renameSync(tmp, dest);
          resolve(size);
        });
        out.on('error', reject);
      })
      .on('timeout', function () {
        this.destroy(new Error('tempo esgotado'));
      })
      .on('error', reject);
  });
}

async function ensureMedia() {
  try {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  } catch (e) {
    return console.error('Mídia: não foi possível criar a pasta', MEDIA_DIR, e.message);
  }
  for (const [name, url] of Object.entries(SOURCES)) {
    const dest = path.join(MEDIA_DIR, name);
    if (fs.existsSync(dest)) continue;
    try {
      const size = await download(url, dest);
      console.log(`Mídia: ${name} baixado (${size} bytes).`);
    } catch (e) {
      console.error(`Mídia: falha ao baixar ${name}: ${e.message}`);
    }
  }
}

function mediaPath(name) {
  if (!/^[a-z0-9-]+\.(mp3|mp4|jpg|webp)$/.test(name)) return null;
  const file = path.join(MEDIA_DIR, name);
  return fs.existsSync(file) ? file : null;
}

module.exports = { ensureMedia, mediaPath, MEDIA_DIR };
