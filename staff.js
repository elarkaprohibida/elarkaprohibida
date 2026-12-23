(function () {
    const list = document.getElementById('staffList');
    if (!list) return;

    // Text and pictures come from data/staff.json (edited from the bot's panel).
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // No picture yet: the initials ("Win Iko" -> "WI").
    const iniciales = nombre => String(nombre || '?').split(/[\s_.-]+/).filter(Boolean).slice(0, 2).map(p => [...p][0]).join('').toUpperCase();
    // The role tag comes from how the bio starts ("Fundador…", "Admin…").
    const rol = bio => {
        const t = String(bio || '').toLowerCase();
        if (/fundador|fundadora/.test(t)) return { txt: 'Fundador', gold: true };
        if (/\badmin/.test(t)) return { txt: 'Admin' };
        if (/\bmoderador|\bmod\b/.test(t)) return { txt: 'Moderador' };
        return { txt: 'Staff' };
    };

    fetch('data/staff.json')
        .then(res => res.json())
        .then(cfg => {
            const intro = document.getElementById('pageIntro');
            if (intro) intro.textContent = cfg.intro || '';

            const members = cfg.members || [];
            if (!members.length) {
                list.innerHTML = '<p class="shop-empty">Muy pronto podrás conocer aquí a nuestro staff.</p>';
                return;
            }

            list.innerHTML = members.map(m => {
                const r = rol(m.bio);
                return `
                <div class="panel staff-card ticks">
                    ${m.image
                        ? `<img class="staff-avatar" src="${esc(m.image)}" alt="${esc(m.name)}" loading="lazy">`
                        : `<div class="staff-avatar staff-avatar-vacio" aria-hidden="true">${esc(iniciales(m.name))}</div>`}
                    <div class="staff-rol"><span class="pill${r.gold ? ' gold' : ''}">${r.txt}</span></div>
                    <h2 class="staff-name">${esc(m.name)}</h2>
                    ${m.bio ? `<p class="staff-bio">${esc(m.bio)}</p>` : ''}
                    <div class="bar"></div>
                </div>`;
            }).join('');
        })
        .catch(() => {
            list.innerHTML = '<p class="shop-empty">No se pudo cargar el staff. Prueba a recargar la página.</p>';
        });
})();
