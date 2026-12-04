'use strict';

// Converte o formato simples dos materiais em HTML seguro.
const { h, icon } = require('./layout');

function inline(text) {
  return h(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function renderRich(src) {
  const lines = String(src || '').replace(/\r/g, '').split('\n');
  const out = [];
  let para = [];
  let list = [];
  const flushPara = () => {
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list.length) out.push(`<ul class="rich-list">${list.map((li) => `<li>${inline(li)}</li>`).join('')}</ul>`);
    list = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
    } else if (line.startsWith('## ')) {
      flushPara();
      flushList();
      out.push(`<h2>${inline(line.slice(3))}</h2>`);
    } else if (line.startsWith('- ')) {
      flushPara();
      list.push(line.slice(2));
    } else if (line.startsWith('! ')) {
      flushPara();
      flushList();
      out.push(`<div class="callout hot">${icon('target', 20)}<div><b>Cai muito</b><p>${inline(line.slice(2).replace(/^Cai muito[^:]*:\s*/i, ''))}</p></div></div>`);
    } else if (line.startsWith('? ')) {
      flushPara();
      flushList();
      out.push(`<div class="callout tip">${icon('bolt', 20)}<div><b>Dica</b><p>${inline(line.slice(2))}</p></div></div>`);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return out.join('\n');
}

module.exports = { renderRich };
