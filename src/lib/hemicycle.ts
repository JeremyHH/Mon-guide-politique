// Places d'un hémicycle : demi-cercles concentriques, sièges répartis de la gauche (angle π) vers la droite (angle 0).
export type Siege = { x: number; y: number };

export function hemicycle(n: number, interieur = 0.38): { sieges: Siege[]; r: number } {
  // Nombre de rangées : celui qui rend l'écart entre sièges d'une rangée le plus proche de l'écart entre rangées.
  let meilleur = { rangs: 2, ecart: Infinity };
  for (let rangs = 2; rangs <= 30; rangs++) {
    const pas = (1 - interieur) / (rangs - 1);
    const somme = Array.from({ length: rangs }, (_, i) => interieur + pas * i).reduce((a, b) => a + b, 0);
    const ecart = Math.abs((Math.PI * somme) / n - pas);
    if (ecart < meilleur.ecart) meilleur = { rangs, ecart };
  }
  const { rangs } = meilleur;
  const pas = (1 - interieur) / (rangs - 1);
  const rayons = Array.from({ length: rangs }, (_, i) => interieur + pas * i);
  const somme = rayons.reduce((a, b) => a + b, 0);
  const parRang = rayons.map((r) => Math.max(1, Math.round((n * r) / somme)));
  parRang[rangs - 1] += n - parRang.reduce((a, b) => a + b, 0);

  const places: { a: number; r: number }[] = [];
  rayons.forEach((r, i) => {
    const k = parRang[i];
    for (let j = 0; j < k; j++) places.push({ a: k === 1 ? Math.PI / 2 : Math.PI * (1 - j / (k - 1)), r });
  });
  // De la gauche vers la droite ; à angle égal, de l'intérieur vers l'extérieur.
  places.sort((p, q) => q.a - p.a || p.r - q.r);
  const tailleSiege = Math.min(pas, (Math.PI * somme) / n) * 0.42;
  return { sieges: places.map(({ a, r }) => ({ x: r * Math.cos(a), y: r * Math.sin(a) })), r: tailleSiege };
}
