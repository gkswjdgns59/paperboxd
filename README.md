![Paperboxd. What's your CHI pick? Pick your four favorite CHI papers, see them as film posters, and share them with each other.](docs/teaser.png)

# Paperboxd

**Pick your four favorite CHI papers and share them with each other.**

A homage to Letterboxd's "Favorite Four", for CHI papers. Pick the four papers you love most, see each one as a film poster, and find the people who picked the same ones.

**Live demo:** https://paperboxd-chi27.vercel.app

Built for the [CHI 2027 Digital Experience Competition](https://chidigitalexperience.org).

## What you can do

- **Pick four papers.** Search the CHI programme by title, author, affiliation or session. You can also search all papers via OpenAlex.
- **See them as film posters.** An AI model reads each paper's title and abstract and paints a minimal, art-house poster with a short synopsis. Each paper gets one poster, and everyone sees the same one.
- **Share your Favorite Four.** Share your four posters, like the designer's Favorite Four below, with a link, a QR code, an image card or your phone's share sheet.
- **Discover through other people.** Open a paper to see who picked it, then explore their other favorites. Explore lists everyone's public lists, and Popular ranks the papers picked most often.

![The Designer's Favorite Four (Jeonghoon): four film posters made from CHI papers, titled Privacy Guardian, Memory Printer, Music Discoverability and Spotify Warped.](docs/teaser-designer-four.png)

## How it works

| Part | What it does |
|---|---|
| Next.js 16 (App Router) on Vercel | Pages and API routes. Search over the bundled CHI programme runs on the server. |
| Supabase Postgres and Storage | Posters, public lists and optional profiles. Poster images and profile photos are stored there. |
| Supabase Edge Functions | `generate-poster`, `save-list` and `save-profile`. Only the Next.js server can call them, using a shared secret. |
| OpenAI API | A text model writes the poster concept, synopsis and alt text. An image model paints the poster. |
| OpenAlex API | Search for papers outside the CHI programme. |

API keys stay on the server. The OpenAI key exists only in Supabase secrets. New posters are capped per day (`POSTER_DAILY_LIMIT`, default 150) to limit cost and abuse.

The CHI 2027 programme isn't published yet, so the app uses the [CHI 2026 programme feed](https://chidigitalexperience.org/programme-data/) and shows it as "CHI '27".

## Privacy

- No analytics, tracking cookies or ads, and no email addresses.
- Without signing in, your list stays in your browser.
- Signing in stores a display name and a password, kept only as a salted PBKDF2 hash. Affiliation, a LinkedIn link and a photo are optional.
- You can delete all of your data at any time from your profile page.
- Only public programme data (title, abstract and author names) is sent to OpenAI.

## Accessibility

- Works with a keyboard and screen readers.
- Every generated poster has a written description.
- Meets WCAG 2.2 AA colour contrast in light and dark themes, checked with axe-core.
- Respects reduced-motion settings.
- Fits screens from laptops to small phones.

## Run it locally

Requires Node.js 20.9 or later and a Supabase project with the migrations in `supabase/migrations` and the Edge Functions in `supabase/functions` deployed.

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run dev                  # http://localhost:3000
```

## License

The code is released under the [MIT License](LICENSE).

CHI programme data (`src/data/`) © ACM CHI, licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/); it is not covered by the MIT License. Other paper metadata comes from [OpenAlex](https://openalex.org) (CC0).

Much of this code was written with [Claude Code](https://claude.com/claude-code) as an AI coding assistant.
