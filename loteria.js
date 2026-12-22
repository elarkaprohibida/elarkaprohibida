(function () {
    const root = document.getElementById('loteria');
    if (!root) return;

    // Results come from data/loteria.json (newest draw first).
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const num = n => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const NOMBRE = { gordo: 'El Gordo', segundo: 'Segundo premio', tercero: 'Tercer premio', cuarto: 'Cuarto premio', pedrea: 'Pedrea' };
    const ICONO = { gordo: '🥇', segundo: '🥈', tercero: '🥉', cuarto: '🎁', pedrea: '🎱' };

    const premio = p => `
        <div class="box loteria-premio loteria-${esc(p.tipo)}">
            <span class="loteria-icono">${ICONO[p.tipo] || '🎫'}</span>
            <span class="loteria-tipo">${esc(NOMBRE[p.tipo] || p.tipo)}</span>
            <span class="loteria-numero">${esc(p.numero)}</span>
            <span class="loteria-jugador">${esc(p.jugador)}</span>
            <span class="loteria-arkoins">${num(p.arkoins)} Arkoins</span>
        </div>`;

    const sorteo = s => {
        const grandes = s.premios.filter(p => p.tipo !== 'pedrea');
        const pedrea = s.premios.filter(p => p.tipo === 'pedrea');
        const r = s.reintegro;
        return `
        <section class="loteria-sorteo">
            ${s.imagen ? `<img class="loteria-cartel" src="${esc(s.imagen)}" alt="${esc(s.titulo)}: el Gordo ${esc(s.premios[0]?.numero)}">` : ''}
            <div class="box">
                <h2>🎄 ${esc(s.titulo)}</h2>
                <p>Sorteo celebrado el ${esc(s.fecha)} en nuestro Discord. ¡Enhorabuena a todos los premiados y gracias por jugar! 🎅</p>
                <div class="loteria-datos">
                    <div><strong>${num(s.decimos)}</strong><span>décimos vendidos</span></div>
                    <div><strong>${num(s.jugadores)}</strong><span>jugadores</span></div>
                    <div><strong>${num(s.bote)}</strong><span>Arkoins en premios</span></div>
                    <div><strong>${num(s.repartido)}</strong><span>repartidos entre ${num(s.ganadores)} jugadores</span></div>
                </div>
            </div>
            <div class="loteria-premios">${grandes.map(premio).join('')}</div>
            ${pedrea.length ? `
            <div class="box">
                <h2>🎱 Pedrea</h2>
                <div class="loteria-pedrea">
                    ${pedrea.map(p => `<div><span class="loteria-numero">${esc(p.numero)}</span><span>${esc(p.jugador)}</span><span class="loteria-arkoins">${num(p.arkoins)}</span></div>`).join('')}
                </div>
            </div>` : ''}
            ${r && r.decimos?.length ? `
            <div class="box">
                <h2>🔄 Reintegro</h2>
                <p>Los décimos acabados en <strong>${esc(r.terminacion)}</strong> recuperan sus ${num(r.arkoins)} Arkoins (${num(r.decimos.length)} décimos).</p>
                <div class="loteria-reintegros">
                    ${r.decimos.map(d => `<span><b>${esc(d.numero)}</b> ${esc(d.jugador)}</span>`).join('')}
                </div>
            </div>` : ''}
        </section>`;
    };

    fetch('data/loteria.json')
        .then(res => res.json())
        .then(cfg => {
            const sorteos = cfg.sorteos || [];
            root.innerHTML = sorteos.length
                ? sorteos.map(sorteo).join('')
                : '<p class="shop-empty">Todavía no se ha celebrado ningún sorteo.</p>';
        })
        .catch(() => {
            root.innerHTML = '<p class="shop-empty">No se pudieron cargar los resultados. Prueba a recargar la página.</p>';
        });
})();
