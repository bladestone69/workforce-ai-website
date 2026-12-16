(() => {
    const studio = document.querySelector('.studio-menu');
    const shortcuts = studio?.querySelector('.studio-shortcuts');
    if (!shortcuts) return;

    // site.js attaches the existing project categories to the direct Projects link.
    // Move the completed control with its keyboard and touch handlers intact.
    const projects = document.querySelector('.nav-project-item');
    if (projects) shortcuts.append(projects);

    const menu = document.querySelector('[data-menu-toggle]');
    const nav = document.querySelector('[data-nav-links]');
    menu?.addEventListener('click', event => {
        if (!event.detail && nav.classList.contains('is-open')) nav.querySelector('a')?.focus();
    });
    matchMedia('(min-width: 761px)').addEventListener('change', event => {
        if (event.matches && nav.classList.contains('is-open')) menu.click();
    });
    nav.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !studio.open && nav.classList.contains('is-open')) menu.focus();
    });
    const closeOutside = event => {
        if (!studio.contains(event.target)) studio.open = false;
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    studio.addEventListener('click', event => {
        if (event.target.closest('a')) studio.open = false;
    });
    studio.addEventListener('keydown', event => {
        if (event.key === 'Escape' && studio.open) {
            event.stopPropagation();
            studio.open = false;
            studio.querySelector('summary').focus();
        }
    });

    // Place a few glints over hero illustrations, separate from the site's distant stars.
    const hero = document.querySelector('#main-content > :is(.page-hero,.ns-service-hero,.case-hero,.game-project-hero,.portfolio-hero)');
    if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
    const stars = document.createElement('div');
    stars.className = 'studio-glints';
    stars.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 16; index++) {
        const point = document.createElement('i');
        point.style.left = (5 + (index * 43) % 91) + '%';
        point.style.top = (6 + (index * 37) % 85) + '%';
        point.style.animationDelay = -(index * .71) + 's';
        stars.append(point);
    }
    hero.append(stars);
})();
