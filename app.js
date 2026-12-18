/* =====================================================================
   App Gérant — Dago Moto Shop (téléphone, Android et iPhone)
   Lit le résumé envoyé par la caisse (boutique/etat) en temps réel.
   Envoie les décisions (ventes sous le minimum) et des messages (commandes).
   Hors ligne : affiche les dernières données reçues.
   ===================================================================== */
"use strict";
const APP_VERSION="3.64 · 18/12";
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtN=n=>Math.round(Number(n)||0).toLocaleString("fr-FR").replace(/ | /g," ");
const fd=d=>d?d.slice(8,10)+"/"+d.slice(5,7):"";
const MOIS=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const ago=ts=>{const s=Math.round((Date.now()-ts)/1000);return s<60?"à l'instant":s<3600?"il y a "+Math.round(s/60)+" min":s<86400?"il y a "+Math.round(s/3600)+" h":"le "+new Date(ts).toLocaleDateString("fr-FR")};
const tag=(t,k)=>`<span class="tag ${k||""}">${esc(t)}</span>`;
let E=null,META={fromCache:false},TAB="jour",SENT={},USER=null,UNSUB=null;
try{SENT=JSON.parse(localStorage.getItem("dg_sent")||"{}")}catch(e){}
function toast(m,ms){const e=document.createElement("div");e.className="toast";e.textContent=m;$("#toasts").appendChild(e);setTimeout(()=>e.remove(),ms||3000)}
function ask(msg,ok,reason){return new Promise(res=>{const bg=document.createElement("div");bg.className="sheet-bg";
 bg.innerHTML=`<div class="sheet" role="dialog"><p><b>${esc(msg)}</b></p>${reason?`<textarea id="ar" rows="3" placeholder="${esc(reason)}"></textarea>`:""}<div class="acts"><button class="b2 no" data-n>Annuler</button><button class="b2 yes" data-y>${esc(ok)}</button></div></div>`;
 document.body.appendChild(bg);bg.querySelector("[data-n]").onclick=()=>{bg.remove();res(false)};bg.querySelector("[data-y]").onclick=()=>{const v=reason?bg.querySelector("#ar").value.trim():true;if(reason&&reason.includes("obligatoire")&&v.length<3){toast("Motif obligatoire");return}bg.remove();res(v||true)};
 setTimeout(()=>{const t=bg.querySelector("textarea");if(t)t.focus()},50)})}

/* ---------- démarrage ---------- */
(async()=>{if(!window.DG_CONFIG||!DG_CONFIG.apiKey&&FBX.kind!=="mock"){$("#app").innerHTML=`<div class="login"><div class="lbox"><img class="logo big" src="icon-512.png" style="border-radius:28px" alt="Dago Moto Shop"><h1>App Gérant</h1><p>La configuration Firebase n'est pas encore installée (fichier config.js).</p></div></div>`;return}
 const NOP=(()=>{try{return localStorage.getItem("dg_nopersist")==="1"}catch(e){return true}})();
 /* Secours : si rien ne s'affiche (stockage du téléphone bloqué), on redémarre une fois sans le cache hors ligne. */
 const fallback=()=>{if(NOP)return;try{localStorage.setItem("dg_nopersist","1")}catch(e){}location.reload()};
 setTimeout(()=>{if(!window.DG_BOOT||!DG_BOOT.ok)fallback()},8000);
 setTimeout(()=>{if(USER&&!E&&navigator.onLine)fallback()},14000);
 try{const r=FBX.init(DG_CONFIG||{},{persistent:!NOP});if(r&&r.then)await Promise.race([r,new Promise(z=>setTimeout(z,4000))])}catch(e){const m=document.getElementById("bootmsg");if(m)m.textContent="Erreur : "+(e.message||e)}
 FBX.onAuth(u=>{USER=u;if(!u){if(UNSUB){UNSUB();UNSUB=null}return loginScreen()}
  if(!UNSUB)UNSUB=FBX.onDoc("boutique/etat",(d,m)=>{try{E=d&&typeof d.json==="string"?JSON.parse(d.json):d}catch(x){E=null};META=m||{};adjOld();watchObj();checkAlerts();render()},e=>{$("#app").innerHTML=`<div class="login"><div class="lbox"><h1>Accès refusé</h1><p>${esc(e.message||e)}</p><button class="b2 yes" id="lo">Se déconnecter</button></div></div>`;$("#lo").onclick=()=>FBX.signOut()});
  render();setTimeout(majRelay,3000)})})();
async function majRelay(){/* publie la dernière version de la caisse (maj/derniere.json) dans Firebase si elle est plus récente */
 try{if(!/gerant@/.test(USER&&USER.email||""))return;const r=await fetch("maj/derniere.json?"+Date.now(),{cache:"no-store"});if(!r.ok)return;const j=await r.json();
 const cur=await FBX.get("maj/caisse");const n=v=>String(v||"0").split(".").map(Number),c=(a,b)=>{a=n(a);b=n(b);for(let i=0;i<3;i++)if((a[i]||0)!==(b[i]||0))return(a[i]||0)-(b[i]||0);return 0};
 if(cur&&cur.cle&&j.version&&j.url&&c(j.version,cur.version)>0)await FBX.set("maj/caisse",{version:j.version,url:j.url,publie:Date.now()},true)}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&USER)majRelay()});setInterval(()=>{if(USER&&!document.hidden)majRelay()},5*60000);
if("serviceWorker"in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{});
window.addEventListener("online",render);window.addEventListener("offline",render);
const EYE='<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
function loginScreen(){window.APP_OK=1;window.DG_BOOT&&(DG_BOOT.ok=true);$("#app").innerHTML=`<div class="login"><form class="lbox" id="lf"><img class="logo big" src="icon-512.png" style="border-radius:28px" alt="Dago Moto Shop"><h1>App Gérant</h1><p class="mute">Version ${APP_VERSION}</p>
 <label>E-mail<input id="le" type="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(localStorage.getItem("dg_email")||"")}"></label>
 <label>Mot de passe<span class="pw"><input id="lp" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false"><button type="button" class="eye" id="lv" aria-label="Afficher le mot de passe">${ic(EYE)}</button></span></label>
 <button class="b2 yes" type="submit">Se connecter</button></form></div>`;
 $("#lv").onclick=()=>{const p=$("#lp");p.type=p.type==="password"?"text":"password"};$("#lf").onsubmit=async e=>{e.preventDefault();const em=$("#le").value.trim().toLowerCase();try{await FBX.signIn(em,$("#lp").value.trim());localStorage.setItem("dg_email",em)}catch(x){toast(/invalid|wrong|not-found/.test(String(x.code||x.message))?"E-mail ou mot de passe incorrect":"Connexion impossible : vérifiez internet",4000)}}}

/* ---------- affichage ---------- */
const TABS=[["jour","Jour",'<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>'],["caisse","Caisse",'<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M6 15h4"/>'],["dettes","Dettes",'<circle cx="9" cy="8" r="4"/><path d="M2 21c1-4 4-6 7-6s6 2 7 6M17 11h5M19.5 8.5v5"/>'],["mois","Mois",'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],["plus","Plus",'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'],["valider","Valider",'<path d="m5 12 5 5 9-10"/>']];
const ic=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const PEN='<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>';const SRCH='<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>';const CLOCK='<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',BOX='<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>';const WARN='<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.5"/>',CHEV='<path d="m9 6 6 6-6 6"/>',MSG='<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/>';
let DF="tout";
function pending(){return E?E.validations.filter(v=>!SENT[v.cle]):[]}
function render(){window.APP_OK=1;if(!USER)return;setTimeout(()=>flushQ(),50);window.DG_BOOT&&(DG_BOOT.ok=true);const sy=$(".body")?$(".body").scrollTop:0;
 if(!E){const on=navigator.onLine;$("#app").innerHTML=`<div class="boot3"><img class="bi" src="icon-512.png" alt="Dago Moto Shop">
 <div class="bw"><h1 class="bh">Bonjour,<br><span>Dago.</span></h1>
 ${on?`<div class="bbar" aria-hidden="true"><i></i></div><p class="btt">Vos chiffres arrivent…</p>`:`<p class="btt">Pas de connexion</p>`}
 <p class="bs" id="bs">${on?"Quelques secondes avec une bonne connexion.":"Les chiffres s'afficheront dès que le téléphone sera connecté."}</p>
 <button class="b2 yes full" id="brt" hidden>Réessayer</button>
 <div class="bf"><span>Version ${APP_VERSION}</span><button class="lnk" id="lo">Se déconnecter</button></div></div></div>`;
 $("#lo").onclick=()=>FBX.signOut();$("#brt").onclick=()=>location.reload();
 clearTimeout(window._bt);window._bt=setTimeout(()=>{if(E||!$("#bs"))return;$("#bs").textContent="C'est plus long que d'habitude. Vérifiez internet, ou que la caisse du magasin a déjà envoyé ses chiffres (ordi allumé et connecté).";$("#brt").hidden=false},12000);return}
 const off=!navigator.onLine||META.fromCache,old=Date.now()-E.maj>15*60000,nV=pending().length;
 const mois=(m=>m[0].toUpperCase()+m.slice(1))(MOIS[+E.mois.m.slice(5)-1]);
 const titles={jour:["",new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}).replace(/^./,c=>c.toUpperCase()),"Aujourd'hui"],valider:["","Prix bas","À valider"+(E.validations.length?` <span class="mute">(${nV})</span>`:"")],dettes:["","Clients","Dettes"],mois:["",E.mois.m.slice(0,4),mois],plus:["",esc(E.boutique),"Plus"],caisse:["","Soldes et opérations","Caisse"]};
 const T=titles[TAB];
 $("#app").innerHTML=`<header class="mh"><div class="hl"><img class="lg" src="icon-512.png" alt="" aria-hidden="true"><div><small>${T[1]}</small><h1>${T[2]}</h1></div></div>
 <div class="hr"><span class="sync ${off||old?"w":""}">${off?"Hors ligne":"Caisse · "+ago(E.maj).replace("il y a ","").replace("à l'instant","maintenant")}</span><button class="ib" id="srch" aria-label="Rechercher">${ic(SRCH)}</button></div></header>
 ${old&&!off?`<div class="warnbar" role="status">La caisse n'a rien envoyé depuis ${ago(E.maj).replace("il y a ","")} : PC éteint, logiciel fermé ou pas d'internet au magasin.</div>`:""}
 <main class="body">${({jour:vJour,caisse:vCaisse,valider:vValider,dettes:vDettes,mois:vMois,plus:vPlus})[TAB]()}</main>
 <nav class="tabs" aria-label="Menu">${TABS.filter(([k])=>k!=="valider"||nV||TAB==="valider").map(([k,l,p])=>`<button class="${k===TAB?"on":""}" data-t="${k}" ${k===TAB?'aria-current="page"':""}><span class="pill">${ic(p)}${k==="valider"&&nV?`<em>${nV}</em>`:""}</span>${l}</button>`).join("")}</nav>`;
 $$("[data-t]").forEach(b=>b.onclick=()=>{TAB=b.dataset.t;render();$(".body").scrollTop=0});
 bind();const bd=$(".body");if(bd&&sy)bd.scrollTop=sy}
function bar(v,max,a){return`<span class="bt ${a?"a":""}"><i style="width:${max?Math.max(2,Math.round(v*100/max)):0}%"></i></span>`}
const CSTK="Achat de stock / paiement fournisseur",HC=/^Achat de stock|^Retraits des associ|^Dépenses camion/;function hbars(L,a){const mx=Math.max(1,...L.map(x=>x[1]));return L.map(([c,v])=>`<button class="hb hbb" data-cat="${esc(c)}" data-ck="${a?"v":"s"}" aria-label="Détail : ${esc(c)}"><div class="t"><span>${esc(c)}</span><b>${fmtN(v)}${ic(CHV)}</b></div>${bar(v,mx,a)}</button>`).join("")}
function spark(){const P=E.mois.parJour.slice(-7);if(P.length<2)return"";const mx=Math.max(1,...P.map(x=>x[1]));
 return`<div class="spark" role="img" aria-label="Ventes des derniers jours">${P.map(([d,v],i)=>`<div><i class="${i===P.length-1?"on":""}" style="height:${Math.max(3,Math.round(v*44/mx))}px"></i><span>${d}</span></div>`).join("")}</div>`}
const kbox=(k,l,v,cls,sub)=>`<button class="kb" data-sh="${k}"><span class="l">${l}</span><b class="${cls||""}">${v}${/\d$/.test(v)?'<i class="u">Ar</i>':""}</b>${sub?`<small>${sub}</small>`:""}</button>`;
const lrow=(k,l,v,cls)=>`<button class="lr" data-sh="${k}"><span>${l}</span><b class="${cls||""}">${v}</b>${ic(CHEV)}</button>`;
function vJour(){const j=E.jour,nV=pending().length,late=E.dettes.liste.filter(x=>x.retard),nA=(nV?1:0)+(E.refusees?1:0)+(late.length?1:0)+(E.stock.faible.length?1:0);
 return`<div class="dayp"><button class="chip2" id="dayb">${ic('<path d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4"/>')}Autre jour</button></div><button class="card hero tap" data-sh="ventes"><div class="ht"><div><div class="l">Ventes du jour</div><div class="v">${fmtN(j.ventes)} <small>Ar</small></div>
 <div class="leg"><span>${j.motos} moto${j.motos>1?"s":""} · ${j.tickets.filter(t=>!t.annule&&!t.ancienne).length} ticket(s)</span></div>${j.anciennes?`<div class="s" style="margin-top:4px">Hors anciennes dettes : ${fmtN(j.anciennes)} Ar</div>`:""}</div>${j.cloture?tag("Clôturée","g"):hoursOf(new Date())?tag("Journée ouverte","w"):tag("Boutique fermée")}</div>${spark()}</button>
 <section class="kg" aria-label="Chiffres clés">${kbox("encaisse","Encaissé",fmtN(j.encaisse))}${kbox("depenses","Dépenses",(j.depenses?"−":"")+fmtN(j.depenses),j.depenses?"red":"")}${kbox("marge","Marge estimée",j.marge==null?"—":fmtN(j.marge),"",j.couv&&j.couv<100?"coût connu "+j.couv+" %":"")}${kbox("credit","À crédit",fmtN(j.credit),j.credit?"amb":"")}</section>
 ${vObjJour()}
 <section class="card list" aria-label="Résumé">${lrow("soldes","Espèces attendues",fmtN(j.especes))}${lrow("cloture","Clôture",j.cloture?(j.cloture.ecart?"Écart "+fmtN(j.cloture.ecart):"Caisse juste"):"Pas encore faite",j.cloture?(j.cloture.ecart?"red":""):"amb")}</section>
 ${nA?`<div class="sec"><h2>À traiter</h2>${tag(nA,"r")}</div><section class="card list" aria-label="À traiter">
 ${nV?`<button class="ar" data-go="valider"><i class="ic a">${ic(WARN)}</i><span class="grow"><b>${nV} vente${nV>1?"s":""} sous le minimum</b><small>à accepter ou refuser</small></span>${ic(CHEV)}</button>`:""}
 ${E.refusees?`<div class="ar"><i class="ic r">${ic(WARN)}</i><span class="grow"><b>${E.refusees} vente(s) refusée(s)</b><small>pas encore régularisée(s) au magasin</small></span></div>`:""}
 ${late.length?`<button class="ar" data-go="dettes"><i class="ic r">${ic(CLOCK)}</i><span class="grow"><b>${late.length} dette${late.length>1?"s":""} en retard</b><small>${esc(late.slice(0,2).map(x=>x.tiers).join(", "))} · ${fmtN(late.reduce((s,x)=>s+x.reste,0))}</small></span>${ic(CHEV)}</button>`:""}
 ${E.stock.faible.length?`<button class="ar" data-go="plus"><i class="ic a">${ic(BOX)}</i><span class="grow"><b>Stock faible : ${E.stock.faible.length} article(s)</b><small>${esc(E.stock.faible.slice(0,2).map(i=>i.nom).join(", "))}</small></span>${ic(CHEV)}</button>`:""}</section>`:""}
 <div class="sec"><h2>Tickets du jour</h2></div><section class="card list">${j.tickets.map((t,i)=>`<button class="li tap ${t.annule?"strike":""}" data-tk="${i}"><span class="grow"><b>${esc(t.lib)}</b><small class="mute">${t.h}${t.n?" · n° "+t.n:""}${t.tiers?" · "+esc(t.tiers):""}</small>${t.annule?`<span class="tgs">${tag("annulé","r")}</span>`:t.ancienne?`<span class="tgs">${tag("ancienne dette · non comptée")}</span>`:""}</span><b>${fmtN(t.tot)}</b></button>`).join("")||`<p class="mute pad">Aucune vente pour l'instant.</p>`}</section>
 <div class="sec"><h2>Dépenses du jour</h2></div><section class="card list">${j.depensesListe.map(o=>`<button class="li tap" data-sh="depenses"><span class="grow"><b>${esc(o.lib)}</b><small class="mute">${o.h} · ${esc(o.cat)}${o.tiers?" · "+esc(o.tiers):""}</small></span><b class="red">−${fmtN(o.m)}</b></button>`).join("")||`<p class="mute pad">Aucune dépense.</p>`}</section>`}
function vValider(){const L=E.validations;if(!L.length)return`<div class="empty e2"><span class="ei">${ic('<path d="m5 12 5 5 9-10"/>')}</span><b>Tout est en ordre</b><span>Aucune vente sous le prix minimum à valider.</span></div>`;
 return L.map(v=>{const prix=v.lignes.reduce((s,l)=>s+l.prix,0),mn=v.lignes.reduce((s,l)=>s+l.minimum,0),ct=v.lignes.reduce((s,l)=>s+l.cout,0),sent=SENT[v.cle];
  return`<article class="card vc"><div class="top"><div><h3>${esc(v.lignes.map(l=>l.lib).join(" + "))}</h3><div class="mute sm">${v.ticket?"Ticket n° "+v.ticket+" · ":""}${fd(v.date)} · ${esc(v.par)}</div></div>${tag(v.vente)}</div>
  <div class="cmp"><div><small>Vendu</small><b>${fmtN(prix)}</b></div><div><small>Minimum</small><b>${fmtN(mn)}</b></div><div class="bad"><small>Écart</small><b>${fmtN(prix-mn)}</b></div></div>
  <div class="motif"><b>Client :</b> ${esc(v.tiers||"client comptoir")}${ct?`<br><b>Marge restante :</b> <span class="${prix<ct?"red":""}">${fmtN(prix-ct)} Ar (${Math.round((prix-ct)*100/prix)} %)</span>`:""}${v.motif?`<br><b>Motif du caissier :</b> « ${esc(v.motif)} »`:""}</div>
  ${sent?`<div class="note">${sent==="accepte"?"Accepté":"Refusé"} — transmis à la caisse${navigator.onLine?"":" dès le retour du réseau"}.</div>`:`<div class="acts"><button class="b2 no" data-ref="${esc(v.cle)}">Refuser</button><button class="b2 yes" data-acc="${esc(v.cle)}">Accepter</button></div>
  <div class="s">La décision s'affiche sur la caisse tout de suite (ou dès que le PC retrouve internet).</div>`}</article>`}).join("")}
function dueSoon(x){if(!x.ech||x.retard)return false;const d=(new Date(x.ech)-new Date(new Date().toISOString().slice(0,10)))/864e5;return d>=0&&d<=7}
function relance(x){return`Bonjour ${x.tiers}, c'est Dago Moto Shop. Petit rappel : il reste ${fmtN(x.reste)} Ar à régler${x.lib?" pour « "+x.lib+" »":""}${x.ech?(x.retard?", l'échéance était le ":", échéance le ")+fd(x.ech):""}. Merci de passer à la boutique ou de payer par MVola.`}
function daysLate(x){return Math.max(1,Math.round((new Date(new Date().toISOString().slice(0,10))-new Date(x.ech))/864e5))}
function ini(n){const w=String(n||"?").trim().split(/\s+/);return(w.length>1?w[0][0]+w[1][0]:w[0].slice(0,2)).toUpperCase()}
function vDettes(){const all=E.dettes.liste,late=all.filter(x=>x.retard),L=DF==="retard"?late:DF==="semaine"?all.filter(dueSoon):all,sl=late.reduce((s,x)=>s+x.reste,0),tt=E.dettes.total;
 return`<section class="card" aria-label="Total des dettes"><div class="l2">Total à encaisser · ${E.dettes.n} client${E.dettes.n>1?"s":""}</div><div class="big">${fmtN(tt)} <small>Ar</small></div>
 ${tt?`<div class="split" role="img" aria-label="En retard ${fmtN(sl)}, à venir ${fmtN(tt-sl)}"><i style="width:${Math.round(sl*100/tt)}%"></i><b></b></div><div class="spl"><span><b class="red">En retard</b> · ${fmtN(sl)}</span><span>À venir · ${fmtN(tt-sl)}</span></div>`:""}</section>
 <div class="seg3" role="group" aria-label="Filtre">${[["tout","Toutes"],["retard","En retard"],["semaine","Semaine"],["payees","Payées"]].map(([k,l])=>`<button class="${DF===k?"on":""}" data-df="${k}" aria-pressed="${DF===k}">${l}</button>`).join("")}</div>
 ${DF==="payees"?`<div id="payees"><p class="mute pad">Chargement des paiements…</p></div>`:L.length?`<section class="card list" aria-label="Liste des dettes">${L.map(x=>`<div class="dr"><span class="av" aria-hidden="true">${esc(ini(x.tiers))}</span><div class="grow"><div class="dt"><b>${esc(x.tiers)}</b><b>${fmtN(x.reste)}</b></div><small class="mute el">${esc(x.lib)}</small><div>${MODS["d:"+x.id]==="modif"?tag("modification envoyée","w")+" ":""}${x.ech?(x.retard?tag(daysLate(x)+" j de retard","r"):tag("Échéance le "+fd(x.ech),dueSoon(x)?"w":"")):tag("Sans échéance")}</div></div>
 <span class="dbtn"><button class="ib" data-rel="${all.indexOf(x)}" aria-label="Relancer ${esc(x.tiers)}">${ic(MSG)}</button>${x.id&&E.listes?`<button class="ib" data-edd="${all.indexOf(x)}" aria-label="Modifier la dette de ${esc(x.tiers)}">${ic(PEN)}</button>`:""}</span></div>`).join("")}</section><p class="s" style="text-align:center;margin:0">Le bouton bulle prépare le message de relance (WhatsApp, SMS…).</p>`:`<div class="empty">Aucune dette ici.</div>`}`}
/* paiements de dettes reçus (depuis la sauvegarde en ligne) */
async function fillPayees(){const box=$("#payees");if(!box)return;let B;try{B=await loadBK()}catch(e){box.innerHTML=`<div class="note">Historique indisponible (pas de sauvegarde en ligne lisible).</div>`;return}
 const ALIAS={"tojo cousin":"Tojo Rasamimanana"};const O=B.ops.map(x=>x.o).filter(o=>!o.annule&&o.type==="E"&&/^Règlement dette|^Acompte/.test(o.cat||"")).map(o=>ALIAS[normName(o.tiers)]?{...o,tiers:ALIAS[normName(o.tiers)]}:o).sort((a,b)=>(b.date+(b.ts||0)).localeCompare(a.date+(a.ts||0)));
 const ouverts=new Set(E.dettes.liste.map(x=>normName(x.tiers)));
 const m0=E.mois.m,mois=O.filter(o=>String(o.date).startsWith(m0)),tot=mois.reduce((t,o)=>t+(+o.montant||0),0);
 const byT={};O.forEach(o=>{const k=o.tiers||"(sans nom)";(byT[k]=byT[k]||{n:0,m:0,last:o.date,soldee:!ouverts.has(normName(k))}).n++;byT[k].m+=+o.montant||0});
 const sold=Object.entries(byT).filter(([,v])=>v.soldee);
 box.innerHTML=`<section class="card"><div class="l2">Paiements reçus ce mois</div><div class="big">${fmtN(tot)} <small>Ar</small></div><div class="s">${mois.length} versement(s) · ${sold.length} client(s) n'ont plus de dette</div></section>
 ${sold.length?`<h2>Dettes soldées</h2><section class="card list">${sold.map(([k,v])=>`<div class="lr"><span>${esc(k)}<small class="mute" style="display:block;font-size:12.5px">${v.n} versement(s) · dernier le ${fd(v.last)}</small></span><b class="okc">${fmtN(v.m)}</b></div>`).join("")}</section>`:""}
 <h2>Tous les versements</h2><section class="card list">${O.map(o=>`<button class="lr" data-eop2="${esc(o.id)}"><span>${esc(o.tiers||o.libelle)}<small class="mute" style="display:block;font-size:12.5px">${fd(o.date)} · ${esc(o.mode)}${ouverts.has(normName(o.tiers))?"":" · soldée"}</small></span><b>${fmtN(o.montant)}</b>${ic(PEN)}</button>`).join("")||`<p class="mute pad">Aucun versement enregistré.</p>`}</section>
 <p class="s">D'après la sauvegarde en ligne de ${new Date(B.ts).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}.</p>`;
 const byId=Object.fromEntries(O.map(o=>[o.id,o]));$$("[data-eop2]").forEach(b=>b.onclick=()=>{const o=byId[b.dataset.eop2];if(o)editOp({id:o.id,lib:o.libelle,m:+o.montant,mode:o.mode,cat:o.cat,tiers:o.tiers||"",obs:o.obs||"",type:o.type})})}
const normName=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g," ").trim();
let MF="mois";
function vModeles(){const m=E.mois;if(!m.modeles)return`<section class="card"><div class="ct"><b>Scooters vendus par modèle</b></div><div class="note">Ce graphique apparaîtra après la mise à jour de la caisse du PC (version 2.1).</div></section>`;
 const SK=skMerged(),L0=aliasMods(MF==="tout"?m.modelesTout:m.modeles),seen=new Set(L0.map(x=>x[0]));
 const L=L0.map(([nom,q,v])=>({nom,q,v,st:SK&&SK[nom]?SK[nom][0]:null,co:SK&&SK[nom]?SK[nom][1]:0}));
 if(SK)Object.entries(SK).forEach(([nom,[st,co]])=>{if(st>0&&!seen.has(nom))L.push({nom,q:0,v:0,st,co})});
 L.sort((a,b)=>b.q-a.q||(b.st||0)-(a.st||0));
 const n=L.reduce((s,x)=>s+x.q,0);
 return`${SK?statsMod(L,n):""}<section class="card" aria-label="Scooters vendus par modèle"><div class="ct"><b>Scooters vendus par modèle</b><span class="sm mute">${n} vendu${n>1?"s":""}</span></div>
 <div class="seg3" role="group" aria-label="Période" style="margin:4px 0 12px">${[["mois","Ce mois"],["tout","Depuis le début"]].map(([k,l])=>`<button class="${MF===k?"on":""}" data-mf="${k}" aria-pressed="${MF===k}">${l}</button>`).join("")}</div>
 ${SK?`<div class="mleg" aria-hidden="true"><span><i class="k1"></i>Vendus</span><span><i class="k2"></i>En stock</span></div>`:""}
 ${L.map(x=>{const tot=x.q+(x.st||0),pc=tot?Math.round(x.q*100/tot):0,low=x.st!=null&&x.st<=1&&x.q>=2,slow=x.st!=null&&x.st>=3&&pc<30;
  return`<button class="hb hbb" data-mdl="${esc(x.nom)}" aria-label="${esc(x.nom)} : ${x.q} vendus${x.st!=null?", "+x.st+" en stock":""}"><div class="t"><span>${esc(x.nom)}</span><b>${x.st!=null?`${x.q}<small class="mute">/${tot}</small>`:x.q}${ic(CHV)}</b></div>
  ${x.st!=null?`<span class="sbar"><i style="width:${Math.max(x.q?3:0,pc)}%"></i></span>`:`<span class="bt a mdl"><i style="width:${Math.max(3,Math.round(x.q*100/Math.max(1,...L.map(y=>y.q))))}%"></i></span>`}
  <div class="s" style="margin-top:3px">${x.q?fmtN(x.v)+" Ar <span class=\"fmg\">· "+fmtN(x.v*5)+" Fmg</span>"+(x.q>1?"<br>moyenne "+fmtN(x.v/x.q)+" Ar <span class=\"fmg\">· "+fmtN(x.v/x.q*5)+" Fmg</span>":""):"Aucune vente"}${x.st!=null?` · <span class="${low?"red":slow?"amb":""}">${x.st} en stock${low?" — réassort":slow?" — lent":""}</span>`:""}</div></button>`}).join("")||`<p class="mute pad">Aucun scooter vendu sur cette période.</p>`}</section>`}
