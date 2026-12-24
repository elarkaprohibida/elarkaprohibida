(function () {
    // Events come from Discord's Events feature, through the bot's public API.
    // Used by eventos.html (full calendar) and index.html (next 3, hidden when none).
    const API = 'https://arka-bot.taila5bb06.ts.net';
    const $ = id => document.getElementById(id);
    const tiraPortada = $('proximosEventos');
    const paginaProximos = $('eventosProximos');
    const paginaPasados = $('eventosPasados');
    const calendario = $('heroCalendario');
    const desafioPagina = $('desafioActual');
    const desafioPortada = $('desafioPortada');
    if (!tiraPortada && !paginaProximos && !calendario) return;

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
            <article id="evento-${esc(e.id)}" class="panel ticks evento${pasado ? ' pasado' : ''}${c?.vivo ? ' vivo' : ''}${e.imagen ? '' : ' sin-imagen'}">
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


    // ---------- kinds of event (from words in the Discord event's name) ----------
    const TIPOS = [
        { clave: 'busqueda', nombre: 'Búsqueda', color: '#ffd98a', re: /caja|botin|loot|busca|busqueda|tesoro|huevo|scavenger/ },
        { clave: 'tameo', nombre: 'Tameo', color: '#00ff99', re: /tame|taming|tameo|domar|doma/ },
        { clave: 'carrera', nombre: 'Carreras', color: '#ff8a3d', re: /carrera|racing|race/ },
        { clave: 'sorteo', nombre: 'Sorteos', color: '#c58bff', re: /sorteo|loteria|bingo|rifa|giveaway/ },
        { clave: 'jefe', nombre: 'Jefes', color: '#ff5a6e', re: /jefe|boss|raid|cueva|guardian/ },
        { clave: 'concurso', nombre: 'Concursos', color: '#4fc3f7', re: /concurso|construc|build|base|foto|disfraz/ },
        { clave: 'puntos', nombre: 'Doble puntos', color: '#ffe14d', re: /doble|x2|puntos/ },
        { clave: 'mapas', nombre: 'Mapas', color: '#8db5a4', re: /^cambio de mapas/ }
    ];
    const FIN_DESAFIO = { clave: 'desafio', nombre: 'Fin de desafío', color: '#ff6ec7' };
    const OTRO = { clave: 'otro', nombre: 'Otros', color: '#e4f3ec' };
    const sinAcentos = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const tipoDe = e => e.plazo ? FIN_DESAFIO : TIPOS.find(t => t.re.test(sinAcentos(e.nombre))) || OTRO;

    // Madrid calendar day of a moment, as 'YYYY-MM-DD'.
    const diaDe = d => parte(new Date(d), { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-');

    let calMes = null;          // { y, m } shown
    let calEventos = [];
    let calElegido = null;      // 'YYYY-MM-DD'

    function porDia() {
        const mapa = new Map();
        for (const e of calEventos) {
            const ini = new Date(e.inicio);
            const fin = e.fin ? new Date(e.fin) : ini;
            // An event that spans days gets a dot on each (up to two weeks).
            for (let t = ini.getTime(), n = 0; n < 14; n++, t += 86400000) {
                const k = diaDe(t);
                if (!mapa.has(k)) mapa.set(k, []);
                if (!mapa.get(k).includes(e)) mapa.get(k).push(e);
                if (k >= diaDe(fin)) break;
            }
        }
        return mapa;
    }

    function pintarCalendario() {
        if (!calendario) return;
        const hoyK = diaDe(Date.now());
        if (!calMes) { const [y, m] = hoyK.split('-').map(Number); calMes = { y, m }; }
        const { y, m } = calMes;
        const dias = porDia();
        const primero = new Date(Date.UTC(y, m - 1, 1));
        const enMes = new Date(Date.UTC(y, m, 0)).getUTCDate();
        const hueco = (primero.getUTCDay() + 6) % 7;   // Monday first
        const celdas = [];
        for (let i = 0; i < hueco; i++) celdas.push('<span class="cal-dia vacio"></span>');
        const tiposMes = new Set();
        for (let d = 1; d <= enMes; d++) {
            const k = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const evs = dias.get(k) || [];
            evs.forEach(e => tiposMes.add(tipoDe(e)));
            const puntos = evs.slice(0, 3).map(e => `<i style="background:${tipoDe(e).color}"></i>`).join('');
            celdas.push(`<button type="button" class="cal-dia${k === hoyK ? ' hoy' : ''}${k < hoyK ? ' pasado' : ''}${evs.length ? ' con' : ''}${k === calElegido ? ' elegido' : ''}" data-dia="${k}"${evs.length ? '' : ' tabindex="-1"'} aria-label="${d}${evs.length ? `: ${evs.length} evento${evs.length > 1 ? 's' : ''}` : ''}"><span>${d}</span><span class="cal-puntos">${puntos}</span></button>`);
        }
        const nombreMes = MESES[m - 1];
        const elegidos = calElegido && dias.get(calElegido);
        calendario.innerHTML = `
            <div class="cal-cabecera">
                <button type="button" class="cal-flecha" data-mes="-1" aria-label="Mes anterior">‹</button>
                <span class="mono">// Calendario</span>
                <b>${nombreMes} ${y}</b>
                <button type="button" class="cal-flecha" data-mes="1" aria-label="Mes siguiente">›</button>
            </div>
            <div class="cal-semana">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
            <div class="cal-grid">${celdas.join('')}</div>
            ${elegidos ? `<div class="cal-detalle">${elegidos.map(e => `
                <a ${e.plazo ? `href="${esc(e.url)}" target="_blank" rel="noopener"` : `href="eventos.html#evento-${esc(e.id)}"`}><i style="background:${tipoDe(e).color}"></i><span>${esc(e.nombre)}</span><small>${e.soloFecha ? 'Todo el día' : (e.plazo ? 'Hasta las ' : '') + hora(new Date(e.inicio))}</small></a>`).join('')}</div>` : ''}
            <div class="cal-leyenda">${tiposMes.size
                ? [...tiposMes].map(t => `<span><i style="background:${t.color}"></i>${t.nombre}</span>`).join('')
                : '<span class="cal-nada">Sin eventos este mes</span>'}</div>
            <a class="cal-todo mono" href="eventos.html">Ver todos los eventos →</a>`;
    }

    if (calendario) {
        calendario.addEventListener('click', e => {
            const flecha = e.target.closest('[data-mes]');
            if (flecha) {
                let { y, m } = calMes;
                m += Number(flecha.dataset.mes);
                if (m < 1) { m = 12; y--; } else if (m > 12) { m = 1; y++; }
                calMes = { y, m };
                calElegido = null;
                return pintarCalendario();
            }
            const dia = e.target.closest('.cal-dia.con');
            if (dia) {
                calElegido = calElegido === dia.dataset.dia ? null : dia.dataset.dia;
                pintarCalendario();
            }
        });
    }
    pintarCalendario();


    // ---------- current desafío (latest staff post in #desafíos) ----------
    function desafioHtml(d, corta) {
        const fecha = parte(new Date(d.fecha), { day: 'numeric', month: 'long' });
        return `
            <article class="panel ticks desafio${d.imagen ? '' : ' sin-imagen'}">
                ${d.imagen ? `<img class="desafio-img" src="${esc(d.imagen)}" alt="" loading="lazy">` : ''}
                <div class="desafio-info">
                    <span class="pill gold">Desafío en curso</span>
                    <h3>${esc(d.titulo)}</h3>
                    <p class="evento-cuando mono">Anunciado el ${esc(fecha)}</p>
                    <p class="evento-desc${corta ? ' corta' : ''}">${descripcion(d.texto)}</p>
                    <div class="evento-pie">
                        ${d.participar ? `<a class="btn btn-sm" href="${esc(d.participar)}" target="_blank" rel="noopener">Apuntarme</a>` : ''}
                        <a class="btn btn-sm btn-ghost" href="${esc(d.url)}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="icons.svg#i-discord"/></svg> Ver el anuncio</a>
                    </div>
                </div>
            </article>`;
    }

    let todos = [];
    function pintar(ev, home) {
        const rot = cambioDeMapas(home);
        todos = [...(ev?.proximos || [])];
        if (rot) todos.push(rot);
        todos.sort((a, b) => (cuenta(b).vivo ? 1 : 0) - (cuenta(a).vivo ? 1 : 0) || new Date(a.inicio) - new Date(b.inicio));

        // Desafíos go on the day they end; the link opens the announcement in Discord.
        const plazos = (ev?.plazos || []).map(p => ({ ...p, inicio: p.fin, plazo: true }));
        calEventos = [...todos, ...plazos, ...(ev?.pasados || [])];
        pintarCalendario();

        const desafio = ev?.desafio || null;
        if (desafioPagina) desafioPagina.innerHTML = desafio ? desafioHtml(desafio, false) : '';
        if (desafioPortada) desafioPortada.innerHTML = desafio ? desafioHtml(desafio, true) : '';
        if (tiraPortada) {
            const lista = $('proximosEventosLista');
            if (!todos.length && !desafio) { tiraPortada.hidden = true; return; }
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
        // Coming from the homepage calendar (eventos.html#evento-…): the cards
        // weren't there when the browser looked for the anchor.
        if (paginaProximos && location.hash.startsWith('#evento-') && !pintar.saltado) {
            const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
            if (el) { pintar.saltado = true; el.classList.add('resaltado'); el.scrollIntoView({ block: 'center' }); }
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
