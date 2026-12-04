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

  // PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }
})();
