(function () {
    const root = document.getElementById('loteria');
    if (!root) return;

    // Results come from data/loteria.json (newest draw first).
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const num = n => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const NOMBRE = { gordo: 'El Gordo', segundo: 'Segundo', tercero: 'Tercero', cuarto: 'Cuarto', pedrea: 'Pedrea' };
    const ic = n => `<svg aria-hidden="true"><use href="icons.svg#i-${n}"/></svg>`;

    const sorteo = (s, i) => {
        const grandes = s.premios.filter(p => p.tipo !== 'pedrea');
        const pedrea = s.premios.filter(p => p.tipo === 'pedrea');
        const r = s.reintegro;
        return `
        <section class="loteria-sorteo">
            ${i > 0 ? `<div class="mono-strip"><span class="mono">// ${esc(s.titulo)}</span><div class="rule"></div></div>` : ''}
            ${s.imagen ? `<img class="poster" src="${esc(s.imagen)}" alt="${esc(s.titulo)}: el Gordo ${esc(s.premios[0]?.numero)}">` : ''}
            <div class="stats">
                <div class="stat">${ic('ticket')}<div><b>${num(s.decimos)}</b><span>Décimos vendidos</span></div></div>
                <div class="stat">${ic('tribe')}<div><b>${num(s.jugadores)}</b><span>Jugadores</span></div></div>
                <div class="stat">${ic('gem')}<div><b>${num(s.bote)}</b><span>Arkoins en premios</span></div></div>
                <div class="stat">${ic('trophy')}<div><b>${num(s.repartido)}</b><span>Repartidos entre ${num(s.ganadores)}</span></div></div>
            </div>
            <div class="prizes">
                ${grandes.map(p => `
                <div class="panel prize ticks${p.tipo === 'gordo' ? ' gordo' : ''}">
                    <div class="t">${esc(NOMBRE[p.tipo] || p.tipo)}</div>
                    <div class="n">${esc(p.numero)}</div>
                    <div class="p">${esc(p.jugador)}</div>
                    <div class="a">${num(p.arkoins)} Arkoins</div>
                </div>`).join('')}
            </div>
            ${pedrea.length || r?.decimos?.length ? `
            <div class="two">
                ${pedrea.length ? `
                <div class="panel ticks">
                    <span class="mono">// Pedrea</span>
                    <h3>${num(pedrea.length)} números premiados</h3>
                    <div class="pedrea">
                        ${pedrea.map(p => `<div><b>${esc(p.numero)}</b>${esc(p.jugador)}<em>${num(p.arkoins)}</em></div>`).join('')}
                    </div>
                </div>` : ''}
                ${r?.decimos?.length ? `
                <div class="panel ticks">
                    <span class="mono">// Reintegro</span>
                    <h3>Acabados en ${esc(r.terminacion)} · ${num(r.arkoins)} Arkoins</h3>
                    <div class="reint">
                        ${r.decimos.map(d => `<span><b>${esc(d.numero)}</b>${esc(d.jugador)}</span>`).join('')}
                    </div>
                </div>` : ''}
            </div>` : ''}
        </section>`;
    };

    fetch('data/loteria.json')
        .then(res => res.json())
        .then(cfg => {
            const sorteos = cfg.sorteos || [];
            const intro = document.getElementById('pageIntro');
            if (intro && sorteos[0]) intro.textContent = `${sorteos[0].titulo}: resultados del sorteo celebrado el ${sorteos[0].fecha} en nuestro Discord. ¡Enhorabuena a los premiados!`;
            root.innerHTML = sorteos.length
                ? sorteos.map(sorteo).join('')
                : '<p class="shop-empty">Todavía no se ha celebrado ningún sorteo.</p>';
        })
        .catch(() => {
            root.innerHTML = '<p class="shop-empty">No se pudieron cargar los resultados. Prueba a recargar la página.</p>';
        });
})();
