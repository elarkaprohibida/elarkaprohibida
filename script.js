// Discord member and online counts from the public invite, into every
// [data-discord-miembros] and [data-discord-online] on the page.
(async function () {
    const miembros = document.querySelectorAll('[data-discord-miembros]');
    const online = document.querySelectorAll('[data-discord-online]');
    if (!miembros.length && !online.length) return;
    try {
        const site = await fetch('data/site.json').then(r => r.json());
        const bots = Number(site.discordBots) || 0; // Discord counts them as members
        const inviteCode = site.discordInvite.split('/').pop();
        const data = await fetch(`https://discord.com/api/v10/invites/${inviteCode}?with_counts=true`).then(r => r.json());
        if (typeof data.approximate_member_count !== 'number') return;
        const n = x => x.toLocaleString('es-ES');
        miembros.forEach(el => { el.textContent = n(data.approximate_member_count - bots); });
        online.forEach(el => { el.textContent = n(data.approximate_presence_count); });
    } catch {
        // the placeholders stay
    }
})();
