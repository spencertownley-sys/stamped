import { SITE_URL } from "@/lib/site";

// Plain-text summary for AI assistants and answer engines (https://llmstxt.org).
export function GET() {
  const body = `# Stamped

> Stamped is a free web app for counting the countries you have been to. Mark places on a world map, a searchable checklist, swipe cards or a 3D globe, then see stats, passport stamps and a shareable map. No sign-up is needed: your map stays on your device, with optional email sign-in to sync.

Stamped counts 195 countries (the 193 UN members plus Vatican City and Palestine) and tracks 54 territories and islands separately. US states and Canadian provinces can be counted too.

## Key pages

- [Home and world map](${SITE_URL}/): mark visited, lived and want-to-go places
- [Country guides](${SITE_URL}/countries): 249 guides with facts, best months to visit, a signature dish and neighbours
- [Checklist](${SITE_URL}/list): every country and territory by continent
- [About](${SITE_URL}/about): how countries are counted and where the data comes from
- [Privacy](${SITE_URL}/privacy): what data is stored and sent
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
