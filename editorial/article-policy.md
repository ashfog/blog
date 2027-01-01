# Editorial policy

## What belongs here

ashfog is an independent everyday web magazine. A good story can start with a patch on an old coat, a meal, a neighborhood detail, a film, an odd website, or a question that won't go away. Technology is one topic, not the default lens. Choose precise details and a modest, interesting claim over hype and calendar filler.

Write at the length the idea can sustain. Short essays, annotated observations and hands-on guides all fit; pages do not need a standard word count. A reader should leave with something they can picture, think about or try.

## Evidence and voice

- Prefer primary material for factual claims and credible independent evidence when it adds context. Link references where they matter, and keep essential sources in frontmatter.
- Separate fact, inference, and opinion. A useful imagined example is fine when clearly signposted. Never invent firsthand reporting, tests, interviews, dates, metrics, or sources.
- Use precise titles, meaningful section headings and honest descriptions. Avoid launch copy, generic conclusions, fake urgency and filler.
- Use safe, portable Markdown. External links use HTTP(S); inline illustrations require descriptive alt text and direct HTTPS or a permitted local article path.

## Bilingual releases and artwork

- Credit every ashfog story to Milo through the configured shared article byline (`articleAuthor.name`), in English and Chinese. ASHFOG remains the publisher.

Use the [AshFog illustration style guide](illustration-style.md) for reference covers, prompt structure, and the distinction between generated covers and supplied figures.

- Publish natural English and Simplified Chinese editions as one story. Match the facts, source basis, category, tags, publication time and cover; localize the title, description, style, examples where appropriate, and alt text.
- Store the pair together in the UTC month of `publishedAt`; mark the Chinese file with `translationOf`. Use the configured editorial timezone for day-based planning and check for recent overlap before drafting.
- Prefer a story-specific cover with tactile paper or screenprint character, violet dusk and warm-orange light where appropriate. Export the same composition as `cover.webp` and `cover-768.webp`. Inline art is optional and should clarify something rather than fill space. Generated art is never documentary evidence.
- Read [the root publishing contract](../SKILL.md) for exact schema, safe scope and build/deploy checks. A normal bilingual release is complete only after both live editions, the language links and the cover are verified.
