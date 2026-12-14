/* Ajoute aux fiches joueurs les stats de début de partie (écarts à 15 min, premier sang, multikills).
     node tools/equipes/oracles-elixir.js <fichier.csv>          rapport seul, n'écrit rien
     node tools/equipes/oracles-elixir.js <fichier.csv> write    met à jour api/_equipes-seed.js
   Le CSV se télécharge sur oracleselixir.com (page Downloads). Ne jamais le committer : 80 Mo. */
'use strict';
const fs=require('fs'), path=require('path'), readline=require('readline');
const CSV=process.argv[2];
const SEED=path.resolve(__dirname,'../../api/_equipes-seed.js');
const WRITE=process.argv[3]==='write';
if(!CSV||!fs.existsSync(CSV)){ console.error('Indique le chemin du CSV Oracle\'s Elixir.'); process.exit(1); }
const DATE=new Date().toISOString().slice(0,10);

function slug(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,''); }
function num(x){ if(x===''||x==null) return null; var n=parseFloat(x); return isFinite(n)?n:null; }
// parseur CSV conscient des guillemets (une ligne = un enregistrement, pas de newline embarqué)
function parseLine(line){
  const out=[]; let cur='', q=false;
  for(let i=0;i<line.length;i++){ const c=line[i];
    if(q){ if(c==='"'){ if(line[i+1]==='"'){cur+='"';i++;} else q=false; } else cur+=c; }
    else { if(c==='"') q=true; else if(c===','){ out.push(cur); cur=''; } else cur+=c; }
  }
  out.push(cur); return out;
}

// cibles : slug(pseudo) -> clés de fiche
const seed=require(SEED);
const targets={}; // slugPseudo -> {keys:[], pseudo}
Object.keys(seed.fiches).forEach(k=>{
  const base=k.replace(/^p:/,'');
  const f=seed.fiches[k];
  // pseudo = le "nom affiché" ; on slug le base (déjà dérivé du pseudo) ET le champ pseudo si présent
  const cands=new Set([slug(base)]);
  if(f.pseudo) cands.add(slug(f.pseudo));
  if(f.id) cands.add(slug(f.id));
  cands.forEach(s=>{ if(!s) return; (targets[s]=targets[s]||{keys:[],slugs:new Set()}); targets[s].keys.push(k); });
});
const agg={}; // slugPseudo -> accumulateur

let H=null, I={};
let total=0, playerRows=0, matchedRows=0;
const rl=readline.createInterface({ input:fs.createReadStream(CSV), crlfDelay:Infinity });
rl.on('line',(line)=>{
  if(H===null){ H=parseLine(line);
    ['datacompleteness','league','date','position','playername','playerid',
     'golddiffat15','xpdiffat15','csdiffat15','goldat15',
     'firstbloodkill','firstbloodassist',
     'doublekills','triplekills','quadrakills','pentakills'].forEach(c=>{ I[c]=H.indexOf(c); });
    return;
  }
  total++;
  const c=parseLine(line);
  const pos=c[I.position];
  if(pos==='team'||!pos) return; // lignes équipe ignorées
  playerRows++;
  const s=slug(c[I.playername]);
  if(!targets[s]) return;
  matchedRows++;
  const a=agg[s]||(agg[s]={g:0, g15:0, gd:0,xpd:0,csd:0, nd15:0, fb:0, dk:0,tk:0,qk:0,pk:0, leagues:new Set()});
  a.g++;
  a.leagues.add(c[I.league]);
  const gd=num(c[I.golddiffat15]), xpd=num(c[I.xpdiffat15]), csd=num(c[I.csdiffat15]);
  if(num(c[I.goldat15])!=null && gd!=null){ a.nd15++; a.gd+=gd; a.xpd+=(xpd||0); a.csd+=(csd||0); }
  if(c[I.firstbloodkill]==='1'||c[I.firstbloodassist]==='1') a.fb++;
  a.dk+=num(c[I.doublekills])||0; a.tk+=num(c[I.triplekills])||0;
  a.qk+=num(c[I.quadrakills])||0; a.pk+=num(c[I.pentakills])||0;
});
rl.on('close',()=>{
  const matched=Object.keys(agg).sort((x,y)=>agg[y].g-agg[x].g);
  console.log('lignes totales:',total,'| lignes joueur:',playerRows,'| lignes matchées:',matchedRows);
  console.log('joueurs (slug) matchés:',matched.length,'/ cibles distinctes:',Object.keys(targets).length);
  console.log('\n=== top 12 par nb de games ===');
  matched.slice(0,12).forEach(s=>{ const a=agg[s];
    console.log(s.padEnd(14), 'g='+a.g, 'g15='+a.nd15,
      'gd15='+(a.nd15?Math.round(a.gd/a.nd15):'-'),
      'xpd15='+(a.nd15?Math.round(a.xpd/a.nd15):'-'),
      'csd15='+(a.nd15?(a.csd/a.nd15).toFixed(1):'-'),
      'fb%='+Math.round(100*a.fb/a.g),
      'multis='+a.dk+'/'+a.tk+'/'+a.qk+'/'+a.pk,
      '['+[...a.leagues].join(',')+']');
  });
  // joueurs non matchés (pour diagnostic)
  const unmatched=Object.keys(targets).filter(s=>!agg[s]);
  console.log('\n=== cibles NON trouvées dans OE ('+unmatched.length+') ===');
  console.log(unmatched.slice(0,40).join(', '));

  if(WRITE){
    let n=0;
    matched.forEach(s=>{ const a=agg[s]; if(a.g<3) return; // seuil d'honnêteté : >=3 games
      const oe={ games:a.g,
        gd15:a.nd15?Math.round(a.gd/a.nd15):null,
        xpd15:a.nd15?Math.round(a.xpd/a.nd15):null,
        csd15:a.nd15?+((a.csd/a.nd15).toFixed(1)):null,
        fbRate:Math.round(100*a.fb/a.g),
        multis:{d:a.dk,t:a.tk,q:a.qk,p:a.pk},
        leagues:[...a.leagues].length,
        source:"Oracle's Elixir", date:DATE };
      targets[s].keys.forEach(k=>{ const c=seed.fiches[k].comp; if(c){ c.oe=oe; n++; } });
    });
    const body='// Données de référence équipes/joueurs (socle livré avec le produit).\n// GÉNÉRÉ — ne pas éditer à la main. Fusionné au domaine \u00ab equipes \u00bb par api/store.js.\n// Sources : Leaguepedia + lolpros.gg + Oracle\u2019s Elixir.\nmodule.exports = '+JSON.stringify(seed)+';\n';
    fs.writeFileSync(SEED, body);
    console.log('\n=== ÉCRIT : '+n+' fiches enrichies (oe) — '+(fs.statSync(SEED).size/1024|0)+' KB ===');
  } else {
    console.log('\n(DRY RUN — relancer avec "write" pour écrire)');
  }
});
