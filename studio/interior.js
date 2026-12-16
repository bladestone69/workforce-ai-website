// Keep the Studio disclosure independent of the site's existing project menu.
(() => {
    const studio = document.querySelector('.studio-menu');
    if (!studio) return;

    const closeOutside = event => {
        if (!studio.contains(event.target)) studio.open = false;
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.querySelector('.nav-project-item')?.addEventListener('pointerenter', closeOutside);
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
})();
