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
      "Referrer-Policy":"no-referrer",
      "Content-Security-Policy":"default-src 'none'; img-src https://la-taverne-wow.fr; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"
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
    db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS one_main ON characters(owner_id) WHERE is_main=1")
  ]);
  const path = url.pathname;
  const lookup = id => db.prepare("SELECT * FROM characters WHERE id=? AND owner_id=?").bind(id, owner).first();
  const back = '<a href="/">Retour à mon espace</a>';
  const error = msg => page('<h2>Attention</h2><p>'+e(msg)+'</p>'+back);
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
    if(!/^[\\p{L}][\\p{L}' -]{1,23}$/u.test(name)||!races.includes(race)||!Object.hasOwn(classes,cl)||!classes[cl].includes(spec)||!Number.isInteger(level)||level<1||level>80) return error("Vérifie les informations du personnage.");
    if(id && !await lookup(id)) return error("Personnage introuvable.");
    if(!id && (await db.prepare("SELECT COUNT(*) AS n FROM characters WHERE owner_id=?").bind(owner).first()).n>=30) return error("Limite de 30 personnages atteinte.");
    const duplicate=await db.prepare("SELECT id FROM characters WHERE owner_id=? AND name=? COLLATE NOCASE AND id<>?").bind(owner,name,id).first();
    if(duplicate) return error("Ce personnage existe déjà.");
    const statements=[];
    if(main) statements.push(db.prepare("UPDATE characters SET is_main=0 WHERE owner_id=?").bind(owner));
    statements.push(id
      ? db.prepare("UPDATE characters SET name=?,race=?,class=?,spec=?,level=?,is_main=?,visible=? WHERE id=? AND owner_id=?").bind(name,race,cl,spec,level,main,visible,id,owner)
      : db.prepare("INSERT INTO characters(id,owner_id,name,race,class,spec,level,is_main,visible) VALUES(?,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),owner,name,race,cl,spec,level,main,visible));
    await db.batch(statements);
    return redirect(BASE+"/");
  }
  if(request.method!=="GET") return new Response("Méthode refusée",{status:405});
  const card = c => '<article><h3>'+e(c.name)+' '+(c.is_main?' · Principal':' · Reroll')+'</h3><p>'+e(c.race)+' · '+e(c.class)+'<br>'+e(c.spec)+' · Niveau '+e(c.level)+'</p></article>';
  if(path==="/roster"){
    const rows=(await db.prepare("SELECT name,race,class,spec,level,is_main FROM characters WHERE visible=1 ORDER BY is_main DESC,name LIMIT 500").all()).results;
    return page('<h2>🛡️ Roster de la guilde</h2><p>Personnages partagés volontairement par les membres.</p>'+ (rows.map(card).join("")||'<p>Aucun personnage partagé.</p>')+back);
  }
  if(path==="/characters/edit"||path==="/characters/new"){
    const c=path.endsWith("edit")?await lookup(url.searchParams.get("id")||""):{name:"",race:races[0],class:"",spec:"",level:80};
    if(!c) return error("Personnage introuvable.");
    return page('<h2>⚔️ '+(c.id?'Modifier':'Ajouter')+' un personnage</h2><form method="post" action="/characters/save"><input type="hidden" name="id" value="'+e(c.id||"")+'"><label>Nom<input name="name" required maxlength="24" value="'+e(c.name)+'"></label><label>Race<select name="race">'+races.map(r=>option(r,c.race)).join("")+'</select></label><label>Classe et spécialisation<select name="specialty" required><option value="">Choisir</option>'+Object.entries(classes).map(([cl,specs])=>'<optgroup label="'+e(cl)+'">'+specs.map(sp=>'<option value="'+e(cl+"|"+sp)+'"'+(cl===c.class&&sp===c.spec?' selected':'')+'>'+e(cl+" – "+sp)+'</option>').join("")+'</optgroup>').join("")+'</select></label><label>Niveau<input type="number" name="level" min="1" max="80" required value="'+e(c.level)+'"></label><label class="check"><input type="checkbox" name="main" value="yes" '+(c.is_main?'checked':'')+'> Personnage principal (remplace le précédent)</label><label class="check"><input type="checkbox" name="visible" value="yes" '+(c.visible?'checked':'')+'> Partager ce personnage dans le roster privé de la guilde</label><button>Enregistrer</button></form>'+back);
  }
  if(path==="/characters/delete"){
    const c=await lookup(url.searchParams.get("id")||"");
    if(!c)return error("Personnage introuvable.");
    return page('<h2>Supprimer '+e(c.name)+' ?</h2><p>Cette action est définitive.</p><form method="post" action="/characters/delete"><input type="hidden" name="id" value="'+e(c.id)+'"><label class="check"><input type="checkbox" name="confirm" value="yes" required> Je confirme</label><button>Supprimer</button></form>'+back);
  }
  const rows=(await db.prepare("SELECT * FROM characters WHERE owner_id=? ORDER BY is_main DESC,name").bind(owner).all()).results;
  return page('<h2>Bienvenue, '+e(session.username)+' !</h2><p>⚔️ Ton accès membre est validé.</p><h2>Mes personnages</h2>'+ (rows.map(c=>card(c)+'<p class="visibility">'+(c.visible?'Visible dans le roster':'Privé')+'</p><div class="actions"><a href="/characters/edit?id='+e(c.id)+'">Modifier</a><a href="/characters/delete?id='+e(c.id)+'">Supprimer</a></div>').join("")||'<p>Ajoute ton premier personnage !</p>')+'<a href="/characters/new">＋ Ajouter un personnage</a><a href="/roster">🛡️ Roster de la guilde</a><form method="post" action="/auth/logout"><button>Se déconnecter</button></form>');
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