function statsMod(L,n){const st=L.reduce((s,x)=>s+(x.st||0),0),val=L.reduce((s,x)=>s+(x.st||0)*x.co,0),tot=n+st,ec=tot?Math.round(n*100/tot):0;
 const cm=E.mois.m===new Date().toISOString().slice(0,7),jr=MF==="mois"?(cm?new Date().getDate():new Date(+E.mois.m.slice(0,4),+E.mois.m.slice(5),0).getDate()):0,ry=jr&&n?n/jr:0,cv=ry?Math.round(st/ry):null;
 const R=L.filter(x=>x.q&&x.co).map(x=>({...x,mu:x.v/x.q-x.co,mt:x.v-x.q*x.co})),mg=R.reduce((s,x)=>s+x.mt,0),nq=R.reduce((s,x)=>s+x.q,0);
 const best=[...R].sort((a,b)=>b.mt-a.mt)[0],bu=[...R].filter(x=>x.q>=2).sort((a,b)=>b.mu-a.mu)[0];
 const slow=L.filter(x=>(x.st||0)>=3&&x.q*100/((x.q+x.st)||1)<30).sort((a,b)=>b.st*b.co-a.st*a.co).slice(0,3),low=L.filter(x=>x.st!=null&&x.st<=1&&x.q>=2).slice(0,3);
 const K=(l,v,s)=>`<div class="mk"><span>${l}</span><b>${v}</b>${s?`<small>${s}</small>`:""}</div>`;
 return`<section class="card" aria-label="Statistiques scooters"><div class="ct"><b>Statistiques scooters</b><span class="sm mute">${MF==="mois"?"ce mois":"depuis le début"}</span></div>
 <div class="mkg">${K("Écoulement",ec+" %",`${n} vendus sur ${tot}`)}${K("En stock",st,"valeur "+fmtM(val))}${cv!=null?K("Stock pour",cv+" jours",`rythme ${ry.toFixed(1).replace(".",",")}/jour`):K("Vendus",n,"")}${nq?K("Marge moy.",fmtM(mg/nq),"par scooter"):K("Marge","—","coûts manquants")}</div>
 ${best?`<div class="mrow"><span>Rapporte le plus</span><b>${esc(best.nom)}</b><small>${fmtM(best.mt)} de marge</small></div>`:""}
 ${bu&&bu!==best?`<div class="mrow"><span>Meilleure marge unitaire</span><b>${esc(bu.nom)}</b><small>${fmtM(bu.mu)} / scooter</small></div>`:""}
 ${low.length?`<div class="mrow"><span class="red">À réassortir</span><b>${low.map(x=>esc(x.nom)).join(", ")}</b><small>se vendent, presque plus de stock</small></div>`:""}
 ${slow.length?`<div class="mrow"><span class="amb">À pousser</span><b>${slow.map(x=>esc(x.nom)+" ("+x.st+")").join(", ")}</b><small>moins de 30 % écoulé · ${fmtM(slow.reduce((s,x)=>s+x.st*x.co,0))} immobilisés</small></div>`:""}<button class="b2 ghost full" id="skbtn" style="margin-top:10px">${ic('<path d="M4 7h16M4 12h16M4 17h10"/>')}Corriger le stock · ajouter un article</button></section>`}
/* stock modifiable depuis le téléphone : corrections en attente gardées ici jusqu'à ce que la caisse les applique */
let STK=(()=>{try{return JSON.parse(localStorage.getItem("dg_stk")||"{}")}catch(e){return{}}})(),ART=(()=>{try{return JSON.parse(localStorage.getItem("dg_art")||"[]")}catch(e){return[]}})();
let EDT=(()=>{try{return JSON.parse(localStorage.getItem("dg_edt")||"{}")}catch(e){return{}}})();
function skSave(){localStorage.setItem("dg_edt",JSON.stringify(EDT));localStorage.setItem("dg_stk",JSON.stringify(STK));localStorage.setItem("dg_art",JSON.stringify(ART))}
const normT=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\s+/g," ").trim();
function modAlias(n){const t=normT(n);if(/^kymco vjr 1(00|10)(\/110)?$/.test(t))return"Kymco VJR 100/110";if(/^kymco many 1(00|10)(\/110)?$/.test(t))return"Kymco Many 100/110";if(/^kymco (super g5|g5 megafi|g5) 125( ?\/ ?g6e ?\/ ?xsense)?$|^kymco (g6e|xsense)( 125)?$/.test(t))return"Kymco G5 Megafi 125/G6E/Xsense";if(/^kymco (super g5|g5 megafi|g5) 150$/.test(t))return"Kymco G5 Megafi 150";if(/^kymco (many( 125)?[ \/]+romeo 125|romeo 125|many 125)$/.test(t))return"Kymco Many/Romeo 125";return n}
function aliasMods(L){const o={};(L||[]).forEach(([n,q,v])=>{const k=modAlias(n);(o[k]=o[k]||[k,0,0])[1]+=q;o[k][2]+=v});return Object.values(o).sort((a,b)=>b[1]-a[1])}
function aliasStock(S){if(!S)return S;const o={};Object.entries(S).forEach(([n,v])=>{const k=modAlias(n);if(!o[k])o[k]=v.slice();else{const c=o[k];c[0]+=v[0];if(!c[1])c[1]=v[1];c[3]=undefined}});return o}
const pcOK=()=>{const v=String(E&&E.version||"0").split(".").map(Number);return v[0]>3||(v[0]===3&&(v[1]||0)>=43)};
const tgtOf=id=>id.startsWith("nom:")?{nom:id.slice(4)}:{id};
let FLUSH=0;async function flushQ(){if(FLUSH||!pcOK()||!navigator.onLine)return;FLUSH=1;let ch=false;const V=E.version;
 try{for(const[id,p]of Object.entries(STK))if(p.sentV!==V&&!p.okV){await sendCmd({type:"stock",...tgtOf(id),qte:p.q,motif:p.motif||"Correction depuis le téléphone"});p.okV=V;p.sentV=V;ch=true}
 for(const[id,e]of Object.entries(EDT))if(!e.okV){await sendCmd(e.del?{type:"supprimer",...tgtOf(id)}:{type:"renommer",...tgtOf(id),nouveau:e.nom});e.okV=V;ch=true}
 for(const a of ART)if(!a.okV){const{ts,okV,...c}=a;await sendCmd(c);a.okV=V;ch=true}}finally{FLUSH=0;if(ch){skSave();toast("Modifications de stock envoyées à la caisse",3000)}}}
function skMerged(){const S=aliasStock(E.stockMod);if(!S)return null;const o={};let ch=false;Object.entries(S).forEach(([n,v])=>{o[n]=v.slice();const id=v[3]||"nom:"+n,p=STK[id]||STK["nom:"+n];if(p){if(v[0]===p.q||Date.now()-p.ts>36e5*168){delete STK[id];ch=true}else o[n][0]=p.q}});
 ART=ART.filter(a=>{if(S[a.nom]||Date.now()-a.ts>36e5*168){ch=true;return false}if(a.cat==="Scooter")o[a.nom]=[a.qte,a.cout,a.annonce,null,1];return true});Object.entries(EDT).forEach(([k,e])=>{const exp=Date.now()-e.ts>36e5*168;if(e.del){if(o[e.old]&&!exp)delete o[e.old];else{delete EDT[k];ch=true}}else if(S[e.nom]||!S[e.old]||exp){delete EDT[k];ch=true}else if(o[e.old]){o[e.nom]=o[e.old];o[e.nom][5]=1;delete o[e.old]}});if(ch)skSave();return o}
function stockSheet(f){const S=aliasStock(E.stockMod)||{},M=skMerged()||{},q0=f||"";const L=Object.entries(M).sort((a,b)=>a[0].localeCompare(b[0],"fr"));
 openSheet("Stock des scooters",`<p class="s" style="margin:0 0 10px">Corrigez le stock réel (ex. scooters déjà là avant l'arrivage). La caisse l'enregistre comme un inventaire, avec votre motif.</p>
 <input id="sk_q" class="skq" type="search" placeholder="Chercher un modèle" value="${esc(q0)}" aria-label="Chercher un modèle">
 <div id="sk_l" class="card list" style="margin-top:10px">${L.map(([n,v])=>{const id=v[3]||(v[4]?null:"nom:"+n),pend=v[4]||v[5]||(id&&STK[id]);return`<div class="skr" data-n="${esc(n.toLowerCase())}"><span class="grow">${id&&!v[5]?`<button class="skn" data-ed="${esc(id)}" data-nm="${esc(n)}" aria-label="Renommer ou supprimer ${esc(n)}"><b>${esc(n)}</b>${ic('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>')}</button>`:`<b>${esc(n)}</b>`}${pend?`<small class="amb">${pcOK()?"en attente de la caisse":"gardé sur le téléphone"}</small>`:`<small class="mute">caisse : ${S[n]?S[n][0]:0}</small>`}</span>
  ${id?`<span class="stp"><button data-sk="-1" aria-label="Retirer 1">−</button><input data-id="${esc(id)}" data-o="${v[0]}" value="${v[0]}" inputmode="numeric" aria-label="Stock ${esc(n)}"><button data-sk="1" aria-label="Ajouter 1">+</button></span>`:`<b>${v[0]}</b>`}</div>`}).join("")||`<p class="mute pad">Aucun scooter dans la caisse.</p>`}</div>
 <label class="fl" style="margin-top:12px">Motif<select id="sk_m"><option>Stock d'avant l'arrivage</option><option>Inventaire (comptage)</option><option>Erreur de saisie</option><option>Scooter abîmé / retiré</option></select></label>
 <div id="sk_err" class="red sm" role="alert"></div><button class="b2 yes full" id="sk_ok" disabled>Aucune modification</button>
 <button class="b2 ghost full" id="sk_add" style="margin-top:8px">${ic('<path d="M12 5v14M5 12h14"/>')}Ajouter un article</button>`);
 const ins=$$("#sk_l input[data-id]"),upd=()=>{const n=ins.filter(i=>+i.value!==+i.dataset.o).length,b=$("#sk_ok");b.disabled=!n;b.textContent=n?`Envoyer ${n} correction${n>1?"s":""} à la caisse`:"Aucune modification";ins.forEach(i=>i.classList.toggle("chg",+i.value!==+i.dataset.o))};
 ins.forEach(i=>{i.oninput=()=>{i.value=i.value.replace(/\D/g,"").slice(0,4);upd()}});
 $$("#sk_l [data-sk]").forEach(b=>b.onclick=()=>{const i=b.parentNode.querySelector("input");i.value=Math.max(0,(+i.value||0)+ +b.dataset.sk);upd()});
 const fl=()=>{const t=$("#sk_q").value.trim().toLowerCase();$$("#sk_l .skr").forEach(r=>r.hidden=t&&!r.dataset.n.includes(t))};$("#sk_q").oninput=fl;fl();
 $("#sk_add").onclick=()=>artForm();$$("#sk_l [data-ed]").forEach(b=>b.onclick=()=>artEdit(b.dataset.ed,b.dataset.nm));
 $("#sk_ok").onclick=async()=>{const C=ins.filter(i=>i.value!==""&&+i.value!==+i.dataset.o);if(ins.some(i=>i.value===""))return $("#sk_err").textContent="Une case est vide.";const mo=$("#sk_m").value;
  for(const i of C)STK[i.dataset.id]={q:+i.value,motif:mo,ts:Date.now()};skSave();closeSheet();render();toast(qMsg(),4000)}}
function artEdit(id,nom){const tgt=id.startsWith("nom:")?{nom:id.slice(4)}:{id},st=(skMerged()||{})[nom];
 openSheet("Modifier l'article",`<label class="fl">Nom<input id="e_n" maxlength="120" value="${esc(nom)}"></label><div id="e_err" class="red sm" role="alert"></div>
 <button class="b2 yes full" id="e_ok" disabled>Enregistrer le nom</button>
 <div class="dz"><b>Supprimer l'article</b><p class="s">Il disparaît de la caisse et des listes. Les ventes passées restent dans l'historique.${st&&st[0]>0?` Ses <b>${st[0]}</b> scooter${st[0]>1?"s":""} en stock seront retirés.`:""}</p>
 <button class="b2 ghost full dng" id="e_del">Supprimer « ${esc(nom)} »</button></div>`);
 const n=$("#e_n");n.oninput=()=>{const v=n.value.trim();$("#e_ok").disabled=v.length<3||v===nom};
 $("#e_ok").onclick=async()=>{const v=n.value.trim().replace(/\s+/g," ");if(Object.keys(E.stockMod||{}).some(x=>x.toLowerCase()===v.toLowerCase()&&x!==nom))return $("#e_err").textContent="Un article porte déjà ce nom.";
  EDT[id]={old:nom,nom:v,ts:Date.now()};skSave();closeSheet();render();toast(qMsg(),4000)};
 let arm=0;$("#e_del").onclick=async()=>{if(!arm){arm=1;$("#e_del").textContent="Appuyez encore pour confirmer la suppression";return}
  EDT[id]={old:nom,del:1,ts:Date.now()};skSave();closeSheet();render();toast(qMsg(),4000)}}
function artForm(){const P=(E.pcats||["Scooter","Pièce"]).filter(c=>!/^Main/.test(c));
 openSheet("Ajouter un article",`<label class="fl">Catégorie<select id="a_c">${P.map(c=>`<option>${esc(c)}</option>`).join("")}</select></label>
 <label class="fl">Nom<input id="a_n" maxlength="120" placeholder="Ex. Yamaha Cygnus 5 125"></label><div id="a_sim"></div>
 <label class="fl">État<select id="a_e"><option>Occasion</option><option>Neuf</option></select></label>
 <div class="two2"><label class="fl">Prix de vente<input id="a_p" inputmode="decimal" placeholder="2 500 000"></label><label class="fl">Prix minimum<input id="a_m" inputmode="decimal" placeholder="2 300 000"></label></div>
 <div class="two2"><label class="fl">Coût d'achat<input id="a_k" inputmode="decimal" placeholder="1 800 000"></label><label class="fl">Quantité en stock<input id="a_q" inputmode="numeric" value="1"></label></div>
 <p class="s">Montants en Ar. « 2,5M » est accepté.</p><div id="a_err" class="red sm" role="alert"></div><button class="b2 yes full" id="a_ok">Envoyer à la caisse</button>`);
 const nm=$("#a_n"),ex=()=>{const t=nm.value.trim().toLowerCase(),W=t.split(/\s+/).filter(w=>w.length>2),S=Object.keys(E.stockMod||{}).filter(n=>W.length>=2&&W.filter(w=>n.toLowerCase().includes(w)).length/W.length>=.75).slice(0,3);$("#a_sim").innerHTML=S.length?`<div class="note w">Existe peut-être déjà : ${S.map(esc).join(", ")}</div>`:""};nm.oninput=ex;
 $("#a_ok").onclick=async()=>{const err=t=>{$("#a_err").textContent=t},nom=nm.value.trim().replace(/\s+/g," "),pa=parseAmt($("#a_p").value),mi=$("#a_m").value.trim()?parseAmt($("#a_m").value):pa,co=$("#a_k").value.trim()?parseAmt($("#a_k").value):0,q=parseInt($("#a_q").value||"0",10);
  if(nom.length<3)return err("Indiquez le nom.");if(Object.keys(E.stockMod||{}).some(n=>n.toLowerCase()===nom.toLowerCase()))return err("Cet article existe déjà : corrigez plutôt son stock.");
  if(!(pa>0))return err("Prix de vente invalide.");if(!(mi>0)||mi>pa)return err("Le minimum doit être inférieur ou égal au prix.");if(!(co>=0))return err("Coût d'achat invalide.");if(!(q>=0))return err("Quantité invalide.");
  const c={type:"article",cat:$("#a_c").value,nom,etat:$("#a_e").value,annonce:pa,min:mi,cout:co,qte:q};ART.push({...c,ts:Date.now()});skSave();closeSheet();render();toast(qMsg(),4000)}}
