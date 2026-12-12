export default {
  async fetch(request, env) {
    return Response.json({
      service: "Mon Espace Taverne",
      ready: Boolean(env.DB && env.DISCORD_CLIENT_SECRET)
    });
  }
};
