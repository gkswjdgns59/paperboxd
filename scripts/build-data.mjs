// Downloads the official CHI programme feed and writes a compact paper dataset
// used by Paperboxd. Run with:  npm run data
//
// Programme data © ACM CHI, licensed under CC BY-NC-SA 4.0
// (https://chidigitalexperience.org/programme-data/#licence)

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const EDITIONS = [
  // CHI 2027 papers are published in April 2027. Until then, CHI 2026 is the
  // default "programme" collection.
  { key: "chi26", url: "https://chidigitalexperience.org/data/chi2026/latest.json" },
];

const KEEP_TYPES = new Set(["Paper", "Journals", "Journal"]);

function clean(s) {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

async function build({ key, url }) {
  console.log(`Fetching ${url} …`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const feed = await res.json();

  const typeName = new Map(feed.contentTypes.map((t) => [t.id, t.name]));
  const people = new Map(feed.people.map((p) => [p.id, p]));
  const rooms = new Map(feed.rooms.map((r) => [r.id, clean(r.name)]));
  const slots = new Map(feed.timeSlots.map((t) => [t.id, t]));
  const sessionName = new Map(feed.sessions.map((s) => [s.id, s.name]));
  const personName = (p) => clean([p.firstName, p.middleInitial, p.lastName].filter(Boolean).join(" "));

  const papers = [];
  for (const c of feed.contents) {
    const type = typeName.get(c.typeId);
    if (!KEEP_TYPES.has(type)) continue;
    const authors = (c.authors ?? []).map((a) => {
      const p = people.get(a.personId);
      const aff = (a.affiliations ?? [])[0];
      const name = p ? personName(p) : "Unknown author";
      return {
        pid: `${key}-${a.personId}`,
        name,
        aff: aff ? clean(aff.institution) : "",
        country: aff ? clean(aff.country) : "",
      };
    });
    papers.push({
      id: `${key}-${c.id}`,
      title: clean(c.title),
      abstract: clean(c.abstract),
      doi: c.addons?.doi?.url ?? null,
      type: type === "Paper" ? "Paper" : "Journal",
      session: clean(sessionName.get((c.sessionIds ?? [])[0]) ?? ""),
      sessionId: (c.sessionIds ?? [])[0] ? `${key}-s${c.sessionIds[0]}` : null,
      authors,
    });
  }

  // Sessions that hold at least one kept paper: name, room, time and chairs.
  const used = new Set(papers.map((p) => p.sessionId).filter(Boolean));
  const sessions = {};
  for (const s of feed.sessions) {
    const id = `${key}-s${s.id}`;
    if (!used.has(id)) continue;
    const slot = slots.get(s.timeSlotId);
    sessions[id] = {
      name: clean(s.name),
      room: rooms.get(s.roomId) ?? "",
      start: slot?.startDate ?? null,
      end: slot?.endDate ?? null,
      chairs: (s.chairIds ?? [])
        .map((pid) => people.get(pid))
        .filter(Boolean)
        .map((p) => ({ pid: `${key}-${p.id}`, name: personName(p), aff: clean(p.affiliations?.[0]?.institution) })),
    };
  }

  const out = {
    edition: key,
    conference: feed.conference?.fullName ?? "ACM CHI",
    year: feed.conference?.year ?? null,
    /** Minutes east of UTC at the venue, for showing session times in local time. */
    tzOffset: feed.conference?.timeZoneOffset ?? 0,
    licence:
      "Programme data © ACM CHI, licensed under CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/)",
    generatedAt: new Date().toISOString(),
    papers,
    sessions,
  };

  const dir = path.join(process.cwd(), "src", "data");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${key}.json`);
  await writeFile(file, JSON.stringify(out));
  console.log(`Wrote ${papers.length} papers → ${path.relative(process.cwd(), file)}`);
}

for (const e of EDITIONS) await build(e);
