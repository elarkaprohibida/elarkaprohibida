(function () {
    // ---------- visit counter (panel → Web → Visitas web) ----------
    // Page name and where the visitor came from; no cookies, nothing personal.
    // A ping every minute while the tab is visible keeps "ahora mismo" right.
    const VISITA = 'https://arka-bot.taila5bb06.ts.net/public/visita';
    const avisar = datos => { try { navigator.sendBeacon?.(VISITA, JSON.stringify(datos)); } catch (e) { /* never break the page */ } };
    avisar({ p: location.pathname, r: document.referrer });
    setInterval(() => { if (document.visibilityState === 'visible') avisar({ t: 'ping' }); }, 60000);

    // Christmas decorations from 1 December to 6 January (navidad.js)
    const hoy = new Date(), mes = hoy.getMonth(), dia = hoy.getDate();
    if (mes === 11 || (mes === 0 && dia <= 6)) {
        const s = document.createElement('script');
        s.src = 'navidad.js?v=2';
        document.head.appendChild(s);
    }

    // ---------- top bar: dropdowns and the phone menu ----------
    const barra = document.querySelector('header.topbar');
    if (barra) {
        const cerrarTodo = except => barra.querySelectorAll('.menu .item.open').forEach(it => {
            if (it === except) return;
            it.classList.remove('open');
            it.querySelector('button')?.setAttribute('aria-expanded', 'false');
        });
        barra.querySelectorAll('.menu .item > button').forEach(b => {
            b.addEventListener('click', () => {
                const item = b.parentElement;
                const abrir = !item.classList.contains('open');
                cerrarTodo(item);
                item.classList.toggle('open', abrir);
                b.setAttribute('aria-expanded', String(abrir));
            });
        });
        const burger = barra.querySelector('.burger');
        burger?.addEventListener('click', () => {
            const abierto = barra.classList.toggle('menu-open');
            burger.setAttribute('aria-expanded', String(abierto));
            burger.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
        });
        document.addEventListener('click', e => { if (!barra.contains(e.target)) { cerrarTodo(); barra.classList.remove('menu-open'); } });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') { cerrarTodo(); barra.classList.remove('menu-open'); } });
    }

    // ---------- no emojis in the page ----------
    // The data files (event titles, captions, names, packs...) still have their emojis;
    // the design uses icons instead, so text added to the page is cleaned as it arrives.
    // ©, ® and ™ stay.
    const EMOJI = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\uFE0F|\u200D|\u20E3)+\s?/gu;
    const GUARDAR = /^[\u00A9\u00AE\u2122]$/;
    const limpiarTexto = t => t.replace(EMOJI, m => (GUARDAR.test(m.trim()) ? m : ''));
    function limpiar(nodo) {
        if (nodo.nodeType === 3) {
            if (nodo.parentElement?.closest('code, textarea, script, style')) return;
            const nuevo = limpiarTexto(nodo.nodeValue);
            if (nuevo !== nodo.nodeValue) nodo.nodeValue = nuevo;
            return;
        }
        if (nodo.nodeType !== 1 || nodo.closest('svg, script, style, code, textarea')) return;
        const w = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT);
        const textos = [];
        while (w.nextNode()) textos.push(w.currentNode);
        textos.forEach(limpiar);
        nodo.querySelectorAll?.('img[alt]').forEach(img => { img.alt = limpiarTexto(img.alt); });
    }
    window.sinEmoji = limpiarTexto;
    limpiar(document.body);
    new MutationObserver(cambios => cambios.forEach(c => {
        if (c.type === 'characterData') limpiar(c.target);
        else c.addedNodes.forEach(limpiar);
    })).observe(document.body, { childList: true, subtree: true, characterData: true });

    document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
    fetch('data/site.json')
        .then(res => res.json())
        .then(site => {
            document.querySelectorAll('[data-discord-href]').forEach(el => {
                el.href = site.discordInvite;
            });
            document.querySelectorAll('[data-discord-qr]').forEach(el => {
                el.src = 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' + encodeURIComponent(site.discordInvite);
            });

            const communityText = document.getElementById('discordCommunityText');
            if (communityText) communityText.textContent = site.discordPage.communityText;

            const accessText = document.getElementById('discordAccessText');
            if (accessText) accessText.textContent = site.discordPage.accessText;

            document.dispatchEvent(new CustomEvent('site:ready', { detail: site }));
        });
})();
