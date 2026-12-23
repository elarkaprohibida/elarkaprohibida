(function () {
    const mapsGrid = document.getElementById('bossMaps');
    if (!mapsGrid) return;

    const browse = document.getElementById('bossBrowse');
    const panel = document.getElementById('bossPanel');
    const back = document.getElementById('bossBack');
    const mapImage = document.getElementById('bossMapImage');
    const mapName = document.getElementById('bossMapName');
    const bossList = document.getElementById('bossList');

    function slug(name) {
        return name.toLowerCase()
            .normalize('NFD').replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }

    function itemHtml(text) {
        if (/^(Todo lo de|Lo mismo)/.test(text)) {
            return `<li class="item-note">${text}</li>`;
        }
        const name = text.replace(/^\d+×\s*/, '');
        return `
            <li>
                <img class="item-icon" src="images/items/${slug(name)}.png" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
                <span>${text}</span>
            </li>
        `;
    }

    function listHtml(label, items) {
        if (!items || !items.length) return '';
        return `
            <span class="price-label">${label}</span>
            <ul class="item-list">${items.map(itemHtml).join('')}</ul>
        `;
    }

    function difficultyHtml(d) {
        return `
            <div class="boss-difficulty">
                <h4>${d.label}${d.level ? ` <span>· Nivel mín. ${d.level}</span>` : ''}</h4>
                ${listHtml('🎁 TRIBUTOS', d.tributes)}
                ${listHtml('🔓 ENGRAMAS TEK', d.tek)}
                ${listHtml('🏆 RECOMPENSAS', d.rewards)}
            </div>
        `;
    }

    function bossHtml(b) {
        const diffs = b.difficulties || [];
        return `
            <div class="box boss-card">
                <div class="boss-head">
                    <h3>${b.name}</h3>
                    ${b.type ? `<span class="shop-tag">${b.type}</span>` : ''}
                </div>
                ${b.summon ? `<p class="boss-summon">📍 ${b.summon}</p>` : ''}
                ${diffs.length ? `<div class="boss-difficulties">${diffs.map(difficultyHtml).join('')}</div>` : ''}
                ${b.tips ? `<p class="boss-tips">💡 ${b.tips}</p>` : ''}
            </div>
        `;
    }

    // Map missions (e.g. Dragontopia outposts), shown under the bosses.
    function missionsHtml(missions) {
        if (!missions || !missions.length) return '';
        return `
            <div class="box boss-card boss-missions">
                <div class="boss-head"><h3>🏰 Misiones</h3></div>
                ${missions.map(x => `
                    <div class="boss-mission">
                        <h4>${x.name}</h4>
                        ${x.description ? `<p>${x.description}</p>` : ''}
                    </div>
                `).join('')}
            </div>
        `;
    }

    // "Extinción" -> "extincion", "The Island" -> "the-island": links like
    // jefes.html#the-island (the home page's map popup) open that map.
    const mapaSlug = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    let mapas = [];

    function openMap(m) {
        history.replaceState(null, '', '#' + mapaSlug(m.name));
        mapImage.src = m.image;
        mapImage.alt = m.name;
        mapName.textContent = m.name;
        const bosses = m.bosses || [];
        bossList.innerHTML = (bosses.length
            ? bosses.map(bossHtml).join('')
            : '<div class="box"><p>Este mapa no tiene jefes.</p></div>') + missionsHtml(m.missions);

        browse.hidden = true;
        panel.hidden = false;
        window.scrollTo({ top: panel.offsetTop - 100, behavior: 'smooth' });
    }

    function closeMap() {
        history.replaceState(null, '', location.pathname + location.search);
        panel.hidden = true;
        browse.hidden = false;
    }

    back.addEventListener('click', closeMap);

    fetch('data/jefes.json')
        .then(res => res.json())
        .then(cfg => {
            mapas = cfg.maps || [];
            mapas.forEach(m => {
                const count = (m.bosses || []).length;
                const card = document.createElement('button');
                card.type = 'button';
                card.className = 'boss-map-card';
                card.innerHTML = `
                    <div class="map-card"><img src="${m.image}" alt="${m.name}"></div>
                    <span class="boss-map-label">${m.name} · ${count} ${count === 1 ? 'jefe' : 'jefes'}</span>
                `;
                card.addEventListener('click', () => openMap(m));
                mapsGrid.appendChild(card);
            });
            desdeEnlace();
        });

    function desdeEnlace() {
        const m = mapas.find(x => mapaSlug(x.name) === decodeURIComponent(location.hash.slice(1)));
        if (m) openMap(m);
    }
    window.addEventListener('hashchange', desdeEnlace);
})();
