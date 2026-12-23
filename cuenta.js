(function () {
    const root = document.getElementById('cuenta');
    if (!root) return;

    const API = 'https://arka-bot.taila5bb06.ts.net';
    const TOKEN_KEY = 'arkaCuentaToken';

    const ERRORES = {
        cancelado: 'Has cancelado el inicio de sesión.',
        state: 'Algo falló, inténtalo de nuevo.',
        discord: 'Algo falló, inténtalo de nuevo.'
    };

    function getToken() {
        try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; }
    }

    function setToken(token) {
        try { localStorage.setItem(TOKEN_KEY, token); } catch (e) { /* sin almacenamiento */ }
    }

    function clearToken() {
        try { localStorage.removeItem(TOKEN_KEY); } catch (e) { /* sin almacenamiento */ }
    }

    function esc(value) {
        return String(value ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }

    function formatDate(iso) {
        const d = new Date(iso);
        return isNaN(d) ? esc(iso) : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    // Token o error que devuelve el bot tras el login con Discord
    let mensaje = '';
    const hash = new URLSearchParams(location.hash.slice(1));
    if (hash.has('token')) {
        setToken(hash.get('token'));
    } else if (hash.has('error')) {
        mensaje = ERRORES[hash.get('error')] || ERRORES.discord;
    }
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);

    function renderLogin(msg) {
        root.innerHTML = `
            <div class="box cuenta-login">
                <h2>🔐 Entra con tu cuenta de Discord</h2>
                <p>Consulta tu cuenta de ARK vinculada, tus Arkoins, tu VIP, tu tribu y tu nevera.</p>
                ${msg ? `<p class="cuenta-aviso">${esc(msg)}</p>` : ''}
                <a class="btn discord-btn" href="${API}/cuenta/login">Entrar con Discord</a>
            </div>
        `;
    }

    function renderLoading() {
        root.innerHTML = `
            <div class="box cuenta-login">
                <div class="cuenta-spinner"></div>
                <p>Cargando tu cuenta...</p>
            </div>
        `;
    }

    function discordHeader(discord) {
        return `
            <img class="cuenta-avatar" src="${esc(discord.avatar)}" alt="">
            <div class="cuenta-discord-name">${esc(discord.name)}</div>
        `;
    }

    function logoutButton() {
        return '<button class="cuenta-link-btn" data-action="logout">Cerrar sesión</button>';
    }

    const numero = n => Number(n || 0).toLocaleString('es-ES', { useGrouping: 'always' });

    function tiempo(ms) {
        const min = Math.ceil(ms / 60000);
        if (min < 60) return `${min} min`;
        return `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
    }

    // Arkoins Prohibidas (!work, casino, bingo...). Van por la cuenta de Discord.
    function arkoinsCard(a) {
        if (!a) return '';
        return `
            <div class="box cuenta-arkoins">
                <img src="images/arkoin.png" alt="" width="72" height="72">
                <div class="cuenta-arkoins-saldo">
                    <h2>Arkoins Prohibidas</h2>
                    <p>${numero(a.saldo)}</p>
                </div>
                <dl>
                    <div><dt>Puesto en el top</dt><dd>${a.puesto ? `#${numero(a.puesto)}` : '—'}</dd></div>
                    <div><dt>Trabajos hechos</dt><dd>${numero(a.trabajos)}</dd></div>
                    <div><dt>Próximo <code>!work</code></dt><dd>${a.esperaMs > 0 ? `en ${tiempo(a.esperaMs)}` : '¡Ya puedes!'}</dd></div>
                </dl>
            </div>
        `;
    }

    // Lotería Prohibida de Navidad: los décimos del jugador (van por Discord).
    // null: no hay lotería ahora mismo, no se muestra nada.
    function loteriaCard(l) {
        if (!l) return '';
        const sorteando = l.estado === 'sorteando';
        const body = l.numeros.length ? `
                <p class="cuenta-muted">${l.numeros.length === 1 ? 'Tu décimo' : `Tus ${l.numeros.length} décimos`}</p>
                <div class="cuenta-decimos">
                    ${l.numeros.map(n => `<span class="cuenta-decimo">${esc(n)}</span>`).join('')}
                </div>
            `
            : sorteando ? '<p class="cuenta-muted">No compraste décimos para este sorteo.</p>'
            : '<p class="cuenta-muted">Todavía no tienes décimos. Cómpralos en Discord con <code>!loteria</code>.</p>';
        return `
            <div class="box cuenta-loteria">
                <h2>🎄 Lotería Prohibida de Navidad</h2>
                <p>${sorteando ? '🎱 ¡El sorteo está en marcha en Discord!' : `Sorteo el ${esc(l.fecha)} · décimo a ${numero(l.precio)} Arkoins`}</p>
                ${body}
            </div>
        `;
    }

    // Live player counts per map (counts only, from the bot), with the map
    // the player is on highlighted. Filled in after the page is drawn.
    function mapasCard() {
        return `
            <div class="box cuenta-mapas">
                <div class="cuenta-mapas-head"><h2>Mapas ahora</h2><span class="cuenta-mapas-total" id="cuentaMapasTotal"></span></div>
                <div class="cuenta-mapas-lista" id="cuentaMapas"><p class="cuenta-muted">Consultando los servidores…</p></div>
                <a class="cuenta-mapas-ver" href="index.html#mapas">Ver todos los mapas</a>
            </div>
        `;
    }

    async function cargarMapas(onlineEn) {
        const lista = document.getElementById('cuentaMapas');
        if (!lista) return;
        try {
            const [estado, home] = await Promise.all([
                fetch(`${API}/public/mapas`, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
                fetch('data/homepage.json').then(r => r.json())
            ]);
            const mapas = [...(home.mapasFijos || []), ...(home.mapasRotativos || []).flatMap(g => g.maps || g.mapas || [])]
                .filter(m => m.clave && estado.mapas[m.clave])
                .map(m => ({ name: m.name, ...estado.mapas[m.clave] }));
            if (!mapas.length) throw new Error('sin mapas');
            const aqui = m => onlineEn && m.name.toLowerCase() === String(onlineEn).toLowerCase();
            mapas.sort((a, b) => (aqui(b) - aqui(a)) || (b.jugadores - a.jugadores) || a.name.localeCompare(b.name));
            const total = mapas.reduce((n, m) => n + (m.online ? m.jugadores : 0), 0);
            document.getElementById('cuentaMapasTotal').textContent = `${numero(total)} en línea`;
            lista.innerHTML = mapas.map(m => {
                const pct = m.online && m.plazas ? Math.min(100, Math.round(m.jugadores / m.plazas * 100)) : 0;
                return `
                    <div class="cuenta-mapa${aqui(m) ? ' aqui' : ''}${m.online ? '' : ' apagado'}">
                        <i class="dot"></i>
                        <span class="nombre">${esc(m.name)}${aqui(m) ? ' <em>Estás aquí</em>' : ''}</span>
                        <span class="barra"><i style="width:${pct}%"></i></span>
                        <b>${m.online ? `${numero(m.jugadores)}/${numero(m.plazas)}` : 'Apagado'}</b>
                    </div>`;
            }).join('');
        } catch (e) {
            lista.innerHTML = '<p class="cuenta-muted">No se pudo consultar el estado de los mapas.</p>';
        }
    }

    function renderNoVinculado(data) {
        root.innerHTML = `
            <div class="cuenta-top">
            <div class="box cuenta-header">
                ${discordHeader(data.discord)}
                <p class="cuenta-aviso">Tu Discord todavía no está vinculado a ninguna cuenta de ARK.</p>
                <p>Ve al canal de vincular en Discord, pulsa <strong>🎯 Vincular</strong> y escribe en el chat
                del juego el comando que te dé el bot (<code>!link CÓDIGO</code>).</p>
                <button class="btn" data-action="reload">Volver a comprobar</button>
                <div>${logoutButton()}</div>
            </div>

            ${arkoinsCard(data.arkoins)}
            ${mapasCard()}
            </div>
            ${loteriaCard(data.loteria)}
        `;
        cargarMapas(null);
    }

    function noDisponible() {
        return '<p class="cuenta-muted">No disponible ahora mismo</p>';
    }

    function vipCard(vip, sinDatos) {
        let body;
        if (sinDatos.includes('vip')) {
            body = noDisponible();
        } else if (!vip) {
            body = '<p class="cuenta-muted">Sin VIP</p>';
        } else if (vip.estado === 'staff') {
            body = `
                <p class="cuenta-big">Staff</p>
                <span class="cuenta-badge cuenta-badge-staff">Acceso de staff</span>
                ${contrasenasVip(vip)}
            `;
        } else {
            const estados = {
                activo: '',
                pronto: '<span class="cuenta-badge cuenta-badge-warn">Vence pronto</span>',
                expirado: '<span class="cuenta-badge cuenta-badge-bad">Caducado</span>'
            };
            body = `
                <p class="cuenta-big">${esc(vip.plan)}</p>
                ${estados[vip.estado] || ''}
                <p>Desde ${esc(vip.inicio)} · expira ${esc(vip.expira)}</p>
                ${vip.estado !== 'expirado' ? `<p>${esc(vip.diasRestantes)} días restantes</p>` : ''}
                ${contrasenasVip(vip)}
            `;
        }
        const cls = vip && !sinDatos.includes('vip') ? ` cuenta-vip-${esc(vip.estado)}` : '';
        return `<div class="box cuenta-card${cls}"><h2>👑 VIP</h2>${body}</div>`;
    }

    // Banner at the top when a paid-up VIP has fewer than 5 days left.
    function avisoVence(vip, sinDatos) {
        if (sinDatos.includes('vip') || !vip || vip.estado === 'staff' || vip.estado === 'expirado') return '';
        const dias = Number(vip.diasRestantes);
        if (!Number.isFinite(dias) || dias < 0 || dias >= 5) return '';
        const cuando = dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`;
        return `
            <div class="box cuenta-vence">
                ⏳ <strong>Tu VIP caduca ${cuando}</strong> (${esc(vip.expira)}).
                Habla con el staff en Discord para renovarlo y no perder el acceso.
            </div>
        `;
    }

    // Server passwords for the maps of the plan, while the VIP is active.
    // undefined: expired (nothing to show); null: couldn't be read right now.
    function contrasenasVip(vip) {
        const c = vip.contrasenas;
        if (c === undefined) return '';
        if (c === null) return '<p class="cuenta-muted">Contraseñas no disponibles ahora mismo</p>';
        if (!c.mapas.length) {
            return '<p class="cuenta-muted">Pide la contraseña de tu mapa al staff en Discord</p>';
        }
        return `
            <div class="cuenta-contrasenas">
                <p class="cuenta-muted">🔑 Contraseñas${c.mes ? ` de ${esc(c.mes.toLowerCase())}` : ''}</p>
                ${c.mapas.map(m => `
                    <p>${esc(m.mapa)}<br><button class="cuenta-pin" data-action="pin" data-pin="${esc(m.password)}"
                        title="Pulsa para mostrar">••••</button></p>
                `).join('')}
            </div>
        `;
    }

    function tribuCard(tribu, sinDatos) {
        const body = sinDatos.includes('tribu') ? noDisponible()
            : tribu ? `<p class="cuenta-big">${esc(tribu)}</p>`
            : '<p class="cuenta-muted">No tienes tribu registrada</p>';
        return `<div class="box cuenta-card"><h2>🏰 Tribu</h2>${body}</div>`;
    }

    function neveraCard(nevera, sinDatos) {
        const body = sinDatos.includes('nevera') ? noDisponible()
            : nevera ? `
                <p class="cuenta-big">Nº ${esc(nevera.numero)}</p>
                <p>PIN: <button class="cuenta-pin" data-action="pin" data-pin="${esc(nevera.pin)}"
                    title="Pulsa para mostrar">••••</button></p>
            `
            : '<p class="cuenta-muted">No tienes nevera asignada</p>';
        return `<div class="box cuenta-card"><h2>🧊 Nevera</h2>${body}</div>`;
    }

    function renderVinculado(data) {
        const ark = data.ark;
        const sinDatos = data.sinDatos || [];
        const personaje = ark.personaje && ark.personaje !== ark.nombre
            ? `<div class="cuenta-muted">Personaje: ${esc(ark.personaje)}</div>` : '';
        const estado = data.online
            ? `<span class="cuenta-online">🟢 Conectado en ${esc(data.online)}</span>`
            : '<span class="cuenta-offline">⚪ Desconectado</span>';

        root.innerHTML = `
            <div class="cuenta-top">
            <div class="box cuenta-header">
                ${discordHeader(data.discord)}
                <div class="cuenta-ark-name">🦖 ${esc(ark.nombre)}</div>
                ${personaje}
                <p>${estado}</p>
                <p class="cuenta-muted">Vinculado el ${formatDate(ark.vinculadoEn)}${ark.mapaVinculo ? ` en ${esc(ark.mapaVinculo)}` : ''}</p>
                ${logoutButton()}
            </div>

            ${arkoinsCard(data.arkoins)}
            ${mapasCard()}
            </div>

            ${avisoVence(data.vip, sinDatos)}
            ${loteriaCard(data.loteria)}

            <div class="cuenta-grid">
                ${vipCard(data.vip, sinDatos)}
                ${tribuCard(data.tribu, sinDatos)}
                ${neveraCard(data.nevera, sinDatos)}

                <div class="box cuenta-eos">
                    <h2>🆔 EOS ID</h2>
                    <code class="cuenta-eos-id">${esc(ark.eos)}</code>
                    <button class="btn" data-action="copy" data-eos="${esc(ark.eos)}">Copiar</button>
                </div>
            </div>
        `;
        cargarMapas(data.online);
    }

    async function load() {
        const token = getToken();
        if (!token) {
            renderLogin(mensaje);
            return;
        }

        renderLoading();
        try {
            const res = await fetch(`${API}/public/cuenta`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.status === 401) {
                clearToken();
                renderLogin('Tu sesión ha caducado. Vuelve a entrar con Discord.');
                return;
            }
            if (!res.ok) throw new Error(res.status);

            const data = await res.json();
            if (data.vinculado) renderVinculado(data);
            else renderNoVinculado(data);
        } catch (e) {
            root.innerHTML = `
                <div class="box cuenta-login">
                    <p class="cuenta-aviso">No se ha podido cargar tu cuenta. Inténtalo de nuevo en unos minutos.</p>
                    <button class="btn" data-action="reload">Reintentar</button>
                    <div>${logoutButton()}</div>
                </div>
            `;
        }
    }

    root.addEventListener('click', e => {
        const el = e.target.closest('[data-action]');
        if (!el) return;

        switch (el.dataset.action) {
            case 'reload':
                load();
                break;
            case 'logout':
                clearToken();
                renderLogin('Has cerrado sesión.');
                break;
            case 'pin':
                el.textContent = el.textContent === '••••' ? el.dataset.pin : '••••';
                break;
            case 'copy':
                navigator.clipboard.writeText(el.dataset.eos).then(() => {
                    el.textContent = '¡Copiado!';
                    setTimeout(() => { el.textContent = 'Copiar'; }, 1500);
                });
                break;
        }
    });

    load();
})();
