(function () {
    // Christmas decorations from 1 December to 6 January (navidad.js)
    const hoy = new Date(), mes = hoy.getMonth(), dia = hoy.getDate();
    if (mes === 11 || (mes === 0 && dia <= 6)) {
        const s = document.createElement('script');
        s.src = 'navidad.js?v=1';
        document.head.appendChild(s);
    }

    // Page title: emoji apart from the words, so the words can be gold and the emoji keep their colours.
    document.querySelectorAll('header h1:not(.titulo-oculto)').forEach(h1 => {
        const texto = h1.textContent.trim();
        const m = texto.match(/^((?:\p{Extended_Pictographic}|\uFE0F|\u200D)+)\s*(.*)$/u);
        h1.textContent = '';
        if (m) {
            const emoji = document.createElement('span');
            emoji.className = 'titulo-emoji';
            emoji.textContent = m[1];
            h1.appendChild(emoji);
        }
        const palabras = document.createElement('span');
        palabras.className = 'titulo-texto';
        palabras.textContent = m ? m[2] : texto;
        h1.appendChild(palabras);
    });

    // Menu: mark the page you are on.
    const pagina = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('nav a').forEach(a => {
        if (a.getAttribute('href') === pagina) a.setAttribute('aria-current', 'page');
    });

    document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
    fetch('data/site.json')
        .then(res => res.json())
        .then(site => {
            document.querySelectorAll('[data-discord-href]').forEach(el => {
                el.href = site.discordInvite;
            });
            document.querySelectorAll('[data-discord-qr]').forEach(el => {
                el.src = 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=' + encodeURIComponent(site.discordInvite);
            });

            const communityText = document.getElementById('discordCommunityText');
            if (communityText) communityText.textContent = site.discordPage.communityText;

            const accessText = document.getElementById('discordAccessText');
            if (accessText) accessText.textContent = site.discordPage.accessText;

            document.dispatchEvent(new CustomEvent('site:ready', { detail: site }));
        });
})();