/* ---------- Graphiques (3.63) ---------- */
let GR=(()=>{try{return+localStorage.getItem("dg_gr")||30}catch(e){return 30}})();
const iso=d=>d.toISOString().slice(0,10),addD=(s,n)=>{const d=new Date(s+"T12:00");d.setDate(d.getDate()+n);return iso(d)};
const kfmt=v=>Math.abs(v)>=1e6?(Math.round(v/1e5)/10).toString().replace(".",",")+"M":Math.abs(v)>=1e3?Math.round(v/1e3)+"k":String(Math.round(v));
function svgChart({W=340,H=150,xs,series,bars,yfmt=kfmt,xlab,refY}){const P={l:34,r:8,t:10,b:20},w=W-P.l-P.r,h=H-P.t-P.b,n=xs.length;
 const all=[...(bars?bars.v:[]),...series.flatMap(s=>s.v.filter(v=>v!=null))];let mx=Math.max(1,...all),mn=Math.min(0,...all);const sp=mx-mn||1;
 const X=i=>P.l+(n<=1?w/2:i*w/(n-1)),Y=v=>P.t+h-(v-mn)*h/sp,bw=Math.max(1.5,w/n*.7);
 const g=[0,.5,1].map(f=>mn+sp*f).map(v=>`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(v)}" y2="${Y(v)}" class="cg"/><text x="${P.l-4}" y="${Y(v)+3.5}" class="cy">${yfmt(v)}</text>`).join("");
 const bb=bars?bars.v.map((v,i)=>v?`<rect x="${(n<=1?P.l+w/2:P.l+i*w/(n-1))-bw/2}" y="${Math.min(Y(v),Y(0))}" width="${bw}" height="${Math.abs(Y(0)-Y(v))}" rx="1.5" class="${bars.cls||"cb"}"><title>${xlab(i)} : ${fmtN(v)} Ar</title></rect>`:"").join(""):"";
 const ln=series.map(s=>{let d="",up=false;s.v.forEach((v,i)=>{if(v==null){up=false;return}d+=(up?"L":"M")+X(i).toFixed(1)+" "+Y(v).toFixed(1);up=true});return`<path d="${d}" class="${s.cls||"cl"}"/>`}).join("");
 const lx=[0,Math.floor((n-1)/2),n-1].filter((v,i,a)=>a.indexOf(v)===i).map(i=>`<text x="${X(i)}" y="${H-5}" class="cx" text-anchor="${i===0?"start":i===n-1?"end":"middle"}">${xlab(i)}</text>`).join("");
 return`<svg viewBox="0 0 ${W} ${H}" class="chart" role="img">${g}${bb}${ln}${lx}</svg>`}
const dm=s=>s.slice(8)+"/"+s.slice(5,7);
function vGraphiques(){if(!E)return"";const MJ=E.margeJours||{},S=E.stats||{},today=iso(new Date());const leg=(a)=>`<div class="mleg" aria-hidden="true">${a.map(([c,l])=>`<span><i class="${c}"></i>${l}</span>`).join("")}</div>`;
 // 1. ventes par jour
 const days=[];for(let k=GR-1;k>=0;k--)days.push(addD(today,-k));const ca=days.map(d=>MJ[d]?MJ[d][2]:0),mm=ca.map((v,i)=>{const a=ca.slice(Math.max(0,i-6),i+1);return a.reduce((x,y)=>x+y,0)/a.length});
 const tot=ca.reduce((a,b)=>a+b,0),best=days[ca.indexOf(Math.max(...ca))];
 const g1=`<section class="card" aria-label="Ventes par jour"><div class="ct"><b>Ventes par jour</b><div class="seg3 mini3" role="group">${[30,90].map(k=>`<button data-gr="${k}" class="${GR===k?"on":""}" aria-pressed="${GR===k}">${k} j</button>`).join("")}</div></div>
 ${svgChart({xs:days,bars:{v:ca,cls:"cb2"},series:[{v:mm,cls:"cl"}],xlab:i=>dm(days[i])})}${leg([["k2","Ventes du jour"],["k1 ln","Moyenne sur 7 jours"]])}
 <p class="s" style="margin:6px 0 0">${fmtM(tot)} sur ${GR} jours · moyenne ${fmtM(tot/GR)} par jour · meilleur jour ${dm(best)}</p></section>`;
 // 2. mois en cours vs mois précédent (cumul)
 const now=new Date(),ym=iso(now).slice(0,7),pd=new Date(now.getFullYear(),now.getMonth()-1,15),pym=iso(pd).slice(0,7),nd=31,cum=(m,upto)=>{let c=0;return Array.from({length:nd},(_,i)=>{const d=m+"-"+String(i+1).padStart(2,"0");if(upto&&d>upto)return null;c+=MJ[d]?MJ[d][2]:0;return c})};
 const cA=cum(ym,today),cB=cum(pym),dd=now.getDate(),va=cA[dd-1]||0,vb=cB[dd-1]||0,ec=vb?Math.round((va-vb)*100/vb):null;
 const g2=`<section class="card" aria-label="Ce mois contre le mois dernier"><div class="ct"><b>Ce mois contre le mois dernier</b><span class="sm mute">ventes cumulées</span></div>
 ${svgChart({xs:cA,series:[{v:cB,cls:"cl2"},{v:cA,cls:"cl"}],xlab:i=>String(i+1)})}${leg([["k1 ln",now.toLocaleDateString("fr-FR",{month:"long"})],["k5 ln",pd.toLocaleDateString("fr-FR",{month:"long"})]])}
 <p class="s" style="margin:6px 0 0">Au ${dd} : ${fmtM(va)} contre ${fmtM(vb)}${ec!=null?` · <b class="${ec>=0?"grn":"red"}">${ec>=0?"+":""}${ec} %</b>`:""}</p></section>`;
 // 3. marge vs charges par semaine
 const ch=S.chJ||{},wk=[];for(let k=11;k>=0;k--){const e=addD(today,-7*k),b=addD(e,-6);let m=0,c=0;for(let d=b;d<=e;d=addD(d,1)){if(MJ[d])m+=MJ[d][0];c+=ch[d]||0}wk.push([b,m,c])}
 const wks=wk.filter(w=>w[1]||w[2]),g3=wks.length?`<section class="card" aria-label="Marge et charges par semaine"><div class="ct"><b>Marge et charges par semaine</b><span class="sm mute">${wks.length} semaines</span></div>
 ${svgChart({xs:wks,bars:{v:wks.map(w=>w[1]),cls:"cb"},series:[{v:wks.map(w=>w[2]),cls:"cl3"}],xlab:i=>dm(wks[i][0])})}${leg([["k1","Marge"],["k4 ln","Charges"]])}
 <p class="s" style="margin:6px 0 0">${wks.filter(w=>w[1]>=w[2]).length} semaine(s) sur ${wks.length} où la marge couvre les charges${S.chJ?"":" · charges disponibles avec la caisse 3.55"}</p></section>`:"";
 // 4. répartition
 const PC=(E.mois.parCat||[]).filter(x=>x[1]>0),pt=PC.reduce((a,x)=>a+x[1],0),pal=["var(--chart)","#52525b","#a1a1aa","#d4d4d8","#e4e4e7","#3f3f46","#71717a"];
 const g4=pt?`<section class="card" aria-label="Répartition des ventes"><div class="ct"><b>Répartition des ventes</b><span class="sm mute">ce mois</span></div>
 <div class="stk" role="img">${PC.map((x,i)=>`<i style="width:${x[1]*100/pt}%;background:${pal[i%pal.length]}" title="${esc(x[0])}"></i>`).join("")}</div>
 <div class="list" style="margin-top:8px">${PC.map((x,i)=>`<div class="li"><span class="grow" style="display:flex;flex-direction:row;align-items:center;justify-content:flex-start;text-align:left"><i class="dot" style="background:${pal[i%pal.length]}"></i>${esc(x[0].replace(/^Vente /,""))}</span><b>${Math.round(x[1]*100/pt)} %</b><small class="mute" style="margin-left:8px;display:inline">${fmtM(x[1])}</small></div>`).join("")}</div>
 <p class="s" style="margin:6px 0 0">Hors scooters : <b>${fmtM(pt-PC.filter(x=>/scooter/i.test(x[0])).reduce((a,x)=>a+x[1],0))}</b>, soit ${Math.round((pt-PC.filter(x=>/scooter/i.test(x[0])).reduce((a,x)=>a+x[1],0))*100/pt)} % des ventes</p></section>`:"";
 // 5. stock de scooters
 let g5="";if(S.stSc){const st=S.stSc.filter((x,i,a)=>i===a.length-1||x[1]!==a[0][1]||i>=a.length-8);const L=st.slice(-Math.min(st.length,12)),cur=L[L.length-1][1],ago=L[Math.max(0,L.length-5)],pace=(ago[1]-cur)/Math.max(1,(L.length-1-Math.max(0,L.length-5)));
  const wkLeft=pace>0?cur/pace:null,rup=wkLeft!=null?addD(today,Math.round(wkLeft*7)):null,proj=[];if(wkLeft!=null){for(let k=1;k<=Math.min(12,Math.ceil(wkLeft));k++)proj.push(Math.max(0,cur-pace*k))}
  const xs=[...L.map(x=>x[0]),...proj.map((_,k)=>addD(today,7*(k+1)))];
  g5=`<section class="card" aria-label="Stock de scooters"><div class="ct"><b>Stock de scooters</b><span class="sm mute">fin de semaine</span></div>
  ${svgChart({xs,series:[{v:[...L.map(x=>x[1]),...proj.map(()=>null)],cls:"cl"},{v:[...L.map((x,i)=>i===L.length-1?x[1]:null),...proj],cls:"cl2 dash"}],yfmt:v=>String(Math.round(v)),xlab:i=>dm(xs[i])})}${leg([["k1 ln","Stock"],["k5 ln","Prévision au rythme actuel"]])}
  <p class="s" style="margin:6px 0 0">${cur} scooters aujourd'hui · ${pace>0?`environ ${String(Math.round(pace*10)/10).replace(".",",")} vendus par semaine · <b class="${wkLeft<6?"red":""}">rupture vers le ${dm(rup)}</b>`:"stock stable"}</p></section>`}
 // 6. dettes
 let g6="";if(S.detSem){const L=S.detSem.filter((x,i,a)=>x[1]||a.slice(0,i).some(y=>y[1])),cur=L.length?L[L.length-1][1]:0,pr=L.length>4?L[L.length-5][1]:null;
  if(L.length>1)g6=`<section class="card" aria-label="Évolution des dettes"><div class="ct"><b>Évolution des dettes</b><span class="sm mute">total dû en fin de semaine</span></div>
  ${svgChart({xs:L,series:[{v:L.map(x=>x[1]),cls:"cl"}],xlab:i=>dm(L[i][0])})}
  <p class="s" style="margin:6px 0 0">${fmtM(cur)} dû aujourd'hui${pr!=null?` · <b class="${cur<=pr?"grn":"red"}">${cur<=pr?"−":"+"}${fmtM(Math.abs(cur-pr))}</b> en 4 semaines`:""}</p></section>`}
 return`<h2>Graphiques</h2>${g2}${g3}${g4}${g5}${g6}`}
