// L'intro du logo : sur téléphone seulement, une fois par visite, jamais si l'on arrive à un endroit précis de la page
// ni par Facebook ou Instagram : ces visiteurs voient l'offre tout de suite
(function () {
  try {
    var q = new URLSearchParams(location.search), h = '';
    try { h = new URL(document.referrer).hostname; } catch (e) {}
    if (/^(facebook|instagram)$/.test(q.get('utm_source')) || q.has('fbclid') || q.has('igshid') || /(^|\.)(facebook\.com|instagram\.com|fb\.me)$/.test(h)) { sessionStorage.setItem('intro', '1'); return; }
    if (matchMedia('(max-width: 760px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches && !location.hash && !sessionStorage.getItem('intro')) document.documentElement.classList.add('intro');
  } catch (e) {}
})();
