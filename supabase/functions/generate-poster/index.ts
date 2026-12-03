// Turns a paper into an art-house film: finds the paper's core idea, derives the
// film title from the paper title, writes a short faithful synopsis, then paints
// a restrained, artistic poster in one of ~50 poster traditions. Runs once per paper; the result
// is stored in `posters` + the `posters` bucket and shared by every visitor.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   OPENAI_API_KEY         required
//   OPENAI_API_KEY_BACKUP  optional, used when the main key is out of credit, rate-limited, revoked or failing
//   POSTER_SECRET       required, shared with the Next.js server
//   POSTER_DAILY_LIMIT  optional, default 150 new posters per 24h
//   OPENAI_TEXT_MODEL / OPENAI_IMAGE_MODEL / OPENAI_IMAGE_QUALITY  optional overrides

import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2.119.2";

type PaperInput = {
  id: string;
  title: string;
  abstract: string;
  authors: string[];
  venue: string;
  year: number | null;
};

type Pitch = {
  genre: string;
  style: string;
  film_title: string;
  core_idea: string;
  synopsis: string;
  key_art: string;
  palette_and_light: string;
  title_treatment: string;
  alt_text: string;
};

// Genres set the tone only (never shown). Art-house modes sit beside genre
// films so posters don't all read as blockbusters. Split by mood so every
// shortlist mixes light and dark.
const LIGHT_GENRES = [
  "romantic comedy",
  "screwball comedy",
  "deadpan symmetrical comedy",
  "silent-era slapstick",
  "musical fantasy",
  "coming-of-age indie",
  "French New Wave romance",
  "magical realism",
  "nature essay film",
  "road movie",
  "heist caper",
  "western",
  "sports underdog story",
  "time-travel comedy",
  "space opera",
  "documentary portrait",
  "summer holiday film",
  "small-town ensemble comedy",
];
const DARK_GENRES = [
  "film noir",
  "psychological thriller",
  "slow-cinema meditation",
  "Nordic chamber drama",
  "surrealist dream film",
  "quiet ghost story",
  "existential science fiction",
  "Italian neorealist drama",
  "political allegory",
  "Cold War spy thriller",
  "courtroom drama",
  "gothic tale",
  "survival drama",
  "whodunit",
  "dystopian parable",
];

/**
 * Art-house film-poster approaches, weighted toward cinematic photography and
 * refined print traditions. Every one is restrained: one idea, few elements,
 * real craft. Storybook, cartoon and folk-craft looks are left out on purpose.
 */
