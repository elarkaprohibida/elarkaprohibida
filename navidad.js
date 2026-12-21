// Christmas decorations, loaded by site.js on every page from 1 December to 6 January.
// Lights along the header and the Discord box, trees beside the title, and on the home
// page a banner for the Lotería Prohibida de Navidad until the draw day ends.
// Outside those dates nothing is loaded: no need to remove anything after the holidays.
(function () {
    const LOTERIA_HASTA = new Date('2026-12-23T00:00:00+01:00'); // end of 22 Dec, Spain time

    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'navidad.css?v=1';
    document.head.appendChild(css);
    document.documentElement.classList.add('navidad');

    const COLORES = ['rojo', 'oro', 'verde', 'azul'];

    // A string of lights that fills its container's width.
    function guirnalda(contenedor, separacion) {
        const tira = document.createElement('div');
        tira.className = 'navidad-luces';
        tira.setAttribute('aria-hidden', 'true');
        const rellenar = () => {
            const n = Math.max(4, Math.floor(contenedor.clientWidth / separacion));
            if (tira.childElementCount === n) return;
            tira.innerHTML = '';
            for (let i = 0; i < n; i++) {
                const b = document.createElement('span');
                b.className = 'bombilla ' + COLORES[i % COLORES.length];
                b.style.animationDelay = ((i * 0.37) % 2.4).toFixed(2) + 's';
                tira.appendChild(b);
            }
        };
        contenedor.appendChild(tira);
        rellenar();
        window.addEventListener('resize', rellenar);
    }

    function arbol(lado) {
        return `<svg class="navidad-arbol ${lado}" viewBox="0 0 40 52" aria-hidden="true">
            <polygon points="20,2 22.4,7.6 28.4,7.8 23.6,11.4 25.4,17 20,13.6 14.6,17 16.4,11.4 11.6,7.8 17.6,7.6" class="estrella"/>
            <polygon points="20,12 31,26 9,26" fill="#1f8a4c"/>
            <polygon points="20,20 35,37 5,37" fill="#18763f"/>
            <polygon points="20,29 39,47 1,47" fill="#126533"/>
            <rect x="17" y="47" width="6" height="5" fill="#7a4a17"/>
            <circle cx="16" cy="24" r="1.7" class="bola rojo"/>
            <circle cx="25" cy="33" r="1.9" class="bola oro"/>
            <circle cx="13" cy="35" r="1.7" class="bola azul"/>
            <circle cx="22" cy="42" r="2" class="bola rojo"/>
            <circle cx="31" cy="44" r="1.7" class="bola oro"/>
            <circle cx="9" cy="44" r="1.7" class="bola verde"/>
        </svg>`;
    }

    function decorar() {
        const header = document.querySelector('header');
        if (header) {
            guirnalda(header, 42);
            const h1 = header.querySelector('h1');
            if (h1) {
                h1.insertAdjacentHTML('afterbegin', arbol('izq'));
                h1.insertAdjacentHTML('beforeend', arbol('der'));
            }
        }
        const discord = document.querySelector('.discord-float');
        if (discord) guirnalda(discord, 30);

        // Lotería banner: home page only, until the draw is over
        const bienvenida = document.getElementById('welcomeTitle');
        if (bienvenida && new Date() < LOTERIA_HASTA) {
            const caja = bienvenida.closest('.box');
            caja.insertAdjacentHTML('beforebegin', `
                <div class="box navidad-loteria">
                    <img class="navidad-decimo" src="images/navidad/decimo.png" alt="Décimo de la Lotería Prohibida">
                    <div class="navidad-loteria-texto">
                        <h2>🎄 Lotería Prohibida de Navidad</h2>
                        <p>Décimos a <strong>50 Arkoins</strong>, números del <strong>000</strong> al <strong>999</strong>.
                        El bote sube con cada décimo vendido y se reparte entero: Gordo, segundo, tercero, cuartos, pedrea y reintegro.</p>
                        <p class="navidad-fecha">📅 Sorteo en directo en Discord el <strong>22 de diciembre</strong></p>
                        <a class="btn discord-btn" data-navidad-discord target="_blank" rel="noopener">🎫 Compra tu décimo en Discord</a>
                    </div>
                </div>`);
            guirnalda(caja.previousElementSibling, 34);
            fetch('data/site.json').then(r => r.json()).then(site => {
                document.querySelectorAll('[data-navidad-discord]').forEach(a => { a.href = site.discordInvite; });
            }).catch(() => {});
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decorar);
    else decorar();
})();
