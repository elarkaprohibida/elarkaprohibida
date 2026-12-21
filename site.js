(function () {
    // Christmas decorations from 1 December to 6 January (navidad.js)
    const hoy = new Date(), mes = hoy.getMonth(), dia = hoy.getDate();
    if (mes === 11 || (mes === 0 && dia <= 6)) {
        const s = document.createElement('script');
        s.src = 'navidad.js?v=1';
        document.head.appendChild(s);
    }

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