const POSTER_STYLES: Record<string, string> = {
  // Cinematic photography
  "Art-house still":
    "Contemporary art-house film poster: one quiet 35mm still, natural light, soft grain, muted colour, a small figure in a carefully composed space, small elegant title with wide letter-spacing.",
  "Black-and-white art cinema":
    "1960s European art-cinema still: silvery black-and-white 35mm, stark geometric composition, a lone figure, deep blacks and luminous whites, a thin refined title.",
  "Lone figure, vast space":
    "A tiny lone figure in a vast, quiet landscape or interior, the idea carried by scale and emptiness, soft atmospheric light, cinemascope calm, title small and low.",
  "Surreal photograph":
    "Surrealist photograph: one impossible but calm image (an everyday object in the wrong place or scale), clean light, vast plain background, the strangeness is the hook.",
  "Window-light interior":
    "A quiet interior lit by one window, painterly side light like an old master, a figure caught mid-gesture, deep shadows, rich muted colour, intimate and still.",
  "Extreme close-up":
    "Extreme close-up portrait: part of a face, a hand or an eye, lit by a single coloured light against darkness, shallow focus, skin texture, intimate and tense.",
  "Neon noir":
    "Neo-noir colour still: night, wet surfaces, one saturated light colour (red, green or blue) spilling across a figure, deep shadow, reflections, cinematic anamorphic look.",
  "Fog and silhouette":
    "A figure or object dissolving into fog or haze, near-monochrome tonal palette, soft gradients, one crisp element, mysterious and calm.",
  "Overhead tableau":
    "Straight-down overhead shot: a figure lying or standing among a few objects that tell the story, graphic arrangement on a strong coloured floor, crisp shadows.",
  "Golden-hour landscape":
    "Low golden-hour sun, long shadows, a figure or two in a wide landscape, warm cinemascope colour, dust in the air, quiet emotional distance.",
  "Underwater":
    "A figure or object suspended underwater, rays of light from above, drifting particles, deep blue-green, weightless and dreamlike.",
  "Reflection":
    "The story told through a reflection — a mirror, window or puddle shows something different from reality; precise framing, restrained palette.",
  "Brutalist frame":
    "A small figure inside monumental concrete architecture, hard geometry, flat overcast light, one colour accent, cool and cerebral.",
  "Pastel symmetry":
    "Perfectly symmetrical tableau: one character centred in a meticulously arranged set, flat frontal framing, deadpan stillness, soft pastel palette.",
  "Long exposure":
    "Long-exposure night photograph: one figure or object traced by streaks of light, deep blue darkness, quiet and lyrical.",
  "Infrared":
    "Infrared film photograph: foliage turned pink and white, one figure, dreamlike and calm, fine grain.",
  "Shadow play":
    "One strong light source: the idea told by a dramatic shadow cast on a plain wall, the object and its shadow telling different stories.",
  "Double exposure":
    "Double exposure: a clean profile silhouette filled with a second image from the story, pale background, restrained palette, delicate serif title.",
  "Still life":
    "Old-master still-life photograph: a few objects from the story on a table against darkness, raking window light, deep rich colour, quiet symbolism.",
  "Criterion-style crop":
    "Minimal reissue-style poster: one tightly cropped photographic detail on a flat colour field, generous margins, restrained serif title.",
  "Macro detail":
    "Extreme macro photograph of a texture or tiny detail that becomes abstract and beautiful, shallow depth of field, one dominant colour.",
  // Refined print and graphic traditions
  "Polish poster school":
    "Polish poster school: one witty, uncanny painted image (an object fused with a body, a face made of something else), loose confident gouache, unexpected colour, hand-painted title. Sophisticated, never cute.",
  "Swiss typographic":
    "Swiss International Style film poster: strict grid, one high-contrast cropped black-and-white photograph of a person or object, huge flush-left grotesk title, white space, one accent colour.",
  "Mid-century cut paper":
    "1950s–60s title-sequence-style film poster: one bold symbolic silhouette cut from paper, two or three flat inks, irregular hand-cut edges, vast negative space, jagged hand-lettered title. Adult, tense, graphic.",
  "Screenprint duotone":
    "Limited-edition screen-printed film poster: a duotone image of a single figure or object, flat overprinted inks, crisp edges, fine paper texture, elegant title.",
  "Japanese art-theatre graphic":
    "1960s Japanese art-theatre film poster: stark composition, one black-and-white photographic fragment of a person against a field of flat vermilion or white, vertical and horizontal type in tension.",
  "Constructivist photomontage":
    "1920s constructivist film poster: one dramatic photographic cut-out of a face or figure at a steep angle, red and black on cream, bold diagonal composition, blocky sans title.",
  "Ink brush":
    "East Asian ink-brush poster: one expressive sumi-e image of a figure or object, wet and dry strokes, a single red seal-like accent, rice-paper texture, vast emptiness.",
  "Cyanotype":
    "Cyanotype print: one object or silhouette as a white photogram on deep Prussian blue, soft edges, archival feel, small typewriter title.",
  "Letterpress type-only":
    "Letterpress typographic film poster: almost no image, the title set huge in wood type, one small printed image that carries the idea, uneven ink and paper texture.",
  // Refined painting and drawing
  "Quiet American realism":
    "Mid-century American realist painting: one figure in an empty room or street at a still moment, raking sunlight, clean planes of colour, cinematic solitude.",
  "Chiaroscuro oil":
    "Old-master oil painting: a single figure emerging from a dark ground, dramatic chiaroscuro, rich glazes, visible craquelure, solemn and timeless.",
  "Charcoal drawing":
    "Large expressive charcoal drawing on toned paper: one figure or face, smudged shadows, erased highlights, raw and intimate.",
};
const STYLE_NAMES = Object.keys(POSTER_STYLES);

