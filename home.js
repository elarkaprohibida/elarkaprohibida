(function () {
    const welcomeTitle = document.getElementById('welcomeTitle');
    if (!welcomeTitle) return;

    // Small tag on a map picture, e.g. "Parte 1" or "Activo en enero".
    const badge = m => m.badge ? `<span class="map-badge">${m.badge}</span>` : '';

    fetch('data/homepage.json')
        .then(res => res.json())
        .then(home => {
            welcomeTitle.textContent = home.welcomeTitle;

            const welcomeText = document.getElementById('welcomeText');
            welcomeText.innerHTML = home.welcomeText.map(p => `<p>${p}</p>`).join('');

            const mapsGrid = document.getElementById('mapsGrid');
            mapsGrid.innerHTML = (home.mapasFijos || []).map(m => `
                <div class="map-card">
                    <img src="${m.image}" alt="${m.name}">
                    ${badge(m)}
                </div>
            `).join('');

            const rotativos = document.getElementById('mapsRotativos');
            if (rotativos) {
                rotativos.innerHTML = (home.rotativosNota ? `<p class="rotativos-nota">${home.rotativosNota}</p>` : '') +
                    (home.mapasRotativos || []).map(g => `
                    <div class="rotativos-group">
                        <h4 class="rotativos-label">${g.label}</h4>
                        <div class="maps-grid rotativos-grid">
                            ${(g.maps || []).map(m => `
                                <div class="map-card">
                                    <img src="${m.image}" alt="${m.name}">
                                    ${badge(m)}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `).join('');
            }

            const featuresList = document.getElementById('featuresList');
            featuresList.innerHTML = home.features.map(f => `<p>${f}</p>`).join('');

            const modList = document.getElementById('modList');
            modList.innerHTML = home.mods.map(m => `
                <div class="mod-item">
                    <img src="${m.icon}" alt="${m.name}">
                    <span>${m.name}</span>
                </div>
            `).join('');
        });
})();