/* ---------- Analyses du mois (3.58) ---------- */
const fmg=v=>`<span class="fmg">${fmtM(v*5).replace(" Ar"," Fmg")}</span>`;
function vPrev(){if(!E||!E.mois)return"";const now=new Date(),m=E.mois;if(m.m!==now.toISOString().slice(0,7))return"";const O=objMois(),fr=O.H?(hoursBefore(now)+elapsedToday(now))/O.H:0;if(fr<.08)return"";
 const P=v=>v==null?null:v/fr,ca=P(m.ca),mg=P(m.marge),ch=P(m.charges||0),res=mg==null?null:mg-ch,mo=P(m.motos);
 const L=(l,v,g,unit)=>{if(v==null)return"";const d=g?v-g:null;return`<div class="li"><span class="grow">${l}${g?`<small class="${d>=0?"grn":"amb"}">${d>=0?"au-dessus":"en dessous"} de l'objectif de ${unit?fmtN(Math.abs(Math.round(d))):fmtM(Math.abs(d))}</small>`:""}</span><b>${unit?Math.round(v)+" "+unit:fmtM(v)}</b></div>`};
 return`<section class="card" aria-label="Prévision fin de mois"><div class="ct"><b>Prévision au ${new Date(now.getFullYear(),now.getMonth()+1,0).getDate()} ${now.toLocaleDateString("fr-FR",{month:"long"})}</b><span class="sm mute">au rythme actuel · ${Math.round(fr*100)} % du mois</span></div>
 <div class="list">${L("Ventes",ca,O.ca)}${L("Marge",mg,O.marge)}${L("Scooters",mo,O.motos,"scooters")}${L("Charges",ch)}${res!=null?`<div class="li"><span class="grow"><b>Résultat estimé</b><small class="mute">marge − charges</small></span><b class="${res<0?"red":""}">${fmtM(res)}</b></div>`:""}</div>
 <p class="s" style="margin:8px 0 0">Projection simple : ce qui est fait jusqu'ici ÷ part du mois écoulée. Un arrivage ou une grosse vente la fait bouger.</p></section>`}
function vAnalyses(){const S=E&&E.stats;if(!S)return`<h2>Analyses</h2><section class="card"><p class="note" style="margin:0">Ces analyses apparaîtront quand la caisse du PC sera en version 3.50.</p></section>`;
 if(E.mois.m!==new Date().toISOString().slice(0,7))return"";
 const bar=(v,max,cls)=>`<span class="bt ${cls||"a"}"><i style="width:${Math.max(2,Math.round(v*100/Math.max(1,max)))}%"></i></span>`;
 // stock qui dort
 /* « dort » = jours sans vente de ce modèle (depuis la dernière vente, ou depuis l'entrée en stock s'il n'a jamais été vendu) */
 const SD=S.dort.map(x=>{const j=x[4]==null?x[2]:Math.min(x[2],x[4]);return[x[0],x[1],j,x[3],x[4],x[2]]}).sort((a,b)=>b[2]-a[2]||b[3]-a[3]);
 const D=SD.filter(x=>x[2]>=30),Dv=D.reduce((a,x)=>a+x[3],0),B=[[90,"+90 j"],[60,"60–90 j"],[30,"30–60 j"]].map(([a,l],i,A)=>{const lo=a,hi=i?A[i-1][0]:1e9,R=SD.filter(x=>x[2]>=lo&&x[2]<hi);return[l,R.reduce((s,x)=>s+x[1],0),R.reduce((s,x)=>s+x[3],0)]});
 const dort=`<section class="card" aria-label="Stock qui dort"><div class="ct"><b>Stock qui dort</b><span class="sm mute">scooters sans vente</span></div>
 ${D.length?`<div class="mkg">${B.map(([l,n,v])=>`<div class="mk"><span>${l}</span><b>${n}</b><small>${fmtM(v)}</small></div>`).join("")}<div class="mk"><span>Argent bloqué</span><b>${fmtM(Dv)}</b><small>${fmg(Dv)}</small></div></div>
 <div class="list">${D.slice(0,8).map(([n,q,a,v,lv,ae])=>`<div class="li"><span class="grow">${esc(n)}<small class="${a>=90?"red":a>=60?"amb":"mute"}">${lv==null?"jamais vendu · en stock depuis "+ae+" jours":"aucune vente depuis "+lv+" jours"}</small></span><span class="rv"><b>${q} en stock</b><small class="mute">${fmtM(v)}</small></span></div>`).join("")}</div>
 <p class="s" style="margin:8px 0 0">À mettre en avant ou en promo en premier.</p>`:`<p class="mute" style="margin:0">Tous les modèles en stock se sont vendus dans les 30 derniers jours.</p>`}</section>`;
 // marge par catégorie
 const C=S.cat,mx=Math.max(1,...C.map(c=>c[1]));
 const cat=`<section class="card" aria-label="Marge par catégorie"><div class="ct"><b>Marge par catégorie</b><span class="sm mute">ce mois</span></div><div class="list">${C.length?"":`<p class="mute" style="margin:0">Aucune vente ce mois.</p>`}${C.map(([k,ca,mg,cv])=>{const tx=cv?Math.round(mg*100/cv):null;return`<div class="li col"><div class="t"><span>${esc(k.replace(/^Vente /,""))}</span><b class="${mg<0?"red":""}">${cv?fmtM(mg):"—"}</b></div>${bar(ca,mx)}<small class="${mg<0?"red":"mute"}">ventes ${fmtM(ca)}${tx!=null?` · marge ${tx} %`:" · coût d'achat non renseigné"}${cv&&cv<ca*.9?` · calculée sur ${Math.round(cv*100/ca)} % des ventes`:""}${mg<0?" · vendu à perte":""}</small></div>`}).join("")}</div></section>`;
 // panier moyen
 const P=S.pan,pan=`<section class="card" aria-label="Panier moyen"><div class="ct"><b>Panier moyen</b><span class="sm mute">${P.n} tickets ce mois</span></div>
 <div class="mkg"><div class="mk"><span>Tous les tickets</span><b>${fmtM(P.moy)}</b><small>${fmg(P.moy)}</small></div><div class="mk"><span>Avec un scooter</span><b>${fmtM(P.moySc)}</b><small>${P.nSc} tickets</small></div><div class="mk"><span>Sans scooter</span><b>${fmtM(P.moyAu)}</b><small>${P.nAu} tickets</small></div><div class="mk"><span>Scooter + autre article</span><b>${P.nSc?Math.round(P.joint*100/P.nSc):0} %</b><small>${P.joint} sur ${P.nSc}</small></div></div>
 ${P.jointCat.length?`<p class="s" style="margin:8px 0 0">Ajoutés le plus souvent : ${P.jointCat.map(([c,n])=>esc(c.replace(/^Vente /,""))+" ("+n+")").join(", ")}</p>`:P.nSc?`<p class="s" style="margin:8px 0 0">Aucun scooter vendu avec un casque, de l'huile ou un antivol ce mois : à proposer à chaque vente.</p>`:""}</section>`;
 // jours et heures
 const JN=["Dim","Lun","Mar","Mer","Jeu","Ven","Sam"],Jo=[1,2,3,4,5,6,0].map(i=>[JN[i],...S.jours[i]]),mj=Math.max(1,...Jo.map(x=>x[1]));
 const Hs=Object.entries(S.heures).map(([h,v])=>[+h,...v]).filter(x=>x[0]>=7&&x[0]<=19).sort((a,b)=>a[0]-b[0]),mh=Math.max(1,...Hs.map(x=>x[1])),bj=Jo.reduce((a,b)=>b[1]>a[1]?b:a),bh=Hs.length?Hs.reduce((a,b)=>b[1]>a[1]?b:a):null;
 const vb=(L,mx,lab)=>`<div class="mini">${L.map(x=>`<div class="mc ${x[1]===mx?"key":""}"><i style="height:${Math.max(3,Math.round(x[1]*100/mx))}%"></i><span>${lab(x)}</span></div>`).join("")}</div>`;
 const jh=`<section class="card" aria-label="Jours et heures forts"><div class="ct"><b>Jours et heures forts</b><span class="sm mute">90 derniers jours</span></div>
 <p class="s" style="margin:0 0 6px">Meilleur jour : <b>${bj[0]==="Mer"?"mercredi":{Lun:"lundi",Mar:"mardi",Jeu:"jeudi",Ven:"vendredi",Sam:"samedi",Dim:"dimanche"}[bj[0]]}</b>${bh?` · meilleure heure : <b>${bh[0]}h–${bh[0]+1}h</b>`:""}</p>
 ${vb(Jo,mj,x=>x[0])}${Hs.length?`<div style="height:12px"></div>${vb(Hs,mh,x=>x[0]+"h")}`:""}<p class="s" style="margin:8px 0 0">Hauteur = montant vendu. Les grosses ventes en gros peuvent faire ressortir un jour.</p></section>`;
 // recouvrement
 const R=S.rec,rec=`<section class="card" aria-label="Recouvrement des dettes"><div class="ct"><b>Recouvrement des dettes</b></div>
 <div class="mkg"><div class="mk"><span>Encaissé ce mois</span><b>${fmtM(R.enc)}</b><small>${fmg(R.enc)}</small></div><div class="mk"><span>Reste dû</span><b>${fmtM(R.du)}</b><small>${fmg(R.du)}</small></div><div class="mk"><span>Dont en retard</span><b class="${R.retardTot?"red":""}">${fmtM(R.retardTot)}</b><small>${R.retard.length} client${R.retard.length>1?"s":""}</small></div><div class="mk"><span>Délai moyen</span><b>${R.delai==null?"—":R.delai+" j"}</b><small>${R.nSold} dette${R.nSold>1?"s":""} soldée${R.nSold>1?"s":""}</small></div></div>
 ${R.retard.length?`<div class="list">${R.retard.map(([t,v,j])=>`<div class="li"><span class="grow">${esc(t)}<small class="${j>30?"red":"amb"}">en retard de ${j} jours</small></span><b>${fmtM(v)}</b></div>`).join("")}</div>`:""}</section>`;
 // rentabilité des scooters
 const A=S.arr||{},tc=(A.cv||0)+(A.stCout||0),pr=(A.ca||0)+(A.stMin||0)-tc,rc=tc?Math.round((A.ca||0)*100/tc):0;
 const arr=S.arr?`<section class="card" aria-label="Rentabilité des scooters"><div class="ct"><b>Rentabilité des scooters</b><span class="sm mute">depuis le ${A.depuis?A.depuis.split("-").reverse().slice(0,2).join("/"):"début"}</span></div>
 <div class="rcb" role="img" aria-label="Coût récupéré : ${rc} %"><i style="width:${Math.min(100,rc)}%"></i></div><p class="s" style="margin:6px 0 10px"><b>${rc} %</b> du coût total déjà récupéré par les ventes</p>
 <div class="mkg"><div class="mk"><span>Coût total</span><b>${fmtM(tc)}</b><small>vendus + en stock</small></div><div class="mk"><span>Déjà encaissé</span><b>${fmtM(A.ca)}</b><small>${A.vendus} scooters vendus</small></div><div class="mk"><span>Reste en stock</span><b>${A.stock}</b><small>au prix mini ${fmtM(A.stMin)}</small></div><div class="mk"><span>Bénéfice si tout vendu</span><b class="${pr<0?"red":""}">${fmtM(pr)}</b><small>au prix minimum · ${fmg(pr)}</small></div></div>
 <p class="s" style="margin:8px 0 0">Au prix affiché, le bénéfice monterait à ${fmtM(pr+(A.stPrix||0)-(A.stMin||0))}. Hors charges de la boutique.</p></section>`:"";
 // trésorerie
 const T=S.tre||{sem:[]},tot=Object.values(E.soldes||{}).reduce((a,v)=>a+v,0),mt=Math.max(1,...T.sem.flatMap(w=>[w[1],w[2]])),cov=T.chSem?Math.floor(tot/T.chSem):null;
 const tre=S.tre?`<section class="card" aria-label="Trésorerie"><div class="ct"><b>Trésorerie</b><span class="sm mute">8 dernières semaines</span></div>
 <div class="mkg"><div class="mk"><span>Caisse + banque</span><b>${fmtM(tot)}</b><small>${fmg(tot)}</small></div><div class="mk"><span>Charges par semaine</span><b>${fmtM(T.chSem)}</b><small>${cov!=null?"couvertes "+(cov>52?"plus d'un an":cov+" semaines"):"—"}</small></div></div>
 <div class="mleg" aria-hidden="true" style="margin-top:10px"><span><i class="k1"></i>Entrées</span><span><i class="k3"></i>Sorties</span></div>
 <div class="tw">${T.sem.map(([w,e,o])=>`<div class="twr"><span class="mute">${w.slice(8)}/${w.slice(5,7)}</span><div><span class="bt a"><i style="width:${Math.max(1,Math.round(e*100/mt))}%"></i></span><span class="bt o"><i style="width:${Math.max(1,Math.round(o*100/mt))}%"></i></span></div><b class="${e-o<0?"red":""}">${e-o>=0?"+":""}${fmtM(e-o)}</b></div>`).join("")}</div>
 <p class="s" style="margin:8px 0 0">Semaine commençant le lundi indiqué. Sorties = toutes dépenses, retraits et achats compris, hors transferts.</p></section>`:"";
 // clients qui reviennent
 const K=S.cli,cli=K?`<section class="card" aria-label="Clients qui reviennent"><div class="ct"><b>Clients qui reviennent</b><span class="sm mute">depuis le début</span></div>
 <div class="mkg"><div class="mk"><span>Clients nommés</span><b>${K.n}</b><small>hors comptoir</small></div><div class="mk"><span>Revenus au moins 1 fois</span><b>${K.rev}</b><small>${K.n?Math.round(K.rev*100/K.n):0} % · ${fmtM(K.revCa)}</small></div></div>
 ${K.vid.length?`<h3 class="sh-s" style="margin:14px 0 6px">À rappeler pour la vidange</h3><p class="s" style="margin:0 0 6px">Scooter acheté il y a 25 à 45 jours, pas revenu depuis</p><div class="list">${K.vid.map(([n,d,mo,a,t])=>`<div class="li"><span class="grow">${esc(n)}<small class="mute">${esc(mo)} · il y a ${a} jours</small></span>${t?`<a class="b2 ghost sm" href="tel:${esc(t.replace(/\s/g,""))}">Appeler</a>`:`<small class="mute">pas de numéro</small>`}</div>`).join("")}</div>`:""}
 ${K.top.length?`<h3 class="sh-s" style="margin:14px 0 6px">Clients fidèles</h3><div class="list">${K.top.map(([n,j,ca])=>`<div class="li"><span class="grow">${esc(n)}<small class="mute">${j} jours d'achat</small></span><b>${fmtM(ca)}</b></div>`).join("")}</div>`:""}</section>`:"";
 // pièces
 const Q=S.pie,pie=Q?`<section class="card" aria-label="Pièces"><div class="ct"><b>Pièces : top et ruptures</b><span class="sm mute">60 derniers jours</span></div>
 <div class="list">${Q.top.map(([n,q,ca,st])=>`<div class="li"><span class="grow">${esc(n)}<small class="${st<=0?"red":"mute"}">${q} vendu${q>1?"s":""} · ${st<=0?"plus en stock":st+" en stock"}</small></span><b>${fmtM(ca)}</b></div>`).join("")||`<p class="mute" style="margin:0">Aucune pièce vendue.</p>`}</div>
 ${Q.rupt.length?`<h3 class="sh-s" style="margin:14px 0 6px">En rupture, à recommander</h3><p class="s" style="margin:0">${Q.rupt.map(([n,q])=>esc(n)+" ("+q+" vendus)").join(" · ")}</p>`:""}
 ${Q.jamais?`<h3 class="sh-s" style="margin:14px 0 6px">Jamais vendues</h3><p class="s" style="margin:0">${Q.jamais} article${Q.jamais>1?"s":""} · ${fmtM(Q.jamaisVal)} immobilisés : ${Q.jamaisTop.map(([n,q])=>esc(n)+" ("+q+")").join(", ")}</p>`:""}</section>`:"";
 // retraits des associés
 const NA=n=>{const t=normT(n).replace(/[.]/g," ").replace(/\s+/g," ").trim();return/^(mme )?vololona$/.test(t)?"Mme Vololona":/^(toavina|m ?tiana|tiana)$/.test(t)?"M.Tiana":/^m ?rivo$|^rivo$/.test(t)?"M.Rivo":n};
 const RT=Object.values((S.ret||[]).reduce((o,[n,a,b])=>{const k=NA(n);(o[k]=o[k]||[k,0,0])[1]+=a;o[k][2]+=b;return o},{})).sort((a,b)=>b[2]-a[2]),rt=RT.reduce((a,r)=>a+r[1],0),rtT=RT.reduce((a,r)=>a+r[2],0),res=E.mois.marge!=null?E.mois.marge-(E.mois.charges||0):null;
 const ras=S.ret?`<section class="card" aria-label="Retraits des associés"><div class="ct"><b>Retraits des associés</b></div>
 <div class="mkg"><div class="mk"><span>Ce mois</span><b>${fmtM(rt)}</b><small>${res!=null&&res>0?Math.round(rt*100/res)+" % du résultat du mois":fmg(rt)}</small></div><div class="mk"><span>Depuis le début</span><b>${fmtM(rtT)}</b><small>${fmg(rtT)}</small></div></div>
 <div class="list">${RT.map(([n,mo,t])=>`<div class="li"><span class="grow">${esc(n)}<small class="mute">ce mois ${fmtM(mo)}</small></span><b>${fmtM(t)}</b></div>`).join("")||`<p class="mute" style="margin:0">Aucun retrait.</p>`}</div></section>`:"";
 return`<h2>Analyses</h2>${arr}${tre}${dort}${cat}${pan}${cli}${pie}${jh}${rec}${ras}`}
const qMsg=()=>pcOK()&&navigator.onLine?"Envoyé à la caisse":"Gardé sur le téléphone : partira dès que la caisse sera allumée et à jour";
const fmtM=v=>Math.abs(v)>=1e6?(Math.round(v/1e5)/10).toString().replace(".",",")+" M Ar":fmtN(Math.round(v))+" Ar";
function cumul(){/* courbe du cumul des ventes du mois face à l'objectif (réparti selon les heures d'ouverture) */
 const m=E.mois,[y,mo]=m.m.split("-").map(Number),nd=new Date(y,mo,0).getDate(),O=objMois(),goal=O.ca;if(!goal)return"";
 const per={};m.parJour.forEach(([d,v])=>per[+d]=v);const now=new Date(),cur=(now.getFullYear()===y&&now.getMonth()===mo-1)?now.getDate():nd;
 let c=0,h=0;const act=[],tgt=[[0,0]];for(let d=1;d<=nd;d++){h+=hoursOf(new Date(y,mo-1,d));tgt.push([d,goal*h/O.H]);if(d<=cur){c+=per[d]||0;act.push([d,c])}}
 const W=320,Hh=150,mx=Math.max(goal,c)*1.05,X=d=>(d/nd*W).toFixed(1),Y=v=>(Hh-v/mx*Hh).toFixed(1),pth=a=>a.map((p,i)=>(i?"L":"M")+X(p[0])+" "+Y(p[1])).join(" ");
 const last=act[act.length-1]||[0,0],tAt=(tgt[cur]||[0,0])[1],diff=c-tAt;
 return`<section class="card" aria-label="Cumul du mois"><div class="ct"><b>Cumul du mois</b><span class="sm ${diff>=0?"okc":"amb"}">${diff>=0?"En avance de ":"En retard de "}${fmtN(Math.abs(Math.round(diff/1000)*1000))} Ar</span></div>
 <svg class="cum" viewBox="-4 -8 ${W+8} ${Hh+24}" role="img" aria-label="Cumul des ventes ${fmtN(c)} Ar, objectif ${fmtN(goal)} Ar">
 <line x1="0" y1="${Y(goal)}" x2="${W}" y2="${Y(goal)}" class="cg"/><text x="${W}" y="${(+Y(goal)-5).toFixed(1)}" text-anchor="end" class="ctx">Objectif ${(goal/1e6).toFixed(0)} M</text>
 <path d="${pth(tgt)}" class="ct2"/><path d="${pth([[0,0],...act])} L${X(last[0])} ${Hh} L0 ${Hh}Z" class="ca2"/><path d="${pth([[0,0],...act])}" class="cl"/>
 <circle cx="${X(last[0])}" cy="${Y(last[1])}" r="5" class="cd"/><line x1="0" y1="${Hh}" x2="${W}" y2="${Hh}" class="cx"/>
 <text x="0" y="${Hh+16}" class="ctx">1</text><text x="${X(15)}" y="${Hh+16}" text-anchor="middle" class="ctx">15</text><text x="${W}" y="${Hh+16}" text-anchor="end" class="ctx">${nd}</text></svg>
 <div class="leg2"><span><i class="la"></i>Ventes cumulées · ${fmtN(c)}</span><span><i class="lt"></i>Rythme objectif</span></div></section>`}
function vMois(){const m=E.mois,maxJ=Math.max(1,...m.parJour.map(x=>x[1]));
 const MS=[E.mois.m,...Object.keys(E.moisHist||{}).sort().reverse()];return`<section class="card" aria-label="Résultat du mois"><div class="ht"><button class="tap in2" data-sh="mres"><div class="l2">Résultat estimé</div><div class="big">${m.marge==null?"—":fmtN(m.marge-m.charges)} <small>Ar</small></div></button>${tag(m.motos+" moto"+(m.motos>1?"s":""),"g")}</div>
 <div class="c3"><button data-sh="mca"><small>Chiffre d'affaires</small><b>${fmtN(m.ca)}</b></button><button data-sh="mmarge"><small>Marge</small><b>${m.marge==null?"—":fmtN(m.marge)}</b></button><button data-sh="mcharges"><small>Charges</small><b>${fmtN(m.charges)}</b></button></div>
 ${m.couv?`<div class="s" style="margin-top:8px">Coût d'achat connu pour ${m.couv} % des ventes.</div>`:""}${m.anciennes?`<div class="s" style="margin-top:4px">Hors anciennes dettes : ${fmtN(m.anciennes)} Ar.</div>`:""}${m.achatsStock?`<div class="s" style="margin-top:4px">Achats de stock payés ce mois : ${fmtN(m.achatsStock)} Ar (sortie d'argent, pas une charge).</div>`:""}</section><div class="exrow"><select id="pdfmo" aria-label="Mois du PDF">${MS.map(k=>`<option value="${k}">${(x=>x[0].toUpperCase()+x.slice(1))(new Date(+k.slice(0,4),+k.slice(5)-1,15).toLocaleDateString("fr-FR",{month:"long",year:"numeric"}))}</option>`).join("")}</select><button class="b2 ghost" id="pdfm">${ic('<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>')}PDF</button><button class="b2 ghost" id="csvx">${ic('<path d="M4 4h16v16H4zM4 10h16M10 4v16"/>')}Excel</button></div>${(()=>{const pk=(k=>{const d=new Date(+k.slice(0,4),+k.slice(5)-1,1);d.setMonth(d.getMonth()-1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")})(m.m),p=(E.moisHist||{})[pk];if(!p)return"";
 const nmo=k=>new Date(+k.slice(0,4),+k.slice(5)-1,15).toLocaleDateString("fr-FR",{month:"long"}),dd=new Date(),jr=E.mois.m===m.m?dd.getDate():31;
 const pR=p.parJour?p.parJour.filter(([d])=>+d<=jr):null,pCa=pR?pR.reduce((t,[,v])=>t+v,0):p.ca;
 const row=(l,a,b,inv)=>{if(a==null||b==null)return"";const d=b?Math.round((a-b)/Math.abs(b)*100):null,good=inv?a<=b:a>=b;return`<div class="lr"><span>${l}</span><span style="text-align:right"><b>${fmtN(a)}</b><small class="mute" style="display:block;font-size:12.5px">${nmo(pk)} : ${fmtN(b)}${d!=null?` · <b class="${good?"grn":"red"}" style="white-space:nowrap">${d>0?"+":""}${d} %</b>`:""}</small></span></div>`};
 return`<h2>Comparé à ${nmo(pk)}</h2><section class="card list">${E.mois.m===m.m&&pR?row("Ventes au "+jr+" du mois",m.ca,pCa):row("Chiffre d'affaires",m.ca,p.ca)}${row("Marge",m.marge,p.marge)}${row("Motos vendues",m.motos,p.motos)}${row("Charges",m.charges,p.charges,1)}${m.marge!=null&&p.marge!=null?row("Résultat",m.marge-m.charges,p.marge-p.charges):""}</section>`})()}
 
 ${cumul()}<section class="card" aria-label="Ventes par jour"><div class="ct"><b>Ventes par jour</b><span class="sm mute">millions d'Ar</span></div>
 <div class="vbars ${m.parJour.length>12?"many":""}">${m.parJour.map(([d,v],k,A)=>`<button class="vb ${v===maxJ||k===A.length-1?"key":""}" data-day="${d}" aria-label="Détail du ${d} : ${fmtN(v)} Ar"><b>${(v/1e6).toFixed(1).replace(".",",")}</b><i style="height:${Math.max(2,Math.round(v*72/maxJ))}%"></i><span>${d}</span></button>`).join("")||`<p class="mute">Aucune vente ce mois-ci.</p>`}</div></section>
 ${vObjMois()}${vPrev()}
 ${vModeles()}
 <section class="card"><div class="ct"><b>Ventes par catégorie</b></div>${hbars(m.parCat,true)||`<p class="mute pad">—</p>`}</section>
 <section class="card"><div class="ct"><b>Charges de la boutique</b></div>${hbars(m.depCat.filter(([c])=>!HC.test(c)))||`<p class="mute pad">—</p>`}</section>
 <section class="card"><div class="ct"><b>Hors charges</b><small class="mute">ne réduit pas le résultat</small></div><div class="list">${[[CSTK,m.achatsStock||0,"Payé aux fournisseurs : compté dans la marge à la vente"],["Retraits des associés",m.retraits||0,"Argent pris par les associés"],["Camion (autre entreprise)",m.camion||0,"À refacturer"]].map(([l,v,s])=>`<div class="lr"><span>${l}<small class="mute" style="display:block;font-size:12px">${s}</small></span><b>${fmtN(v)}</b></div>`).join("")}</div></section>
 ${vGraphiques()}${vAnalyses()}
 <h2>Soldes</h2><section class="card list">${Object.entries(E.soldes).map(([k,v])=>`<div class="li"><span class="grow">${esc(k)}</span><b>${fmtN(v)}</b></div>`).join("")}</section>`}
/* ---------- Caisse : soldes + opérations du gérant (transfert, dépôt, retrait banque, dépense, entrée) ---------- */
let OPS=JSON.parse(localStorage.getItem("dg_ops")||"[]");
function vCaisse(){const S=Object.entries(E.soldes||{}),tot=S.reduce((a,[,v])=>a+v,0),j=E.jour,now=Date.now();
 OPS=OPS.filter(o=>now-o.ts<24*3600e3);
 const act=(k,l,sub,p)=>`<button class="ca" data-op="${k}"><span class="ci">${ic(p)}</span><span><b>${l}</b><small>${sub}</small></span></button>`;
 return`<section class="card hero"><div class="l">Total en caisse et en banque</div><div class="v">${fmtN(tot)} <small>Ar</small></div><div class="s">Espèces attendues dans le tiroir : ${fmtN(j.especes)} Ar</div></section>
 <section class="card list" aria-label="Soldes par mode">${S.filter(([k,v])=>v||window.SHOW0).map(([k,v])=>`<button class="lr tap" data-acct="${esc(k)}"><span>${esc(k)}</span><b class="${v<0?"red":""}">${fmtN(v)} <span class="mute" aria-hidden="true">›</span></b></button>`).join("")}${!window.SHOW0&&S.some(([k,v])=>!v)?`<button class="lr tap" id="show0"><span class="mute">+ ${S.filter(([k,v])=>!v).length} compte(s) à 0 (${S.filter(([k,v])=>!v).map(([k])=>esc(k)).join(", ")})</span><b class="mute">voir</b></button>`:""}</section>
 <h2>Nouvelle opération</h2>
 <section class="cag">${act("transfert","Transfert","Dépôt, retrait, entre modes",'<path d="M4 8h14l-3-3M20 16H6l3 3"/>')}${act("banque","Opération bancaire","Virement, loyer, frais…",'<path d="M3 10 12 4l9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>')}${act("sortie","Dépense / sortie","Payer, décaisser",'<path d="M5 12h14"/>')}${act("entree","Entrée d'argent","Apport, autre recette",'<path d="M12 5v14M5 12h14"/>')}</section>
 ${OPS.length?`<h2>Envoyé à la caisse</h2><section class="card list">${OPS.slice().reverse().map(o=>`<div class="lr${o.annule?" strike":""}"><span>${esc(o.lib)}<small class="mute" style="display:block;font-size:12px">${new Date(o.ts).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})} · ${o.annule?"annulation envoyée":o.ts<E.maj?"enregistré par la caisse":"en attente de la caisse"}</small></span><b>${fmtN(o.m)}</b>${o.cid&&!o.annule?`<button class="b2 ghost xop" data-xop="${o.cid}" aria-label="Annuler cette opération">Annuler</button>`:""}</div>`).join("")}</section>`:""}
 <section class="card list">${lrow("encaisse","Encaissé aujourd'hui",fmtN(j.encaisse))}${lrow("depenses","Sorties aujourd'hui",(j.depenses?"−":"")+fmtN(j.depenses),j.depenses?"red":"")}</section>
 <p class="s pad">Les opérations sont enregistrées par la caisse dès que le PC est connecté. Elles apparaissent dans l'historique de la caisse avec la mention « téléphone ».</p>`}
function bankForm(){const L=E.listes||{modes:Object.keys(E.soldes||{}),S:[],E:[]},M=L.modes,bank=M.filter(m=>!/esp|mvola|orange|airtel/i.test(m));
 const exS=["Transfert envoyé","Ajustement de solde (−)"],exE=/^Vente|Acompte|Ajustement|Transfert reçu|Règlement dette/;
 const opt=(arr,v)=>arr.map(m=>`<option ${m===v?"selected":""}>${esc(m)}</option>`).join("");
 const pick=(arr,re)=>arr.find(c=>re.test(c))||"";
 openSheet("Opération bancaire",`<div class="seg2" role="tablist"><button class="on" data-s="S">Paiement émis</button><button data-s="E">Virement reçu</button></div>
 <label class="fl">Banque<select id="b_m">${opt(bank.length?bank:M,bank[0])}</select></label>
 <label class="fl">Type<select id="b_c"></select></label>
 <label class="fl"><span id="b_tl">Bénéficiaire</span><input id="b_t" maxlength="80" placeholder="Ex. fournisseur, propriétaire…"></label>
 <label class="fl">Devise<select id="b_dv"><option value="">Ariary (Ar)</option><option>USD</option><option>EUR</option><option>CNY</option></select></label>
 <div id="b_fx" hidden><label class="fl"><span id="b_cd">Montant en USD</span><input id="b_da" inputmode="decimal" placeholder="Ex. 22 544"></label>
 <label class="fl"><span id="b_cd2">Taux (Ar pour 1 USD)</span><input id="b_tx" inputmode="decimal" placeholder="Ex. 4 875"><small>Taux appliqué par la banque, voir l'avis d'opération</small></label></div>
 <label class="fl">Montant débité en Ar<input id="b_a" inputmode="decimal" placeholder="Ex. 2 500 000 ou 2,5M"><small id="b_calc"></small></label>
 <label class="fl">Libellé (obligatoire)<input id="b_l" maxlength="200" placeholder="Ex. virement fournisseur pièces, loyer novembre"></label>
 <label class="fl">N° de virement / chèque<input id="b_r" maxlength="80"></label>
 <div id="b_err" class="red sm" role="alert"></div><button class="b2 yes full" id="b_ok">Envoyer à la caisse</button>`);
 let sens="S";const fill=()=>{const C=sens==="S"?L.S.filter(c=>!exS.includes(c)):L.E.filter(c=>!exE.test(c));$("#b_c").innerHTML=opt(C,sens==="S"?(pick(C,/stock/i)||pick(C,/fournisseur|achat/i)):pick(C,/apport|divers|autre/i));
  $("#b_tl").textContent=sens==="S"?"Bénéficiaire":"Payé par";$("#b_t").placeholder=sens==="S"?"Ex. fournisseur, propriétaire…":"Ex. client, revendeur…"};
 const fx=()=>{const d=$("#b_dv").value;$("#b_fx").hidden=!d;$("#b_cd").textContent="Montant en "+(d||"USD");$("#b_cd2").textContent="Taux (Ar pour 1 "+(d||"USD")+")";const da=parseAmt($("#b_da").value),tx=parseFloat(String($("#b_tx").value).replace(/\s/g,"").replace(",","."));
  if(d&&da>0&&tx>0){const v=Math.round(da*tx);$("#b_a").value=fmtN(v);$("#b_calc").textContent=fmtN(da)+" "+d+" × "+String(tx).replace(".",",")+" = "+fmtN(v)+" Ar (modifiable si la banque a pris des frais)"}else $("#b_calc").textContent=""};
 ["#b_dv","#b_da","#b_tx"].forEach(q=>$(q).oninput=$(q).onchange=fx);
 $$(".seg2 button").forEach(b=>b.onclick=()=>{sens=b.dataset.s;$$(".seg2 button").forEach(x=>x.classList.toggle("on",x===b));fill()});fill();
 $("#b_ok").onclick=async()=>{const a=parseAmt($("#b_a").value),lib=$("#b_l").value.trim(),err=t=>{$("#b_err").textContent=t};
  if(!(a>0))return err("Montant invalide.");if(lib.length<3)return err("Précisez le libellé.");
  const c={type:"operation",genre:sens==="S"?"sortie":"entree",cat:$("#b_c").value,mode:$("#b_m").value,montant:a,libelle:lib,tiers:$("#b_t").value.trim(),ref:$("#b_r").value.trim()};const dv=$("#b_dv").value;if(dv){const da=parseAmt($("#b_da").value),tx=parseFloat(String($("#b_tx").value).replace(/\s/g,"").replace(",","."));if(!(da>0)||!(tx>0))return err("Indiquez le montant en "+dv+" et le taux.");c.devise={code:dv,montant:da,taux:tx}}
  if(!(await ask(`${sens==="S"?"Paiement depuis":"Virement reçu sur"} ${c.mode} : ${fmtN(a)} Ar${c.devise?` (${fmtN(c.devise.montant)} ${c.devise.code} à ${c.devise.taux})`:""} · ${c.cat}. Confirmer ?`,"Envoyer")))return;
  const cid=await sendCmd(c);OPS.push({cid,ts:Date.now(),lib:lib+" · "+c.mode,m:sens==="S"?-a:a});localStorage.setItem("dg_ops",JSON.stringify(OPS));closeSheet();render();
  toast(navigator.onLine?"Envoyé à la caisse":"Enregistré : partira au retour du réseau",3500)}}
