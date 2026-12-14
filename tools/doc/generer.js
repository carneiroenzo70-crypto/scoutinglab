/* Génère la carte du code à partir de modules.js.
     node tools/doc/generer.js
   → docs/CARTE-DU-CODE.md       index des modules et de toutes les fonctions (versionné)
   → docs/carte-du-code.html     la même carte avec le code, à ouvrir d'un double-clic (non versionné) */
'use strict';
const fs = require('fs');
const path = require('path');
const RACINE = path.resolve(__dirname, '../..');
const CARTE = require('./modules.js');
const lire = f => fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\r\n/g, '\n');

/* Première phrase d'un commentaire, débarrassée de ses décorations. */
function phrase(txt) {
  const t = txt.replace(/^\s*(\/\*+|\*+\/|\*|\/\/|<!--)/gm, ' ').replace(/\*\/|-->/g, ' ')
    .replace(/[═─━▓█]+|={3,}|-{3,}|\*{3,}/g, ' ').replace(/\s+/g, ' ').trim();
  const p = (/^(.{12,}?[.!?])(?=\s|$)/.exec(t) || [t, t])[1].replace(/\s*[:.]$/, '');
  return p.length > 170 ? p.slice(0, 168).replace(/\s\S*$/, '') + '…' : p;
}

const FONCTION = /^(?:async\s+)?function\s+([\w$]+)|^(?:window\.|module\.exports\.)?([\w$]+)\s*=\s*(?:async\s*)?function\b|^(?:var|let|const)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|[\w$]+\s*=>)|^(?:export\s+)(?:async\s+)?function\s+([\w$]+)|^  function\s+([\w$]+)\s*\(/;

/* Fonctions d'une tranche de lignes, avec le commentaire qui les précède ou les suit. */
function fonctions(L, debut, fin) {
  const out = [];
  for (let i = debut; i < fin; i++) {
    const m = FONCTION.exec(L[i]);
    if (!m) continue;
    const nom = m.slice(1).find(Boolean);
    let desc = '', j = i - 1;
    if (j >= debut && /\*\/\s*$/.test(L[j])) {
      const f = j; while (j > debut && !/\/\*/.test(L[j])) j--;
      // Un bandeau ══ décrit la section, pas la fonction qui suit.
      if (/^\s*\/\*/.test(L[j]) && !/══|════/.test(L[j])) desc = phrase(L.slice(j, f + 1).join('\n'));
    } else if (j >= debut && /^\s*\/\//.test(L[j])) {
      const f = j; while (j > debut && /^\s*\/\//.test(L[j - 1])) j--;
      desc = phrase(L.slice(j, f + 1).join('\n'));
    }
    if (!desc) { const c = /\{\s*\/\/\s*(.+)$/.exec(L[i]); if (c) desc = phrase(c[1]); }
    if (!out.some(x => x.nom === nom)) out.push({ nom, ligne: i + 1, desc });
  }
  return out;
}

/* Découpe un fichier selon ses ancres. Une ancre introuvable arrête tout. */
function decouper(fichier, defs) {
  const L = lire(fichier).split('\n');
  let depuis = 0;
  const debuts = defs.map((d, k) => {
    if (!d.ancre) return 0;
    const i = L.findIndex((l, j) => j >= depuis && l.includes(d.ancre));
    if (i < 0) throw new Error('Ancre introuvable dans ' + fichier + ' pour « ' + d.nom + ' » : ' + d.ancre + '\n→ corriger tools/doc/modules.js');
    depuis = i + 1;
    // Remonte sur le bandeau décoratif qui ouvre la section.
    let h = i; while (h > 0 && /^\s*(<script>|<style>|'use strict';|(\/\*|\/\/|<!--)?[\s═─=*]*)$/.test(L[h - 1]) && L[h - 1].trim()) h--;
    return h;
  });
  return defs.map((d, k) => {
    const a = debuts[k], b = k + 1 < defs.length ? debuts[k + 1] : L.length;
    return { fichier, zone: d.zone, nom: d.nom, quoi: d.quoi, tech: d.tech || '', debut: a + 1, code: L.slice(a, b), fn: fonctions(L, a, b) };
  });
}

function entier(fichier, zone, nom, quoi, tech) {
  const L = lire(fichier).replace(/\n$/, '').split('\n');
  return { fichier, zone, nom, quoi, tech: tech || '', debut: 1, code: L, fn: /\.js$/.test(fichier) ? fonctions(L, 0, L.length) : [] };
}

function construire() {
  const mods = [];
  Object.keys(CARTE.decoupes).forEach(f => mods.push(...decouper(f, CARTE.decoupes[f])));
  CARTE.entiers.forEach(e => mods.push(entier(...e)));
  CARTE.dossiers.forEach(([d, zone, prefixe]) => {
    const abs = path.join(RACINE, d);
    if (!fs.existsSync(abs)) return;
    fs.readdirSync(abs).filter(f => f.endsWith('.js')).sort().forEach(f => {
      const t = lire(d + '/' + f).replace(/^#!.*\n|^\s*['"]use strict['"];\s*/g, '');
      const c = /^\s*(\/\*[\s\S]*?\*\/|(?:\/\/.*\n?)+)/.exec(t);
      mods.push(entier(d + '/' + f, zone, prefixe + f, c ? phrase(c[1]) : '', ''));
    });
  });
  mods.forEach((m, i) => { m.id = i; });
  return mods;
}

function markdown(mods) {
  const n = mods.reduce((s, m) => s + m.fn.length, 0);
  let o = '# Carte du code\n\n> **Généré** par `node tools/doc/generer.js` depuis `tools/doc/modules.js`. Ne pas éditer ici.\n\n'
    + 'Tous les modules et leurs ' + n + ' fonctions. Pas de numéros de ligne : ils changeraient à chaque modification. '
    + 'Cherche le nom de la fonction ou l’ancre dans le fichier.\n\n'
    + 'La même carte avec le code à côté : lance la commande ci-dessus et ouvre `docs/carte-du-code.html`.\n\n'
    + 'Une fonction sans description n’a pas de commentaire dans le code. Les descriptions viennent de ces commentaires : '
    + 'pour en améliorer une, commente la fonction et relance la commande.\n';
  Object.keys(CARTE.zones).forEach(z => {
    const l = mods.filter(m => m.zone === z); if (!l.length) return;
    o += '\n## ' + CARTE.zones[z] + '\n';
    l.forEach(m => {
      const def = (CARTE.decoupes[m.fichier] || []).find(d => d.nom === m.nom);
      o += '\n### ' + m.nom + '\n\n' + (m.quoi ? m.quoi + '\n\n' : '') + '`' + m.fichier + '`'
        + (def && def.ancre ? ' · ancre : `' + def.ancre.replace(/`/g, '') + '`' : '') + '\n' + (m.tech ? '\n' + m.tech + '\n' : '');
      const avec = m.fn.filter(f => f.desc), sans = m.fn.filter(f => !f.desc);
      if (avec.length) o += '\n' + avec.map(f => '- `' + f.nom + '` — ' + f.desc.replace(/</g, '&lt;')).join('\n') + '\n';
      if (sans.length) o += '\n' + (avec.length ? 'Sans commentaire : ' : 'Fonctions : ') + sans.map(f => '`' + f.nom + '`').join(', ') + '\n';
    });
  });
  o += '\n## Fichiers générés ou tiers\n\n' + CARTE.exclus.map(e => '- `' + e[0] + '` — ' + e[1]).join('\n') + '\n';
  return o;
}

function html(mods) {
  const gabarit = fs.readFileSync(path.join(__dirname, 'gabarit.html'), 'utf8');
  const donnees = { date: new Date().toISOString().slice(0, 10), zones: CARTE.zones, exclus: CARTE.exclus,
    mods: mods.map(m => ({ f: m.fichier, z: m.zone, n: m.nom, q: m.quoi, t: m.tech, d: m.debut, c: m.code.join('\n'), fn: m.fn.map(x => [x.nom, x.ligne, x.desc]) })) };
  // « < » échappé : le code embarqué contient des </script> qui fermeraient la page.
  return gabarit.replace('/*DONNEES*/null', () => JSON.stringify(donnees).replace(/</g, '\\u003c'));
}

module.exports = { construire, markdown, phrase };

if (require.main === module) {
  const mods = construire();
  fs.writeFileSync(path.join(RACINE, 'docs/CARTE-DU-CODE.md'), markdown(mods));
  const h = html(mods);
  fs.writeFileSync(path.join(RACINE, 'docs/carte-du-code.html'), h);
  const total = mods.reduce((s, m) => s + m.fn.length, 0), doc = mods.reduce((s, m) => s + m.fn.filter(f => f.desc).length, 0);
  console.log(mods.length + ' modules, ' + mods.reduce((s, m) => s + m.code.length, 0) + ' lignes, ' + total + ' fonctions dont ' + doc + ' commentées.');
  console.log('docs/CARTE-DU-CODE.md et docs/carte-du-code.html (' + Math.round(h.length / 1024) + ' Ko) écrits.');
}
