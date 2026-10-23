# Set up Gemini crew chat without coding

Keep the replacement API key private. Do not send it through chat, commit it to GitHub or enter it in the game's browser files. This setup runs the whole game and its AI connection on the same server, so no browser extension or IDE is needed.

The repository update must be pushed before deploying it. The older published version does not support Gemini. Do not use GitHub repository secrets as a substitute: GitHub Pages cannot run this server endpoint.

1. Create an account at [Render](https://dashboard.render.com/register), using **Sign in with GitHub**.
2. Once the update is published, open [Deploy to Render](https://render.com/deploy?repo=https://github.com/joeythejedi/Star-Wars-Project).
3. Review the service plan: it must say **Free**. Do not upgrade to a paid plan or enable paid add-ons.
4. When prompted for **GEMINI_API_KEY**, paste the replacement key into that private environment setting. The blueprint contains the setting's name, never its value.
5. For **CREW_ACCESS_CODE**, choose a separate, hard-to-guess password. Enter this password in the game’s crew panel when you want AI replies. It is not your API key; the API key stays on the server.
6. Keep **GEMINI_MODEL** set to a model that your Google AI Studio project currently lists as eligible for the free tier. The default is `gemini-2.5-flash-lite`; model availability and quotas can change. Change this setting if that model is no longer available.
7. Deploy and wait for the service to become live. Open the **onrender.com** address Render supplies. Use this address to play with live crew chat; the GitHub Pages address remains a static copy.
8. Choose **Fleet command → Crew quarters → Talk**. The conversation panel indicates whether AI is available. If Google rejects a request or its quota is exhausted, the game falls back to an explicitly labelled offline reply.

Render's free service can sleep when unused; the first visit may take longer to load. Browser saves are tied to the site's address. Starting on the new address does not automatically import the save from GitHub Pages; export your existing character chronicle first if you need it there.

A free hosting plan does not enforce Google's billing settings. Keep the Google project on its free API tier if you require zero paid usage. A budget alert is not a spending cap. Free-tier eligibility, quotas and data-use terms are determined by Google; review them in AI Studio before enabling the connection. This game limits reply length and request frequency but cannot impose a monetary limit on a provider account.

The Node server also supports `OPENAI_API_KEY`. If both provider keys exist, Gemini takes priority. No key is configured by this repository.
