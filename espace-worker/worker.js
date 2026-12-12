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
            "SELECT username FROM sessions WHERE token = ? AND expires > ?"
          ).bind(
            await hash(cookies.taverne_session), Date.now()
          ).first()
        : null;

      if (session) {
        return page(`
          <h2>Bienvenue, ${escape(session.username)} !</h2>
          <p>⚔️ Ton accès membre est validé.</p>
          <p>🍻 Bienvenue dans ton espace personnel.</p>
          <form method="post" action="/auth/logout">
          <button>Se déconnecter</button></form>
        `);
      }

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
