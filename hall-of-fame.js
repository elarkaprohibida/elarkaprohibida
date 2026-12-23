(function () {
    const featBox = document.getElementById('eventoDestacado');
    const list = document.getElementById('eventsList');
    if (!featBox || !list) return;

    // Text comes from data/hall-of-fame.json (edited from the bot's panel).
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const url = t => esc(String(t || '').replace(/['()\\]/g, c => '\\' + c));
    const ORDER = ['gold', 'silver', 'bronze'];
    const MEDALLA = { gold: '1', silver: '2', bronze: '3' };
    const fecha = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
    const ganadores = e => [...(e.winners || [])].sort((a, b) => ORDER.indexOf(a.position) - ORDER.indexOf(b.position));

    let eventos = [];

    function destacado(e, esUltimo) {
        const podio = ganadores(e).map(w => `
            <div class="place ${esc(w.position)}"><i class="medal">${MEDALLA[w.position] || '3'}</i><b>${esc(w.player)}</b><span>${esc(w.prize)}</span></div>`).join('');
        const chips = (e.participants || []).map(p => `<span>${esc(p)}</span>`).join('');
        featBox.innerHTML = `
            <div class="panel feat ticks">
                <div class="pic" ${e.image ? `style="background-image:url('${url(e.image)}')"` : ''}>
                    <span class="pill gold">${esUltimo ? 'Último evento' : 'Evento'}</span>
                </div>
                <div class="info">
                    <span class="mono">// ${esc(fecha(e.date))}</span>
                    <h2>${esc(e.title)}</h2>
                    ${e.description ? `<p>${esc(e.description)}</p>` : ''}
                    ${podio ? `<div class="podio">${podio}</div>` : ''}
                    ${chips ? `<div class="chips">${chips}</div>` : ''}
                </div>
            </div>`;
    }

    function tarjetas(sin) {
        const resto = eventos.filter((_, i) => i !== sin);
        document.getElementById('eventosTitulo').hidden = !resto.length;
        list.innerHTML = resto.map(e => {
            const w = ganadores(e);
            const i = eventos.indexOf(e);
            return `
            <button type="button" class="panel ev" data-i="${i}">
                <div class="pic" ${e.image ? `style="background-image:url('${url(e.image)}')"` : ''}></div>
                <div class="txt">
                    <span class="mono">${esc(fecha(e.date))}</span>
                    <h3>${esc(e.title)}</h3>
                    ${w.length ? `<div class="win"><i></i>${esc(w[0].player)}${w.length > 1 ? ` y ${w.length - 1} más` : ''}</div>` : ''}
                </div>
            </button>`;
        }).join('');
    }

    function ver(i) {
        destacado(eventos[i], i === 0);
        tarjetas(i);
    }

    list.addEventListener('click', ev => {
        const card = ev.target.closest('.ev');
        if (!card) return;
        ver(Number(card.dataset.i));
        featBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    fetch('data/hall-of-fame.json')
        .then(res => res.json())
        .then(cfg => {
            const intro = document.getElementById('pageIntro');
            if (intro) intro.textContent = cfg.intro || '';

            // Newest first, whatever order the panel saved them in.
            eventos = [...(cfg.events || [])].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
            if (!eventos.length) {
                featBox.innerHTML = '<p class="shop-empty">Aún no hay eventos registrados.</p>';
                document.getElementById('eventosTitulo').hidden = true;
                return;
            }
            ver(0);
        })
        .catch(() => {
            featBox.innerHTML = '<p class="shop-empty">No se pudieron cargar los eventos. Prueba a recargar la página.</p>';
        });
})();
