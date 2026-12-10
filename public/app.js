(function () {
  'use strict';
  var csrf = (document.querySelector('meta[name="csrf"]') || {}).content || '';

  function post(url, data) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF': csrf },
      body: JSON.stringify(data),
      credentials: 'same-origin',
    }).then(function (r) {
      return r.json();
    });
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  // Teste grátis: janela de oferta, itens com cadeado e contagem regressiva
  var offer = document.querySelector('[data-offer]');
  var openOffer = function () { if (offer) offer.hidden = false; };
  if (offer) {
    document.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      if (e.target.closest('[data-lock]')) { e.preventDefault(); openOffer(); }
      else if (e.target === offer || e.target.closest('[data-offer-close]')) offer.hidden = true;
    });
    if (/[?&]oferta=/.test(location.search)) openOffer();
  }
  var trialClock = document.querySelector('[data-trial-left]');
  if (trialClock) {
    var endAt = Date.now() + Number(trialClock.getAttribute('data-trial-left')) * 1000;
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    var tickTrial = function () {
      var s = Math.max(0, Math.floor((endAt - Date.now()) / 1000));
      trialClock.textContent = two(Math.floor(s / 3600)) + ':' + two(Math.floor((s % 3600) / 60)) + ':' + two(s % 60);
      if (!s) location.href = '/pmsp/oferta';
      else setTimeout(tickTrial, 1000);
    };
    tickTrial();
  }

  // Simulado com tempo: conta e entrega sozinho quando zera
  var mockClock = document.querySelector('[data-mock-left]');
  if (mockClock) {
    var stop = Date.now() + Number(mockClock.getAttribute('data-mock-left')) * 1000;
    var mockForm = document.querySelector('form[data-pm-mock]');
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tickMock = function () {
      var s = Math.max(0, Math.floor((stop - Date.now()) / 1000));
      mockClock.textContent = Math.floor(s / 3600) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
      if (s) setTimeout(tickMock, 1000);
      else if (mockForm && Number(mockClock.getAttribute('data-mock-left')) > 0) mockForm.submit();
    };
    tickMock();
  }

  // Envia o filtro de disciplina ao trocar o select
  document.querySelectorAll('[data-autosubmit]').forEach(function (s) {
    s.addEventListener('change', function () {
      s.form.submit();
    });
  });

  // Explicação do erro com IA
  document.querySelectorAll('[data-ai-explain]').forEach(function (box) {
    var btn = box.querySelector('[data-ai-btn]');
    var out = box.querySelector('.ai-text');
    btn.addEventListener('click', function () {
      btn.disabled = true;
      out.hidden = false;
      out.textContent = '';
      var dots = el('span', 'dots');
      dots.innerHTML = '<i></i><i></i><i></i>';
      out.appendChild(el('span', null, 'A IA está analisando sua resposta '));
      out.appendChild(dots);
      post(box.getAttribute('data-endpoint') || '/api/explicar', { id: box.getAttribute('data-ai-explain'), chosen: Number(box.getAttribute('data-chosen')) })
        .then(function (r) {
          out.textContent = r.text || r.error || 'Não foi possível gerar a explicação agora.';
          if (r.locked) openOffer();
          if (r.text) {
            var note = el('p', 'tiny muted', 'Explicação gerada por IA. Confira sempre no texto da lei.');
            box.appendChild(note);
            btn.remove();
          } else btn.disabled = false;
        })
        .catch(function () {
          out.textContent = 'Sem conexão. Tente de novo.';
          btn.disabled = false;
        });
    });
  });

  // Teste grátis
  var demo = document.querySelector('[data-demo]');
  if (demo) {
    var score = 0;
    var cards = demo.querySelectorAll('.demo-q');
    cards.forEach(function (card, idx) {
      var opts = card.querySelectorAll('.option');
      var fb = card.querySelector('.q-feedback');
      var next = card.querySelector('.demo-next');
      opts.forEach(function (o) {
        o.addEventListener('click', function () {
          if (card.dataset.done) return;
          card.dataset.done = '1';
          var chosen = Number(o.dataset.i);
          post('/api/demo/answer', { id: card.dataset.id, chosen: chosen }).then(function (r) {
            if (r.error) {
              card.dataset.done = '';
              return;
            }
            opts.forEach(function (x, i) {
              x.disabled = true;
              if (i === r.correct) x.classList.add('right');
              else if (i === chosen) x.classList.add('wrong');
              else x.classList.add('dim');
            });
            if (r.right) score++;
            fb.hidden = false;
            fb.className = 'q-feedback card feedback reveal ' + (r.right ? 'ok' : 'bad');
            fb.textContent = '';
            fb.appendChild(el('h2', null, r.right ? 'Isso aí, você acertou!' : 'Não foi dessa vez'));
            fb.appendChild(el('p', null, r.explanation));
            next.hidden = false;
          });
        });
      });
      next.addEventListener('click', function () {
        card.hidden = true;
        if (cards[idx + 1]) {
          cards[idx + 1].hidden = false;
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          var res = demo.querySelector('.demo-result');
          res.querySelector('[data-score]').textContent = score;
          res.hidden = false;
        }
      });
    });
  }


  // Simulado: cronômetro, salvamento automático e mapa
  var bar = document.querySelector('[data-mock]');
  if (bar) {
    var mockId = bar.getAttribute('data-mock');
    var ends = Number(bar.getAttribute('data-ends'));
    var timer = bar.querySelector('[data-timer]');
    var form = document.querySelector('[data-mock-form]');
    var progress = bar.querySelector('[data-progress]');
    var total = document.querySelectorAll('.mock-q').length;
    var tick = function () {
      var left = Math.max(0, ends - Date.now());
      var m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000);
      timer.textContent = (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(sec).padStart(2, '0');
      timer.classList.toggle('low', left < 5 * 60000);
      if (left <= 0) { form.submit(); return; }
      setTimeout(tick, 1000);
    };
    tick();
    var answered = function () { return document.querySelectorAll('.mock-q input[type=radio]:checked').length; };
    document.querySelectorAll('.mock-q').forEach(function (card) {
      var qid = card.getAttribute('data-qid');
      var nav = document.querySelector('[data-nav="' + qid + '"]');
      card.querySelectorAll('input[type=radio]').forEach(function (r) {
        r.addEventListener('change', function () {
          post('/api/simulados/' + mockId + '/salvar', { qid: qid, chosen: Number(r.value) });
          if (nav) nav.classList.add('done');
          progress.textContent = answered() + ' de ' + total + ' respondidas';
        });
      });
      var flag = card.querySelector('[data-flag]');
      flag.addEventListener('change', function () {
        post('/api/simulados/' + mockId + '/salvar', { qid: qid, flag: flag.checked });
        if (nav) nav.classList.toggle('flagged', flag.checked);
      });
    });
  }
  document.querySelectorAll('[data-confirm]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (!window.confirm(b.getAttribute('data-confirm'))) e.preventDefault();
    });
  });

  // Flashcard: virar e mostrar as notas
  var fc = document.querySelector('[data-flip]');
  if (fc) {
    var grade = document.querySelector('[data-grade]');
    var flip = function () {
      fc.classList.toggle('flipped');
      if (fc.classList.contains('flipped')) grade.hidden = false;
    };
    fc.setAttribute('tabindex', '0');
    fc.setAttribute('role', 'button');
    fc.setAttribute('aria-label', 'Virar cartão');
    fc.addEventListener('click', flip);
    fc.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  }

  // Redação: contador aproximado de linhas (cerca de 70 caracteres por linha manuscrita)
  // Redação: alternar entre foto e texto; a foto é reduzida no próprio celular antes de enviar
  var essayForm = document.querySelector('form[data-essay]');
  if (essayForm) {
    var setMode = function () {
      var sel = essayForm.querySelector('input[name=mode]:checked') || essayForm.querySelector('input[name=mode]');
      var mode = sel ? sel.value : 'texto';
      essayForm.querySelectorAll('[data-mode-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-mode-panel') !== mode; });
      var t = essayForm.querySelector('textarea[name=text]');
      if (t) { t.required = mode === 'texto'; t.minLength = mode === 'texto' ? 400 : 0; }
    };
    essayForm.querySelectorAll('input[name=mode]').forEach(function (r) { r.addEventListener('change', setMode); });
    setMode();
    var fileIn = essayForm.querySelector('[data-essay-photo]');
    var dataIn = essayForm.querySelector('[data-photo-data]');
    var prev = essayForm.querySelector('[data-photo-preview]');
    var empty = essayForm.querySelector('[data-photo-empty]');
    if (fileIn) fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0];
      if (!f) return;
      var img = new Image();
      img.onload = function () {
        var max = 1800, w = img.naturalWidth, hh = img.naturalHeight, k = Math.min(1, max / Math.max(w, hh));
        var cv = document.createElement('canvas');
        cv.width = Math.round(w * k); cv.height = Math.round(hh * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        var q = 0.85, url = cv.toDataURL('image/jpeg', q);
        while (url.length > 2600000 && q > 0.45) { q -= 0.1; url = cv.toDataURL('image/jpeg', q); }
        dataIn.value = url;
        prev.src = url; prev.hidden = false; if (empty) empty.hidden = true;
        URL.revokeObjectURL(img.src);
      };
      img.onerror = function () { alert('Não consegui abrir essa imagem. Tente tirar a foto de novo.'); };
      img.src = URL.createObjectURL(f);
    });
    essayForm.addEventListener('submit', function (ev) {
      var sel = essayForm.querySelector('input[name=mode]:checked');
      if (sel && sel.value === 'foto' && !dataIn.value) { ev.preventDefault(); fileIn.click(); return; }
      var b = essayForm.querySelector('button[type=submit]');
      if (b) { b.disabled = true; b.textContent = sel && sel.value === 'foto' ? 'Lendo sua letra e corrigindo...' : 'Corrigindo...'; }
    });
  }

  var ta = document.querySelector('[data-lines]');
  if (ta) {
    var out = document.querySelector('[data-line-count]');
    var count = function () {
      var lines = ta.value.split('\n').reduce(function (n, p) { return n + Math.max(1, Math.ceil(p.length / 70)); }, 0);
      if (!ta.value.trim()) lines = 0;
      out.textContent = 'Cerca de ' + lines + ' de 30 linhas';
      out.style.color = lines > 30 ? '#A93226' : '';
    };
    ta.addEventListener('input', count);
    count();
  }
  document.querySelectorAll('mark.err').forEach(function (m) {
    var go = function () {
      var it = document.querySelector('[data-err-item="' + m.getAttribute('data-err') + '"]');
      if (!it) return;
      document.querySelectorAll('.err-item.on').forEach(function (x) { x.classList.remove('on'); });
      it.classList.add('on');
      it.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    m.addEventListener('click', go);
    m.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  });

  // Tutor: rolar até o fim e mostrar "digitando"
  var chat = document.getElementById('chat');
  if (chat) {
    chat.lastElementChild && chat.lastElementChild.scrollIntoView({ block: 'end' });
    var cf = document.querySelector('[data-chat]');
    cf.addEventListener('submit', function (e) {
      var clicked = e.submitter;
      var text = clicked && clicked.name === 'msg' ? clicked.value : cf.querySelector('#msg').value;
      if (!text || !text.trim()) { e.preventDefault(); return; }
      var me = el('div', 'bubble me', text);
      chat.appendChild(me);
      var wait = el('div', 'bubble ai');
      wait.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>';
      chat.appendChild(wait);
      wait.scrollIntoView({ block: 'end' });
      cf.classList.add('busy');
    });
  }

  // ---------- Efeitos: contadores, barras, confete, avisos, leitura ----------
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-count]').forEach(function (n) {
    var end = Number(n.getAttribute('data-count')) || 0;
    var suf = n.getAttribute('data-suffix') || '';
    if (calm || end <= 0) { n.textContent = end.toLocaleString('pt-BR') + suf; return; }
    var t0 = null, dur = Math.min(1400, 500 + end * 4);
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      n.textContent = Math.round(end * e).toLocaleString('pt-BR') + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    n.textContent = '0' + suf;
    requestAnimationFrame(step);
  });

  document.querySelectorAll('[data-pct]').forEach(function (b) {
    var v = Math.max(0, Math.min(100, Number(b.getAttribute('data-pct')) || 0));
    if (calm) { b.style.width = v + '%'; return; }
    b.style.width = '0%';
    setTimeout(function () { b.style.width = v + '%'; }, 120);
  });

  function confetti() {
    if (calm) return;
    var cv = document.createElement('canvas');
    cv.className = 'confetti';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight;
    var colors = ['#F2C94C', '#E8B530', '#FFFFFF', '#1E8E5A', '#4F7CFF', '#E85D75'];
    var parts = [];
    for (var i = 0; i < 140; i++) {
      parts.push({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 13 - 4,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: colors[i % colors.length] });
    }
    var start = performance.now();
    (function frame(now) {
      ctx.clearRect(0, 0, W, H);
      parts.forEach(function (p) {
        p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (now - start < 2600) requestAnimationFrame(frame); else cv.remove();
    })(start);
  }
  window.opConfetti = confetti;
  if (document.querySelector('[data-confetti]')) setTimeout(confetti, 250);

  document.querySelectorAll('.toast').forEach(function (t, i) {
    setTimeout(function () { t.classList.add('out'); }, 4200 + i * 600);
    t.addEventListener('click', function () { t.classList.add('out'); });
  });

  var rp = document.querySelector('.read-progress i');
  if (rp) {
    var upd = function () {
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      rp.style.width = (max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 100) + '%';
    };
    addEventListener('scroll', upd, { passive: true });
    upd();
  }

  // Vibração curta no celular: acerto, erro e promoção
  var buzz = function (p) { try { if (!calm && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
  if (document.querySelector('.feedback.ok')) buzz(40);
  if (document.querySelector('.feedback.bad')) buzz([60, 60, 60]);
  if (document.querySelector('[data-buzz]')) buzz([80, 40, 120]);
  document.querySelectorAll('[data-close-promo]').forEach(function (b) {
    b.addEventListener('click', function () { var p = b.closest('.promo'); p.classList.add('out'); setTimeout(function () { p.remove(); }, 350); });
  });

  // Toque com "onda" nos botões e atalhos
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('.btn,.quick-tile,.menu-tile,.option,.subj-card,.topic');
    if (!b || calm) return;
    var r = b.getBoundingClientRect(), s = document.createElement('span');
    s.className = 'ripple';
    s.style.left = (e.clientX - r.left) + 'px';
    s.style.top = (e.clientY - r.top) + 'px';
    b.appendChild(s);
    setTimeout(function () { s.remove(); }, 600);
  });

  // PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }
})();

// Tesoura: elimina alternativas descartadas (só visual; a escolha fica guardada na sessão do navegador).
(function () {
  var SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/></svg>';
  var L = ['A', 'B', 'C', 'D', 'E', 'F'];
  function store(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || '[]'); sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return []; } }
  function seenTip() { try { return localStorage.getItem('cutTipSeen') === '1'; } catch (e) { return true; } }
  function setup() {
    document.querySelectorAll('.options').forEach(function (box) {
      if (box.getAttribute('data-cut-ready') || box.querySelector('div.option')) return; // questão já respondida
      var opts = Array.prototype.slice.call(box.querySelectorAll('.option'));
      if (opts.length < 2) return;
      box.setAttribute('data-cut-ready', '1');
      var host = box.closest('[data-qid]');
      var qid = host ? host.getAttribute('data-qid') : '';
      if (!qid) { var hid = (box.closest('form') || box).querySelector('input[name=qid]'); qid = hid ? hid.value : location.pathname; }
      var key = 'cut:' + qid, saved = store(key);
      if (!seenTip() && !document.querySelector('.cut-tip')) {
        var tip = document.createElement('p'); tip.className = 'cut-tip'; tip.innerHTML = SVG + '<span>Toque na tesoura para eliminar as alternativas que você já descartou.</span>';
        box.parentNode.insertBefore(tip, box);
      }
      opts.forEach(function (o, i) {
        var w = document.createElement('div'); w.className = 'opt-wrap';
        o.parentNode.insertBefore(w, o); w.appendChild(o);
        var b = document.createElement('button'); b.type = 'button'; b.className = 'cut-btn'; b.innerHTML = SVG;
        w.appendChild(b);
        function apply(on) {
          w.classList.toggle('is-cut', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.setAttribute('aria-label', (on ? 'Restaurar' : 'Eliminar') + ' alternativa ' + L[i]);
          b.title = on ? 'Restaurar alternativa' : 'Eliminar alternativa';
        }
        apply(saved.indexOf(i) > -1);
        b.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var r = o.querySelector('input');
          if (r && r.checked && !w.classList.contains('is-cut')) return; // não corta a alternativa marcada
          apply(!w.classList.contains('is-cut'));
          store(key, opts.map(function (x, j) { return x.parentNode.classList.contains('is-cut') ? j : -1; }).filter(function (j) { return j > -1; }));
          try { localStorage.setItem('cutTipSeen', '1'); } catch (err) {}
          var t = document.querySelector('.cut-tip'); if (t) t.remove();
        });
      });
    });
  }
  if (document.readyState !== 'loading') setup(); else document.addEventListener('DOMContentLoaded', setup);
})();
