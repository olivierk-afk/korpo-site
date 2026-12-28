// L'intro du logo : sur téléphone seulement, une fois par visite, jamais si l'on arrive à un endroit précis de la page
(function () {
  try {
    if (matchMedia('(max-width: 760px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches && !location.hash && !sessionStorage.getItem('intro')) document.documentElement.classList.add('intro');
  } catch (e) {}
})();
