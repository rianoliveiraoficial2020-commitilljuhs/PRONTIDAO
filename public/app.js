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
      post('/api/explicar', { id: box.getAttribute('data-ai-explain'), chosen: Number(box.getAttribute('data-chosen')) })
        .then(function (r) {
          out.textContent = r.text || r.error || 'Não foi possível gerar a explicação agora.';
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

  // PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }
})();