function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministic, varied shortlist per paper. */
function shortlist<T>(arr: T[], seed: number, n: number): T[] {
  const out: T[] = [];
  let s = seed;
  while (out.length < n) {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) >>> 0;
    const pick = arr[s % arr.length];
    if (!out.includes(pick)) out.push(pick);
  }
  return out;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const secret = Deno.env.get("POSTER_SECRET");
  if (!secret || req.headers.get("x-poster-secret") !== secret) return json({ error: "Unauthorized" }, 401);

  let paper: PaperInput;
  try {
    paper = await req.json();
  } catch {
    return json({ error: "Bad JSON" }, 400);
  }
  if (!/^(chi\d{2}-\d+|oa-W\d+)$/.test(paper?.id ?? "") || !paper.title) {
    return json({ error: "Invalid paper" }, 400);
  }

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // Existing poster? Return it, unless it failed or got stuck.
  const { data: existing } = await sb.from("posters").select("status, updated_at").eq("paper_id", paper.id).maybeSingle();
  if (existing) {
    const stale = Date.now() - new Date(existing.updated_at).getTime() > 5 * 60_000;
    if (existing.status === "ready" || (existing.status === "generating" && !stale)) {
      return json({ status: existing.status });
    }
  }

  // Budget guard: cap new generations per rolling 24h.
  const limit = Number(Deno.env.get("POSTER_DAILY_LIMIT") ?? 150);
  const { count } = await sb
    .from("posters")
    .select("paper_id", { count: "exact", head: true })
    .gte("updated_at", new Date(Date.now() - 86_400_000).toISOString());
  if ((count ?? 0) >= limit) return json({ status: "limited" }, 429);

  // Claim the paper (upsert keeps it to one generation at a time).
  const { error: claimErr } = await sb.from("posters").upsert({
    paper_id: paper.id,
    status: "generating",
    error: null,
    updated_at: new Date().toISOString(),
  });
  if (claimErr) return json({ error: claimErr.message }, 500);

  // @ts-ignore EdgeRuntime is provided by Supabase
  EdgeRuntime.waitUntil(generate(sb, paper));
  return json({ status: "generating" }, 202);
});