function opForm(k){if(k==="banque")return bankForm();const L=E.listes||{modes:Object.keys(E.soldes||{}),S:[],E:[]},M=L.modes,bank=M.filter(m=>!/esp|mvola|orange|airtel/i.test(m)),esp=M.find(m=>/esp/i.test(m))||M[0];
 const sel=(id,arr,v)=>`<select id="${id}">${arr.map(m=>`<option ${m===v?"selected":""}>${esc(m)}</option>`).join("")}</select>`;
 const exS=["Transfert envoyé","Ajustement de solde (−)"],exE=/^Vente|Règlement dette|Acompte|Ajustement|Transfert reçu/;
 const tr=k==="depot"||k==="retrait"||k==="transfert",title={depot:"Déposer à la banque",retrait:"Retirer de la banque",transfert:"Transfert entre modes",sortie:"Dépense / sortie d'argent",entree:"Entrée d'argent"}[k];
 const de=k==="retrait"?(bank[0]||M[1]):esp,vers=k==="depot"?(bank[0]||M[1]):k==="retrait"?esp:M[1];
 openSheet(title,`${tr?`<label class="fl">De${sel("o_de",k==="retrait"?bank.length?bank:M:k==="depot"?[esp]:M,de)}</label><label class="fl">Vers${sel("o_vers",k==="depot"?bank.length?bank:M:k==="retrait"?[esp]:M,vers)}</label>`
  :`<label class="fl">Catégorie${sel("o_c",k==="sortie"?L.S.filter(c=>!exS.includes(c)):L.E.filter(c=>!exE.test(c)),"")}</label><label class="fl">${k==="sortie"?"Payé avec":"Reçu en"}${sel("o_m",M,esp)}</label>
  <label class="fl">${k==="sortie"?"Bénéficiaire":"De la part de"}<input id="o_t" maxlength="80"></label>`}
 <label class="fl">Montant (Ar)<input id="o_a" inputmode="decimal" placeholder="Ex. 2 500 000 ou 2,5M"></label>
 <label class="fl">Libellé${k==="sortie"||k==="entree"?" (obligatoire)":""}<input id="o_l" maxlength="200" placeholder="${k==="depot"?"Ex. versement BNI":k==="retrait"?"Ex. retrait pour paiement fournisseur":"Ex. loyer novembre"}"></label>
 ${k==="entree"?`<label class="fl" id="o_mmw" style="display:none">Numéro qui a reçu (obligatoire)<input id="o_mmn" inputmode="tel" maxlength="20" placeholder="034 00 000 00"></label>`:""}<label class="fl"><span id="o_rl">Réf. (bordereau, reçu…)</span><input id="o_r" maxlength="80"></label>
 <div id="o_err" class="red sm" role="alert"></div><button class="b2 yes full" id="o_ok">Envoyer à la caisse</button>`);
 {const om=$("#o_m"),w=$("#o_mmw"),rl=$("#o_rl");if(om&&w){const f=()=>{const mm=/mvola|orange/i.test(om.value);w.style.display=mm?"":"none";rl.textContent=mm?"Référence de la transaction (obligatoire)":"Réf. (bordereau, reçu…)"};om.onchange=f;f()}}
 $("#o_ok").onclick=async()=>{const a=parseAmt($("#o_a").value),lib=$("#o_l").value.trim(),err=t=>{$("#o_err").textContent=t};
  if(!(a>0))return err("Montant invalide.");
  let c;if(tr){const x=$("#o_de").value,y=$("#o_vers").value;if(x===y)return err("Choisissez deux modes différents.");c={type:"operation",genre:"transfert",de:x,vers:y,montant:a,libelle:lib,ref:$("#o_r").value.trim()}}
  else{if(lib.length<3)return err("Précisez le libellé.");c={type:"operation",genre:k==="sortie"?"sortie":"entree",cat:$("#o_c").value,mode:$("#o_m").value,montant:a,libelle:lib,tiers:$("#o_t").value.trim(),ref:$("#o_r").value.trim()};
   if(k==="entree"&&/mvola|orange/i.test(c.mode)){const n=($("#o_mmn").value||"").replace(/\D/g,"");if(n.length<9)return err("Indiquez le numéro qui a reçu l'argent.");if(c.ref.length<4)return err("Indiquez la référence de la transaction.");c.mmNum=n;c.mmRef=c.ref}}
  const txt=tr?`${c.de} → ${c.vers}`:`${c.cat} · ${c.mode}`;
  if(!(await ask(`${title} : ${fmtN(a)} Ar (${txt}). Confirmer ?`,"Envoyer")))return;
  const cid=await sendCmd(c);OPS.push({cid,ts:Date.now(),lib:(lib||title)+" · "+txt,m:a});localStorage.setItem("dg_ops",JSON.stringify(OPS));closeSheet();render();
  toast(navigator.onLine?"Envoyé à la caisse":"Enregistré : partira au retour du réseau",3500)}}
const STL={recue:"Reçue",encours:"En réparation",prete:"Prête",livree:"Livrée"};
function vPlus(){const dark=document.documentElement.dataset.theme!=="light";
 return`${window.Notification&&Notification.permission!=="granted"?`<section class="card"><b>Recevoir les alertes en notification</b><p class="mute sm" style="margin:6px 0 10px">Vente sous le minimum, annulation, grosse dépense (500 000 Ar et plus), écart de caisse.</p><button class="b2 yes full" id="notifon">Activer les notifications</button></section>`:""}${alertsHtml()}<h2>Atelier</h2><section class="card list">${E.atelier.map(r=>`<div class="li"><span class="grow"><b>${esc(r.num)} · ${esc(r.moto)}</b><small class="mute">${esc(r.client||"comptoir")}${r.meca?" · "+esc(r.meca):""}</small></span><span class="r">${tag(STL[r.statut]||r.statut,r.statut==="prete"?"g":r.attente?"w":"")}${r.total?`<small>${fmtN(r.total)}</small>`:""}</span></div>`).join("")||`<p class="mute pad">Aucune réparation en cours.</p>`}</section>
 <h2>Stock faible</h2><section class="card list">${E.stock.faible.map(i=>`<div class="li"><span class="grow">${esc(i.nom)}</span><b class="red">${i.qte}</b><small class="mute"> / ${i.seuil}</small></div>`).join("")||`<p class="mute pad">Rien à signaler.</p>`}${E.stock.negatif?`<p class="pad sm red">${E.stock.negatif} article(s) à inventorier (stock négatif).</p>`:""}</section>
 <h2>Arrivages</h2><section class="card list">${E.arrivages.map(a=>`<div class="li"><span class="grow"><b>${esc(a.ref)}</b><small class="mute">${fd(a.date)} · ${a.lignes} ligne(s)</small></span><span class="r">${a.statut==="valide"?tag("Validé","g"):tag("Brouillon","w")}<small>${fmtN(a.total)}</small></span></div>`).join("")||`<p class="mute pad">Aucun arrivage.</p>`}</section>
 <h2>Message à la caisse</h2><section class="card"><label class="sm" for="msg" style="font-weight:600;color:var(--sub)">Message</label><textarea id="msg" rows="3" placeholder="Ex. : Ne pas vendre la Kymco Many sous 2 500 000." style="margin-top:6px"></textarea><button class="b2 ghost full" id="sendm" disabled>Envoyer</button><p class="mute sm" style="margin:8px 0 0">Le message s'affiche en haut de l'écran de la caisse jusqu'à ce qu'un caissier clique « Lu ».</p></section>
 <h2>Apparence</h2><div class="ths" role="radiogroup" aria-label="Thème">${[["auto","Automatique","Suit le réglage du téléphone"],["light","Clair","Meilleur en plein soleil, à la boutique"],["dark","Sombre","Repose les yeux le soir"]].map(([k,t,d])=>`<button class="th ${curTheme()===k?"on":""}" role="radio" aria-checked="${curTheme()===k}" data-th="${k}"><span class="sw ${k}" aria-hidden="true"></span><span class="grow"><b>${t}</b><small>${d}</small></span><i class="rd"></i></button>`).join("")}</div>
 <h2>Compte</h2><section class="card"><p class="sm" style="margin:0">Connecté : ${esc(USER.email)}</p><p class="sm mute" style="margin:4px 0 0">App version ${APP_VERSION} · caisse version ${esc(E.version)}. Dernier envoi de la caisse : ${new Date(E.maj).toLocaleString("fr-FR")}.</p><button class="b2 ghost full" id="lo">Se déconnecter</button></section>
 <p class="mute sm" style="margin:0 2px">Installer l'app : Android (Chrome) menu ⋮ › « Ajouter à l'écran d'accueil ». iPhone (Safari) bouton Partager › « Sur l'écran d'accueil ».</p>`}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand("copy")}catch(x){}a.remove();return ok}}
function curTheme(){try{return localStorage.getItem("dg_theme")||"auto"}catch(e){return"auto"}}
function applyTheme(){const p=curTheme(),light=p==="light"||(p==="auto"&&window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches);
 if(light)document.documentElement.dataset.theme="light";else delete document.documentElement.dataset.theme;const m=$('meta[name="theme-color"]');if(m)m.content=light?"#f5f6f8":"#09090b"}
function setTheme(t){try{localStorage.setItem("dg_theme",t)}catch(e){}applyTheme();render()}
try{matchMedia("(prefers-color-scheme: light)").addEventListener("change",()=>{applyTheme();if(USER)render()})}catch(e){}applyTheme();
/* ---------- panneaux de détail (clic sur une carte) ---------- */
const X_ICON='<path d="M6 6l12 12M18 6 6 18"/>';
function closeSheet(fromPop){const bg=$("#dsheet");if(!bg)return;bg.remove();if(!fromPop&&history.state&&history.state.sheet)history.back()}
window.addEventListener("popstate",()=>closeSheet(true));
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});
function openSheet(title,html){closeSheet(true);const bg=document.createElement("div");bg.className="sheet-bg";bg.id="dsheet";
 bg.innerHTML=`<div class="sheet tall" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sh-h"><h2 class="sh-t">${esc(title)}</h2><button class="x" id="shx" aria-label="Fermer">${ic(X_ICON)}</button></div><div class="sh-b">${html}</div></div>`;
 document.body.appendChild(bg);bg.onclick=e=>{if(e.target===bg)closeSheet()};$("#shx").onclick=()=>closeSheet();
 $$("[data-go]",bg).forEach(b=>b.onclick=()=>{closeSheet();TAB=b.dataset.go;render()});
 try{history.pushState({sheet:1},"")}catch(e){}setTimeout(()=>{const x=$("#shx");if(x)x.focus()},30)}
