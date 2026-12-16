(function () {
    const grid = document.getElementById('engGrid');
    if (!grid) return;

    const PLACEHOLDER = 'images/dino-placeholder.svg';
    const POR_PAGINA = 60;
    const MAX = 9999;

    const browse = document.getElementById('engBrowse');
    const detail = document.getElementById('engDetail');
    const search = document.getElementById('engSearch');
    const filter = document.getElementById('engFilter');
    const count = document.getElementById('engCount');
    const more = document.getElementById('engMore');

    let items = [];
    let byId = {};
    let mats = {};
    let visibles = POR_PAGINA;
    let scrollLista = 0;

    const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const num = n => n.toLocaleString('es-ES');
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const info = id => byId[id] || mats[id] || { es: id };
    const icono = id => info(id).i ? `images/engramas/${info(id).i}.webp` : PLACEHOLDER;
    const img = id => `<img src="${icono(id)}" alt="" loading="lazy" width="96" height="96">`;

    // ---------- lista ----------
    function filtrar() {
        const palabras = norm(search.value).split(/\s+/).filter(Boolean);
        const cat = filter.value;
        const res = items.filter(i => (!cat || i.c === cat) && palabras.every(p => i.buscar.includes(p)));
        if (!palabras.length) return res;
        // Primero lo que empieza por lo buscado
        const t = palabras.join(' ');
        const puntos = i => (norm(i.es).startsWith(t) || norm(i.en).startsWith(t) ? 0 : 1);
        return res.sort((a, b) => puntos(a) - puntos(b));
    }

    function pintarLista() {
        const res = filtrar();
        count.textContent = res.length === 1 ? '1 objeto' : `${num(res.length)} objetos`;
        grid.innerHTML = res.length
            ? res.slice(0, visibles).map(i => `
                <a class="eng-card" href="#${i.id}">
                    ${img(i.id)}
                    <strong>${esc(i.es)}</strong>
                    <span>${esc(i.en)}</span>
                </a>`).join('')
            : '<p class="shop-empty">No se encontraron objetos. Prueba con otra palabra o en inglés.</p>';
        more.hidden = res.length <= visibles;
    }

    function reiniciar() {
        visibles = POR_PAGINA;
        pintarLista();
    }

    // ---------- cálculo ----------
    const fabricaciones = (item, unidades) => Math.ceil(unidades / (item.n || 1));

    // Cuántos niveles de fabricación hay por debajo (para sumar cada material una sola vez)
    function nivel(id, vistos = []) {
        const it = byId[id];
        if (!it || !it.x || vistos.includes(id)) return 0;
        return 1 + Math.max(0, ...it.r.map(([m]) => nivel(m, [...vistos, id])));
    }

    function materiasPrimas(item, unidades) {
        const falta = new Map();
        const sumar = (id, n) => falta.set(id, (falta.get(id) || 0) + n);
        const veces = fabricaciones(item, unidades);
        item.r.forEach(([m, c]) => sumar(m, c * veces));
        for (;;) {
            let mejor = null, max = 0;
            falta.forEach((_, id) => {
                const n = id === item.id ? 0 : nivel(id);
                if (n > max) { max = n; mejor = id; }
            });
            if (!mejor) return [...falta].sort((a, b) => b[1] - a[1]);
            const n = fabricaciones(byId[mejor], falta.get(mejor));
            falta.delete(mejor);
            byId[mejor].r.forEach(([m, c]) => sumar(m, c * n));
        }
    }

    // ---------- detalle ----------
    function fila(id, cantidad, alternativas) {
        const alt = (alternativas || []).map(a => info(a).es);
        const dentro = `
            ${img(id)}
            <span class="eng-mat-name">${esc(info(id).es)}${alt.length ? `<small>o ${esc(alt.join(' / '))}</small>` : ''}</span>
            ${cantidad ? `<b>${num(cantidad)}</b>` : ''}`;
        return byId[id]
            ? `<li><a href="#${id}" title="Ver cómo se fabrica">${dentro}</a></li>`
            : `<li><div>${dentro}</div></li>`;
    }

    function pintarMateriales(item, unidades) {
        const veces = fabricaciones(item, unidades);
        document.getElementById('engMats').innerHTML = item.r.map(([m, c, alt]) => fila(m, c * veces, alt)).join('');

        const caja = document.getElementById('engRaw');
        const hayIntermedios = item.r.some(([m]) => m !== item.id && byId[m] && byId[m].x);
        caja.hidden = !hayIntermedios;
        if (hayIntermedios) {
            caja.querySelector('ul').innerHTML = materiasPrimas(item, unidades).map(([m, c]) => fila(m, c)).join('');
        }

        const nota = document.getElementById('engLote');
        const salen = veces * (item.n || 1);
        nota.hidden = !item.n;
        if (item.n) nota.textContent = `Cada fabricación da ${item.n} unidades: con estos materiales salen ${num(salen)}.`;
    }

    function abrir(item) {
        const tek = item.j;
        detail.innerHTML = `
            <button type="button" class="btn back-btn" id="engBack">← Volver a la lista</button>
            <div class="detail-header">
                ${img(item.id)}
                <div>
                    <span class="shop-tag">${esc(item.c)}</span>
                    <h2>${esc(item.es)}</h2>
                    <p class="eng-en">${esc(item.en)}</p>
                </div>
            </div>

            <div class="guide-info">
                <div class="box guide-row eng-facts">
                    ${item.lv ? `<div><span class="price-label">⭐ NIVEL</span><p>${item.lv}</p></div>` : ''}
                    ${item.st.length ? `<div><span class="price-label">🏭 SE FABRICA EN</span><p>${esc(item.st.join(', '))}</p></div>` : ''}
                    ${item.m ? `<div><span class="price-label">🗺️ CONTENIDO DE</span><p>${esc(item.m)}</p></div>` : ''}
                </div>

                <div class="box guide-row">
                    <div class="eng-qty">
                        <label for="engQty">¿Cuántos quieres?</label>
                        <input type="number" id="engQty" min="1" max="${MAX}" value="1" inputmode="numeric">
                        ${[1, 10, 50, 100].map(n => `<button type="button" data-qty="${n}">×${n}</button>`).join('')}
                    </div>
                    <span class="price-label">🧱 MATERIALES</span>
                    <ul class="eng-mats" id="engMats"></ul>
                    <p class="eng-note" id="engLote" hidden></p>
                    ${item.q ? `<p class="eng-note">🧪 En la Mesa de química: con ×${item.q[0]} materiales salen ${item.q[1]} unidades.</p>` : ''}
                </div>

                <div class="box guide-row" id="engRaw" hidden>
                    <span class="price-label">⛏️ TODO DESDE CERO (MATERIAS PRIMAS)</span>
                    <ul class="eng-mats"></ul>
                </div>

                ${tek ? `
                <div class="box guide-row">
                    <span class="price-label">🐉 ENGRAMA TEK</span>
                    ${tek.length ? `<p>Se desbloquea al derrotar a: ${esc(tek.join('; '))}.</p>` : '<p>Se desbloquea derrotando jefes.</p>'}
                    <p><a href="jefes.html">Ver jefes y tributos</a></p>
                </div>` : ''}
            </div>`;

        const qty = document.getElementById('engQty');
        const leer = () => Math.min(MAX, Math.max(1, Math.floor(Number(qty.value)) || 1));
        qty.addEventListener('input', () => pintarMateriales(item, leer()));
        qty.addEventListener('change', () => { qty.value = leer(); });
        detail.querySelectorAll('[data-qty]').forEach(b => b.addEventListener('click', () => {
            qty.value = b.dataset.qty;
            pintarMateriales(item, leer());
        }));
        document.getElementById('engBack').addEventListener('click', () => { location.hash = ''; });
        pintarMateriales(item, 1);
        if (!browse.hidden) scrollLista = window.scrollY;
        browse.hidden = true;
        detail.hidden = false;
        window.scrollTo(0, Math.max(0, detail.offsetTop - 60));
    }

    function ruta() {
        const item = byId[decodeURIComponent(location.hash.slice(1))];
        if (item) return abrir(item);
        const volvia = browse.hidden;
        detail.hidden = true;
        browse.hidden = false;
        if (volvia) window.scrollTo(0, scrollLista);
    }

    document.addEventListener('error', e => {
        if (e.target.tagName === 'IMG' && e.target.closest('#engGrid, #engDetail') && !e.target.src.endsWith(PLACEHOLDER)) {
            e.target.src = PLACEHOLDER;
        }
    }, true);

    let espera;
    search.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(reiniciar, 120); });
    filter.addEventListener('change', reiniciar);
    more.addEventListener('click', () => { visibles += POR_PAGINA; pintarLista(); });
    window.addEventListener('hashchange', ruta);

    fetch('data/engramas.json')
        .then(res => res.json())
        .then(datos => {
            items = datos.items;
            mats = datos.mats;
            items.forEach(i => {
                byId[i.id] = i;
                i.buscar = norm(`${i.es} ${i.en} ${i.c}`);
            });
            [...new Set(items.map(i => i.c))].sort((a, b) => a.localeCompare(b, 'es')).forEach(c => {
                filter.add(new Option(c === 'Cybers Structures' ? '🔧 ' + c + ' (mod)' : c, c));
            });
            pintarLista();
            ruta();
        })
        .catch(() => { count.textContent = 'No se pudo cargar la lista. Recarga la página.'; });
})();
