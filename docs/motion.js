/* motion-kit PauloCodex — vanilla, sem dependências. Com movimento reduzido (ou sem IntersectionObserver) não faz nada:
   a página fica no estado final, estática. */
(() => {
  'use strict';
  const d = document, h = d.documentElement, $$ = (s) => [...d.querySelectorAll(s)];
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || !('IntersectionObserver' in window)) return;
  h.classList.add('mo');

  // índice de cada filho (pilha, escalonamento): --i
  $$('[data-pilha]').forEach((p) => [...p.children].forEach((c, i) => c.style.setProperty('--i', i)));
  $$('[data-reveal]').forEach((e) => { const n = parseInt(e.dataset.reveal, 10); if (n) e.style.setProperty('--i', n); });

  // alças: o 2º par vem de um <i> interno (o 1º par é ::before/::after do próprio elemento)
  $$('[data-selecao]').forEach((e) => { if (!e.querySelector(':scope>i')) { const i = d.createElement('i'); i.setAttribute('aria-hidden', 'true'); e.append(i); } });

  // contador: guarda o texto final e começa em zero até o item aparecer
  const fmt = (v, dec) => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const cont = new Map();
  $$('[data-contador]').forEach((e) => {
    const alvo = parseFloat(e.dataset.contador), txt = e.textContent, m = txt.match(/[\d.,]+/);
    if (isNaN(alvo) || !m) return;
    const dec = (e.dataset.contador.split('.')[1] || '').length;
    e.setAttribute('aria-label', txt.trim());
    cont.set(e, { alvo, dec, pre: txt.slice(0, m.index), pos: txt.slice(m.index + m[0].length), txt });
    e.textContent = cont.get(e).pre + fmt(0, dec) + cont.get(e).pos;
  });
  const conta = (e) => {
    const c = cont.get(e); if (!c) return;
    const t0 = performance.now(), D = 900;
    const f = (n) => {
      const k = Math.min(1, (n - t0) / D), v = c.alvo * (1 - Math.pow(1 - k, 3));
      e.textContent = k < 1 ? c.pre + fmt(v, c.dec) + c.pos : c.txt;
      if (k < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };

  // entrada: marca .in uma vez, quando 40% do item está na tela
  // (a caixa de seleção começa recortada e o recorte esconde o alvo do observador: observa-se o elemento pai)
  const via = new Map(), io = new IntersectionObserver((es) => es.forEach((x) => {
    if (!x.isIntersecting) return;
    io.unobserve(x.target); (via.get(x.target) || [x.target]).forEach((t) => { t.classList.add('in'); if (t.matches('[data-contador]')) conta(t); });
  }), { threshold: 0.4 });
  $$('[data-reveal],[data-contador]').forEach((e) => io.observe(e));
  $$('[data-selecao]').forEach((e) => { const p = e.parentElement; if (!via.has(p)) { via.set(p, []); io.observe(p); } via.get(p).push(e); });

  // letreiro com botão de pausa
  $$('[data-letreiro]').forEach((e) => {
    const b = d.createElement('button'); b.type = 'button'; b.className = 'mo-pausa'; b.textContent = 'Pausar animação'; b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { const p = e.classList.toggle('parado'); b.setAttribute('aria-pressed', p); b.textContent = p ? 'Retomar animação' : 'Pausar animação'; };
    e.after(b);
  });

  // cursor azul + moldura: apontam o item de [data-cursor] mais perto do meio da tela (só mouse)
  const alvos = $$('[data-cursor]');
  if (alvos.length && matchMedia('(hover:hover) and (pointer:fine)').matches && innerWidth > 620) {
    const G = ['X..........', 'XX.........', 'X#X........', 'X##X.......', 'X###X......', 'X####X.....', 'X#####X....', 'X######X...', 'X###XXXXX..', 'X#XX#X.....', 'XX.X##X....', '....X#X....', '....XXX....'];
    const r = G.flatMap((l, y) => [...l].map((p, x) => p === '.' ? '' : `<rect x='${x * 3}' y='${y * 3}' width='3' height='3' fill='${p === 'X' ? '%23fff' : '%235B23FF'}'/>`)).join('');
    const cur = d.createElement('div'), mira = d.createElement('div'), tag = d.createElement('span');
    cur.className = 'mo-cur'; mira.className = 'mo-mira'; cur.setAttribute('aria-hidden', 'true'); mira.setAttribute('aria-hidden', 'true');
    cur.style.backgroundImage = `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='33' height='39'>${r}</svg>")`;
    cur.append(tag); mira.innerHTML = '<b></b><b></b><b></b><b></b>'; d.body.append(mira, cur);
    let raf = 0;
    const mede = () => {
      raf = 0; let best = null, bd = 1e9;
      for (const e of alvos) {
        const q = e.getBoundingClientRect(); if (q.bottom < 20 || q.top > innerHeight - 20 || q.width < 40) continue;
        const dist = Math.abs((q.top + q.bottom) / 2 - innerHeight / 2); if (dist < bd) { bd = dist; best = [e, q]; }
      }
      if (!best) { mira.classList.remove('on'); cur.classList.remove('on'); return; }
      const [e, q] = best, f = 6;
      mira.style.width = q.width + f * 2 + 'px'; mira.style.height = q.height + f * 2 + 'px';
      mira.style.transform = `translate(${q.left - f}px,${q.top - f}px)`;
      cur.style.transform = `translate(${q.left + q.width * 0.72}px,${q.top + q.height * 0.7}px)`;
      tag.textContent = e.dataset.cursor || 'você'; mira.classList.add('on'); cur.classList.add('on');
    };
    const pede = () => { if (!raf) raf = requestAnimationFrame(mede); };
    addEventListener('scroll', pede, { passive: true }); addEventListener('resize', pede); pede();
  }
})();
