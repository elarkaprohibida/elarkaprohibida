(function () {
    function pintarVip(v) {
        const caja = document.getElementById('vip');
        const icono = id => `<svg aria-hidden="true"><use href="icons.svg#${id}"/></svg>`;
        // site.js fills the Discord links; if it already ran, copy the one it set.
        const discord = document.querySelector('.discord-btn').getAttribute('href');
        caja.innerHTML = `
            <h2>👑 ${v.titulo}</h2>
            <p class="vip-intro">${v.intro}</p>
            <div class="vip-bonos">${v.bonos.map(b => `<div><b>${b.valor}</b><span>${b.texto}</span></div>`).join('')}</div>
            <div class="vip-bloques">${v.bloques.map(b => `
                <div class="vip-bloque">
                    <h3>${icono(b.icono)} ${b.titulo}</h3>
                    ${b.lista ? `<ul>${b.lista.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
                    ${b.chips ? `<div class="vip-chips">${b.chips.map(x => `<span>${x}</span>`).join('')}</div>` : ''}
                </div>`).join('')}
            </div>
            <a class="btn" data-discord-href${discord ? ` href="${discord}"` : ''} target="_blank" rel="noopener">${v.boton}</a>`;
        caja.hidden = false;
        // The section is drawn after the page loads, so donaciones.html#vip has to scroll here itself.
        if (location.hash === '#vip') caja.scrollIntoView();
    }

    const packsGrid = document.getElementById('packsGrid');
    if (!packsGrid) return;

    fetch('data/donaciones.json')
        .then(res => res.json())
        .then(cfg => {
            packsGrid.innerHTML = cfg.packs.map(p => `
                <div class="box pack-card ${p.tier}${p.featured ? ' featured' : ''}">
                    ${p.featured ? '<span class="featured-tag">⭐ MÁS POPULAR</span>' : ''}
                    <img class="badge" src="${p.badge}" alt="Medalla ${p.title}">
                    <h2>${p.title}</h2>
                    <p class="pack-points">${p.points}</p>
                    <p class="pack-price">${p.price}</p>

                    <a class="btn" href="${cfg.paypalLink}" target="_blank">
                        ${p.buyLabel}
                    </a>
                </div>
            `).join('');

            const steps = document.getElementById('deliverySteps');
            steps.innerHTML = cfg.steps.map(s => `<p>${s}</p>`).join('');

            if (cfg.vip) pintarVip(cfg.vip);
        });
})();
