(function () {
    const mapsGrid = document.getElementById('mapsGrid');
    if (!mapsGrid) return;

    // The bot's public API: live status of each map (player COUNTS only, never names).
    const API = 'https://arka-bot.taila5bb06.ts.net';
    const REFRESCO_MS = 60 * 1000;

    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const icono = n => `<svg aria-hidden="true"><use href="icons.svg#i-${n}"/></svg>`;
    const $ = id => document.getElementById(id);

    let estado = {};          // clave -> { online, jugadores, plazas, nombre }
    let estadoOk = false;     // the API answered at least once
    let todos = [];           // every map, fijos and rotativos
    let tribuMax = 6;

    // ---------- live status ----------
    function badgeOnline(m) {
        const e = m.clave && estado[m.clave];
        if (!e) return '';
        if (!e.online) return '<span class="online apagado"><i class="dot"></i>Apagado</span>';
        const vacio = !e.jugadores ? ' vacio' : '';
        return `<span class="online${vacio}"><i class="dot"></i>${e.jugadores} / ${e.plazas}</span>`;
    }
    function pintarBadges() {
        document.querySelectorAll('[data-clave]').forEach(el => {
            const m = todos.find(x => x.clave === el.dataset.clave);
            const sitio = el.querySelector('.img') || el;
            sitio.querySelector('.online')?.remove();
            if (m) sitio.insertAdjacentHTML('beforeend', badgeOnline(m));
        });
        if (abierto) rellenarEstado(abierto);
    }
    async function cargarEstado() {
        try {
            const r = await fetch(`${API}/public/mapas`, { cache: 'no-store' });
            if (!r.ok) throw new Error(r.status);
            const d = await r.json();
            estado = d.mapas || {};
            estadoOk = true;
        } catch {
            estadoOk = false;
        }
        pintarBadges();
    }

    // ---------- cards ----------
    const tarjeta = (m, tipo) => `
        <button type="button" class="panel map" data-mapa="${esc(m.name)}"${m.clave ? ` data-clave="${esc(m.clave)}"` : ''}>
            <div class="img" style="background-image:url('${esc(m.image)}')"></div>
            <div class="meta"><b>${esc(m.name)}</b><span class="pill${m.badge ? ' gold' : ''}">${esc(m.badge || tipo)}</span></div>
        </button>`;

    function grupo(g) {
        const maps = g.maps || [];
        const activo = maps.find(m => m.badge) || maps[0];
        const resto = maps.filter(m => m !== activo);
        const mini = (m, on) => `
            <button type="button" class="mini ${on ? 'activo' : 'off'}" data-mapa="${esc(m.name)}"${m.clave ? ` data-clave="${esc(m.clave)}"` : ''}
                style="background-image:url('${esc(m.image)}')" aria-label="${esc(m.name)}">
                ${on ? `<span class="pill"><i class="dot" style="width:6px;height:6px;margin-right:6px"></i>${esc(m.badge || 'Activo')}</span>` : ''}
            </button>`;
        return `
            <div class="panel ticks">
                <div class="grp"><span class="mono">${esc(g.label)}</span><span class="pill">Rota cada mes</span></div>
                <div class="pair">${activo ? mini(activo, true) : ''}${resto.map(m => mini(m, false)).join('')}</div>
            </div>`;
    }

    // feature text -> icon
    function iconoDe(texto) {
        const t = texto.toLowerCase();
        if (/punto|hora/.test(t)) return 'clock';
        if (/tienda|cat[aá]logo|dino/.test(t)) return 'dino';
        if (/evento|sorteo/.test(t)) return 'calendar';
        if (/admin|staff/.test(t)) return 'shield';
        if (/tribu|jugador/.test(t)) return 'tribe';
        return 'star';
    }

    // ---------- map popup ----------
    const modal = $('mapaModal');
    let abierto = null;

    function rellenarEstado(m) {
        const live = $('mapaLive');
        const e = m.clave && estado[m.clave];
        live.className = 'live';
        if (!m.clave) {
            live.classList.add('cargando');
            $('mapaEstado').textContent = 'FUERA DE ROTACIÓN';
            $('mapaJugadores').textContent = '— / —';
            $('mapaBarra').style.width = '0';
        } else if (!estadoOk || !e) {
            live.classList.add('cargando');
            $('mapaEstado').textContent = estadoOk ? 'SIN DATOS' : 'CONSULTANDO…';
            $('mapaJugadores').textContent = '— / —';
            $('mapaBarra').style.width = '0';
        } else if (!e.online) {
            live.classList.add('apagado');
            $('mapaEstado').textContent = 'APAGADO';
            $('mapaJugadores').textContent = `0 / ${e.plazas || '—'}`;
            $('mapaBarra').style.width = '0';
        } else {
            $('mapaEstado').textContent = 'EN LÍNEA';
            $('mapaJugadores').textContent = `${e.jugadores} / ${e.plazas}`;
            $('mapaBarra').style.width = `${Math.min(100, Math.round(100 * e.jugadores / (e.plazas || 1)))}%`;
        }
        // in-game name, as the server announces it
        const nombre = e && e.nombre;
        $('mapaServidor').textContent = nombre || '';
        $('mapaCopia').hidden = !nombre;
        $('mapaPaso3').textContent = nombre ? 'Busca el nombre del servidor:' : `Busca «EL ARKA PROHIBIDA» y elige ${m.name}.`;
    }

    // Which maps have a bosses page (Forglar, for example, has none yet).
    let jefesMapas = null;
    fetch('data/jefes.json').then(r => r.json()).then(cfg => {
        jefesMapas = new Set((cfg.maps || []).map(m => String(m.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')));
    }).catch(() => {});

    function abrir(nombre) {
        const m = todos.find(x => x.name === nombre);
        if (!m) return;
        abierto = m;
        $('mapaFoto').style.backgroundImage = `url('${m.image}')`;
        $('mapaNombre').textContent = m.name;
        $('mapaTipo').textContent = m._tipo;
        $('mapaTipo').className = 'pill' + (m.badge ? ' gold' : '');
        $('mapaTribu').textContent = tribuMax;
        // straight to this map's bosses (jefes.js opens it from the #)
        const slug = String(m.name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        $('mapaJefes').href = 'jefes.html#' + slug;
        $('mapaJefes').hidden = jefesMapas !== null && !jefesMapas.has(slug);
        rellenarEstado(m);
        modal.hidden = false;
        modal.querySelector('.close').focus();
    }
    function cerrar() {
        modal.hidden = true;
        abierto = null;
    }
    modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('.close')) cerrar(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) cerrar(); });
    $('mapaCopiar').addEventListener('click', async () => {
        const b = $('mapaCopiar');
        try {
            await navigator.clipboard.writeText($('mapaServidor').textContent);
            b.textContent = 'Copiado';
        } catch {
            b.textContent = 'Cópialo a mano';
        }
        setTimeout(() => { b.textContent = 'Copiar'; }, 1800);
    });
    document.addEventListener('click', e => {
        const t = e.target.closest('[data-mapa]');
        if (t) abrir(t.dataset.mapa);
    });

    // ---------- page ----------
    fetch('data/homepage.json')
        .then(res => res.json())
        .then(home => {
            $('welcomeText').innerHTML = (home.welcomeText || []).map(p => `<p>${esc(p)}</p>`).join('');

            const fijos = home.mapasFijos || [];
            const grupos = home.mapasRotativos || [];
            fijos.forEach(m => { m._tipo = m.badge ? m.badge : 'Mapa fijo'; });
            grupos.forEach(g => (g.maps || []).forEach(m => { m._tipo = m.badge ? m.badge : `Rotativo · ${g.label}`; }));
            todos = [...fijos, ...grupos.flatMap(g => g.maps || [])];

            mapsGrid.innerHTML = fijos.map(m => tarjeta(m, 'Fijo')).join('');
            $('mapsRotativos').innerHTML = grupos.map(grupo).join('');
            $('rotNota').textContent = home.rotativosNota || '';

            // stats from the data: maps, points per hour, players per tribe
            const nRot = grupos.reduce((n, g) => n + (g.maps || []).length, 0);
            $('statMapas').textContent = fijos.length + nRot;
            $('hudMapas').textContent = fijos.length + nRot;
            $('statMapasTxt').textContent = `Mapas · ${fijos.length} fijos + ${nRot} rotativos`;
            const feats = home.features || [];
            const puntos = feats.join(' ').match(/(\d[\d.]*)\s*puntos/i);
            $('statPuntos').textContent = puntos ? puntos[1] : '—';
            const tribu = feats.join(' ').match(/m[áa]ximo\s+(\d+)/i);
            if (tribu) tribuMax = Number(tribu[1]);
            $('statTribu').textContent = tribuMax;

            $('featuresList').innerHTML = feats.map((f, i) => {
                const texto = f.replace(/^[^\p{L}\p{N}]+/u, '');
                return `<div class="panel feature ticks"><span class="num">${String(i + 1).padStart(2, '0')}</span>${icono(iconoDe(texto))}<h3>${esc(texto)}</h3></div>`;
            }).join('');

            $('modList').innerHTML = (home.mods || []).map(m => `
                <div class="panel mod"><img src="${esc(m.icon)}" alt="" loading="lazy"><b>${esc(m.name)}</b></div>`).join('');

            cargarEstado();
            setInterval(cargarEstado, REFRESCO_MS);
        });
})();