async function generate(sb: SupabaseClient, paper: PaperInput) {
  try {
    const pitch = await pitchFilm(paper);
    const { bytes, model } = await paint(pitch, paper);
    const path = `${paper.id}.webp`;
    const { error: upErr } = await sb.storage
      .from("posters")
      .upload(path, bytes, { contentType: "image/webp", upsert: true, cacheControl: "31536000" });
    if (upErr) throw upErr;

    await sb
      .from("posters")
      .update({
        status: "ready",
        image_path: path,
        genre: pitch.genre,
        style: pitch.style,
        film_title: pitch.film_title,
        tagline: null,
        logline: pitch.core_idea,
        synopsis: pitch.synopsis,
        alt_text: pitch.alt_text,
        model,
        error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("paper_id", paper.id);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("poster failed", paper.id, msg);
    await sb
      .from("posters")
      .update({ status: "failed", error: msg.slice(0, 500), updated_at: new Date().toISOString() })
      .eq("paper_id", paper.id);
  }
}

// ── OpenAI ────────────────────────────────────────────────────────────────

const OPENAI = "https://api.openai.com/v1";

function keys() {
  const ks = [Deno.env.get("OPENAI_API_KEY"), Deno.env.get("OPENAI_API_KEY_BACKUP")]
    .map((k) => k?.trim())
    .filter((k): k is string => !!k);
  if (!ks.length) throw new Error("OPENAI_API_KEY is not set");
  return [...new Set(ks)];
}

/**
 * POST to OpenAI with the main key. When that key is refused (revoked: 401/403,
 * out of credit or rate-limited: 429) or OpenAI fails (5xx, network), the same
 * request is retried once with OPENAI_API_KEY_BACKUP, if it is set.
 */
// deno-lint-ignore no-explicit-any
async function openai(path: string, payload: unknown): Promise<{ res: Response; body: any }> {
  const ks = keys();
  for (let i = 0; ; i++) {
    const last = i === ks.length - 1;
    let res: Response;
    try {
      res = await fetch(`${OPENAI}${path}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${ks[i]}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (e) {
      if (last) throw e;
      console.warn(`OpenAI unreachable with key ${i + 1}; trying the backup key`);
      continue;
    }
    const body = await res.json().catch(() => ({}));
    const switchKey = res.status === 401 || res.status === 403 || res.status === 429 || res.status >= 500;
    if (res.ok || last || !switchKey) return { res, body };
    console.warn(`OpenAI ${res.status} with key ${i + 1}; trying the backup key`);
  }
}

/** Try models in order; move on only when a model is unavailable. */
async function withModels<T>(models: string[], run: (model: string) => Promise<T>): Promise<T> {
  let last: unknown;
  for (const m of models) {
    try {
      return await run(m);
    } catch (e) {
      last = e;
      const msg = e instanceof Error ? e.message : "";
      if (!/model|does not exist|not found|not supported|verify|access/i.test(msg)) throw e;
    }
  }
  throw last;
}

function models(envName: string, defaults: string[]) {
  const o = Deno.env.get(envName);
  return o ? [o, ...defaults.filter((d) => d !== o)] : defaults;
}

async function pitchFilm(paper: PaperInput): Promise<Pitch> {
  const seed = hash(paper.id) ^ Date.now();
  // Three light + one dark candidate: academic tone pulls models toward brooding drama.
  const genres = [...shortlist(LIGHT_GENRES, seed, 3), ...shortlist(DARK_GENRES, seed ^ 0x51ed27, 1)];
  const styles = shortlist(STYLE_NAMES, seed ^ 0x9e3779b9, 5);

  const system = `You adapt academic papers into art-house films and art-direct their posters. The poster must be a work of art first: think of the posters for festival films (Cannes, Venice, Berlin, Sundance) and premium reissues of classic cinema, made for a sophisticated adult audience. Restraint beats information.
Never cute, whimsical, childlike, cartoonish, storybook, clip-art, stock illustration, or a community-theatre or event flyer.

STEP 1 — CORE IDEA (core_idea)
- Find the ONE human insight at the heart of the paper, in one short sentence anyone could grasp. Ignore the method, sample size, the list of findings and secondary details.

STEP 2 — GENRE
- Pick ONE genre from the candidates as the film's tone. Prefer the most surprising one you can justify; never pick the dark option just because the topic is serious.

STEP 3 — FILM TITLE (film_title)
- Derived from the paper title so the link is obvious: the name of the system or tool the paper introduces, a key phrase lifted from the title, or its central noun phrase with a light twist. 1–4 words; keep the paper's own key word(s) intact.

STEP 4 — SYNOPSIS
- 2 short sentences, 20–35 words in total (hard limit), present tense. Faithful to the paper's core idea in plain words, with a light cinematic touch. No invented results.
- The second sentence opens a turn and trails off unresolved, ending with "…".

STEP 5 — ART DIRECTION
- Pick ONE poster style from the candidates.
- It must read unmistakably as a FILM poster, never an infographic, diagram, book cover or app ad: there is a story, a mood, a character or a charged moment.
- Think like a cinematographer: describe the shot — framing (wide, close-up, overhead), lens feel, where the light comes from, what is in shadow.
- key_art: ONE striking image that makes the core idea felt at a glance, even as a thumbnail — a visual metaphor or a single frozen moment. 25–60 words. At most two subjects. Lots of empty space. No montage, no collage of scenes, no list of objects, no crowds, no screens full of interface.
- Avoid technology clichés (glowing brains, holograms, circuit boards, floating data, robots, network graphs, chat bubbles) unless one of them IS the idea and can be shown with wit.
- palette_and_light: 2–3 named colours and the light.
- title_treatment: how the film title is lettered within the chosen style.
- Characters are invented, never real or identifiable people, and never resemble characters from an existing film, cartoon or franchise. Never show emotions as little colour-coded humanoid characters.
- Never name brands or products. Do not ask for written words in the image: no signs, labels, speech bubbles or readable screens.
- alt_text: one plain sentence describing the poster for screen-reader users.`;

  const user = `Genre candidates: ${genres.join(" | ")}
Style candidates: ${styles.join(" | ")}

Paper title: ${paper.title}
Abstract: ${(paper.abstract || "(no abstract)").slice(0, 3000)}`;

  const str = { type: "string" };
  const schema = {
    type: "object",
    additionalProperties: false,
    required: [
      "core_idea", "genre", "film_title", "synopsis", "style",
      "key_art", "palette_and_light", "title_treatment", "alt_text",
    ],
    properties: {
      core_idea: str,
      genre: { type: "string", enum: genres },
      film_title: str,
      synopsis: str,
      style: { type: "string", enum: styles },
      key_art: str,
      palette_and_light: str,
      title_treatment: str,
      alt_text: str,
    },
  };

  return withModels(models("OPENAI_TEXT_MODEL", ["gpt-5.1", "gpt-5", "gpt-5-mini", "gpt-4.1-mini"]), async (model) => {
    const { res, body } = await openai("/chat/completions", {
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_schema", json_schema: { name: "film_pitch", strict: true, schema } },
      // Keep reasoning short so text + image fit the Edge Function's time limit.
      ...(model.startsWith("gpt-5") ? { reasoning_effort: "low" } : {}),
    });
    if (!res.ok) throw new Error(`text ${model}: ${body?.error?.message ?? res.status}`);
    return JSON.parse(body.choices[0].message.content) as Pitch;
  });
}

/** "Gaze" → "G-A-Z-E": spelling it out cuts dropped letters in big display type. */
const spell = (t: string) =>
  t
    .split(/\s+/)
    .map((w) => w.toUpperCase().split("").join("-"))
    .join(" / ");

async function paint(p: Pitch, paper: PaperInput): Promise<{ bytes: Uint8Array; model: string }> {
  const style = POSTER_STYLES[p.style] ?? p.style;

  const prompt = `The theatrical poster for an acclaimed art-house ${p.genre} — the calibre of a Cannes or Venice selection or a premium classic-film reissue. Sophisticated, restrained and beautiful; one idea, instantly readable from across a room.

STYLE
${style}

IMAGE
${p.key_art}
Palette and light: ${p.palette_and_light}
The idea behind it: ${p.core_idea}

COMPOSITION
- Unmistakably a film poster: cinematic mood, a sense of story and a human (or creature) presence — never an infographic, chart, diagram or data visualisation.
- One focal point and generous empty space. Few elements; nothing decorative that doesn't serve the idea. No montage, no inset panels, no borders full of detail.
- Real craft: the texture of the medium (paper, ink, grain, brush) with natural imperfections.

TEXT — exactly two pieces of text, spelled exactly as written, and nothing else readable anywhere:
1. The film title, the dominant type: "${p.film_title}" (letter by letter: ${spell(p.film_title)}). Treatment: ${p.title_treatment}
2. Directly under or near the title, small and quiet, like a subtitle: "${paper.title}"
No tagline, no credits, no names, no dates, no logos, no signs, labels, speech bubbles or readable screens.

RULES
- Invented characters only, designed fresh: they must not resemble characters from any existing film, cartoon or franchise. No real people, brands, logos, rating boxes or watermarks.
- Avoid the generic AI look: no glossy plastic render, no glowing particles, lens flares or holograms.
- Never cute, whimsical, cartoonish or childlike; not a storybook illustration, greeting card, stock illustration or event flyer.
- Typography of a professional film poster: one refined typeface, careful kerning and spacing, placed with intent.`;

  const quality = Deno.env.get("OPENAI_IMAGE_QUALITY") ?? "high";

  return withModels(models("OPENAI_IMAGE_MODEL", ["gpt-image-2.6-flare", "gpt-image-2.5-flare", "gpt-image-1.5"]), async (model) => {
    const { res, body } = await openai("/images/generations", {
      model,
      prompt,
      size: "1024x1536",
      quality,
      output_format: "webp",
      output_compression: 85,
      n: 1,
    });
    if (!res.ok) throw new Error(`image ${model}: ${body?.error?.message ?? res.status}`);
    const b64: string = body.data[0].b64_json;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, model };
  });
}
