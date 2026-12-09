/* VISTA SIDEPANEL de Alteria (estándar desde el 4-dic-2026).
   El asistente como panel techo a piso, a la izquierda o a la derecha, que empuja la página del cliente.
   Pastilla para abrir; con el panel abierto, en la barra del asistente: tamaño S / M / L, ⇆ para cambiar de lado y ✕.
   Demo: pegar en la consola del sitio del cliente (Chrome). Producción: dentro de <script>…</script> en todas las páginas
   (etiqueta HTML personalizada de Google Tag Manager o pie de página del sitio).
   API: AltDock.open() / .close() / .toggle() / .size('S'|'M'|'L') / .side('left'|'right') / .unmount() / .isOpen()
   Plantilla: marketing/vista-sidepanel/ (README y generar.py). No editar a mano la copia de un cliente: regenerarla. */
(() => {
  /*__CLIENTE__*/
  const CLIENTE = {
      "nombre": "Limatco",
      "slug": "limatco",
      "logo": "https://storage.googleapis.com/alteria-prod-data-persistent/avatars/6692/22730/051fd7e076eb.webp",
      "label": "Asesor virtual: elige tu piso y calcula las cajas",
      "color": "#DE221B",
      "side": "right",
      "iframe": true,
      "labelCorto": "Asesor virtual",
      "apilarSobre": ".joinchat__button",
      "ocultarCon": ".joinchat--chatbox",
      "fijos": [
          ".joinchat",
          ".botonsucursales"
      ],
      "angostar": [
          ".oxy-sticky-header"
      ],
      "empuje": "margen"
  };
  /*__FIN_CLIENTE__*/

  const CFG = {
    ...CLIENTE,
    src: 'https://bot.alteria.dev/widget.js',
    page: `https://bot.alteria.dev/${CLIENTE.slug}`,
    attrs: { 'bot-slug': CLIENTE.slug, 'api-url': 'https://bot-service.alteria.dev', theme: 'auto', mode: 'inline' },
    sizes: {
      S: { label: 'Chico', width: '420px' },
      M: { label: 'Medio', width: 'max(480px, 35vw)' },
      L: { label: 'Mitad', width: '50vw' },
    },
    size: 'M',
    bp: 768,             // bajo este ancho: panel a pantalla completa, sin empujar
    openOnMount: false,
    persist: true,       // recuerda abierto/cerrado, tamaño y lado entre páginas (sessionStorage)
    urlParam: 'asistente',   // #asistente (o ?asistente=abierto) en el link: llega con el panel abierto
    empuje: CLIENTE.empuje || 'margen',    // 'margen': la página se angosta y lo fijo queda fijo (producción) · 'transform': corre también headers fijos (demo por consola)
  };

  const root = document.documentElement;
  const KEY = 'altDockOpen', KEY_SIZE = 'altDockSize', KEY_SIDE = 'altDockSide';
  let launcher, ctrl, w, curSide = CFG.side, stackTimer, stackObs;

  const loadScript = () => new Promise((res, rej) => {
    if (customElements.get('chat-widget')) return res();
    const s = document.createElement('script');
    s.src = CFG.src; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
  const isOpen = () => root.classList.contains('alt-dock-open');
  const store = (k, v) => { if (CFG.persist) { try { sessionStorage.setItem(k, v); } catch {} } };
  const recall = (k) => { try { return CFG.persist ? sessionStorage.getItem(k) : null; } catch { return null; } };
  const relayout = () => {
    root.style.setProperty('--alt-sb', `${Math.max(0, innerWidth - root.clientWidth)}px`);
    [0, 320, 700].forEach((ms) => setTimeout(() => window.dispatchEvent(new Event('resize')), ms));
  };

  function sync() {
    const dock = document.getElementById('alt-dock');
    const on = isOpen();
    launcher?.setAttribute('aria-expanded', String(on));
    launcher?.setAttribute('aria-label', on ? 'Cerrar asistente' : 'Abrir asistente');
    if (dock) dock.inert = !on;   // el asistente sigue montado: no se pierde la conversación
    store(KEY, on ? '1' : '0');
  }
  const open = () => { if (w && w.dataset.src && !w.src) w.src = w.dataset.src; root.classList.add('alt-dock-open'); sync(); relayout(); };
  const close = () => { root.classList.remove('alt-dock-open'); sync(); relayout(); };
  const toggle = () => (isOpen() ? close() : open());

  function size(k) {
    if (!CFG.sizes[k]) return;
    root.style.setProperty('--alt-w', CFG.sizes[k].width);
    ctrl?.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    store(KEY_SIZE, k); relayout();
  }

  // Cambiar de lado solo reescribe el CSS: el panel (y el iframe) no se mueven del DOM, la conversación sigue.
  function side(s) {
    if (s !== 'left' && s !== 'right') return;
    curSide = s;
    const st = document.getElementById('alt-dock-style');
    if (st) st.textContent = css(s);
    tag(); store(KEY_SIDE, s); relayout();
  }

  function css(s) {
    const sign = s === 'left' ? 1 : -1, off = s === 'left' ? '-100%' : '100%', other = s === 'left' ? 'right' : 'left';
    const ease = 'cubic-bezier(.4,0,.2,1)', font = 'system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
    return `
      #alt-dock{position:fixed;top:0;bottom:0;${s}:0;${other}:auto;width:var(--alt-w);max-width:100vw;z-index:2147483000;
        background:#fff;box-shadow:0 0 24px rgba(0,0,0,.18);display:flex;overflow:hidden;transform:translateX(${off});
        transition:transform .3s ${ease},width .3s ${ease};will-change:transform}
      html.alt-dock-open #alt-dock{transform:none}
      #alt-dock > chat-widget,#alt-dock > iframe{display:block;flex:1 1 auto;width:100%;height:100%;min-height:0;border:0}

      #alt-dock-launcher{position:fixed;bottom:24px;${s}:24px;${other}:auto;z-index:2147483001;height:52px;padding:0 20px 0 6px;
        border:2px solid ${CFG.color};border-radius:999px;cursor:pointer;background:${CFG.color};color:#fff;font:600 15px/1 ${font};
        display:flex;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.28);transition:transform .2s}
      #alt-dock-launcher:hover{transform:scale(1.04)}
      #alt-dock-launcher .alt-open{display:flex;align-items:center;gap:10px;white-space:nowrap}
      #alt-dock-launcher .lc{display:none}
      html.alt-dock-hide #alt-dock-launcher{opacity:0;pointer-events:none}
      #alt-dock-launcher img{width:40px;height:40px;border-radius:50%;object-fit:cover;background:#000}
      html.alt-dock-open #alt-dock-launcher{display:none}
      #alt-dock-launcher.alt-cont{animation:alt-pulse 1.6s ease-out 3}
      @keyframes alt-pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,${CFG.color} 55%,transparent)}100%{box-shadow:0 0 0 16px transparent}}

      /* controles en la barra del asistente: S/M/L, ⇆ y ✕ */
      #alt-ctrl{position:absolute;top:22px;right:66px;z-index:2;display:flex;align-items:center;gap:8px}
      #alt-ctrl .sz{display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(255,255,255,.18)}
      #alt-ctrl button{border:0;cursor:pointer;font:700 12px/1 ${font};color:#fff}
      #alt-ctrl .sz button{width:28px;height:26px;border-radius:999px;background:transparent}
      #alt-ctrl .sz button:hover{background:rgba(255,255,255,.2)}
      #alt-ctrl .sz button[aria-pressed="true"]{background:#fff;color:${CFG.color}}
      #alt-ctrl .ic{width:32px;height:32px;border-radius:10px;background:rgba(255,255,255,.18);font-size:16px}
      #alt-ctrl .ic:hover{background:rgba(255,255,255,.3)}

      ${push(s, sign, ease)}
      @media (max-width:${CFG.bp - 1}px){
        #alt-dock{width:100vw}
        html.alt-dock-open body{overflow:hidden}   /* en celular la página de fondo no se mueve */
        #alt-ctrl .sz,#alt-ctrl .sd{display:none}
        ${CFG.labelCorto ? '#alt-dock-launcher .lg{display:none}#alt-dock-launcher .lc{display:inline}' : ''}
      }
      @media (prefers-reduced-motion:reduce){#alt-dock,body,#alt-dock-launcher,.alt-fx{transition:none}#alt-dock-launcher.alt-cont{animation:none}}`;
  }

  // Empuje de la página. 'margen' no toca transform en <body>, así los elementos fijos del sitio (WhatsApp,
  // menús laterales) siguen fijos; los de `fijos` se corren con el panel. 'transform' corre todo, headers fijos
  // incluidos, pero lo fijo deja de serlo mientras el panel está abierto: solo para demos.
  function push(s, sign, ease) {
    const mq = `@media (min-width:${CFG.bp}px)`;
    // OJO: «-var(--x)» no es CSS válido (se descarta en silencio): el signo va con calc().
    // transform: la página se angosta; si el panel va a la izquierda además se corre. translateX(0) igual crea
    // el bloque contenedor que arrastra los elementos fijos del sitio.
    if (CFG.empuje === 'transform') return `body{transition:transform .3s ${ease},width .3s ${ease}}
      ${mq}{html.alt-dock-open body{transform:translateX(${sign > 0 ? 'var(--alt-w)' : '0'});width:calc(100% - var(--alt-w));overflow-x:clip}}`;
    const a = CFG.angostar.join(',');
    // --alt-sb es el ancho de la barra de scroll: 100vw - barra - panel = ancho de <body>, esté la barra fija o no.
    return `body{transition:margin .3s ${ease}}
      ${a ? `${mq}{html.alt-dock-open :is(${a}){max-width:calc(100vw - var(--alt-sb, 0px) - var(--alt-w))!important}}` : ''}
      .alt-fx{transition:translate .3s ${ease}}
      ${mq}{html.alt-dock-open body{margin-${s}:var(--alt-w)!important;width:auto!important;min-width:0!important}
        html.alt-dock-open .alt-fx{translate:calc(${sign} * var(--alt-w)) 0!important}}`;
  }

  // La pastilla se apila sobre otro botón flotante del sitio y se oculta si su chat está abierto.
  // El botón ajeno suele aparecer con retraso: se revisa al cargar, al cambiar el tamaño y unos segundos después.
  // Qué elementos del sitio hay que correr (clase .alt-fx), según el lado del panel:
  // - `fijos`: solo los que están anclados del mismo lado (WhatsApp a la derecha no se mueve si el panel va a la izquierda).
  //   El lado de cada uno se mide con el panel cerrado y visible (display:none no tiene posición) y se recuerda.
  // - `angostar`: con el panel a la izquierda, solo mientras están en position:fixed (si no, ya los corre el margen de <body>).
  const anchor = new WeakMap();
  function tag() {
    if (CFG.empuje === 'transform') return;
    const open = isOpen();
    CFG.fijos.forEach((sel) => document.querySelectorAll(sel).forEach((el) => {
      if (!anchor.has(el) && !open && el.getClientRects().length) { const r = el.getBoundingClientRect(); anchor.set(el, r.left + r.width / 2 > innerWidth / 2 ? 'right' : 'left'); }
      el.classList.toggle('alt-fx', anchor.get(el) === curSide);
    }));
    CFG.angostar.forEach((sel) => document.querySelectorAll(sel).forEach((el) => {
      el.classList.toggle('alt-fx', curSide === 'left' && getComputedStyle(el).position === 'fixed');
    }));
  }

  // Nunca chocar con el botón ajeno (7-dic-2026, Limatco): se mide su tamaño final (offsetHeight no cambia con las
  // animaciones de escala de entrada, y el centro tampoco), y si el botón existe pero aún no se ve (aparece con
  // retraso), la pastilla igual deja libre su esquina con la última medida o un mínimo de 96 px. Nunca baja de ahí.
  let stackMin = 0;
  function stack() {
    tag();
    if (!launcher) return;
    const ref = CFG.apilarSobre && document.querySelector(CFG.apilarSobre);
    let b = 0;
    if (ref) {
      const r = ref.getBoundingClientRect(), h = Math.max(r.height, ref.offsetHeight);
      if (r.height || r.width) b = Math.round(innerHeight - (r.top + r.height / 2 - h / 2) + 12);
      b = Math.max(b, stackMin || 96);
      if (r.height && b < innerHeight / 2) stackMin = b;   // recuerda el espacio del botón ya visible
    }
    launcher.style.bottom = b ? `${b}px` : '';
    root.classList.toggle('alt-dock-hide', !!(CFG.ocultarCon && document.querySelector(CFG.ocultarCon)));
  }

  function consumeMark() {
    const m = CFG.urlParam, hash = location.hash.slice(1).split('&'), q = new URLSearchParams(location.search);
    const byHash = hash.includes(m), byQuery = q.get(m) === 'abierto';
    if (!byHash && !byQuery) return false;
    const u = new URL(location.href);
    if (byQuery) u.searchParams.delete(m);
    if (byHash) { const rest = hash.filter((h) => h && h !== m); u.hash = rest.length ? rest.join('&') : ''; }
    try { history.replaceState(history.state, '', u.toString().replace(/#$/, '')); } catch {}
    return true;
  }
  // pastilla «Seguir conversando» (celular, al volver de una ficha con el asistente abierto)
  function cont() {
    if (!launcher) return;
    launcher.classList.add('alt-cont');
    launcher.querySelector('.lc').textContent = 'Seguir conversando';
    launcher.querySelector('.lg').textContent = 'Seguir conversando';
  }

  function unmount() {
    ['alt-dock', 'alt-dock-launcher', 'alt-dock-style'].forEach((id) => document.getElementById(id)?.remove());
    root.classList.remove('alt-dock-open', 'alt-dock-hide');
    document.querySelectorAll('.alt-fx').forEach((el) => el.classList.remove('alt-fx'));
    root.style.removeProperty('--alt-w'); root.style.removeProperty('--alt-sb');
    clearInterval(stackTimer); stackObs?.disconnect(); removeEventListener('resize', stack);
    document.removeEventListener('transitionend', stack, true); document.removeEventListener('animationend', stack, true);
    document.removeEventListener('keydown', onKey);
    document.querySelectorAll('body > chat-widget').forEach((x) => (x.style.display = ''));
  }
  function onKey(e) { if (e.key === 'Escape' && isOpen()) close(); }

  async function mount(o = {}) {
    Object.assign(CFG, o);
    if (!CFG.iframe) await loadScript();
    unmount();

    // 1) panel techo a piso con el asistente
    const dock = document.createElement('div');
    dock.id = 'alt-dock';
    dock.setAttribute('role', 'complementary');
    if (CFG.iframe) {
      w = document.createElement('iframe');
      w.title = `Asistente de ${CFG.nombre}`;
      w.dataset.src = CFG.page;      // se carga al abrir por primera vez: no pesa en cada página
      w.setAttribute('allow', 'clipboard-write; camera; microphone');
    } else {
      w = document.createElement('chat-widget');
      Object.entries(CFG.attrs).forEach(([k, v]) => w.setAttribute(k, v));
    }
    dock.appendChild(w);

    // 2) controles en la barra del asistente: tamaño, lado y cerrar.
    //    El iframe es de otro dominio y no se puede tocar por dentro: los controles van encima, alineados a la
    //    izquierda del basurero del asistente (misma posición en los dos modos).
    ctrl = document.createElement('div');
    ctrl.id = 'alt-ctrl';
    ctrl.innerHTML = '<div class="sz" role="group" aria-label="Tamaño del asistente">'
      + Object.entries(CFG.sizes).map(([k, s]) => `<button type="button" data-k="${k}" title="Tamaño: ${s.label}" aria-label="Tamaño ${s.label}">${k}</button>`).join('')
      + '</div><button type="button" class="ic sd" title="Cambiar de lado" aria-label="Cambiar de lado">⇆</button>'
      + '<button type="button" class="ic x" title="Cerrar" aria-label="Cerrar asistente">✕</button>';
    ctrl.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) size(b.dataset.k);
      else if (b.classList.contains('sd')) side(curSide === 'left' ? 'right' : 'left');
      else if (b.classList.contains('x')) close();
    });
    dock.appendChild(ctrl);

    // 3) pastilla para abrir (se oculta con el panel abierto)
    launcher = document.createElement('button');
    launcher.id = 'alt-dock-launcher';
    launcher.type = 'button';
    launcher.setAttribute('aria-controls', 'alt-dock');
    launcher.innerHTML = `<span class="alt-open">${CFG.logo ? `<img src="${CFG.logo}" alt="">` : ''}<b class="lg">${CFG.label}</b><b class="lc">${CFG.labelCorto}</b></span>`;
    launcher.addEventListener('click', open);

    // 4) Panel y pastilla cuelgan de <html>, no de <body>: el empuje (margen o transform) se aplica a <body>
    //    y lo que está fuera de <body> queda quieto.
    root.append(dock, launcher);

    const st = document.createElement('style');
    st.id = 'alt-dock-style';
    document.head.appendChild(st);
    side(recall(KEY_SIDE) || CFG.side);
    document.addEventListener('keydown', onKey);
    if (CFG.apilarSobre || CFG.ocultarCon || CFG.fijos.length || CFG.angostar.length) {
      stack(); addEventListener('resize', stack);
      // el botón ajeno puede aparecer tarde o animarse sin cambiar clases: se revisa al terminar cada animación
      // y cada segundo mientras la página esté abierta (es una medida barata).
      stackTimer = setInterval(stack, 1000);
      document.addEventListener('transitionend', stack, true); document.addEventListener('animationend', stack, true);
      let q = 0;   // como mucho una revisión por cuadro, aunque el sitio cambie clases seguido (carruseles)
      stackObs = new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; stack(); }); });
      stackObs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
    }

    // evitar dos asistentes: ocultar el widget flotante del sitio si ya estaba instalado
    document.querySelectorAll('body > chat-widget').forEach((x) => (x.style.display = 'none'));

    size(recall(KEY_SIZE) || CFG.size);
    // Sigue abierto si venía abierto en esta pestaña (navegó dentro del sitio, p. ej. a la ficha de un producto)
    // o si el link trae la marca #asistente (o ?asistente=abierto): sirve desde otra pestaña, un correo o un QR.
    // La marca se borra de la barra. En celular no se abre solo, porque taparía la ficha: la pastilla dice «Seguir conversando».
    const want = consumeMark() || recall(KEY) === '1';
    if (CFG.openOnMount || (want && !matchMedia(`(max-width:${CFG.bp - 1}px)`).matches)) open();
    else { close(); sync(); if (want) cont(); }
    return { dock, launcher, ctrl };
  }

  window.AltDock = { mount, unmount, open, close, toggle, isOpen, size, side, CFG };
  // instalado en el sitio (GTM o pie de página) puede correr antes de que exista <body>
  if (document.body) return mount();
  document.addEventListener('DOMContentLoaded', () => mount(), { once: true });
})();
