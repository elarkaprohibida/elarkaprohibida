(function () {
    // Events come from Discord's Events feature, through the bot's public API.
    // Used by eventos.html (full calendar) and index.html (next 3, hidden when none).
    const API = 'https://arka-bot.taila5bb06.ts.net';
    const $ = id => document.getElementById(id);
    const tiraPortada = $('proximosEventos');
    const paginaProximos = $('eventosProximos');
    const paginaPasados = $('eventosPasados');
    if (!tiraPortada && !paginaProximos) return;

    const TZ = 'Europe/Madrid';
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    // Discord's markdown, the common bits: **bold**, *italic*, __underline__, # titles, links.
    function descripcion(texto) {
        return esc(texto)
            .replace(/^#{1,3}\s+(.+)$/gm, '<b>$1</b>')
            .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
            .replace(/__(.+?)__/g, '<u>$1</u>')
            .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
            .replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
            .replace(/\n/g, '<br>');
    }

    const parte = (d, opts) => new Intl.DateTimeFormat('es-ES', { timeZone: TZ, ...opts }).format(d);
    const hora = d => parte(d, { hour: '2-digit', minute: '2-digit' });

    function cuenta(e, ahora = Date.now()) {
        const inicio = new Date(e.inicio).getTime();
        const fin = e.fin ? new Date(e.fin).getTime() : null;
        if (e.activo || (inicio <= ahora && (!fin || ahora < fin) && !e.soloFecha)) return { txt: 'En curso', vivo: true };
        let min = Math.max(0, Math.round((inicio - ahora) / 60000));
        if (e.soloFecha) {
            const dias = Math.ceil(min / 1440);
            return { txt: dias <= 0 ? 'Hoy' : dias === 1 ? 'Mañana' : `En ${dias} días` };
        }
        const d = Math.floor(min / 1440); min -= d * 1440;
        const h = Math.floor(min / 60); min -= h * 60;
        if (d >= 1) return { txt: `En ${d} d${h ? ` ${h} h` : ''}` };
        if (h >= 1) return { txt: `En ${h} h ${min} min` };
        return { txt: `En ${min} min` };
    }

    function cuando(e) {
        const ini = new Date(e.inicio);
        const dia = parte(ini, { weekday: 'long', day: 'numeric', month: 'long' });
        if (e.soloFecha) return dia;
        if (!e.fin) return `${dia} · ${hora(ini)}`;
        const fin = new Date(e.fin);
        const mismoDia = parte(ini, { dateStyle: 'short' }) === parte(fin, { dateStyle: 'short' });
        return mismoDia
            ? `${dia} · ${hora(ini)} – ${hora(fin)}`
            : `${dia} ${hora(ini)} → ${parte(fin, { weekday: 'long', day: 'numeric', month: 'long' })} ${hora(fin)}`;
    }

    function tarjeta(e, { pasado = false, corta = false } = {}) {
        const ini = new Date(e.inicio);
        const c = pasado ? null : cuenta(e);
        return `
            <article class="panel ticks evento${pasado ? ' pasado' : ''}${c?.vivo ? ' vivo' : ''}${e.imagen ? '' : ' sin-imagen'}">
                ${e.imagen ? `<img class="evento-img" src="${esc(e.imagen)}" alt="" loading="lazy">` : ''}
                <div class="evento-cuerpo">
                    <div class="evento-fecha"><b>${parte(ini, { day: 'numeric' })}</b><span>${parte(ini, { month: 'short' }).replace('.', '')}</span></div>
                    <div class="evento-info">
                        ${c ? `<span class="pill${c.vivo ? '' : ' gold'} evento-cuenta" data-cuenta="${esc(e.id)}">${c.vivo ? '<i class="dot"></i> ' : ''}${c.txt}</span>` : ''}
                        <h3>${esc(e.nombre)}</h3>
                        <p class="evento-cuando mono">${esc(cuando(e))}${e.lugar ? ` · ${esc(e.lugar)}` : ''}</p>
                        ${e.descripcion ? `<p class="evento-desc${corta ? ' corta' : ''}">${descripcion(e.descripcion)}</p>` : ''}
                        ${!pasado && (e.url || e.interesados) ? `<div class="evento-pie">
                            ${e.url ? `<a class="btn btn-sm btn-discord" href="${esc(e.url)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="icons.svg#i-discord"/></svg> Ver en Discord</a>` : ''}
                            ${e.interesados ? `<span class="mono">${e.interesados} interesado${e.interesados === 1 ? '' : 's'}</span>` : ''}
                        </div>` : ''}
                    </div>
                </div>
            </article>`;
    }

    // The monthly map change, from the "Activo en <mes>" badges in data/homepage.json:
    // each group has two maps that take turns, and the change is on the 1st.
    function cambioDeMapas(home) {
        const grupos = home?.mapasRotativos || [];
        if (!grupos.length) return null;
        const hoy = new Date(parte(new Date(), { year: 'numeric' }) + '-' + parte(new Date(), { month: '2-digit' }) + '-01T00:00:00');
        const mesActual = hoy.getMonth();
        const llegan = [];
        let mesCambio = null;
        for (const g of grupos) {
            const activo = g.maps.find(m => /activo en/i.test(m.badge || ''));
            if (!activo || g.maps.length !== 2) return null;
            const mes = MESES.indexOf((activo.badge.match(/activo en\s+(\w+)/i)?.[1] || '').toLowerCase());
            if (mes < 0) return null;
            const otro = g.maps.find(m => m !== activo);
            if (mes === mesActual) { llegan.push(otro.name); mesCambio = (mesActual + 1) % 12; }
            else if (mes === (mesActual + 1) % 12) { llegan.push(activo.name); mesCambio = mes; }
            else return null;
        }
        if (mesCambio === null) return null;
        const anio = hoy.getFullYear() + (mesCambio < mesActual ? 1 : 0);
        const lista = llegan.length > 1 ? `${llegan.slice(0, -1).join(', ')} y ${llegan.at(-1)}` : llegan[0];
        return {
            id: 'rotacion',
            nombre: 'Cambio de mapas rotativos',
            descripcion: `Llegan **${lista}**.`,
            inicio: `${anio}-${String(mesCambio + 1).padStart(2, '0')}-01T00:00:00+01:00`,
            soloFecha: true,
            lugar: 'Todos los grupos'
        };
    }

    let todos = [];
    function pintar(ev, home) {
        const rot = cambioDeMapas(home);
        todos = [...(ev?.proximos || [])];
        if (rot) todos.push(rot);
        todos.sort((a, b) => (cuenta(b).vivo ? 1 : 0) - (cuenta(a).vivo ? 1 : 0) || new Date(a.inicio) - new Date(b.inicio));

        if (tiraPortada) {
            const lista = $('proximosEventosLista');
            if (!todos.length) { tiraPortada.hidden = true; return; }
            lista.innerHTML = todos.slice(0, 3).map(e => tarjeta(e, { corta: true })).join('');
            tiraPortada.hidden = false;
        }
        if (paginaProximos) {
            const sinBot = ev ? '' : '<p class="panel">Ahora mismo no se pueden cargar los eventos de Discord. Míralos allí directamente.</p>';
            paginaProximos.innerHTML = sinBot + (todos.length
                ? todos.map(e => tarjeta(e)).join('')
                : ev ? `<div class="panel ticks evento-vacio"><h3>No hay eventos programados ahora mismo</h3><p>Los anunciamos en Discord: entra para enterarte el primero.</p><a class="btn btn-discord btn-sm" data-discord-href target="_blank" rel="noopener"><svg aria-hidden="true"><use href="icons.svg#i-discord"/></svg> Unirse al Discord</a></div>` : '');
            const invite = document.querySelector('header [data-discord-href]')?.href;
            if (invite) paginaProximos.querySelectorAll('[data-discord-href]').forEach(a => { a.href = invite; });
        }
        if (paginaPasados) {
            const pasados = ev?.pasados || [];
            $('eventosPasadosBloque').hidden = !pasados.length;
            paginaPasados.innerHTML = pasados.map(e => tarjeta(e, { pasado: true, corta: true })).join('');
        }
    }

    // Countdowns tick every 30 s without asking the bot again.
    setInterval(() => {
        document.querySelectorAll('[data-cuenta]').forEach(el => {
            const e = todos.find(x => x.id === el.dataset.cuenta);
            if (!e) return;
            const c = cuenta(e);
            el.innerHTML = `${c.vivo ? '<i class="dot"></i> ' : ''}${c.txt}`;
            el.classList.toggle('gold', !c.vivo);
        });
    }, 30000);

    const home = fetch('data/homepage.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => null);
    async function cargar() {
        let ev = null;
        try {
            const r = await fetch(`${API}/public/eventos`, { cache: 'no-store' });
            if (r.ok) ev = await r.json();
        } catch (e) { /* the bot is down: show what we can */ }
        pintar(ev, await home);
    }
    cargar();
    setInterval(() => { if (document.visibilityState === 'visible') cargar(); }, 5 * 60000);
})();