const row=(a,b,c,cls)=>`<div class="li"><span class="grow"><b>${a}</b>${c?`<small class="mute">${c}</small>`:""}</span><b class="${cls||""}">${b}</b></div>`;
const tot=(l,v,cls)=>`<div class="sh-tot"><span>${l}</span><b class="${cls||""}">${v}</b></div>`;
function tkTags(t){return[t.annule?tag("annulé","r"):"",t.ancienne?tag("ancienne dette · non comptée"):"",t.credit?tag("crédit","w"):"",t.acompte?tag("acompte","w"):"",t.sousMin?tag("sous le minimum","r"):""].join(" ")}
function tkRow(t,i){return`<button class="li tap" data-tk="${i}"><span class="grow"><b class="${t.annule?"strike":""}">${esc(t.lib)}</b><small class="mute">${t.h}${t.n?" · n° "+t.n:""}${t.tiers?" · "+esc(t.tiers):""}${t.modes?" · "+esc(t.modes):""}</small>${tkTags(t)?`<span class="tgs">${tkTags(t)}</span>`:""}</span><b>${fmtN(t.tot)}</b></button>`}
function groupSum(A,k,v){const o={};A.forEach(x=>{const kk=k(x)||"—";o[kk]=(o[kk]||0)+v(x)});return Object.entries(o).sort((a,b)=>b[1]-a[1])}
const SHEETS={
 ventes(){const j=E.jour,T=j.tickets;return[`Ventes du jour`,tot("Total des ventes",fmtN(j.ventes)+" Ar")+`<p class="s" style="margin:4px 0 8px">${j.motos} moto${j.motos>1?"s":""} · ${T.filter(t=>!t.annule).length} ticket(s). Touchez un ticket pour le détail.</p><div class="card list">${T.map(tkRow).join("")||`<p class="mute pad">Aucune vente pour l'instant.</p>`}</div>`]},
 encaisse(){const j=E.jour,P=j.tickets.filter(t=>!t.annule&&!t.credit),G=groupSum(P,t=>t.modes,t=>t.tot);
  return["Encaissé aujourd'hui",tot("Total encaissé",fmtN(j.encaisse)+" Ar")+`<p class="s" style="margin:4px 0 8px">Comprend les ventes payées, les paiements de dettes et les autres entrées (hors transferts).</p>
  <h3 class="sh-s">Ventes payées, par mode</h3><div class="card list">${G.map(([m,v])=>row(esc(m),fmtN(v))).join("")||`<p class="mute pad">Aucune vente payée.</p>`}</div>
  <h3 class="sh-s">Détail</h3><div class="card list">${P.map(t=>tkRow(t,j.tickets.indexOf(t))).join("")||`<p class="mute pad">—</p>`}</div>`]},
 depenses(){const j=E.jour,L=j.depensesListe,G=groupSum(L,o=>o.cat,o=>o.m);
  return["Dépenses du jour",tot("Total",(j.depenses?"−":"")+fmtN(j.depenses)+" Ar","red")+`<h3 class="sh-s">Par catégorie</h3><div class="card list">${G.map(([c,v])=>row(esc(c),"−"+fmtN(v),"","red")).join("")||`<p class="mute pad">Aucune dépense.</p>`}</div><h3 class="sh-s">Détail</h3>`,L.map(o=>({id:o.id,lib:o.lib,m:o.m,mode:o.mode,cat:o.cat,tiers:o.tiers,type:"S"}))]},
 credit(){const j=E.jour,L=j.tickets.filter(t=>!t.annule&&(t.credit||t.acompte));
  return["Ventes à crédit aujourd'hui",tot("Vendu à crédit",fmtN(j.credit)+" Ar")+`<div class="card list" style="margin-top:8px">${L.map(t=>tkRow(t,j.tickets.indexOf(t))).join("")||`<p class="mute pad">Aucune vente à crédit aujourd'hui.</p>`}</div>
  <button class="b2 ghost full" data-go="dettes">Voir toutes les dettes clients (${fmtN(E.dettes.total)} Ar)</button>`]},
 cloture(){const c=E.jour.cloture;if(!c)return["Clôture du jour",`<div class="note">La clôture n'est pas encore faite. Elle se fait sur le PC de la caisse (touche F9) : comptage du tiroir, puis MVola, Orange Money et banques.</div>`+tot("Espèces attendues dans le tiroir",fmtN(E.jour.especes)+" Ar")];
  return["Clôture du jour",`<div class="card list">${row("Faite par",esc(c.par))}${row("Heure",new Date(c.ts).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}))}${row("Espèces attendues",fmtN(c.attendu))}${row("Compté",c.compte==null?"—":fmtN(c.compte))}${row("Écart",fmtN(c.ecart),"",c.ecart?"red":"")}</div>${c.comment?`<div class="note" style="margin-top:10px"><b>Commentaire :</b> « ${esc(c.comment)} »</div>`:""}`]},
 soldes(){const S=Object.entries(E.soldes);return["Soldes par mode",tot("Espèces attendues",fmtN(E.jour.especes)+" Ar")+`<div class="card list" style="margin-top:8px">${S.map(([k,v])=>row(esc(k),fmtN(v))).join("")}</div>${tot("Total tous modes",fmtN(S.reduce((s,x)=>s+x[1],0))+" Ar")}<p class="s">Les soldes sont justes après chaque clôture où le gérant a corrigé les montants comptés.</p>`]},
 marge(){const j=E.jour;return["Marge du jour",j.marge==null?`<div class="note">Marge inconnue : aucun coût d'achat n'est renseigné pour les articles vendus aujourd'hui (page Articles ou Arrivages sur le PC).</div>`:
  `<div class="card list">${row("Ventes",fmtN(j.ventes))}${row("Marge estimée",fmtN(j.marge))}${row("Taux de marge",j.ventes?Math.round(j.marge*100/j.ventes)+" %":"—")}${row("Coût d'achat connu pour",j.couv+" % des ventes")}</div><p class="s">Si le coût d'un article n'est pas connu, sa marge n'est pas comptée : la marge réelle peut être un peu différente.</p>`]},
 mca(){const m=E.mois;return["Chiffre d'affaires du mois",tot("Total",fmtN(m.ca)+" Ar")+`<p class="s" style="margin:4px 0 8px">${m.motos} moto${m.motos>1?"s":""} vendue${m.motos>1?"s":""}${m.objCa?" · objectif "+fmtN(m.objCa)+" Ar ("+Math.round(m.ca*100/m.objCa)+" %)":""}</p>
  <h3 class="sh-s">Par jour</h3><div class="card list">${m.parJour.slice().reverse().map(([d,v])=>row(d+"/"+m.m.slice(5,7),fmtN(v))).join("")||`<p class="mute pad">—</p>`}</div>
  <h3 class="sh-s">Par catégorie</h3><div class="card list">${m.parCat.map(([c,v])=>row(esc(c),fmtN(v))).join("")}</div>`]},
 mmarge(){const m=E.mois;return["Marge du mois",m.marge==null?`<div class="note">Marge inconnue : renseignez les coûts d'achat sur le PC.</div>`:`<div class="card list">${row("Chiffre d'affaires",fmtN(m.ca))}${row("Marge estimée",fmtN(m.marge))}${row("Taux de marge",m.ca?Math.round(m.marge*100/m.ca)+" %":"—")}${row("Coût d'achat connu pour",m.couv+" % des ventes")}</div>`]},
 mcharges(){const m=E.mois;return["Charges du mois",tot("Charges de la boutique",fmtN(m.charges)+" Ar")+`<h3 class="sh-s">Sorties par catégorie</h3><div class="card list">${m.depCat.map(([c,v])=>row(esc(c),fmtN(v),/Retraits des associés|camion/i.test(c)?"hors charges":"")).join("")||`<p class="mute pad">—</p>`}</div>
  <p class="s">Les retraits des associés (${fmtN(m.retraits)}) et les dépenses du camion à refacturer (${fmtN(m.camion)}) ne comptent pas dans les charges.</p>`]},
 mres(){const m=E.mois;return["Résultat du mois",m.marge==null?`<div class="note">Résultat inconnu tant que les coûts d'achat ne sont pas renseignés.</div>`:`<div class="card list">${row("Marge estimée",fmtN(m.marge))}${row("− Charges",fmtN(m.charges),"","red")}${row("= Résultat",fmtN(m.marge-m.charges))}</div><p class="s">Hors retraits des associés (${fmtN(m.retraits)}) et camion (${fmtN(m.camion)}).</p>`]}
};
function showSheet(k){const f=SHEETS[k];if(!f||!E)return;const[t,h,ops]=f();if(ops){if(ops.length&&ops[0].id)opsSheet(t,h,ops);else openSheet(t,h+`<div class="card list">${ops.map(o=>row(esc(o.lib),"−"+fmtN(o.m),"","red")).join("")||`<p class="mute pad">—</p>`}</div>`);return}openSheet(t,h);bindSheetTickets()}
function showTicket(i){const t=E.jour.tickets[+i];if(!t)return;
 const head=`${tot("Total",fmtN(t.tot)+" Ar")}<div class="card list" style="margin-top:8px">${row("Heure",t.h)}${row("Client",esc(t.tiers||"client comptoir"))}${row("Paiement",esc(t.modes||"—"))}${t.mm?row("Mobile Money",`<span style="font-size:13px">${esc(t.mm)}</span>`):""}${t.par?row("Caissier",esc(t.par)):""}</div>${(t.motos||[]).length?`<h3 class="sh-s">Moto${t.motos.length>1?"s":""} vendue${t.motos.length>1?"s":""}</h3><div class="card list">${t.motos.map(x=>`<div class="li col"><b>${esc(x.mod||"Moto")}${x.cc?` <small class="mute" style="display:inline">· ${esc(x.cc)} cc</small>`:""}</b><div class="mrw"><span class="mute">N° moteur</span><b class="mono">${esc(x.mot||"—")}</b></div><div class="mrw"><span class="mute">N° châssis</span><b class="mono">${esc(x.cad||"—")}</b></div></div>`).join("")}</div>`:""}${tkTags(t)?`<p style="margin:10px 0 0">${tkTags(t)}</p>`:""}${t.sousMin?`<button class="b2 ghost full" data-go="valider">Voir les ventes à valider</button>`:""}<h3 class="sh-s">Lignes du ticket</h3>`;
 const ops=t.annule?[]:(t.lignes||[]).map(l=>({id:l.id,lib:l.lib,m:l.m,mode:l.mode,cat:l.cat,tiers:l.tiers,type:"E"}));
 if(!ops.length){openSheet(t.n?"Ticket n° "+t.n:"Ticket",head+`<div class="card list"><div class="li"><span class="grow"><b>${esc(t.lib)}</b></span><b>${fmtN(t.tot)}</b></div></div>${t.credit?`<p class="s">Vente à crédit : modifiable sur le PC (page Clients).</p>`:t.annule?"":`<div class="note sm" style="margin-top:8px">Pour modifier depuis le téléphone, mettez à jour la caisse du PC (version 2.2).</div>`}`);return}
 opsSheet(t.n?"Ticket n° "+t.n:"Ticket",head,ops)}
function bindSheetTickets(){$$("#dsheet [data-tk]").forEach(b=>b.onclick=()=>showTicket(b.dataset.tk))}
/* ---------- objectifs (jour et mois) ----------
   Heures d'ouverture : lundi-vendredi 9h-17h (8 h), samedi 9h-12h (3 h), dimanche et jours fériés fermés.
   Objectif du jour fixe = objectif du mois × heures du jour ÷ heures du mois.
   Objectif pour rattraper = (objectif du mois − déjà fait avant aujourd'hui) × heures du jour ÷ heures restantes depuis ce matin. */
let OBJ=null,OBJ_YM="",OBJ_UNSUB=null;
/* Proposition par heure d'ouverture, calée sur novembre 2026 (180 h) : 70 M Ar de ventes, 21 M de marge (≈30 %), 22 motos. */
const OBJ_PROP={ca:70000000/180,marge:21000000/180,motos:22/180};
function paques(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=(h+l-7*m+114)%31+1;return new Date(y,mo-1,da)}
const FERIES={};
function feries(y){if(FERIES[y])return FERIES[y];const S=new Set(["01-01","03-08","03-29","05-01","06-26","08-15","11-01","12-25"].map(x=>y+"-"+x)),p=paques(y),add=n=>{const d=new Date(p);d.setDate(d.getDate()+n);S.add(ymd(d))};add(1);add(39);add(50);return FERIES[y]=S}
function ymd(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function openH(d){if(feries(d.getFullYear()).has(ymd(d)))return[0,0];const w=d.getDay();return w===0?[0,0]:w===6?[9,12]:[9,17]}
function hoursOf(d){const[a,b]=openH(d);return b-a}
function elapsedToday(now){const[a,b]=openH(now);if(a===b)return 0;const t=now.getHours()+now.getMinutes()/60;return Math.max(0,Math.min(b,t)-a)}
function monthHours(y,m){let h=0;const d=new Date(y,m,1);while(d.getMonth()===m){h+=hoursOf(d);d.setDate(d.getDate()+1)}return h}
function hoursBefore(now){let h=0;const d=new Date(now.getFullYear(),now.getMonth(),1);while(d.getDate()<now.getDate()){h+=hoursOf(d);d.setDate(d.getDate()+1)}return h}
function workDaysLeft(now){let n=0;const d=new Date(now);d.setHours(0,0,0,0);const m=d.getMonth();while(d.getMonth()===m){if(hoursOf(d))n++;d.setDate(d.getDate()+1)}return n}
function curYM(){return E&&E.mois&&E.mois.m||ymd(new Date()).slice(0,7)}
function watchObj(){const ym=curYM();if(OBJ_YM===ym&&OBJ_UNSUB)return;if(OBJ_UNSUB){OBJ_UNSUB();OBJ_UNSUB=null}OBJ_YM=ym;OBJ=null;
 OBJ_UNSUB=FBX.onDoc("objectifs/"+ym,d=>{OBJ=d||null;OBJ_OK=true;adjMonth();saveOld();render()},()=>{})}
function objMois(){const now=new Date(),H=monthHours(now.getFullYear(),now.getMonth());
 if(OBJ&&(OBJ.ca||OBJ.marge||OBJ.motos))return{ca:+OBJ.ca||0,marge:+OBJ.marge||0,motos:+OBJ.motos||0,prop:false,H};
 return{ca:Math.round(OBJ_PROP.ca*H/100000)*100000,marge:Math.round(OBJ_PROP.marge*H/100000)*100000,motos:Math.round(OBJ_PROP.motos*H),prop:true,H}}
function fmtQ(v,k){return k==="motos"?(Math.round(v*10)/10).toString().replace(".",","):fmtN(Math.round(v/1000)*1000)}
function gaugeRow(lbl,k,val,goal,expect,extra){if(!goal)return"";const pct=Math.min(100,val*100/goal),ex=Math.min(100,expect*100/goal),ahead=val>=expect,unit=k==="motos"?"":" Ar";
 const st=val>=goal?`<span class="ok">Objectif atteint</span>`:expect>0?(ahead?`<span class="ok">En avance de ${fmtQ(val-expect,k)}${unit}</span>`:(val===0?`<span class="mute">À faire aujourd'hui</span>`:`<span class="lt">En retard de ${fmtQ(expect-val,k)}${unit}</span>`)):`<span class="mute">Pas encore commencé</span>`;
 return`<div class="gr"><div class="gt"><span>${lbl}</span><span><b>${val==null?"—":fmtQ(val,k)}</b><span class="mute"> / ${fmtQ(goal,k)}${unit}</span></span></div>
 <div class="gb" role="img" aria-label="${lbl} : ${Math.round(pct)} % de l'objectif"><i class="${val>=goal?"done":""}" style="width:${pct}%"></i>${expect>0&&expect<goal?`<u style="left:${ex}%"></u>`:""}</div>
 <div class="gs">${st}${extra?`<span class="mute">${extra}</span>`:""}</div></div>`}
function vObjJour(){const now=new Date(),hT=hoursOf(now);if(!E)return"";const O=objMois(),j=E.jour,m=E.mois;
 if(!hT)return`<section class="card obj"><div class="ct"><b>Objectifs du jour</b><button class="lk" data-objedit>Modifier</button></div><p class="mute sm" style="margin:0">Boutique fermée aujourd'hui (${now.getDay()===0?"dimanche":"jour férié"}). Pas d'objectif.</p></section>`;
 const hB=hoursBefore(now),rest=O.H-hB,frac=elapsedToday(now)/hT,R=k=>{const done=(k==="motos"?m.motos-j.motos:k==="ca"?m.ca-j.ventes:(m.marge==null?0:m.marge)-(j.marge||0)),g=O[k];return{fixe:g*hT/O.H,ratt:rest>0?Math.max(0,g-done)*hT/rest:0}};
 const row=(lbl,k,val)=>{const r=R(k),tgt=Math.max(r.fixe,r.ratt),unit=k==="motos"?"":" Ar";return gaugeRow(lbl,k,val,tgt,tgt*frac,Math.abs(r.ratt-r.fixe)>(k==="motos"?0.05:1000)?`Prévu ${fmtQ(r.fixe,k)}${unit} · pour tenir le mois : ${fmtQ(r.ratt,k)}${unit}`:`Prévu ${fmtQ(r.fixe,k)}${unit}`)};
 return`<section class="card obj" aria-label="Objectifs du jour"><div class="ct"><b>Objectifs du jour</b><button class="lk" data-objedit>${O.prop?"Proposés · modifier":"Modifier"}</button></div>
 <p class="s" style="margin:-2px 0 8px">${now.getDay()===6?"Samedi 9h–12h":"9h–17h"} · ${Math.round(frac*100)} % de la journée passée · trait : niveau attendu</p>
 ${row("Ventes","ca",j.ventes)}${row("Marge","marge",j.marge==null?0:j.marge)}${row("Motos","motos",j.motos)}
 ${j.marge==null&&j.ventes?`<p class="s" style="margin:6px 0 0">Marge du jour inconnue : coûts d'achat non renseignés.</p>`:""}</section>`}
function vObjMois(){if(!E)return"";const now=new Date(),O=objMois(),m=E.mois,hB=hoursBefore(now)+elapsedToday(now),fr=O.H?hB/O.H:0,left=workDaysLeft(now)-(elapsedToday(now)>=hoursOf(now)&&hoursOf(now)?1:0);
 const row=(lbl,k,val)=>{const g=O[k],rem=Math.max(0,g-(val||0)),unit=k==="motos"?"":" Ar";return gaugeRow(lbl,k,val||0,g,g*fr,rem>0&&left>0?`Reste ${fmtQ(rem,k)}${unit} · ${fmtQ(rem/left,k)}${unit} par jour ouvré (${left} j)`:"")};
 return`<section class="card obj" aria-label="Objectifs du mois"><div class="ct"><b>Objectifs du mois</b><button class="lk" data-objedit>Modifier</button></div>
 ${O.prop?`<div class="note sm" style="margin:0 0 10px">Objectifs <b>proposés</b> d'après vos ventes du 28/10 au 12/11. Touchez « Modifier » pour les valider ou les changer.</div>`:""}
 <p class="s" style="margin:-2px 0 8px">${O.H} h d'ouverture ce mois · ${Math.round(fr*100)} % écoulé</p>
 ${row("Ventes","ca",m.ca)}${row("Marge","marge",m.marge)}${row("Motos","motos",m.motos)}</section>`}
function parseAmt(s){s=String(s||"").trim().toLowerCase().replace(/\s| |ar/g,"").replace(",",".");const mm=s.match(/^([\d.]+)(m|k)?$/);if(!mm)return NaN;return Math.round(parseFloat(mm[1])*(mm[2]==="m"?1e6:mm[2]==="k"?1e3:1))}
function editObj(){const O=objMois(),now=new Date(),mn=(m=>m[0].toUpperCase()+m.slice(1))(MOIS[now.getMonth()]);
 openSheet("Objectifs de "+mn,`<p class="s" style="margin:0 0 4px">${O.H} heures d'ouverture ce mois (lundi–vendredi 9h–17h, samedi 9h–12h, jours fériés retirés). L'objectif du jour est calculé tout seul à partir du mois.</p>
 <label class="fl">Ventes du mois (Ar)<input id="o_ca" inputmode="decimal" value="${fmtN(O.ca)}"><small>Ex. 70M ou 70 000 000</small></label>
 <label class="fl">Marge du mois (Ar)<input id="o_mg" inputmode="decimal" value="${fmtN(O.marge)}"><small>Proposition : environ 30 % des ventes (votre marge constatée en novembre)</small></label>
 <label class="fl">Motos vendues dans le mois<input id="o_mo" inputmode="numeric" value="${O.motos}"></label>
 <div class="note sm">Repères : au rythme du 28/10 au 12/11, la boutique fait environ 4 M Ar de ventes par jour ouvré. Avec environ 6 M Ar de charges par mois (loyer, salaires, frais), il faut environ <b>19 M Ar de ventes</b> (≈ 7 motos) pour couvrir les charges.</div>
 <div id="o_err" class="red sm" role="alert"></div>
 <button class="b2 yes full" id="o_save">Enregistrer</button>`);
 $("#o_save").onclick=async()=>{const ca=parseAmt($("#o_ca").value),mg=parseAmt($("#o_mg").value),mo=parseInt(String($("#o_mo").value).replace(/\D/g,""),10);
  if(!(ca>0)||!(mg>=0)||!(mo>=0)){$("#o_err").textContent="Vérifiez les montants (chiffres uniquement, ou 70M).";return}
  try{await FBX.set("objectifs/"+curYM(),{ca,marge:mg,motos:mo,par:USER.email,ts:Date.now()},true);closeSheet();toast("Objectifs enregistrés")}catch(e){toast("Enregistrement impossible : vérifiez internet",4000)}}}
/* ---------- modifications par le gérant (envoyées à la caisse, appliquées par le PC) ---------- */
let MODS={};try{MODS=JSON.parse(localStorage.getItem("dg_mods")||"{}")}catch(e){}
function modState(id){const m=E&&E.modifs&&E.modifs[id];if(m)return"appliquee";return MODS[id]||""}
function modTag(id){const s=modState(id);return s==="appliquee"?tag("modifié par le gérant","g"):s==="annul"?tag("annulation envoyée","w"):s?tag("modification envoyée","w"):""}
function canEdit(){return!!(E&&E.listes)}
function opRow(o,k){return`<div class="li" style="flex-wrap:wrap"><span class="grow"><b>${esc(o.lib)}</b><small class="mute">${esc(o.mode||"")}${o.cat?" · "+esc(o.cat):""}${o.tiers?" · "+esc(o.tiers):""}</small>${modTag(o.id)?`<span class="tgs">${modTag(o.id)}</span>`:""}</span><b class="${o.type==="S"?"red":""}">${o.type==="S"?"−":""}${fmtN(o.m)}</b>
 ${canEdit()?`<div class="opb"><button class="b2 ghost" data-mod="${k}">Modifier</button><button class="b2 ghost dng" data-anl="${k}">Annuler</button></div>`:""}</div>`}
let OPS_CTX=[];
function bindOps(){$$("#dsheet [data-mod]").forEach(b=>b.onclick=()=>editOp(OPS_CTX[+b.dataset.mod]));$$("#dsheet [data-anl]").forEach(b=>b.onclick=()=>cancelOpTel(OPS_CTX[+b.dataset.anl]))}
function opsSheet(title,head,ops){OPS_CTX=ops;openSheet(title,head+`<div class="card list" style="margin-top:8px">${ops.map(opRow).join("")||`<p class="mute pad">—</p>`}</div>
 ${canEdit()?`<p class="s" style="margin:4px 0 0">Chaque changement est envoyé à la caisse avec ton motif et reste visible dans l'Historique du PC.</p>`:`<div class="note sm" style="margin-top:8px">Pour modifier depuis le téléphone, mettez à jour la caisse du PC (version 2.2).</div>`}`);bindOps()}
function editOp(o){if(!o)return;const L=E.listes,isS=o.type==="S";
 openSheet("Modifier l'opération",`<p class="s" style="margin:0">${esc(o.lib)} · ${fmtN(o.m)} Ar</p>
 <label class="fl">Libellé<input id="e_l" value="${esc(o.lib)}" maxlength="200"></label>
 <label class="fl">Montant (Ar)<input id="e_m" inputmode="decimal" value="${fmtN(o.m)}"><small>Ex. 2 500 000 ou 2,5M</small></label>
 <label class="fl">Mode de paiement<select id="e_p">${L.modes.map(m=>`<option ${m===o.mode?"selected":""}>${esc(m)}</option>`).join("")}</select></label>
 <label class="fl">Catégorie<select id="e_c">${(isS?L.S:L.E).map(c=>`<option ${c===o.cat?"selected":""}>${esc(c)}</option>`).join("")}${(isS?L.S:L.E).includes(o.cat)?"":`<option selected>${esc(o.cat)}</option>`}</select></label>
 <label class="fl">${isS?"Bénéficiaire":"Client"}<input id="e_t" value="${esc(o.tiers||"")}" maxlength="80"></label>
 <label class="fl">Observations<textarea id="e_ob" rows="2" maxlength="300" placeholder="Ex. prix bas : client fidèle, pièce d'occasion, remise accordée…">${esc(o.obs||"")}</textarea></label>
 <label class="fl">Motif de la modification<input id="e_mo" placeholder="Ex. erreur de saisie du caissier" maxlength="200"><small>Obligatoire sauf si vous ajoutez seulement une observation</small></label>
 <div id="e_err" class="red sm" role="alert"></div><button class="b2 yes full" id="e_ok">Envoyer la modification</button><button class="b2 ghost full dng" id="e_anl">Annuler cette opération</button>`);
 $("#e_anl").onclick=()=>{closeSheet();cancelOpTel(o)};$("#e_ok").onclick=async()=>{let mo=$("#e_mo").value.trim();const m=parseAmt($("#e_m").value);
  if(!(m>0)){$("#e_err").textContent="Montant invalide.";$("#e_m").focus();return}
  const ch={},nv={libelle:$("#e_l").value.trim(),montant:m,mode:$("#e_p").value,cat:$("#e_c").value,tiers:$("#e_t").value.trim()},av={libelle:o.lib,montant:o.m,mode:o.mode,cat:o.cat,tiers:o.tiers||""};
  nv.obs=$("#e_ob").value.trim();av.obs=o.obs||"";Object.keys(nv).forEach(k=>{if(String(nv[k])!==String(av[k])&&!(k==="libelle"&&!nv[k]))ch[k]=nv[k]});
  if(!Object.keys(ch).length){$("#e_err").textContent="Rien n'a été changé.";return}
  if(mo.length<3){if(Object.keys(ch).length===1&&"obs"in ch)mo="Observation ajoutée par le gérant";else{$("#e_err").textContent="Indiquez le motif de la modification.";$("#e_mo").focus();return}}
  MODS[o.id]="modif";localStorage.setItem("dg_mods",JSON.stringify(MODS));
  await sendCmd({type:"modif",id:o.id,champs:ch,motif:mo});closeSheet();render();toast(navigator.onLine?"Modification envoyée à la caisse":"Modification enregistrée : elle partira au retour du réseau",3500)}}
async function cancelOpTel(o){if(!o)return;const r=await ask("Annuler « "+o.lib+" » ("+fmtN(o.m)+" Ar) ? Si c'est une vente, tout le ticket est annulé et le stock remis.","Annuler l'opération","Motif de l'annulation (obligatoire)");if(!r)return;
 MODS[o.id]="annul";localStorage.setItem("dg_mods",JSON.stringify(MODS));await sendCmd({type:"annulation",id:o.id,motif:r===true?"":r});closeSheet();render();toast("Annulation envoyée à la caisse")}
function editDette(x){if(!x||!x.id)return;
 openSheet("Modifier la dette",`<p class="s" style="margin:0">${esc(x.tiers)} · reste ${fmtN(x.reste)} Ar</p>
 <label class="fl">Libellé<input id="d_l" value="${esc(x.lib)}" maxlength="200"></label>
 <label class="fl">Client<input id="d_t" value="${esc(x.tiers)}" maxlength="80"></label>
 <label class="fl">Montant total (Ar)<input id="d_m" inputmode="decimal" value="${fmtN(x.montant||x.reste)}"><small>Ce qui est déjà payé ne change pas ; le reste est recalculé.</small></label>
 <label class="fl">Échéance<input id="d_e" type="date" value="${esc(x.ech||"")}"></label>
 <label class="fl">Motif (obligatoire si libellé, client ou montant change)<input id="d_mo" maxlength="200" placeholder="Ex. erreur de saisie"></label>
 <div id="d_err" class="red sm" role="alert"></div><button class="b2 yes full" id="d_ok">Envoyer la modification</button>`);
 $("#d_ok").onclick=async()=>{const m=parseAmt($("#d_m").value),mo=$("#d_mo").value.trim(),nv={libelle:$("#d_l").value.trim(),tiers:$("#d_t").value.trim(),montant:m,echeance:$("#d_e").value},av={libelle:x.lib,tiers:x.tiers,montant:x.montant,echeance:x.ech||""},ch={};
  if(!(m>0)){$("#d_err").textContent="Montant invalide.";return}
  Object.keys(nv).forEach(k=>{if(String(nv[k])!==String(av[k])&&!((k==="libelle"||k==="tiers")&&!nv[k]))ch[k]=nv[k]});
  if(!Object.keys(ch).length){$("#d_err").textContent="Rien n'a été changé.";return}
  if(Object.keys(ch).some(k=>k!=="echeance")&&mo.length<3){$("#d_err").textContent="Indiquez le motif de la modification.";$("#d_mo").focus();return}
  MODS["d:"+x.id]="modif";localStorage.setItem("dg_mods",JSON.stringify(MODS));
  await sendCmd({type:"modifDette",id:x.id,champs:ch,motif:mo});closeSheet();render();toast(navigator.onLine?"Modification envoyée à la caisse":"Elle partira au retour du réseau",3500)}}
/* ---------- anciennes dettes saisies à la main (page Clients) : pas des ventes ----------
   Une dette créée sans ticket (ex. « Reste à payer 30/06 ») est une reprise de solde. On la retire des
   ventes du jour et du mois. Le total retiré par jour est gardé dans objectifs/{mois}.anciennes. */
let OBJ_OK=false;
function adjOld(){if(!E||!E.jour||E.jour._adj)return;const j=E.jour;let old=0;j.tickets.forEach(t=>{if(t.credit&&!t.n&&!t.annule){t.ancienne=true;old+=t.tot}});
 j._adj=true;j.anciennes=old;j.ventes-=old;j.credit=Math.max(0,j.credit-old);E.mois.caBrut=E.mois.ca;E.mois.parJourBrut=E.mois.parJour.map(x=>x.slice());adjMonth()}
function oldMap(){const a=Object.assign({},OBJ&&OBJ.anciennes||{});if(E&&E.jour&&E.jour.date&&E.jour.date.slice(0,7)===E.mois.m)a[E.jour.date]=E.jour.anciennes||0;return a}
function adjMonth(){if(!E||!E.mois||E.mois.caBrut==null)return;const a=oldMap(),ym=E.mois.m;let tot=0;
 E.mois.parJour=E.mois.parJourBrut.map(([d,v])=>{const o=+a[ym+"-"+d]||0;tot+=Math.min(o,v);return[d,Math.max(0,v-o)]}).filter(x=>x[1]>0);
 E.mois.ca=E.mois.caBrut-tot;E.mois.anciennes=tot}
function saveOld(){if(!OBJ_OK||!E||!E.jour||!E.jour._adj||!E.jour.date||E.jour.date.slice(0,7)!==curYM())return;const v=E.jour.anciennes||0,cur=+(OBJ&&OBJ.anciennes&&OBJ.anciennes[E.jour.date])||0;
 if(v!==cur)FBX.set("objectifs/"+curYM(),{anciennes:{[E.jour.date]:v}},true).catch(()=>{})}
/* ---------- recherche (dans la dernière sauvegarde en ligne de la caisse) ---------- */
let BK=null,BKQ="";
const nrm=s=>String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
/* détail d'un jour du mois (depuis la dernière sauvegarde en ligne) */
async function dayDetail(dd){const iso=E.mois.m+"-"+String(dd).padStart(2,"0"),lbl=new Date(iso+"T12:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});
 openSheet(lbl.replace(/^./,c=>c.toUpperCase()),`<p class="mute">Chargement du détail…</p>`);
 let B;try{B=await loadBK()}catch(e){$("#dsheet .sb-body,#dsheet .sheet-body")&&0;openSheet(lbl,`<div class="note">Détail indisponible : pas de sauvegarde en ligne lisible (${esc(e.message||e)}).</div>`);return}
 const O=B.ops.map(x=>x.o).filter(o=>o.date===iso&&!o.annule&&!o.ajustement),V=O.filter(o=>o.type==="E"&&/^Vente/.test(o.cat||"")),S=O.filter(o=>o.type==="S"&&!/^Transfert/.test(o.cat||"")),R=O.filter(o=>o.type==="E"&&!/^Vente|^Transfert/.test(o.cat||""));
 const sum=a=>a.reduce((t,o)=>t+(+o.montant||0),0),motos=V.reduce((t,o)=>t+((o.motos||[]).length),0);
 const T={};V.forEach(o=>{const k=o.panierId||o.ticket||o.ts;(T[k]=T[k]||{n:o.ticket,ts:o.ts,client:o.tiers,L:[],m:0,modes:new Set()}).L.push(o);T[k].m+=+o.montant||0;T[k].modes.add(o.mode)});
 const tk=Object.values(T).sort((a,b)=>(a.ts||0)-(b.ts||0)),hh=t=>t?new Date(t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):"";
 const PM={};V.concat(R).forEach(o=>PM[o.mode]=(PM[o.mode]||0)+(+o.montant||0));
 openSheet(lbl.replace(/^./,c=>c.toUpperCase()),`<div class="kg"><div class="kb"><span class="l">Ventes</span><b>${fmtN(sum(V))}</b><small>${tk.length} ticket(s) · ${motos} moto(s)</small></div><div class="kb"><span class="l">Sorties</span><b class="red">${S.length?"−":""}${fmtN(sum(S))}</b><small>${S.length} opération(s)</small></div></div>
 ${Object.keys(PM).length?`<h3 class="h3s">Encaissé par mode</h3><div class="card list">${Object.entries(PM).map(([k,v])=>`<div class="lr"><span>${esc(k)}</span><b>${fmtN(v)}</b></div>`).join("")}</div>`:""}
 <h3 class="h3s">Tickets</h3><div class="card list">${tk.map(t=>`<div class="lr"><span style="min-width:0">${t.n?"n° "+esc(t.n)+" · ":""}${hh(t.ts)}${t.client?" · "+esc(t.client):""}<small class="mute" style="display:block;font-size:12.5px">${esc([...t.modes].join(" + "))}</small></span><b>${fmtN(t.m)}</b></div>${t.L.map(o=>`<button class="lr sub" data-eop="${esc(o.id)}"><span>${esc(o.libelle)}${o.obs?`<small style="display:block;font-size:12px;color:#92400e">Obs. : ${esc(o.obs)}</small>`:""}</span><b>${fmtN(o.montant)}</b>${ic(PEN)}</button>`).join("")}`).join("")||`<p class="mute pad">Aucune vente.</p>`}</div>
 ${R.length?`<h3 class="h3s">Autres entrées</h3><div class="card list">${R.map(o=>`<button class="lr" data-eop="${esc(o.id)}"><span>${esc(o.libelle)}<small class="mute" style="display:block;font-size:12.5px">${esc(o.cat)} · ${esc(o.mode)}</small></span><b>${fmtN(o.montant)}</b>${ic(PEN)}</button>`).join("")}</div>`:""}
 ${S.length?`<h3 class="h3s">Sorties</h3><div class="card list">${S.map(o=>`<button class="lr" data-eop="${esc(o.id)}"><span>${esc(o.libelle)}<small class="mute" style="display:block;font-size:12.5px">${esc(o.cat)} · ${esc(o.mode)}</small></span><b class="red">−${fmtN(o.montant)}</b>${ic(PEN)}</button>`).join("")}</div>`:""}
 <p class="s">D'après la sauvegarde en ligne de ${hh(B.ts)}. Touchez une ligne pour modifier son libellé, montant, mode ou catégorie.</p>`);
 const byId=Object.fromEntries(O.map(o=>[o.id,o]));$$("[data-eop]").forEach(b=>b.onclick=()=>{const o=byId[b.dataset.eop];if(o)editOp({id:o.id,lib:o.libelle,m:+o.montant,mode:o.mode,cat:o.cat,tiers:o.tiers||"",obs:o.obs||"",type:o.type})})}
async function loadBK(force){if(BK&&!force&&Date.now()-BK.loaded<5*60000)return BK;
 const L=(await FBX.list("sauvegardes")).sort((a,b)=>String(b.date).localeCompare(String(a.date)));if(!L.length)throw new Error("vide");
 const m=L[0];let s="";for(let i=0;i<(+m.parts||1);i++){const p=await FBX.get("sauvegardes_parts/"+m.date+"_"+i);s+=p&&p.data||""}
 const d=JSON.parse(s);BK={ts:m.ts,loaded:Date.now(),
  ops:Object.entries(d.ops||{}).map(([k,o])=>(o.id=k,o)).sort((a,b)=>(b.ts||0)-(a.ts||0)).map(o=>({o,h:nrm([o.libelle,o.tiers,o.cat,o.mode,o.montant,o.ticket?"ticket "+o.ticket+" n"+o.ticket:"",o.date,fd(o.date),(o.motos||[]).map(x=>[x.modele,x.moteur,x.chassis,x.couleur].join(" ")).join(" "),o.article&&o.article.nom].join(" "))})),
  arts:Object.values(d.catalogue||{}).filter(a=>a.actif!==false).map(a=>({a,h:nrm([a.nom,a.cat].join(" "))})),
  tiers:Object.values(d.tiers||{}).map(t=>({t,h:nrm([t.nom,t.tel,t.type].join(" "))})),clotures:Object.values(d.clotures||{}).filter(c=>!c.annule)};return BK}
function searchHtml(q){const W=/^[\d\s\u202f.]+$/.test(q.trim())?[q.replace(/\D/g,"")]:nrm(q).split(/\s+/).filter(Boolean);if(!W.length||nrm(q).replace(/\s/g,"").length<2)return`<p class="mute sm" style="margin:6px 0">Tapez au moins 2 lettres : article, client, n° moteur, libellé, montant, date (ex. 14/11)…</p>`;
 const ok=h=>W.every(w=>h.includes(w)),A=BK.arts.filter(x=>ok(x.h)),O=BK.ops.filter(x=>ok(x.h)),T=BK.tiers.filter(x=>ok(x.h)),Dt=(E?E.dettes.liste:[]).filter(x=>ok(nrm(x.tiers+" "+x.lib)));
 if(!A.length&&!O.length&&!T.length&&!Dt.length)return`<div class="empty" style="padding:30px 10px">Rien trouvé pour « ${esc(q)} ».</div>`;
 const more=(n,l)=>n>l?`<p class="s" style="margin:4px 2px">… et ${n-l} autre(s) : précisez la recherche.</p>`:"";
 return(A.length?`<h3 class="sh-s">Articles (${A.length})</h3><div class="card list">${A.slice(0,15).map(({a})=>`<div class="li"><span class="grow"><b>${esc(a.nom)}</b><small class="mute">${esc(a.cat||"")}${a.min?" · min. "+fmtN(a.min):""}${a.gros?" · gros "+fmtN(a.gros):""}${a.suivi?" · stock "+(a.qte||0):""}</small></span><b>${fmtN(a.ideal||a.annonce||0)}</b></div>`).join("")}</div>${more(A.length,15)}`:"")
 +(Dt.length?`<h3 class="sh-s">Dettes en cours (${Dt.length})</h3><div class="card list">${Dt.slice(0,10).map(x=>`<div class="li"><span class="grow"><b>${esc(x.tiers)}</b><small class="mute">${esc(x.lib)}${x.ech?" · échéance "+fd(x.ech):""}</small></span><b class="${x.retard?"red":""}">${fmtN(x.reste)}</b></div>`).join("")}</div>`:"")
 +(O.length?`<h3 class="sh-s">Ventes et opérations (${O.length})</h3><div class="card list">${O.slice(0,40).map(({o})=>`<button class="li lib ${o.annule?"strike":""}" ${o.annule?"disabled":`data-sop="${esc(o.id)}"`}><span class="grow"><b>${esc(o.libelle)}</b><small class="mute">${fd(o.date)}${o.ticket?" · ticket "+o.ticket:""} · ${esc(o.cat||"")}${o.mode?" · "+esc(o.mode):""}${o.tiers?" · "+esc(o.tiers):""}${(o.motos||[]).length?" · moteur "+esc(o.motos.map(x=>x.moteur).filter(Boolean).join(", ")):""}</small>${o.annule?`<span class="tgs">${tag("annulé","r")}</span>`:""}</span><b class="${o.type==="S"?"red":""}">${o.type==="S"?"−":""}${fmtN(o.montant)}</b>${o.annule?"":ic(PEN)}</button>`).join("")}</div>${more(O.length,40)}`:"")
 +(T.length?`<h3 class="sh-s">Clients et fournisseurs (${T.length})</h3><div class="card list">${T.slice(0,15).map(({t})=>`<div class="li"><span class="grow"><b>${esc(t.nom)}</b><small class="mute">${esc(t.type||"")}${t.tel?" · "+esc(t.tel):""}</small></span></div>`).join("")}</div>${more(T.length,15)}`:"")}
async function openSearch(){openSheet("Rechercher",`<label class="fl" style="margin:0">Recherche<input id="sq" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" placeholder="Article, client, n° moteur, montant…" value="${esc(BKQ)}"></label><p class="s" id="sinfo" style="margin:2px 0 0">Chargement de la sauvegarde en ligne…</p><div id="sres"></div>`);
 const q=$("#sq"),go=()=>{BKQ=q.value;if(BK)$("#sres").innerHTML=searchHtml(q.value)};q.oninput=go;setTimeout(()=>q.focus(),60);$("#sres").onclick=e=>{const b=e.target.closest("[data-sop]");if(!b||!BK)return;const r=BK.ops.find(x=>x.o.id===b.dataset.sop);if(!r)return;const o=r.o;editOp({id:o.id,lib:o.libelle,m:+o.montant,mode:o.mode,cat:o.cat,tiers:o.tiers||"",obs:o.obs||"",type:o.type})};
 try{await loadBK();if(!$("#sinfo"))return;const old=Date.now()-BK.ts>30*60000;$("#sinfo").innerHTML=`Données de la caisse du ${new Date(BK.ts).toLocaleDateString("fr-FR",{day:"numeric",month:"long"})} à ${new Date(BK.ts).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}${old?` · <span class="amb">pas tout à fait à jour</span>`:""} · <button class="lk" id="srl" style="padding:0;margin:0;font-size:12px">actualiser</button>`;
  $("#srl").onclick=async()=>{$("#srl").textContent="…";try{await loadBK(true)}catch(e){}closeSheet();openSearch()};go()}
 catch(e){if($("#sinfo"))$("#sinfo").innerHTML=`<span class="red">${navigator.onLine?"Aucune sauvegarde en ligne trouvée : la caisse du PC doit être connectée au moins une fois.":"Pas d'internet : la recherche a besoin d'une connexion."}</span>`}}
function bind(){$$("[data-acct]").forEach(b=>b.onclick=()=>acctSheet(b.dataset.acct));const nb=$("#notifon");if(nb)nb.onclick=()=>Notification.requestPermission().then(p=>{toast(p==="granted"?"Notifications activées":"Notifications refusées : à autoriser dans les réglages du téléphone");render()});const mg=$("#msg"),sm=$("#sendm");if(mg&&sm)mg.oninput=()=>{const ok=!!mg.value.trim();sm.disabled=!ok;sm.classList.toggle("yes",ok);sm.classList.toggle("ghost",!ok)};const db=$("#dayb");if(db)db.onclick=()=>{const t=new Date(E.jour.date+"T12:00"),iso=n=>{const d=new Date(t);d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)};
 openSheet("Voir un autre jour",`<div class="card list"><button class="lr tap" data-dv="${iso(1)}"><span>Hier</span><b>${fd(iso(1))}</b></button><button class="lr tap" data-dv="${iso(2)}"><span>Avant-hier</span><b>${fd(iso(2))}</b></button></div><label class="dayin">Autre date<input type="date" id="dayp" max="${E.jour.date}"></label>`);
 $$("[data-dv]").forEach(b=>b.onclick=()=>dayView(b.dataset.dv));const dp=$("#dayp");if(dp)dp.onchange=()=>{if(dp.value)dayView(dp.value)}};const z0=$("#show0");if(z0)z0.onclick=()=>{window.SHOW0=true;render()};$$("[data-mdl]").forEach(b=>b.onclick=()=>modelDetail(b.dataset.mdl));$$("[data-gr]").forEach(b=>b.onclick=()=>{GR=+b.dataset.gr;try{localStorage.setItem("dg_gr",GR)}catch(e){}render()});{const k=$("#skbtn");if(k)k.onclick=()=>stockSheet()}$$("[data-cat]").forEach(b=>b.onclick=()=>catDetail(b.dataset.cat,b.dataset.ck));const pd=$("#pdfm");if(pd)pd.onclick=pdfSheet;const cx=$("#csvx");if(cx)cx.onclick=csvSheet;$$("[data-xop]").forEach(b=>b.onclick=async()=>{const o=OPS.find(x=>x.cid===b.dataset.xop);if(!o)return;const r=await ask("Annuler « "+o.lib+" » ("+fmtN(o.m)+" Ar) ? La caisse l'enregistrera comme annulée, avec votre motif.","Annuler l'opération","Motif de l'annulation (obligatoire)");if(!r)return;await sendCmd({type:"annulation",id:"o_t"+o.cid,motif:r===true?"":r});o.annule=true;localStorage.setItem("dg_ops",JSON.stringify(OPS));render();toast(navigator.onLine?"Annulation envoyée à la caisse":"Annulation enregistrée : elle partira au retour du réseau",3500)});if(TAB==="dettes"&&DF==="payees")fillPayees();$$("[data-day]").forEach(b=>b.onclick=()=>dayDetail(b.dataset.day));$$("[data-op]").forEach(b=>b.onclick=()=>opForm(b.dataset.op));$$("[data-go]").forEach(b=>b.onclick=()=>{TAB=b.dataset.go;render()});
 $$("[data-acc]").forEach(b=>b.onclick=()=>decide(b.dataset.acc,"accepte"));$$("[data-ref]").forEach(b=>b.onclick=()=>decide(b.dataset.ref,"refuse"));
 const s=$("#sendm");if(s)s.onclick=async()=>{const t=$("#msg").value.trim();if(t.length<2)return;await sendCmd({type:"message",texte:t});$("#msg").value="";toast(navigator.onLine?"Message envoyé":"Message enregistré : envoyé dès le retour du réseau")};
 $$("#app [data-sh]").forEach(b=>b.onclick=()=>showSheet(b.dataset.sh));$$("#app [data-tk]").forEach(b=>b.onclick=()=>showTicket(b.dataset.tk));
 $$("[data-mf]").forEach(b=>b.onclick=()=>{MF=b.dataset.mf;render()});
 $$("#app [data-objedit]").forEach(b=>b.onclick=editObj);
 $$("#app [data-edd]").forEach(b=>b.onclick=()=>editDette(E.dettes.liste[+b.dataset.edd]));
 const sb=$("#srch");if(sb)sb.onclick=openSearch;
 $$("[data-df]").forEach(b=>b.onclick=()=>{DF=b.dataset.df;render()});
 $$("[data-th]").forEach(b=>b.onclick=()=>setTheme(b.dataset.th));
 $$("[data-rel]").forEach(b=>b.onclick=async()=>{const x=E.dettes.liste[+b.dataset.rel];if(!x)return;const t=relance(x);
  if(navigator.share){try{await navigator.share({text:t});return}catch(e){if(e&&e.name==="AbortError")return}}
  toast(await copyText(t)?"Message copié : collez-le dans WhatsApp":"Copie impossible",3500)});
 const lo=$("#lo");if(lo)lo.onclick=()=>FBX.signOut()}
async function decide(cle,dec){const v=E.validations.find(x=>x.cle===cle);if(!v)return;
 const r=await ask(dec==="accepte"?"Accepter cette vente sous le minimum ?":"Refuser cette vente ? La caisse devra l'annuler ou la corriger.",dec==="accepte"?"Accepter":"Refuser",dec==="accepte"?"Commentaire (facultatif)":"Motif du refus (obligatoire)");if(!r)return;
 SENT[cle]=dec;localStorage.setItem("dg_sent",JSON.stringify(SENT));render();
 await sendCmd({type:"decision",cle,decision:dec,motif:r===true?"":r});toast(dec==="accepte"?"Accepté":"Refusé")}
function sendCmd(c){const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 const p=FBX.set("commandes/"+id,{...c,ts:Date.now(),par:USER.email,statut:"nouvelle"});
 return Promise.race([p,new Promise(r=>setTimeout(r,4000))]).catch(e=>toast("Envoi impossible : "+(e.message||e),4000)).then(()=>id)}
/* nettoyage : oublie les décisions envoyées qui ne sont plus en attente */
setInterval(()=>{if(!E)return;const keep=new Set(E.validations.map(v=>v.cle));let ch=false;Object.keys(SENT).forEach(k=>{if(!keep.has(k)){delete SENT[k];ch=true}});if(ch)localStorage.setItem("dg_sent",JSON.stringify(SENT))},60000);

/* ---------- 3.27 : détail d'une catégorie du mois ---------- */
const CHV='<path d="m9 6 6 6-6 6"/>';
async function catDetail(cat,k){const T=cat;openSheet(T,`<p class="mute">Chargement du détail…</p>`);
 let B;try{B=await loadBK()}catch(e){openSheet(T,`<div class="note">Détail indisponible : pas de sauvegarde en ligne lisible.</div>`);return}
 const mm=E.mois.m,base=B.ops.map(x=>x.o).filter(o=>String(o.date||"").startsWith(mm)&&!o.annule&&!o.ajustement);
 const cr=cat==="Vente à crédit",O=base.filter(o=>k==="v"?(o.type==="E"&&(!cr&&o.cat===cat)):(o.type==="S"&&(o.cat===cat||(/^Achat de stock/.test(cat)&&/^Achat de stock/.test(o.cat||""))))).sort((x,y)=>String(y.date).localeCompare(String(x.date))||(y.ts||0)-(x.ts||0));
 const tot=O.reduce((t,o)=>t+(+o.montant||0),0);
 const A={};if(k==="v")O.forEach(o=>{const n=(o.article&&o.article.nom)||o.libelle||"—",q=+(o.article&&o.article.qte)||(o.motos||[]).length||1;(A[n]=A[n]||{q:0,m:0}).q+=q;A[n].m+=+o.montant||0});
 const AL=Object.entries(A).sort((x,y)=>y[1].m-x[1].m);
 openSheet(T,`<div class="kg"><div class="kb"><span class="l">Total du mois</span><b class="${k==="s"?"red":""}">${fmtN(tot)}</b><small>${O.length} opération(s)</small></div>${k==="v"?`<div class="kb"><span class="l">Articles différents</span><b>${AL.length}</b><small>${AL.reduce((t,x)=>t+x[1].q,0)} unité(s)</small></div>`:""}</div>
 ${k==="v"&&AL.length?`<h3 class="h3s">Articles vendus</h3><div class="card list">${AL.slice(0,40).map(([n,x])=>`<div class="lr"><span>${esc(n)}<small class="mute" style="display:block;font-size:12.5px">${x.q} unité(s)</small></span><b>${fmtN(x.m)}</b></div>`).join("")}</div>`:""}
 <h3 class="h3s">Opérations</h3><div class="card list">${O.slice(0,150).map(o=>`<button class="lr" data-eop="${esc(o.id)}"><span>${esc(o.libelle)}<small class="mute" style="display:block;font-size:12.5px">${fd(o.date)} · ${esc(o.mode||"")}${o.tiers?" · "+esc(o.tiers):""}</small></span><b class="${o.type==="S"?"red":""}">${o.type==="S"?"−":""}${fmtN(o.montant)}</b>${ic(PEN)}</button>`).join("")||`<p class="mute pad">${cr?"Les ventes à crédit sont suivies dans l'onglet Dettes.":"Aucune opération trouvée dans la sauvegarde."}</p>`}</div>
 <p class="s">D'après la sauvegarde en ligne de ${new Date(B.ts).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}. Touchez une ligne pour la modifier ou l'annuler.</p>`);
 const byId=Object.fromEntries(O.map(o=>[o.id,o]));$$("[data-eop]").forEach(b=>b.onclick=()=>{const o=byId[b.dataset.eop];if(o)editOp({id:o.id,lib:o.libelle,m:+o.montant,mode:o.mode,cat:o.cat,tiers:o.tiers||"",obs:o.obs||"",type:o.type})})}
/* ---------- 3.27 : tableau de bord du mois en PDF (impression du navigateur → Enregistrer en PDF) ---------- */
function dashPdf(R){R=R&&R.parJour?R:null;const sel=($("#pdfmo")||{}).value,m=R||(sel&&E.moisHist&&E.moisHist[sel])||E.mois,[y,mo]=m.m.split("-").map(Number),mois=R?R.label:new Date(y,mo-1,15).toLocaleDateString("fr-FR",{month:"long",year:"numeric"}),O=R?{}:(objMois?objMois():{});
 const N=v=>fmtN(Math.round(+v||0)),res=m.marge==null?null:m.marge-m.charges;
 const HC=/^Achat de stock|^Retraits des associ|^Dépenses camion/,ch=m.depCat.filter(([c])=>!HC.test(c));
 const hb=(L,col)=>{const mx=Math.max(1,...L.map(x=>x[1]));return L.map(([c,v])=>`<div class="r"><span>${esc(c)}</span><i><u style="width:${Math.max(1,v*100/mx)}%;background:${col}"></u></i><b>${N(v)}</b></div>`).join("")};
 const PJ=m.parJour,mxJ=Math.max(1,...PJ.map(x=>x[1])),W=680,H=170,bw=W/Math.max(PJ.length,1);
 const jours=`<svg viewBox="0 0 ${W} ${H+34}" width="100%">${PJ.map(([d,v],i)=>{const h=Math.max(1,v/mxJ*H);return`<rect x="${i*bw+bw*.15}" y="${H-h+16}" width="${bw*.7}" height="${h}" rx="3" fill="#18181b"/><text x="${i*bw+bw/2}" y="${H-h+12}" font-size="9" text-anchor="middle" fill="#3f3f46">${(v/1e6).toFixed(1).replace(".",",")}</text><text x="${i*bw+bw/2}" y="${H+30}" font-size="9" text-anchor="middle" fill="#71717a">${d}</text>`}).join("")}</svg>`;
 const nd=R?Math.max(PJ.length,1):new Date(y,mo,0).getDate();let c=0;const pts=PJ.map(([d,v],i)=>{c+=v;return[R?i+1:+d,c]}),mxC=Math.max(c,O.ca||0,1);
 const cum=`<svg viewBox="0 0 ${W} ${H+24}" width="100%"><line x1="0" y1="${H}" x2="${W}" y2="${H}" stroke="#d4d4d8"/>${O.ca?`<line x1="0" y1="${H}" x2="${W}" y2="${H-O.ca/mxC*H}" stroke="#a1a1aa" stroke-dasharray="5 5"/><text x="${W-4}" y="${H-O.ca/mxC*H-6}" font-size="10" text-anchor="end" fill="#71717a">Objectif ${N(O.ca)}</text>`:""}<polyline fill="none" stroke="#3fa30f" stroke-width="3" points="0,${H} ${pts.map(([d,v])=>`${d/nd*W},${H-v/mxC*H}`).join(" ")}"/><text x="0" y="${H+18}" font-size="10" fill="#71717a">1</text><text x="${W}" y="${H+18}" font-size="10" text-anchor="end" fill="#71717a">${nd}</text></svg>`;
 const D=(E.dettes&&E.dettes.liste||[]).slice().sort((a,b)=>b.reste-a.reste),S=Object.entries(E.soldes||{});
 const mod=(m.modeles||[]).slice(0,8);
 const k=(l,v,s)=>`<div class="k"><small>${l}</small><b>${v}</b>${s?`<em>${s}</em>`:""}</div>`;
 const html=`<div class="pg"><header><img src="icon-192.png" alt=""><div><h1>Tableau de bord · ${mois.replace(/^./,x=>x.toUpperCase())}</h1><p>Dago Moto Shop · édité le ${new Date().toLocaleDateString("fr-FR")} à ${new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}</p></div></header>
 <div class="ks">${k("Résultat estimé",res==null?"—":N(res)+" Ar","marge − charges")}${k("Chiffre d'affaires",N(m.ca)+" Ar",O.ca?Math.round(m.ca*100/O.ca)+" % de l'objectif "+N(O.ca):"")}${k("Marge",m.marge==null?"—":N(m.marge)+" Ar",m.couv?"coût connu pour "+m.couv+" % des ventes":"")}${k("Charges",N(m.charges)+" Ar","")}${k("Motos vendues",m.motos,O.motos?"objectif "+O.motos:"")}</div>
 <section><h2>Cumul des ventes</h2>${cum}</section><section><h2>Ventes par jour <small>(millions d'Ar)</small></h2>${jours}</section>
 <div class="two"><section><h2>Ventes par catégorie</h2>${hb(m.parCat,"#3fa30f")}</section><section><h2>Charges de la boutique</h2>${hb(ch,"#52525b")}<h3>Hors charges</h3><div class="r"><span>Achat de stock / paiement fournisseur</span><b>${N(m.achatsStock)}</b></div><div class="r"><span>Retraits des associés</span><b>${N(m.retraits)}</b></div><div class="r"><span>Camion (autre entreprise)</span><b>${N(m.camion)}</b></div></section></div>
 <div class="two"><section><h2>Soldes</h2>${S.map(([n,v])=>`<div class="r"><span>${esc(n)}</span><b>${N(v)}</b></div>`).join("")}<div class="r tt"><span>Total</span><b>${N(S.reduce((t,x)=>t+x[1],0))}</b></div></section>
 <section><h2>Dettes clients <small>${E.dettes?N(E.dettes.total)+" Ar · "+E.dettes.n+" client(s)":""}</small></h2>${D.slice(0,10).map(x=>`<div class="r"><span>${esc(x.tiers)}${x.retard?' <em class="rt">en retard</em>':""}</span><b>${N(x.reste)}</b></div>`).join("")}</section></div>
 ${mod.length?`<section><h2>Motos les plus vendues</h2>${hb(mod.map(x=>Array.isArray(x)?x:[x.modele||x.nom,x.n||x.q||0]),"#18181b")}</section>`:""}
 <footer>Chiffres de la caisse du ${new Date(E.maj).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}. Résultat estimé = marge sur les ventes − charges de la boutique (achats de stock, retraits des associés et camion exclus).</footer></div>`;
 let P=$("#printzone");if(!P){P=document.createElement("div");P.id="printzone";document.body.appendChild(P)}P.innerHTML=html;
 pdfSave(P,"Tableau-de-bord-Dago-"+(R?R.label.replace(/[^0-9]+/g,"-").replace(/^-|-$/g,""):m.m)+".pdf")}
function loadJs(src){return new Promise((ok,ko)=>{if(document.querySelector('script[src="'+src+'"]'))return ok();const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>ko(new Error("chargement "+src));document.head.appendChild(s)})}
async function pdfSave(P,name){toast("Préparation du PDF…",6000);
 try{await loadJs("lib-h2c.js");await loadJs("lib-jspdf.js");P.classList.add("gen");await new Promise(r=>setTimeout(r,250));
  const cv=await html2canvas(P,{scale:2,backgroundColor:"#ffffff",useCORS:true});P.classList.remove("gen");
  const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:"mm",format:"a4"}),W=190,pageH=277,pxPerMm=cv.width/W,sliceH=Math.floor(pageH*pxPerMm);
  for(let y=0,pg=0;y<cv.height;y+=sliceH,pg++){const c=document.createElement("canvas");c.width=cv.width;c.height=Math.min(sliceH,cv.height-y);c.getContext("2d").drawImage(cv,0,y,cv.width,c.height,0,0,cv.width,c.height);if(pg)pdf.addPage();pdf.addImage(c.toDataURL("image/jpeg",.92),"JPEG",10,10,W,c.height/pxPerMm)}
  const blob=pdf.output("blob"),file=new File([blob],name,{type:"application/pdf"});
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return}catch(e){if(e&&e.name==="AbortError")return}}
  const u=URL.createObjectURL(blob),l=document.createElement("a");l.href=u;l.download=name;document.body.appendChild(l);l.click();setTimeout(()=>{URL.revokeObjectURL(u);l.remove()},4000);toast("PDF téléchargé : "+name,4000)}
 catch(e){P.classList.remove("gen");toast("PDF impossible ("+(e.message||e)+") : impression proposée à la place",5000);setTimeout(()=>window.print(),400)}}

