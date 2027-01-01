(function () {
    const caja = document.getElementById('mapa');
    if (!caja || !window.L) return;

    // data/mapa.json: categories + the points of each map (staff add theirs with "cat": "comunidad").
    // data/mapa-<id>-recursos.json: resources, only [lat, lon] pairs, drawn as dots.
    // Image and game coordinates match 1:1: lat 0-100 downwards, lon 0-100 to the right.
    // Some maps (Extinction, Astraeos) have places a little outside 0-100, beyond the picture.
    const ICONOS = {
        star: '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.400 20.300l1.200-6.300L3 9.600l6.300-.8z"/>',
        obelisk: '<path d="M12 2l3.500 5-1.500 11h-4L8.500 7zM6 21h12"/>',
        boss: '<path d="M12 3c-5 0-8 3.300-8 7.500 0 2.700 1.300 4.500 3 5.500v4h10v-4c1.700-1 3-2.800 3-5.500C20 6.300 17 3 12 3zM9 11v.500M15 11v.500M10.500 20v-3M13.500 20v-3"/>',
        tower: '<path d="M6 3v4h12V3M10 3v4M14 3v4M8 7l-1 14h10L16 7M10.500 21v-5h3v5"/>',
        crate: '<path d="M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10"/>',
        gem: '<path d="M7 4h10l4 5.500L12 21 3 9.500zM3 9.500h18"/>',
        cave: '<path d="M2 20L8 8l4-4 5 5 5 11zM9 20c0-4 1-6 3-6s3 2 3 6"/>',
        bed: '<path d="M3 5v14M3 16h18v3M21 16v-3c0-1.700-1.300-3-3-3H3M7 10V8h4v2"/>',
        egg: '<path d="M12 3c3.500 0 6.500 5.500 6.500 10.200C18.500 17.700 15.600 21 12 21s-6.500-3.300-6.500-7.800C5.500 8.500 8.500 3 12 3zM8 13l3 2 2-3 3 2"/>',
        drop: '<path d="M12 3c4 5 6 8 6 11.200A6 6 0 0 1 12 21a6 6 0 0 1-6-6.800C6 11 8 8 12 3z"/>',
        dam: '<path d="M3 8l18 3M3 13l18-3M3 18l18-4M7 6l3 14M16 6l-2 14"/>'
    };
    const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    const llano = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const icono = i => (ICONOS[i]
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICONOS[i]}</svg>`
        : `<img src="${esc(i)}" alt="">`);
    const pos = (lat, lon) => L.latLng(-lat, lon);
    const num = n => Number(n).toFixed(1);

    const $ = id => document.getElementById(id);
    const panel = $('mapaPanel'), capas = $('mapaCapas'), buscar = $('mapaBuscar'), resultados = $('mapaResultados');
    const coords = $('mapaCoords'), selector = $('mapaSelector'), abrir = $('mapaAbrir');

    const limites = L.latLngBounds([-100, 0], [0, 100]);
    const mapa = L.map(caja, {
        crs: L.CRS.Simple, zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 110, maxZoom: 6.5, minZoom: 1,
        maxBounds: limites.pad(0.25), maxBoundsViscosity: 0.8, zoomControl: false, attributionControl: false
    });
    L.control.zoom({ position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);
    // zoomed out, the pins shrink so they don't pile up
    mapa.on('zoomend', () => caja.classList.toggle('mapa-lejos', mapa.getZoom() < 3.75));
    const lienzo = L.canvas({ padding: 0.3, tolerance: 6 });

    let datos, actual, imagen, grupos = [], marcadores = {}, marca = null, elegido = null, pedido = 0;

    const encajar = () => {
        mapa.invalidateSize();
        const z = mapa.getBoundsZoom(limites);
        mapa.setMinZoom(Math.min(z, 3));
        return z;
    };

    // ---------- point card ----------
    function ficha(tipo, color, p) {
        const div = document.createElement('div');
        div.className = 'ficha';
        div.style.setProperty('--c', color);
        div.innerHTML = `<span class="tipo">${esc(tipo)}</span><h3>${esc(p.nombre)}</h3>
            <span class="pos">Lat ${num(p.lat)} · Lon ${num(p.lon)}</span>
            ${p.desc ? `<p>${esc(p.desc)}</p>` : ''}
            ${Math.min(p.lat, p.lon) < 0 || Math.max(p.lat, p.lon) > 100 ? '<p>Queda fuera de la imagen del mapa.</p>' : ''}
            <div class="acc"><button type="button">Copiar enlace</button>${p.enlace ? `<a href="${esc(p.enlace)}">${esc(p.enlaceTexto || 'Ver más')}</a>` : ''}</div>`;
        const boton = div.querySelector('button');
        const url = enlace(p);
        boton.addEventListener('click', () => {
            const ok = () => { boton.textContent = 'Enlace copiado'; };
            const no = () => window.prompt('Copia este enlace:', url);
            if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, no); else no();
        });
        return div;
    }
    function enlace(p) {
        const q = new URLSearchParams({ m: actual.id });
        if (p.id) q.set('p', p.id); else q.set('c', num(p.lat) + ',' + num(p.lon));
        return location.origin + location.pathname + '?' + q;
    }

    // ---------- layers ----------
    const CLAVE = 'mapa-capas';
    const leerCapas = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } };
    const guardarCapas = () => { try { const v = leerCapas(); grupos.forEach(g => { v[g.id] = g.on; }); localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (e) { /* private mode */ } };

    function poner(g, on) {
        g.on = on;
        if (on) g.capa.addTo(mapa); else g.capa.remove();
        g.fila.classList.toggle('on', on);
        g.fila.querySelector('input').checked = on;
    }

    function capaPuntos(c, puntos) {
        const capa = L.layerGroup();
        puntos.forEach(p => {
            const color = p.color || c.color, grande = c.id !== 'cuevas' && c.id !== 'inicio';
            const m = L.marker(pos(p.lat, p.lon), {
                icon: L.divIcon({ className: 'pin', html: `<span>${icono(p.icono || c.icono)}</span>`, iconSize: grande ? [38, 38] : [30, 30] }),
                alt: p.nombre, riseOnHover: true
            });
            m.on('add', () => m.getElement().style.setProperty('--c', color));
            m.on('popupopen', () => { elegido?.getElement()?.classList.remove('elegido'); elegido = m; m.getElement()?.classList.add('elegido'); });
            m.on('popupclose', () => m.getElement()?.classList.remove('elegido'));
            m.bindTooltip(esc(p.nombre), { direction: 'top', offset: [0, -16] });
            m.bindPopup(() => ficha(c.nombre, color, p), { offset: [0, -10], maxWidth: 270 });
            capa.addLayer(m);
            marcadores[p.id] = { p, m, c };
        });
        return capa;
    }

    function capaRecurso(r) {
        const capa = L.layerGroup();
        r.puntos.forEach(([lat, lon, texto]) => {
            const p = { nombre: texto || r.nombre, lat, lon };
            L.circleMarker(pos(lat, lon), { renderer: lienzo, radius: 5, weight: 1.5, color: '#04110c', fillColor: r.color, fillOpacity: 0.95 })
                .bindPopup(() => ficha(texto ? r.nombre : 'Recurso', r.color, p), { maxWidth: 270 })
                .addTo(capa);
        });
        return capa;
    }

    function seccion(titulo, lista) {
        if (!lista.length) return;
        const h = document.createElement('h2');
        h.innerHTML = `${esc(titulo)}<button type="button"></button>`;
        const boton = h.querySelector('button');
        const rotular = () => { boton.textContent = lista.some(g => g.on) ? 'Ocultar todo' : 'Mostrar todo'; };
        capas.appendChild(h);
        lista.forEach(g => {
            const fila = document.createElement('label');
            fila.className = 'mapa-capa';
            fila.style.setProperty('--c', g.color);
            fila.innerHTML = `<input type="checkbox"><span class="ico">${icono(g.icono)}</span><span>${esc(g.nombre)}</span><span class="num">${g.total}</span>`;
            g.fila = fila;
            g.rotular = rotular;
            fila.querySelector('input').addEventListener('change', e => { poner(g, e.target.checked); rotular(); guardarCapas(); });
            capas.appendChild(fila);
            poner(g, g.on);
        });
        boton.addEventListener('click', () => { const on = !lista.some(g => g.on); lista.forEach(g => poner(g, on)); rotular(); guardarCapas(); });
        rotular();
    }

    // ---------- going to a place ----------
    function irPunto(id) {
        const x = marcadores[id];
        if (!x) return false;
        const g = grupos.find(y => y.id === x.c.id);
        if (!g.on) { poner(g, true); g.rotular(); }
        mapa.setView(x.m.getLatLng(), Math.max(mapa.getZoom(), 4.5), { animate: false });
        x.m.openPopup();
        return true;
    }
    function irCoords(lat, lon) {
        marca?.remove();
        marca = L.circleMarker(pos(lat, lon), { radius: 11, weight: 3, color: '#ffffff', fillColor: '#ffd98a', fillOpacity: 0.7 }).addTo(mapa)
            .bindPopup(ficha('Coordenadas', '#ffd98a', { nombre: 'Punto marcado', lat, lon }), { maxWidth: 270 });
        mapa.setView(pos(lat, lon), Math.max(mapa.getZoom(), 4.5), { animate: false });
        marca.openPopup();
    }
    const dentro = n => n >= -20 && n <= 120;
    // "45.2 60.1", "45,2 / 60,1" or "45.2, 60.1"
    function comoCoords(t) {
        const m = String(t).trim().match(/^(-?\d{1,3}(?:[.,]\d+)?)(?:\s*[\/;]\s*|\s*,\s+|\s+|,)(-?\d{1,3}(?:[.,]\d+)?)$/);
        if (!m) return null;
        const [lat, lon] = [m[1], m[2]].map(n => parseFloat(n.replace(',', '.')));
        return dentro(lat) && dentro(lon) ? [lat, lon] : null;
    }

    // ---------- search ----------
    function cerrarBusqueda() { resultados.hidden = true; }
    function filaResultado(texto, nota, alPulsar) {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `<span>${esc(texto)}</span><small>${esc(nota)}</small>`;
        b.addEventListener('click', () => { cerrarBusqueda(); panel.classList.remove('abierto'); abrir.setAttribute('aria-expanded', 'false'); encajar(); alPulsar(); });
        resultados.appendChild(b);
    }
    function pintarBusqueda() {
        const t = buscar.value.trim();
        resultados.textContent = '';
        resultados.hidden = !t;
        if (!t) return;
        const c = comoCoords(t);
        if (c) filaResultado('Ir a estas coordenadas', num(c[0]) + ' / ' + num(c[1]), () => irCoords(c[0], c[1]));
        const palabras = llano(t).split(/\s+/);
        const vale = s => palabras.every(w => llano(s).includes(w));
        if (!c) {
            grupos.filter(g => g.recurso && vale(g.nombre)).forEach(g => filaResultado(g.nombre, 'mostrar', () => {
                poner(g, true); g.rotular(); guardarCapas(); mapa.fitBounds(limites, { animate: false });
            }));
            Object.values(marcadores).filter(x => vale(x.p.nombre + ' ' + x.c.nombre + ' ' + (x.p.desc || ''))).slice(0, 30)
                .forEach(x => filaResultado(x.p.nombre, num(x.p.lat) + ' / ' + num(x.p.lon), () => irPunto(x.p.id)));
        }
        if (!resultados.children.length) resultados.innerHTML = '<p>Nada con ese nombre. También puedes escribir coordenadas, por ejemplo 45.2 60.1</p>';
    }
    buscar.addEventListener('input', pintarBusqueda);
    buscar.addEventListener('focus', pintarBusqueda);
    buscar.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); resultados.querySelector('button')?.click(); buscar.blur(); }
        if (e.key === 'Escape') cerrarBusqueda();
    });
    document.addEventListener('click', e => { if (!e.target.closest('.mapa-buscar')) cerrarBusqueda(); });

    abrir.addEventListener('click', () => {
        abrir.setAttribute('aria-expanded', String(panel.classList.toggle('abierto')));
        mapa.invalidateSize();
    });

    // ---------- coordinates under the cursor (centre of the map on phones) ----------
    const tactil = matchMedia('(hover: none)').matches;
    const verCoords = ll => {
        const lat = -ll.lat, lon = ll.lng;
        coords.hidden = !dentro(lat) || !dentro(lon);
        coords.textContent = `${tactil ? 'Centro: ' : ''}Lat ${num(lat)} · Lon ${num(lon)}`;
    };
    if (tactil) mapa.on('move', () => verCoords(mapa.getCenter())); else mapa.on('mousemove', e => verCoords(e.latlng));

    // ---------- load a map ----------
    async function cargar(m, params) {
        const turno = ++pedido;
        const recursos = await fetch(m.recursos).then(r => (r.ok ? r.json() : [])).catch(() => []);
        if (turno !== pedido) return;
        mapa.closePopup();
        grupos.forEach(g => g.capa.remove());
        marca?.remove();
        imagen?.remove();
        actual = m; marcadores = {}; marca = elegido = null; capas.textContent = '';
        // opened without choosing a map: keep the page's own title, which is the one for search engines
        if (!params || params.get('m')) document.title = `Mapa de ${m.nombre}: cuevas y recursos | El Arka Prohibida`;
        $('mapaNombre').textContent = m.nombre;
        $('mapaNota').textContent = m.nota || '';
        imagen = L.imageOverlay(m.imagen, limites, { alt: 'Mapa de ' + m.nombre }).addTo(mapa);
        mapa.setView(limites.getCenter(), encajar(), { animate: false });

        const guardadas = leerCapas();
        const puntos = datos.categorias.map(c => ({ c, lista: m.puntos.filter(p => p.cat === c.id) })).filter(x => x.lista.length)
            .map(({ c, lista }) => ({ ...c, total: lista.length, on: guardadas[c.id] ?? c.visible, capa: capaPuntos(c, lista) }));
        const rec = recursos.filter(r => r.puntos.length)
            .map(r => ({ ...r, recurso: true, total: r.puntos.length, on: guardadas[r.id] ?? false, capa: capaRecurso(r) }));
        grupos = [...puntos, ...rec];
        seccion('Lugares', puntos);
        seccion('Cajas, recursos y nidos', rec);

        const c = comoCoords(params?.get('c') || '');
        if (params?.get('p') && irPunto(params.get('p')) || c && (irCoords(c[0], c[1]), true)) {
            document.querySelector('.mapa-marco').scrollIntoView();
        }
    }

    window.addEventListener('resize', encajar);

    fetch('data/mapa.json').then(r => r.json()).then(d => {
        datos = d;
        const params = new URLSearchParams(location.search);
        d.mapas.forEach(m => selector.add(new Option(m.nombre, m.id)));
        selector.hidden = d.mapas.length < 2;
        const inicial = d.mapas.find(m => m.id === params.get('m')) || d.mapas[0];
        selector.value = inicial.id;
        selector.addEventListener('change', () => {
            history.replaceState(null, '', '?m=' + selector.value);
            buscar.value = '';
            cargar(d.mapas.find(m => m.id === selector.value));
        });
        return cargar(inicial, params);
    }).catch(e => { console.error(e); capas.innerHTML = '<p>No se ha podido cargar el mapa. Recarga la página.</p>'; });
})();
