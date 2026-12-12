const CLIENT_ID = "1581257970950471732";
const GUILD_ID = "1565496080773292193";
const BASE = "https://la-taverne-espace.sebastien-rabut974.workers.dev";
const REDIRECT = BASE + "/auth/callback";

const random = () => Array.from(
  crypto.getRandomValues(new Uint8Array(32)),
  b => b.toString(16).padStart(2, "0")
).join("");

const hash = async value => Array.from(
  new Uint8Array(await crypto.subtle.digest(
    "SHA-256", new TextEncoder().encode(value)
  )),
  b => b.toString(16).padStart(2, "0")
).join("");

const escape = value => String(value).replace(
  /[&<>"']/g,
  c => ({"&":"&amp;","<":"&lt;",">":"&gt;",
         '"':"&quot;","'":"&#39;"}[c])
);

function cookie(name, value, age) {
  return `${name}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
}

function redirect(url, cookies = []) {
  const headers = new Headers({
    Location: url, "Cache-Control": "no-store"
  });
  cookies.forEach(c => headers.append("Set-Cookie", c));
  return new Response(null, {status:303, headers});
}

function page(content) {
  return new Response(`<!DOCTYPE html>
  <html lang="fr"><head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mon Espace Taverne</title>
  <style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;padding:24px;
  background:radial-gradient(ellipse at top,#193858,#090d20 65%);
  color:#e3f5ff;font:17px system-ui;text-align:center}
  main{max-width:520px;margin:40px auto}
  img{width:140px;border-radius:22px;border:1px solid #65d9ff}
  h1{font: bold 38px Georgia;color:#b9edff}
  p{line-height:1.6;color:#c0cfe8}
  section{padding:24px;background:#151e37;border:1px solid #9273ce;border-radius:20px}
  a,button{display:block;width:100%;margin:16px 0;padding:16px;
  background:linear-gradient(110deg,#b79af8,#79c5ff);
  color:#081326;text-decoration:none;border:0;border-radius:12px;
  font: bold 16px system-ui;cursor:pointer}
  label{display:block;text-align:left;margin:16px 0;color:#d9eaff} input:not([type=checkbox]),select{display:block;width:100%;margin-top:8px;padding:12px;border:1px solid #7188b5;border-radius:10px;background:#0c142b;color:#e3f5ff;font:16px system-ui} .check{display:flex;align-items:flex-start;gap:10px;line-height:1.5}.check input{width:20px;height:20px;flex-shrink:0;accent-color:#a99df7} article{background:#0d162a;border:1px solid #53688e;border-radius:14px;padding:14px;margin-top:18px} h3{color:#d7baff;margin:6px 0} .actions{display:flex;gap:8px}.actions a{padding:10px;font-size:14px}.visibility{font-size:13px;margin:6px 0}
  .chip{display:inline-block;padding:4px 9px;margin:5px 3px;border:1px solid #7188b5;border-radius:20px;font-size:13px;color:#d9eaff}.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.stats div{padding:10px 4px;background:#0d162a;border:1px solid #53688e;border-radius:10px}.stats strong{font-size:24px;color:#b9edff}
  .character-name{display:flex;align-items:center;justify-content:center;gap:10px;overflow-wrap:anywhere}.character-name .class-icon{width:36px;height:36px;flex-shrink:0;border-radius:7px;border:1px solid currentColor;object-fit:cover}
  .job-badge{display:inline-flex;align-items:center;gap:7px;padding:5px 8px;margin:4px;border:1px solid #53688e;border-radius:9px;color:#e3f5ff;font-size:14px}.job-icon{width:26px;height:26px;border-radius:5px;object-fit:cover;flex-shrink:0;vertical-align:middle}.artisan{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:10px 0;border-top:1px solid #344565;text-align:left}.artisan span{display:flex;align-items:center;gap:8px;font-weight:bold;overflow-wrap:anywhere;max-width:100%}.artisan small{color:#c0cfe8}.job-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.job-heading .job-badge{font-size:16px;margin:0;border:0;padding:0}
  .artisan span{flex-wrap:wrap}.artisan .main-label{font-size:13px;font-weight:normal;font-style:normal;color:#c0cfe8}
  textarea{display:block;width:100%;margin-top:8px;padding:12px;border:1px solid #7188b5;border-radius:10px;background:#0c142b;color:#e3f5ff;font:16px system-ui;resize:vertical}.prof-info{font-size:14px;color:#c0cfe8;line-height:1.55;padding:5px 0 12px;overflow-wrap:anywhere}.recipes{white-space:pre-wrap}.max-prof{color:#ffdc88;font-weight:bold}
  </style></head><body><main>
  <img src="https://la-taverne-wow.fr/logo-taverne-192.png" alt="La Taverne">
  <h1>Mon Espace Taverne</h1>
  <section>${content}</section>
  <a href="https://la-taverne-wow.fr/">Retour à l'accueil</a>
  </main></body></html>`, {
    headers:{
      "Content-Type":"text/html; charset=utf-8",
      "Cache-Control":"no-store",
      "X-Content-Type-Options":"nosniff",
      "Referrer-Policy":"same-origin",
      "Content-Security-Policy":"default-src 'none'; img-src https://la-taverne-wow.fr https://wow.zamimg.com; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"
    }
  });
}

const classes = {
  "Guerrier":["Armes","Fureur","Protection"],
  "Paladin":["Sacré","Protection","Vindicte"],
  "Chasseur":["Maîtrise des bêtes","Précision","Survie"],
  "Voleur":["Assassinat","Combat","Finesse"],
  "Prêtre":["Discipline","Sacré","Ombre"],
  "Chevalier de la mort":["Sang","Givre","Impie"],
  "Chaman":["Élémentaire","Amélioration","Restauration"],
  "Mage":["Arcanes","Feu","Givre"],
  "Démoniste":["Affliction","Démonologie","Destruction"],
  "Druide":["Équilibre","Combat farouche","Restauration"]
};
const races = ["Humain","Nain","Elfe de la nuit","Gnome","Draeneï","Orc","Mort-vivant","Tauren","Troll","Elfe de sang"];
const e = escape;
const option = (v, selected) => '<option value="'+e(v)+'"'+(v===selected?' selected':'')+'>'+e(v)+'</option>';

const classStyle = {
"Guerrier":["#C79C6E","warrior"],"Paladin":["#F58CBA","paladin"],"Chasseur":["#ABD473","hunter"],"Voleur":["#FFF569","rogue"],"Prêtre":["#FFFFFF","priest"],"Chevalier de la mort":["#C41F3B","deathknight"],"Chaman":["#0070DE","shaman"],"Mage":["#69CCF0","mage"],"Démoniste":["#9482C9","warlock"],"Druide":["#FF7D0A","druid"]};
const roles=["Tank","Heal","DPS"];
const jobs=["Aucun","Alchimie","Couture","Enchantement","Forge","Herboristerie","Ingénierie","Joaillerie","Calligraphie","Dépeçage","Minage","Travail du cuir"];
const jobIcons={"Alchimie":"trade_alchemy","Couture":"trade_tailoring","Enchantement":"trade_engraving","Forge":"trade_blacksmithing","Herboristerie":"spell_nature_naturetouchgrow","Ingénierie":"trade_engineering","Joaillerie":"inv_misc_gem_01","Calligraphie":"inv_inscription_tradeskill01","Dépeçage":"inv_misc_pelt_wolf_01","Minage":"trade_mining","Travail du cuir":"trade_leatherworking"};
const jobBadge=j=>'<span class="job-badge">'+(jobIcons[j]?'<img class="job-icon" src="https://wow.zamimg.com/images/wow/icons/medium/'+jobIcons[j]+'.jpg" alt="">':'')+e(j)+'</span>';
const artisan=c=>{const [color,icon]=classStyle[c.class]||["#d7baff",""];return '<div class="artisan"><span style="color:'+color+'">'+(icon?'<img class="job-icon" src="https://wow.zamimg.com/images/wow/icons/medium/classicon_'+icon+'.jpg" alt="">':'')+e(c.name)+(c.is_main?'': ' <em class="main-label">('+e(c.main_name||"Main non renseigné ou privé")+')</em>')+'</span><small>'+e(c.class)+' · Niv. '+e(c.level)+'</small></div>'};
const profFields=["skill1","special1","recipes1","skill2","special2","recipes2"];
const profColumns=profFields.map(k=>"p."+k).join(",");
const profForm=(c,n)=>'<label>Niveau du métier '+n+' (1–450)<input type="number" name="skill'+n+'" min="1" max="450" value="'+e(c["skill"+n]??"")+'"></label><label>Spécialisation (facultative)<input name="special'+n+'" maxlength="100" value="'+e(c["special"+n]||"")+'"></label><label>Recettes et patrons rares (facultatif)<textarea name="recipes'+n+'" maxlength="1000" rows="3">'+e(c["recipes"+n]||"")+'</textarea></label>';
const profInfo=(c,j)=>{const n=c.job1===j?1:2;return {skill:c["skill"+n],special:c["special"+n],recipes:c["recipes"+n]}};
const profDisplay=(c,j)=>{const p=profInfo(c,j);return '<div class="prof-info">'+(p.skill==null?'Niveau non renseigné':e(p.skill)+' / 450')+(p.skill===450?' <span class="max-prof">★ Maître artisan</span>':'')+(p.special?'<div>'+e(p.special)+'</div>':'')+(p.recipes?'<div class="recipes">Recettes rares : '+e(p.recipes)+'</div>':'')+'</div>'};
const fields="c.*,d.role,d.gs,d.job1,d.job2,"+profColumns;
const joined="characters c LEFT JOIN character_details d ON c.id=d.character_id LEFT JOIN profession_details p ON c.id=p.character_id";
const roleOf=c=>roles.includes(c.role)?c.role:"Non renseigné";
const detailsForm=c=>'<label>Rôle<select name="role">'+["Non renseigné",...roles].map(v=>option(v,roleOf(c))).join("")+'</select></label><label>GearScore (facultatif, déclaré manuellement)<input type="number" name="gs" min="0" max="20000" value="'+e(c.gs??"")+'"></label><label>Métier principal<select name="job1">'+jobs.map(v=>option(v,c.job1||"Aucun")).join("")+'</select></label><p>Informations déclarées manuellement : actualise-les si tu changes de métier.</p>'+profForm(c,1)+'<label>Second métier<select name="job2">'+jobs.map(v=>option(v,c.job2||"Aucun")).join("")+'</select></label>'+profForm(c,2);

async function members(request, env, session, url) {
  const db = env.DB;
  const owner = session.user_id;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, name TEXT NOT NULL,
      race TEXT NOT NULL, class TEXT NOT NULL, spec TEXT NOT NULL,
      level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 80),
      is_main INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 0,
      UNIQUE(owner_id,name COLLATE NOCASE)
    )`),
    db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS one_main ON characters(owner_id) WHERE is_main=1"),
    db.prepare("CREATE TABLE IF NOT EXISTS character_details (character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE, role TEXT NOT NULL, gs INTEGER, job1 TEXT NOT NULL, job2 TEXT NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS raid_intentions (event_id TEXT NOT NULL, owner_id TEXT NOT NULL, character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE, PRIMARY KEY(event_id,owner_id))"),
    db.prepare("CREATE TABLE IF NOT EXISTS profession_details (character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,skill1 INTEGER,special1 TEXT,recipes1 TEXT,skill2 INTEGER,special2 TEXT,recipes2 TEXT)")
  ]);
  const path = url.pathname;
  const lookup = id => db.prepare("SELECT "+fields+" FROM "+joined+" WHERE c.id=? AND c.owner_id=?").bind(id, owner).first();
  const back = '<a href="/">Retour à mon espace</a>';
  const error = msg => page('<h2>Attention</h2><p>'+e(msg)+'</p>'+back);
  if(path==="/raids" || path==="/raids/signup" || path==="/raids/cancel"){
    if(request.method==="POST" && request.headers.get("Origin")!==BASE) return new Response("Accès refusé",{status:403});
    let events;
    try {
      const response=await fetch("https://la-taverne-wow.fr/raid-events.json",{headers:{Accept:"application/json"},cf:{cacheTtl:60}});
      if(!response.ok) throw Error("planning");
      const data=await response.json();
      if(!Array.isArray(data.events)) throw Error("format");
      events=data.events.filter(x=>x && typeof x.id==="string" && /^\d{17,20}$/.test(x.id) && typeof x.title==="string" && Date.parse(x.start)>Date.now()).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
    } catch {return error("Planning Discord temporairement indisponible. Réessaie plus tard.");}
    if(request.method==="POST"){
      const f=await request.formData(), event=events.find(x=>x.id===f.get("event"));
      if(!event) return error("Ce raid n’est plus disponible.");
      if(path==="/raids/cancel"){
        await db.prepare("DELETE FROM raid_intentions WHERE event_id=? AND owner_id=?").bind(event.id,owner).run();
      }else if(path==="/raids/signup"){
        const c=await lookup(String(f.get("character")||""));
        if(!c || !c.visible || !roles.includes(roleOf(c))) return error("Choisis un personnage partagé avec un rôle renseigné.");
        await db.prepare("INSERT INTO raid_intentions(event_id,owner_id,character_id) VALUES(?,?,?) ON CONFLICT(event_id,owner_id) DO UPDATE SET character_id=excluded.character_id").bind(event.id,owner,c.id).run();
      }else return new Response("Introuvable",{status:404});
      return redirect(BASE+"/raids");
    }
    if(request.method!=="GET" || path!=="/raids") return new Response("Introuvable",{status:404});
    const mine=(await db.prepare("SELECT "+fields+" FROM "+joined+" WHERE c.owner_id=? AND c.visible=1 ORDER BY c.is_main DESC,c.name").bind(owner).all()).results.filter(c=>roles.includes(roleOf(c)));
    const blocks=[];
    for(const ev of events){
      const people=(await db.prepare("SELECT c.id,c.name,c.class,c.is_main,c.level,d.role,d.gs,i.owner_id FROM raid_intentions i JOIN characters c ON c.id=i.character_id AND c.owner_id=i.owner_id LEFT JOIN character_details d ON c.id=d.character_id WHERE i.event_id=? AND c.visible=1 ORDER BY c.name COLLATE NOCASE").bind(ev.id).all()).results;
      const my=people.find(c=>c.owner_id===owner);
      const dt=new Intl.DateTimeFormat("fr-FR",{dateStyle:"full",timeStyle:"short",timeZone:"Europe/Paris"}).format(new Date(ev.start));
      const format=c=>{const [color,icon]=classStyle[c.class]||["#d7baff",""];return '<div class="artisan"><span style="color:'+color+'">'+(icon?'<img class="job-icon" src="https://wow.zamimg.com/images/wow/icons/medium/classicon_'+icon+'.jpg" alt="">':'')+e(c.name)+'</span><small>'+e(c.class)+' · '+(c.is_main?'Main':'Reroll')+' · GS '+e(c.gs??"non renseigné")+'</small></div>'};
      blocks.push('<article><h3>'+e(ev.title)+'</h3><p>'+e(dt)+' (heure de Paris)</p><p>Discord : '+(Number.isSafeInteger(ev.signUpCount)?ev.signUpCount:'non renseigné')+' inscrit(s) · Places disponibles : non communiquées</p><p>'+people.length+' intention(s) sur La Taverne</p>'+[...roles,"Non renseigné"].map(r=>{const group=people.filter(c=>roleOf(c)===r);return '<h3>'+e(r)+' ('+group.length+')</h3>'+group.map(format).join("")}).join("")+(mine.length?'<form method="post" action="/raids/signup"><input type="hidden" name="event" value="'+e(ev.id)+'"><label>Mon personnage<select name="character" required>'+mine.map(c=>'<option value="'+e(c.id)+'"'+(my?.id===c.id?' selected':'')+'>'+e(c.name+' · '+roleOf(c)+(c.is_main?' · Main':' · Reroll'))+'</option>').join("")+'</select></label><button>'+(my?'Modifier mon intention':'Enregistrer mon intention')+'</button></form>':'<p>Partage un personnage et renseigne son rôle pour participer.</p>')+(my?'<form method="post" action="/raids/cancel"><input type="hidden" name="event" value="'+e(ev.id)+'"><button>Retirer mon intention</button></form>':'')+'<a href="https://discord.com/channels/1565496080773292193/1565502615972880464/'+e(ev.id)+'">Confirmer mon inscription sur Discord</a></article>');
    }
    return page('<h2>⚔️ Planning des raids</h2><p>Raids importés de Raid-Helper. Les intentions ci-dessous sont propres à La Taverne et ne sont pas envoyées à Discord. Confirme toujours ton inscription sur Discord.</p>'+ (blocks.join("")||'<p>Aucun raid à venir.</p>')+back);
  }
  if (request.method === "POST") {
    if(request.headers.get("Origin") !== BASE) return new Response("Accès refusé",{status:403});
    const f = await request.formData();
    const id = String(f.get("id") || "");
    if(path === "/characters/delete"){
      if(f.get("confirm") !== "yes") return error("Confirme la suppression.");
      await db.prepare("DELETE FROM characters WHERE id=? AND owner_id=?").bind(id,owner).run();
      return redirect(BASE+"/");
    }
    if(path !== "/characters/save") return new Response("Introuvable",{status:404});
    const name=String(f.get("name")||"").trim();
    const race=String(f.get("race")||"");
    const [cl,spec]=String(f.get("specialty")||"").split("|");
    const level=Number(f.get("level"));
    const main=f.get("main")==="yes"?1:0;
    const visible=f.get("visible")==="yes"?1:0;
    const role=String(f.get("role")||"Non renseigné"), rawGS=String(f.get("gs")||"").trim(), gs=rawGS===""?null:Number(rawGS), job1=String(f.get("job1")||"Aucun"), job2=String(f.get("job2")||"Aucun");
    if(!["Non renseigné",...roles].includes(role)|| (gs!==null&&(!Number.isInteger(gs)||gs<0||gs>20000))||!jobs.includes(job1)||!jobs.includes(job2)||(job1!=="Aucun"&&job1===job2)) return error("Vérifie le rôle, le GearScore et les métiers (deux métiers différents).");
    if(!/^[\p{L}][\p{L}' -]{1,23}$/u.test(name)||!races.includes(race)||!Object.hasOwn(classes,cl)||!classes[cl].includes(spec)||!Number.isInteger(level)||level<1||level>80) return error("Vérifie les informations du personnage.");
    if(id && !await lookup(id)) return error("Personnage introuvable.");
    if(!id && (await db.prepare("SELECT COUNT(*) AS n FROM characters WHERE owner_id=?").bind(owner).first()).n>=30) return error("Limite de 30 personnages atteinte.");
    const duplicate=await db.prepare("SELECT id FROM characters WHERE owner_id=? AND name=? COLLATE NOCASE AND id<>?").bind(owner,name,id).first();
    if(duplicate) return error("Ce personnage existe déjà.");
    const pv=[];
    for(const n of [1,2]){
      const raw=String(f.get("skill"+n)||"").trim(), skill=raw===""?null:Number(raw), special=String(f.get("special"+n)||"").trim(), recipes=String(f.get("recipes"+n)||"").trim();
      if((skill!==null&&(!Number.isInteger(skill)||skill<1||skill>450))||special.length>100||recipes.length>1000) return error("Vérifie les niveaux et les informations des métiers.");
      pv.push((n===1?job1:job2)==="Aucun"?null:skill,(n===1?job1:job2)==="Aucun"?"":special,(n===1?job1:job2)==="Aucun"?"":recipes);
    }
    const characterId=id||crypto.randomUUID();
    const statements=[];
    if(main) statements.push(db.prepare("UPDATE characters SET is_main=0 WHERE owner_id=?").bind(owner));
    statements.push(id
      ? db.prepare("UPDATE characters SET name=?,race=?,class=?,spec=?,level=?,is_main=?,visible=? WHERE id=? AND owner_id=?").bind(name,race,cl,spec,level,main,visible,id,owner)
      : db.prepare("INSERT INTO characters(id,owner_id,name,race,class,spec,level,is_main,visible) VALUES(?,?,?,?,?,?,?,?,?)").bind(characterId,owner,name,race,cl,spec,level,main,visible));
    statements.push(db.prepare("INSERT INTO character_details(character_id,role,gs,job1,job2) VALUES(?,?,?,?,?) ON CONFLICT(character_id) DO UPDATE SET role=excluded.role,gs=excluded.gs,job1=excluded.job1,job2=excluded.job2").bind(characterId,role,gs,job1,job2));
    statements.push(db.prepare("INSERT INTO profession_details(character_id,skill1,special1,recipes1,skill2,special2,recipes2) VALUES(?,?,?,?,?,?,?) ON CONFLICT(character_id) DO UPDATE SET skill1=excluded.skill1,special1=excluded.special1,recipes1=excluded.recipes1,skill2=excluded.skill2,special2=excluded.special2,recipes2=excluded.recipes2").bind(characterId,...pv));
    await db.batch(statements);
    return redirect(BASE+"/");
  }
  if(request.method!=="GET") return new Response("Méthode refusée",{status:405});
  const card = c => {
    const [color,icon]=classStyle[c.class]||["#d7baff",""];
    const professions=[c.job1,c.job2].filter(v=>v&&v!=="Aucun");
    return '<article style="border-left:4px solid '+color+'"><h3 class="character-name" style="color:'+color+'">'+(icon?'<img class="class-icon" src="https://wow.zamimg.com/images/wow/icons/medium/classicon_'+icon+'.jpg" alt="">':'')+e(c.name)+'</h3><span class="chip">'+(c.is_main?'Principal':'Reroll')+'</span><span class="chip">'+e(roleOf(c))+'</span><p>'+e(c.race)+' · '+e(c.class)+'<br>'+e(c.spec)+' · Niveau '+e(c.level)+'</p><div>💎 GearScore : '+(c.gs==null?'Non renseigné':e(c.gs))+'<br>🔨 Métiers : '+(professions.length?professions.map(j=>'<div>'+jobBadge(j)+profDisplay(c,j)+'</div>').join(' '):'Non renseignés')+'</div></article>';
  };
  if(path==="/metiers"){
    const rows=(await db.prepare("SELECT c.name,c.class,c.level,c.is_main,d.job1,d.job2,"+profColumns+",(SELECT m.name FROM characters m WHERE m.owner_id=c.owner_id AND m.is_main=1 AND m.visible=1) AS main_name FROM "+joined+" WHERE c.visible=1 ORDER BY c.name COLLATE NOCASE").all()).results;
    const selected=url.searchParams.get("job")||"Tous";
    const list=jobs.filter(j=>j!=="Aucun");
    const experience=url.searchParams.get("experience")||"Tous";
    const groups=list.map(j=>({job:j,people:rows.filter(c=>c.job1===j||c.job2===j).filter(c=>experience==="450"?profInfo(c,j).skill===450:experience==="400"?profInfo(c,j).skill>=400:true).sort((a,b)=>(profInfo(b,j).skill??0)-(profInfo(a,j).skill??0))}));
    const visibleGroups=groups.filter(g=>selected==="Tous"||selected===g.job);
    const count=list.filter(j=>rows.some(c=>c.job1===j||c.job2===j)).length;
    return page('<h2>🔨 Métiers de la guilde</h2><p>Retrouve les artisans et récolteurs qui partagent leurs personnages.</p><p>'+count+' / '+list.length+' métiers représentés · '+rows.filter(c=>list.includes(c.job1)||list.includes(c.job2)).length+' personnages avec métier</p><form method="get" action="/metiers"><label>Rechercher un métier<select name="job">'+["Tous",...list].map(j=>option(j,selected)).join("")+'</select></label><label>Expérience<select name="experience">'+[['Tous','Tous les niveaux'],['400','400 et plus'],['450','450 / 450']].map(([v,t])=>'<option value="'+v+'"'+(v===experience?' selected':'')+'>'+t+'</option>').join("")+'</select></label><button>Afficher</button></form>'+visibleGroups.map(g=>'<article><div class="job-heading"><h3>'+jobBadge(g.job)+'</h3><span class="chip">'+g.people.length+'</span></div>'+(g.people.map(c=>artisan(c)+profDisplay(c,g.job)).join("")||'<p>Aucun personnage inscrit.</p>')+'</article>').join("")+'<a href="/roster">🛡️ Roster de la guilde</a>'+back);
  }
  if(path==="/roster"){
    const rows=(await db.prepare("SELECT c.name,c.race,c.class,c.spec,c.level,c.is_main,d.role,d.gs,d.job1,d.job2,"+profColumns+" FROM "+joined+" WHERE c.visible=1 ORDER BY c.is_main DESC,c.name").all()).results;
    const filter=url.searchParams.get("role")||"Tous";
    const shown=filter==="Tous"?rows:rows.filter(c=>roleOf(c)===filter);
    const stats='<div class="stats">'+roles.map(r=>'<div><strong>'+rows.filter(c=>roleOf(c)===r).length+'</strong><br>'+r+'</div>').join("")+'</div><p>'+rows.length+' personnages partagés · '+rows.filter(c=>c.is_main).length+' principaux · '+rows.filter(c=>roleOf(c)==="Non renseigné").length+' sans rôle</p><form method="get" action="/roster"><label>Filtrer par rôle<select name="role">'+["Tous",...roles,"Non renseigné"].map(v=>option(v,filter)).join("")+'</select></label><button>Filtrer</button></form>';
    return page('<h2>🛡️ Roster de la guilde</h2><p>Personnages partagés volontairement par les membres.</p>'+ stats+(shown.map(card).join("")||'<p>Aucun personnage correspondant.</p>')+'<a href="/metiers">🔨 Métiers de la guilde</a>'+back);
  }
  if(path==="/characters/edit"||path==="/characters/new"){
    const c=path.endsWith("edit")?await lookup(url.searchParams.get("id")||""):{name:"",race:races[0],class:"",spec:"",level:80};
    if(!c) return error("Personnage introuvable.");
    return page('<h2>⚔️ '+(c.id?'Modifier':'Ajouter')+' un personnage</h2><form method="post" action="/characters/save"><input type="hidden" name="id" value="'+e(c.id||"")+'"><label>Nom<input name="name" required maxlength="24" value="'+e(c.name)+'"></label><label>Race<select name="race">'+races.map(r=>option(r,c.race)).join("")+'</select></label><label>Classe et spécialisation<select name="specialty" required><option value="">Choisir</option>'+Object.entries(classes).map(([cl,specs])=>'<optgroup label="'+e(cl)+'">'+specs.map(sp=>'<option value="'+e(cl+"|"+sp)+'"'+(cl===c.class&&sp===c.spec?' selected':'')+'>'+e(cl+" – "+sp)+'</option>').join("")+'</optgroup>').join("")+'</select></label><label>Niveau<input type="number" name="level" min="1" max="80" required value="'+e(c.level)+'"></label>'+detailsForm(c)+'<label class="check"><input type="checkbox" name="main" value="yes" '+(c.is_main?'checked':'')+'> Personnage principal (remplace le précédent)</label><label class="check"><input type="checkbox" name="visible" value="yes" '+(c.visible?'checked':'')+'> Partager ce personnage dans le roster privé de la guilde</label><button>Enregistrer</button></form>'+back);
  }
  if(path==="/characters/delete"){
    const c=await lookup(url.searchParams.get("id")||"");
    if(!c)return error("Personnage introuvable.");
    return page('<h2>Supprimer '+e(c.name)+' ?</h2><p>Cette action est définitive.</p><form method="post" action="/characters/delete"><input type="hidden" name="id" value="'+e(c.id)+'"><label class="check"><input type="checkbox" name="confirm" value="yes" required> Je confirme</label><button>Supprimer</button></form>'+back);
  }
  const rows=(await db.prepare("SELECT "+fields+" FROM "+joined+" WHERE c.owner_id=? ORDER BY c.is_main DESC,c.name").bind(owner).all()).results;
  return page('<h2>Bienvenue, '+e(session.username)+' !</h2><p>⚔️ Ton accès membre est validé.</p><h2>Mes personnages</h2>'+ (rows.map(c=>card(c)+'<p class="visibility">'+(c.visible?'Visible dans le roster':'Privé')+'</p><div class="actions"><a href="/characters/edit?id='+e(c.id)+'">Modifier</a><a href="/characters/delete?id='+e(c.id)+'">Supprimer</a></div>').join("")||'<p>Ajoute ton premier personnage !</p>')+'<a href="/characters/new">＋ Ajouter un personnage</a><a href="/roster">🛡️ Roster de la guilde</a><a href="/metiers">🔨 Métiers de la guilde</a><a href="/raids">⚔️ Planning des raids</a><form method="post" action="/auth/logout"><button>Se déconnecter</button></form>');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cookies = Object.fromEntries(
      (request.headers.get("Cookie") || "")
      .split(";").map(s => s.trim().split("="))
    );

    try {
      if (!env.DB || !env.DISCORD_CLIENT_SECRET)
        return page("<p>Configuration indisponible.</p>");

      await env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS sessions (
          token TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          username TEXT NOT NULL,
          expires INTEGER NOT NULL
        )`
      ).run();

      if (url.pathname === "/auth/login") {
        const state = random();
        const auth = new URL("https://discord.com/oauth2/authorize");
        auth.search = new URLSearchParams({
          client_id: CLIENT_ID,
          response_type: "code",
          redirect_uri: REDIRECT,
          scope: "identify guilds.members.read",
          state
        });
        return redirect(auth.toString(), [
          cookie("taverne_state", state, 600)
        ]);
      }

      if (url.pathname === "/auth/callback") {
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");

        if (!code || !state || state !== cookies.taverne_state)
          return redirect(BASE + "/?error=login", [
            cookie("taverne_state", "", 0)
          ]);

        const tokenResponse = await fetch(
          "https://discord.com/api/v10/oauth2/token", {
            method:"POST",
            headers:{
              "Content-Type":"application/x-www-form-urlencoded"
            },
            body:new URLSearchParams({
              client_id:CLIENT_ID,
              client_secret:env.DISCORD_CLIENT_SECRET,
              grant_type:"authorization_code",
              code,
              redirect_uri:REDIRECT
            })
          }
        );

        if (!tokenResponse.ok)
          return redirect(BASE + "/?error=login");

        const token = await tokenResponse.json();
        const options = {
          headers:{Authorization:"Bearer " + token.access_token}
        };

        const member = await fetch(
          `https://discord.com/api/v10/users/@me/guilds/${GUILD_ID}/member`,
          options
        );

        if (!member.ok)
          return redirect(BASE + "/?error=member", [
            cookie("taverne_state", "", 0)
          ]);

        const membership = await member.json();

        if (membership.pending)
          return redirect(BASE + "/?error=member");

        const userResponse = await fetch(
          "https://discord.com/api/v10/users/@me",
          options
        );

        if (!userResponse.ok)
          return redirect(BASE + "/?error=login");

        const user = await userResponse.json();
        const session = random();

        await env.DB.prepare(
          "DELETE FROM sessions WHERE expires <= ?"
        ).bind(Date.now()).run();

        await env.DB.prepare(
          "INSERT INTO sessions VALUES (?, ?, ?, ?)"
        ).bind(
          await hash(session),
          user.id,
          membership.nick || user.global_name || user.username,
          Date.now() + 8 * 3600000
        ).run();

        return redirect(BASE + "/", [
          cookie("taverne_state", "", 0),
          cookie("taverne_session", session, 28800)
        ]);
      }

      if (url.pathname === "/auth/logout" &&
          request.method === "POST") {
        if (request.headers.get("Origin") !== BASE)
          return new Response("Accès refusé", {status:403});

        if (cookies.taverne_session)
          await env.DB.prepare(
            "DELETE FROM sessions WHERE token = ?"
          ).bind(await hash(cookies.taverne_session)).run();

        return redirect(BASE + "/", [
          cookie("taverne_session", "", 0)
        ]);
      }

      const session = cookies.taverne_session
        ? await env.DB.prepare(
            "SELECT user_id, username FROM sessions WHERE token = ? AND expires > ?"
          ).bind(
            await hash(cookies.taverne_session), Date.now()
          ).first()
        : null;

      if (session) return await members(request, env, session, url);

      const error = url.searchParams.get("error");
      const message = error === "member"
        ? "<p>Accès réservé aux membres du Discord de la guilde.</p>"
        : error ? "<p>Connexion échouée. Réessaie.</p>" : "";

      return page(`
        <h2>Ton aventure commence ici</h2>
        <p>Connecte-toi avec ton compte Discord pour accéder à ton espace membre.</p>
        ${message}
        <a href="/auth/login">Se connecter avec Discord</a>
      `);

    } catch {
      return page("<p>Service temporairement indisponible. Réessaie dans quelques instants.</p>");
    }
  }
};
