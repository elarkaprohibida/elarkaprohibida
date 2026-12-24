(function () {
    // The bot's public API: live status of each map (player COUNTS only, never names).
    const API = 'https://arka-bot.taila5bb06.ts.net';
    const $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    async function copiar(texto, boton) {
        try {
            await navigator.clipboard.writeText(texto);
        } catch (e) {
            const t = document.createElement('textarea');
            t.value = texto;
            document.body.appendChild(t);
            t.select();
            document.execCommand('copy');
            t.remove();
        }
        const antes = boton.innerHTML;
        boton.classList.add('copiado');
        boton.textContent = 'Copiado';
        setTimeout(() => { boton.innerHTML = antes; boton.classList.remove('copiado'); }, 1500);
    }
    const ICONO_COPIAR = '<svg aria-hidden="true"><use href="icons.svg#i-copy"/></svg>';

    // ---------- steps, quick facts and questions (data/unirse.json) ----------
    fetch('data/unirse.json', { cache: 'no-cache' })
        .then(r => r.json())
        .then(cfg => {
            $('unirseIntro').textContent = cfg.intro || '';
            $('unirseDatos').innerHTML = (cfg.datos || []).map(d => `<span class="pill">${esc(d)}</span>`).join('');

            const boton = b => b.discord
                ? `<a class="btn btn-discord btn-sm" data-discord-href target="_blank" rel="noopener"><svg aria-hidden="true"><use href="icons.svg#i-discord"/></svg> ${esc(b.texto)}</a>`
                : `<a class="btn btn-sm${b.ghost ? ' btn-ghost' : ''}" href="${esc(b.href)}">${esc(b.texto)}</a>`;

            $('unirsePasos').innerHTML = cfg.pasos.map((p, i) => `
                <li class="panel ticks paso">
                    <span class="paso-num">${String(i + 1).padStart(2, '0')}</span>
                    <div class="paso-cuerpo">
                        <h2>${p.titulo}</h2>
                        ${(p.texto || []).map(t => `<p>${t}</p>`).join('')}
                        ${p.copiar ? `<div class="copiar-fila"><code class="buscar">${esc(cfg.buscar)}</code><button type="button" class="btn btn-sm" data-copiar="${esc(cfg.buscar)}">${ICONO_COPIAR} Copiar</button></div>` : ''}
                        ${p.nota ? `<p class="paso-nota">${p.nota}</p>` : ''}
                        ${p.imagen ? `<img class="paso-img" src="${esc(p.imagen)}" alt="" loading="lazy">` : ''}
                        ${p.botones?.length ? `<div class="paso-botones">${p.botones.map(boton).join('')}</div>` : ''}
                    </div>
                </li>`).join('');

            $('unirsePreguntas').innerHTML = (cfg.preguntas || []).map(q => `
                <details class="panel pregunta">
                    <summary>${q.q}</summary>
                    <p>${q.a}</p>
                </details>`).join('');

            // site.js filled the Discord links before these buttons existed.
            const invite = document.querySelector('header [data-discord-href]')?.href;
            if (invite) document.querySelectorAll('#unirsePasos [data-discord-href]').forEach(a => { a.href = invite; });
        })
        .catch(() => {
            $('unirsePasos').innerHTML = '<li class="panel">No se pudieron cargar los pasos. Recarga la página.</li>';
        });

    document.addEventListener('click', e => {
        const b = e.target.closest('[data-copiar]');
        if (b) copiar(b.dataset.copiar, b);
    });

    // ---------- live server list ----------
    const lista = $('unirseServidores');
    async function cargarServidores() {
        try {
            const r = await fetch(`${API}/public/mapas`, { cache: 'no-store' });
            if (!r.ok) throw new Error(r.status);
            const { mapas } = await r.json();
            const filas = Object.values(mapas).filter(m => m.nombre)
                .map(m => ({ ...m, vip: /vip/i.test(m.nombre) }))
                .sort((a, b) => a.vip - b.vip || b.online - a.online || a.nombre.localeCompare(b.nombre));
            if (!filas.length) throw new Error('vacío');
            lista.innerHTML = filas.map(m => `
                <div class="panel servidor${m.online ? '' : ' off'}">
                    <i class="dot" title="${m.online ? 'En línea' : 'Desconectado'}"></i>
                    <div class="servidor-info">
                        <code>${esc(m.nombre)}</code>
                        <small class="mono">${m.online ? `${m.jugadores}${m.plazas ? ` / ${m.plazas}` : ''} jugadores` : 'Desconectado'}${m.vip ? ' · <b class="vip">VIP · con contraseña</b>' : ''}</small>
                    </div>
                    <button type="button" class="btn btn-ghost btn-sm" data-copiar="${esc(m.nombre)}" aria-label="Copiar el nombre">${ICONO_COPIAR} Copiar</button>
                </div>`).join('');
        } catch (e) {
            if (!lista.querySelector('.servidor')) {
                lista.innerHTML = '<p class="panel">Ahora mismo no se puede ver el estado de los mapas. Busca <b>ARKA PROHIBIDA</b> en el juego y te saldrán todos.</p>';
            }
        }
    }
    cargarServidores();
    setInterval(() => { if (document.visibilityState === 'visible') cargarServidores(); }, 60000);
})();