async function modelDetail(nom){openSheet(nom,`<p class="mute">Chargement des ventes…</p>`);let B;try{B=await loadBK()}catch(e){openSheet(nom,`<div class="note">Détail indisponible : pas de sauvegarde en ligne lisible.</div>`);return}
 const n=normName(nom),mm=E.mois.m,O=B.ops.map(x=>x.o).filter(o=>o.type==="E"&&!o.ajustement&&(MF==="tout"||String(o.date||"").startsWith(mm))&&((o.motos||[]).some(x=>normName(x.modele||x.nom||"")===n)||normName(o.libelle).startsWith(n))).sort((x,y)=>String(y.date).localeCompare(String(x.date)));
 const ok=O.filter(o=>!o.annule),tot=ok.reduce((t,o)=>t+(+o.montant||0),0);
 openSheet(nom,`<div class="kg"><div class="kb"><span class="l">${MF==="tout"?"Depuis le début":"Ce mois"}</span><b>${fmtN(tot)}</b><small>${ok.length} vente(s)</small></div><div class="kb"><span class="l">Prix moyen</span><b>${ok.length?fmtN(tot/ok.length):"—"}</b><small>Ar</small></div></div>
 <div class="card list">${O.map(o=>`<button class="li lib ${o.annule?"strike":""}" ${o.annule?"disabled":`data-mop="${esc(o.id)}"`}><span class="grow"><b>${fd(o.date)}${o.ticket?" · ticket "+o.ticket:""}</b><small class="mute">${esc(o.tiers||"client comptant")} · ${esc(o.mode||"")}${(o.motos||[]).length?" · moteur "+esc(o.motos.map(x=>x.moteur).filter(Boolean).join(", ")):""}${o.obs?" · Obs. : "+esc(o.obs):""}</small></span><b>${fmtN(o.montant)}</b>${o.annule?"":ic(PEN)}</button>`).join("")||`<p class="mute pad">Aucune vente trouvée dans la sauvegarde.</p>`}</div>
 <p class="s">Touchez une vente pour modifier le prix, le client, le mode ou l'annuler.</p>`);
 const byId=Object.fromEntries(O.map(o=>[o.id,o]));$$("[data-mop]").forEach(b=>b.onclick=()=>{const o=byId[b.dataset.mop];if(o)editOp({id:o.id,lib:o.libelle,m:+o.montant,mode:o.mode,cat:o.cat,tiers:o.tiers||"",obs:o.obs||"",type:o.type})})}

