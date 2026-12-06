// Collecte des lignes de la page Statistiques de X (onglet Contenu), à coller dans javascript_tool.
// Lecture seule : fait seulement défiler la page. Renvoie { url, lignes: [{ index, brut }] }.
// La liste est virtualisée (data-index) : on défile jusqu'à ce qu'aucune nouvelle ligne n'apparaisse.
(async () => {
  const vues = new Map();
  const lire = () => {
    for (const li of document.querySelectorAll('main ul > li[data-index]')) {
      // Garde date, texte (140 caractères, sur une ligne) et les 4 chiffres : assez pour le résumé, léger à recopier.
      const l = li.innerText.split('\n');
      const iDate = l.findIndex((x) => /^\d{1,2} \S+ \d{4}$/.test(x.trim()));
      const texte = l.slice(iDate + 1, -4).join(' ').replace(/\s+/g, ' ').trim().slice(0, 140);
      vues.set(Number(li.dataset.index), iDate < 0 ? li.innerText : [l[iDate].trim(), texte, ...l.slice(-4)].join('\n'));
    }
  };
  let avant = -1;
  let calme = 0;
  while (calme < 3) {
    lire();
    const lis = document.querySelectorAll('main ul > li[data-index]');
    lis[lis.length - 1]?.scrollIntoView({ block: 'end' });
    window.scrollBy(0, 600);
    await new Promise((r) => setTimeout(r, 900));
    calme = vues.size === avant ? calme + 1 : 0;
    avant = vues.size;
  }
  window.scrollTo(0, 0);
  return {
    url: location.href,
    lignes: [...vues.entries()].sort((a, b) => a[0] - b[0]).map(([index, brut]) => ({ index, brut })),
  };
})();
