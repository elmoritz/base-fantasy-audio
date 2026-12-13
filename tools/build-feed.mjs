#!/usr/bin/env node
// Rebuild feed.xml and index.html from podcast.json and episodes.json.
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const show = JSON.parse(readFileSync(root + "podcast.json", "utf8"));
const episodes = JSON.parse(readFileSync(root + "episodes.json", "utf8"))
  .sort((a, b) => b.published.localeCompare(a.published));
const base = show.baseUrl.replace(/\/$/, "");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hms = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
const rfc = (iso) => new Date(iso).toUTCString();
const notes = (e) => e.description + (e.status === "draft" ? "\n\nDraft: published before author review. Nothing in it is canon." : "");

const items = episodes.map((e) => `
    <item>
      <title>${esc(e.title)}</title>
      <description>${esc(notes(e))}</description>
      <enclosure url="${esc(base + "/" + e.file)}" length="${e.bytes}" type="audio/mpeg"/>
      <guid isPermaLink="false">${esc(e.id)}</guid>
      <pubDate>${rfc(e.published)}</pubDate>
      <itunes:duration>${hms(e.seconds)}</itunes:duration>
${e.season ? `      <itunes:season>${e.season}</itunes:season>\n` : ""}${e.episode ? `      <itunes:episode>${e.episode}</itunes:episode>\n` : ""}      <itunes:episodeType>${e.season ? "full" : "bonus"}</itunes:episodeType>
      <itunes:explicit>false</itunes:explicit>
    </item>`).join("");

writeFileSync(root + "feed.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(show.title)}</title>
    <link>${esc(base + "/")}</link>
    <atom:link href="${esc(base + "/feed.xml")}" rel="self" type="application/rss+xml"/>
    <description>${esc(show.description)}</description>
    <language>${esc(show.language)}</language>
    <itunes:author>${esc(show.author)}</itunes:author>
    <itunes:image href="${esc(base + "/cover.png")}"/>
    <itunes:category text="Fiction"/>
    <itunes:type>serial</itunes:type>
    <itunes:explicit>false</itunes:explicit>
    <itunes:block>Yes</itunes:block>${items}
  </channel>
</rss>
`);

const rows = episodes.map((e) => `<li><strong>${esc(e.title)}</strong> — ${esc(e.published.slice(0, 10))}${e.status === "draft" ? " (draft)" : ""}<br><audio controls preload="none" src="${esc(e.file)}"></audio><br>${esc(e.description)}</li>`).join("\n");
writeFileSync(root + "index.html", `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(show.title)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem}li{margin:1.5rem 0}audio{width:100%}</style>
<h1>${esc(show.title)}</h1>
<p>${esc(show.description)}</p>
<p>Subscribe: <a href="feed.xml">${esc(base)}/feed.xml</a></p>
<ul>
${rows}
</ul>
`);
console.log(`feed.xml and index.html: ${episodes.length} episode(s)`);