async function exportCsv(d1,d2){toast("Préparation du fichier…",5000);let B;try{B=await loadBK(true)}catch(e){toast("Sauvegarde en ligne illisible",4000);return}
 const q=v=>{v=v==null?"":String(v);return/[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 const L=[["Date","Ticket","Type","Catégorie","Libellé","Article","Quantité","Montant (Ar)","Mode","Client","Annulée","Observations"].join(";")];
 B.ops.map(x=>x.o).filter(o=>!o.ajustement&&(!d1||o.date>=d1)&&(!d2||o.date<=d2)).sort((x,y)=>String(x.date).localeCompare(String(y.date))).forEach(o=>L.push([o.date,o.ticket||"",o.type==="S"?"Sortie":"Entrée",o.cat,o.libelle,o.article&&o.article.nom||"",o.article&&o.article.qte||(o.motos||[]).length||"",Math.round(+o.montant||0),o.mode,o.tiers||"",o.annule?"oui":"",o.obs||""].map(q).join(";")));
 const blob=new Blob(["﻿"+L.join("\r\n")],{type:"text/csv"}),name="Ventes-Dago-"+(d1||d2?(d1||"debut")+"_au_"+(d2||"fin"):new Date().toISOString().slice(0,10))+".csv",file=new File([blob],name,{type:"text/csv"});
 if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return}catch(e){if(e&&e.name==="AbortError")return}}
 const u=URL.createObjectURL(blob),l=document.createElement("a");l.href=u;l.download=name;document.body.appendChild(l);l.click();setTimeout(()=>{URL.revokeObjectURL(u);l.remove()},4000);toast("Fichier enregistré : "+name,4000)}

/* 3.39 : consulter un jour passé (d'après la sauvegarde en ligne) */
async function dayView(d){const T="Journée du "+fd(d)+"/"+d.slice(0,4);if(d===E.jour.date)return;openSheet(T,`<div class="note">Chargement…</div>`);
 let B;try{B=await loadBK()}catch(e){openSheet(T,`<div class="note">Indisponible : pas de sauvegarde en ligne lisible.</div>`);return}
 const O=B.ops.map(x=>x.o).filter(o=>o.date===d&&!o.annule&&!o.ajustement&&!String(o.cat||"").startsWith("Transfert"));
 const En=O.filter(o=>o.type==="E"),Sx=O.filter(o=>o.type==="S"),NV=/^Règlement dette|^Avance/;
 const V=En.filter(o=>!NV.test(o.cat||"")),sum=A=>A.reduce((t,o)=>t+(+o.montant||0),0),motos=V.reduce((t,o)=>t+(o.motos||[]).length,0);
 const G={};V.forEach(o=>{const k=o.ticket?"t"+o.ticket:o.id;(G[k]=G[k]||{n:o.ticket,ts:o.ts,L:[],tot:0,tiers:o.tiers||"",modes:new Set(),mm:new Set()}).L.push(o.libelle);if(o.mmRef)G[k].mm.add(o.mode+" n° "+o.mmNum+" · réf. "+o.mmRef);G[k].tot+=+o.montant||0;G[k].modes.add(o.mode||"")});
 const TK=Object.values(G).sort((a,b)=>(b.ts||0)-(a.ts||0)),cl=(B.clotures||[]).filter(c=>c.date===d).sort((a,b)=>b.ts-a.ts)[0];
 const hm=t=>t?new Date(t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):"";
 openSheet(T,`<div class="kg"><div class="kb"><span class="l">Ventes</span><b>${fmtN(sum(V))}</b><small>${motos} moto(s) · ${TK.length} ticket(s)</small></div><div class="kb"><span class="l">Encaissé</span><b>${fmtN(sum(En))}</b><small>dont dettes : ${fmtN(sum(En.filter(o=>NV.test(o.cat||""))))}</small></div><div class="kb"><span class="l">Dépenses</span><b class="red">${sum(Sx)?"−":""}${fmtN(sum(Sx))}</b><small>${Sx.length} opération(s)</small></div><div class="kb"><span class="l">Clôture</span><b>${cl?"Faite":"—"}</b><small>${cl?"écart "+fmtN(cl.ecart||0)+" Ar":"pas de clôture"}</small></div></div>
 <h3 class="h3s">Tickets</h3><div class="card list">${TK.map(t=>`<div class="lr"><span>${t.n?"n° "+t.n+" · ":""}${esc(t.L.join(" + ").slice(0,120))}<small class="mute" style="display:block;font-size:12.5px">${hm(t.ts)}${t.tiers?" · "+esc(t.tiers):""} · ${esc([...t.modes].filter(Boolean).join(" + "))}${t.mm.size?`<br>${esc([...t.mm].join(" ; "))}`:""}</small></span><b>${fmtN(t.tot)}</b></div>`).join("")||`<div class="lr"><span class="mute">Aucune vente</span></div>`}</div>
 <h3 class="h3s">Dépenses</h3><div class="card list">${Sx.map(o=>`<div class="lr"><span>${esc(o.libelle)}<small class="mute" style="display:block;font-size:12.5px">${esc(o.cat||"")}${o.tiers?" · "+esc(o.tiers):""} · ${esc(o.mode||"")}</small></span><b class="red">−${fmtN(o.montant)}</b></div>`).join("")||`<div class="lr"><span class="mute">Aucune dépense</span></div>`}</div>
 <p class="s">D'après la sauvegarde en ligne de ${new Date(B.ts).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}. Les ventes faites après cette heure n'apparaissent pas encore.</p>`)}

/* 3.42 : alertes (vente sous minimum, annulation, grosse dépense, écart de clôture) */
const ALK="dmc_al_seen",ALI={sousmin:"Vente sous le minimum",annul:"Annulation",depense:"Grosse dépense",ecart:"Écart de caisse"};
function checkAlerts(){if(!E||!Array.isArray(E.alertes))return;let seen;try{seen=JSON.parse(localStorage.getItem(ALK)||"null")}catch(e){seen=null}
 const ids=E.alertes.map(a=>a.id);if(!seen){localStorage.setItem(ALK,JSON.stringify(ids));return}
 const nw=E.alertes.filter(a=>!seen.includes(a.id));if(!nw.length)return;
 localStorage.setItem(ALK,JSON.stringify([...new Set([...ids,...seen])].slice(-300)));
 nw.slice(0,5).forEach(a=>{if(window.Notification&&Notification.permission==="granted"&&navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.showNotification("Dago · "+(ALI[a.t]||"Alerte"),{body:a.txt,tag:a.id,icon:"icon-192.png",badge:"icon-192.png"})).catch(()=>toast(a.txt,6000));else toast(a.txt,6000)})}
function alertsHtml(){const A=(E&&E.alertes)||[];if(!A.length)return"";const hm=t=>t?new Date(t).toLocaleString("fr-FR",{weekday:"short",hour:"2-digit",minute:"2-digit"}):"";
 return`<h2>Alertes récentes</h2><section class="card list">${A.slice(0,8).map(a=>`<div class="li"><span class="grow"><b>${esc(ALI[a.t]||"Alerte")}</b><small class="mute">${esc(a.txt.replace(/^[^:]+ : /,""))} · ${hm(a.ts)}</small></span></div>`).join("")}</section>`}

/* 3.43 : export Excel d'une date à une date */
function csvSheet(){const t=E.jour.date,mo=t.slice(0,8)+"01",pm=(()=>{const d=new Date(+t.slice(0,4),+t.slice(5,7)-2,1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")})(),pmEnd=new Date(+pm.slice(0,4),+pm.slice(5),0).getDate();
 openSheet("Exporter les opérations (Excel)",`<div class="card list"><button class="lr tap" data-rg="${mo}|${t}"><span>Ce mois-ci</span><b>${fd(mo)} → ${fd(t)}</b></button><button class="lr tap" data-rg="${pm}-01|${pm}-${pmEnd}"><span>Mois dernier</span><b>${fd(pm+"-01")} → ${fd(pm+"-"+pmEnd)}</b></button><button class="lr tap" data-rg="|"><span>Tout</span><b>depuis le début</b></button></div>
 <div class="rng"><label>Du<input type="date" id="rg1" value="${mo}" max="${t}"></label><label>Au<input type="date" id="rg2" value="${t}" max="${t}"></label></div><button class="b2 yes full" id="rgok">Télécharger cette période</button><p class="s">Fichier CSV, s'ouvre dans Excel. Ventes, dépenses, dettes et transferts de la période, d'après la sauvegarde en ligne.</p>`);
 $$("[data-rg]").forEach(b=>b.onclick=()=>{const[a,z]=b.dataset.rg.split("|");exportCsv(a,z)});
 $("#rgok").onclick=()=>{const a=$("#rg1").value,z=$("#rg2").value;if(a&&z&&a>z){toast("La date de début est après la date de fin");return}exportCsv(a,z)}}

/* 3.44 : PDF d'une date à une date (d'après la sauvegarde en ligne) */
function pdfSheet(){const t=E.jour.date,mo=t.slice(0,8)+"01";
 openSheet("Télécharger le tableau de bord (PDF)",`<div class="card list"><button class="lr tap" id="pdfmm"><span>Mois choisi</span><b>${esc(($("#pdfmo")||{}).selectedOptions?.[0]?.text||"ce mois")}</b></button></div>
 <div class="rng"><label>Du<input type="date" id="pr1" value="${mo}" max="${t}"></label><label>Au<input type="date" id="pr2" value="${t}" max="${t}"></label></div><button class="b2 yes full" id="prok">PDF de cette période</button><p class="s">${E.margeJours?"Marge et résultat calculés d'après les coûts d'achat connus de la caisse.":"La marge s'affichera quand la caisse aura installé sa mise à jour 3.36."}</p>`);
 $("#pdfmm").onclick=()=>{closeSheet();dashPdf()};
 $("#prok").onclick=async()=>{const a=$("#pr1").value,z=$("#pr2").value;if(!a||!z||a>z){toast("Vérifiez les dates");return}toast("Préparation du PDF…",4000);
  let B;try{B=await loadBK(true)}catch(e){toast("Sauvegarde en ligne illisible",4000);return}
  const O=B.ops.map(x=>x.o).filter(o=>!o.annule&&!o.ajustement&&o.date>=a&&o.date<=z&&!String(o.cat||"").startsWith("Transfert")),NV=/^Règlement dette|^Avance/;
  const V=O.filter(o=>o.type==="E"&&!NV.test(o.cat||"")),S=O.filter(o=>o.type==="S"),sum=A=>A.reduce((t,o)=>t+(+o.montant||0),0),by=(A,k)=>Object.entries(A.reduce((x,o)=>{const kk=k(o)||"Autre";x[kk]=(x[kk]||0)+(+o.montant||0);return x},{})).sort((p,q)=>q[1]-p[1]);
  const HC=/^Achat de stock|^Retraits des associ|^Dépenses camion/,days=[];for(let d=new Date(a+"T12:00");d<=new Date(z+"T12:00");d.setDate(d.getDate()+1))days.push(d.toISOString().slice(0,10));
  const sc=(r)=>sum(S.filter(o=>r.test(o.cat||"")));
  const mods={};V.forEach(o=>(o.motos||[]).forEach(x=>{const n=typeof x==="string"?x:(x.nom||x.modele||"Moto");mods[n]=(mods[n]||0)+1}));
  const MJ=E.margeJours||null,mj=MJ?days.reduce((t,d)=>{const x=MJ[d];if(x){t.mg+=x[0];t.cv+=x[1];t.ca+=x[2]}return t},{mg:0,cv:0,ca:0}):null;
  dashPdf({m:a.slice(0,7),label:"du "+fd(a)+"/"+a.slice(0,4)+" au "+fd(z)+"/"+z.slice(0,4),ca:sum(V),marge:mj&&mj.cv?mj.mg:null,couv:mj&&mj.ca?Math.round(mj.cv*100/mj.ca):0,charges:sum(S.filter(o=>!HC.test(o.cat||""))),motos:V.reduce((t,o)=>t+(o.motos||[]).length,0),
   parJour:days.map(d=>[days.length>31?d.slice(5).split("-").reverse().join("/"):d.slice(8),sum(V.filter(o=>o.date===d))]).filter(([,v],i)=>days.length<=62||v),
   parCat:by(V,o=>o.cat),depCat:by(S,o=>o.cat),achatsStock:sc(/^Achat de stock/),retraits:sc(/^Retraits des associ/),camion:sc(/^Dépenses camion/),modeles:Object.entries(mods).sort((p,q)=>q[1]-p[1])})}}

/* 3.47 : historique d'un compte (Espèces, MVola, BNI…) d'après la sauvegarde en ligne */
let ACCT_N=60;
async function acctSheet(k,more){if(!more)ACCT_N=60;const T="Historique · "+k;if(!more)openSheet(T,`<div class="note">Chargement…</div>`);
 let B;try{B=await loadBK()}catch(e){openSheet(T,`<div class="note">Indisponible : sauvegarde en ligne illisible.</div>`);return}
 const O=B.ops.map(x=>x.o).filter(o=>o.mode===k&&!o.annule).sort((a,b)=>(b.date+String(b.ts||0)).localeCompare(a.date+String(a.ts||0)));
 const sol=(E.soldes||{})[k]||0,sum=(A,t)=>A.filter(o=>o.type===t).reduce((s,o)=>s+(+o.montant||0),0),d30=new Date(Date.now()-30*864e5).toISOString().slice(0,10),O30=O.filter(o=>o.date>=d30);
 const G={};O.slice(0,ACCT_N).forEach(o=>(G[o.date]=G[o.date]||[]).push(o));
 const hm=t=>t?new Date(t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):"";
 openSheet(T,`<div class="kg"><div class="kb"><span class="l">Solde actuel</span><b>${fmtN(sol)}</b><small>d'après la caisse</small></div><div class="kb"><span class="l">30 derniers jours</span><b class="grn">+${fmtN(sum(O30,"E"))}</b><small class="red">−${fmtN(sum(O30,"S"))}</small></div></div>
 ${Object.entries(G).map(([d,L])=>`<h3 class="h3s">${fd(d)}/${d.slice(0,4)} <small class="mute">${L.length} opération(s)</small></h3><div class="card list">${L.map(o=>`<div class="lr"><span>${esc(o.libelle||o.cat)}<small class="mute" style="display:block;font-size:12.5px">${hm(o.ts)} · ${esc(o.cat||"")}${o.tiers?" · "+esc(o.tiers):""}${o.mmRef?"<br>n° "+esc(o.mmNum)+" · réf. "+esc(o.mmRef):o.ref?" · réf. "+esc(o.ref):""}</small></span><b class="${o.type==="S"?"red":"grn"}" style="white-space:nowrap">${o.type==="S"?"−":"+"}${fmtN(o.montant)}</b></div>`).join("")}</div>`).join("")||`<div class="note">Aucune opération sur ce compte.</div>`}
 ${O.length>ACCT_N?`<button class="b2 ghost full" id="acmore">Voir plus (${O.length-ACCT_N} restantes)</button>`:""}
 <p class="s">D'après la sauvegarde en ligne de ${new Date(B.ts).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}. Les opérations annulées ne sont pas affichées.</p>`);
 const mb=$("#acmore");if(mb)mb.onclick=()=>{ACCT_N+=100;acctSheet(k,true)}}
