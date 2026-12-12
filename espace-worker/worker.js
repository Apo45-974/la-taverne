export default {
  async fetch(request, env) {
    return Response.json({
      service: "Mon Espace Taverne",
      version: "1.0",
      database: Boolean(env.DB),
      discord: Boolean(env.DISCORD_CLIENT_SECRET)
    });
  }
};
