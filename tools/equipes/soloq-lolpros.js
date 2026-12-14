/* Rafraîchit le rang SoloQ, le bilan, les classements et les saisons des fiches, depuis lolpros.gg.
     node tools/equipes/soloq-lolpros.js      met à jour api/_equipes-seed.js
   Une requête toutes les 4 s, exprès : environ 10 min. Les profils sont gardés dans cache/ (non
   versionné) ; vider ce dossier pour un relevé neuf. Les identifiants de joueur (PUUID) de lolpros
   sont chiffrés pour LEUR clé Riot : inutilisables avec la nôtre, donc pas conservés. */
'use strict';
const fs=require('fs'),path=require('path');
const SEED=path.resolve(__dirname,'../../api/_equipes-seed.js');
const C=path.join(__dirname,'cache'); fs.mkdirSync(C,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pretty=t=>t?String(t).replace(/^\d+_/,'').replace(/^./,c=>c.toUpperCase()):null;
const rk=x=>x&&x.tier?{tier:pretty(x.tier),division:x.division||null,lp:x.league_points==null?null:x.league_points}:null;
async function prof(slug){
  const f=path.join(C,'profile2_'+slug+'.json');
  if(fs.existsSync(f)) return {j:JSON.parse(fs.readFileSync(f,'utf8')),d:fs.statSync(f).mtime.toISOString().slice(0,10)};
  for(let a=0;a<12;a++){ await sleep(4000);
    try{ const r=await fetch('https://api.lolpros.gg/es/profiles/'+encodeURIComponent(slug),{headers:{'User-Agent':'VisionScore-admin-seed/1.0'}});
      if(r.status===404){console.log('404',slug);return null;}
      if(r.ok){const j=await r.json();fs.writeFileSync(f,JSON.stringify(j));console.log('ok',slug);return {j,d:new Date().toISOString().slice(0,10)};}
      console.log(r.status,slug); await sleep(60000);
    }catch(e){console.log('fail',slug,e.message);await sleep(10000);} }
  return null;
}
(async()=>{
  const entete=fs.readFileSync(SEED,'utf8').split('module.exports')[0];
  const seed=require(SEED); let ok=0; const ko=[];
  const by={}; for(const k in seed.fiches){const m=String(seed.fiches[k].lolpros||'').match(/player\/([^\/?#]+)/); if(m)(by[decodeURIComponent(m[1])]=by[decodeURIComponent(m[1])]||[]).push(k);}
  for(const slug in by){
    const p=await prof(slug); const lp=p&&p.j.league_player; if(!lp||!(lp.accounts||[]).length){ko.push(slug);continue;}
    const A=lp.accounts,m=A[0],R=p.j.rankings||{};
    const S={}; // par saison : meilleure fin et meilleur pic, tous comptes confondus
    A.forEach(a=>(a.seasons||[]).forEach(s=>{const n=+(String(s.id).match(/(\d+)/)||[])[1];if(!n)return;const o=S[n]=S[n]||{};
      ['end','peak'].forEach(q=>{if(s[q]&&s[q].tier&&(!o[q]||s[q].score>o[q].score))o[q]=s[q];});}));
    const seasons=Object.keys(S).map(Number).sort((a,b)=>b-a).slice(0,4).map(n=>({id:String(2010+n),end:rk(S[n].end),peak:rk(S[n].peak)}));
    by[slug].forEach(k=>{ const q=seed.fiches[k].soloq; if(!q) return;
      const r=m.rank||{}, g=(r.wins||0)+(r.losses||0);
      q.rank=rk(r)||q.rank; if(g){q.record={w:r.wins,l:r.losses};q.wr=Math.round(100*r.wins/g);}
      if(lp.score!=null) q.lolprosScore=lp.score;
      q.rankings=Object.assign({},q.rankings,{global:R.global||null,country:R.country||null,role:R.position||null,countryRole:R.country_position||null});
      q.accounts=(q.accounts||[]).map(acc=>{const h=A.find(a=>(a.gamename+'#'+a.tagline).toLowerCase()===String(acc.riotId).toLowerCase());
        if(h&&h.rank&&h.rank.tier) acc.rank=Object.assign(rk(h.rank),{w:h.rank.wins||0,l:h.rank.losses||0}); return acc;});
      q.seasons=seasons; q.date=p.d; ok++; });
  }
  fs.writeFileSync(SEED,entete+'module.exports = '+JSON.stringify(seed)+';\n');
  console.log('fiches rafraîchies',ok,'| sans profil',ko,'|',(fs.statSync(SEED).size/1024|0)+' Ko');
})();
