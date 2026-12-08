# X analytics, without the API

A tool to find out what works on X, with no paid API and no scraping of other people's accounts. It reads the stats of **your own account** from X's Analytics page and turns them into two reports: a summary (most viewed, engagement, language, post type) and a post-mortem that compares your least viewed posts with your most viewed ones.

Extracted from my personal content production tool. My own data and numbers are not included: the sample dataset is fictional.

## How it works

```mermaid
flowchart LR
    A[X Analytics page<br/>your account, 28 days] -->|Claude Code skill<br/>+ collecte.js| B[JSON snapshot<br/>posts + replies]
    B --> C[stats-x<br/>summary]
    B --> D[post-mortem<br/>least / most viewed]
    E[Previous snapshot] --> C
    D --> F[Ideas to test<br/>never applied automatically]
```

1. **Collection**: the [`/stats-x`](.claude/skills/stats-x/SKILL.md) skill opens X's Analytics page in Claude Code's browser, where you are already signed in. It runs [`collecte.js`](.claude/skills/stats-x/collecte.js), which scrolls through the list and copies each row: date, beginning of the text, impressions, likes, replies, reposts. **Read-only**: the skill never likes, posts or follows anything.
2. **Summary** ([`agents/stats-x`](agents/stats-x)): the 5 most viewed posts, the best engagement rate, median views by language (FR/EN) and by post type, and views gained since the previous snapshot. Posts from the previous day are flagged as "still moving": their numbers are not final yet.
3. **Post-mortem** ([`agents/post-mortem`](agents/post-mortem)): puts the 3 least viewed posts side by side with the 3 most viewed. It then compares views across several traits: language, a question in the text, a number in the first sentence, opening with an opinion, hook length, day of publication.

## Statistical safeguards

On a small account, a handful of posts is enough to fake a trend. So the tool is suspicious of its own numbers:
- **Median, not mean**: one viral post does not skew the whole group.
- **An idea requires at least 5 posts on each side** and a gap of at least ×1.5 between the medians. Otherwise the report says "nothing to change for now".
- **Posts that are too recent are excluded** from the post-mortem, as are replies that only contain a source link.
- **Every finding is framed as a hypothesis.** An idea becomes a writing rule only if a human decides so.

## Try it

No dependencies, Node 20 or later:

```bash
npm run exemple   # summary + post-mortem of the fictional snapshot examples/2026-01-14.json
npm test          # 13 tests
```

With your own numbers: copy the [`.claude/skills/stats-x`](.claude/skills/stats-x) folder into your Claude Code project, sign in to X in the browser, then type `/stats-x`. Snapshots are written to `analytics/x/`, which is git-ignored.

## Limitations

- **Collection depends on X's page layout.** If X changes it, rows become unreadable. The script reports this instead of making up numbers.
- **Only the beginning of each post is read** (about 140 characters): traits say nothing about the rest of a long post.
- **The X page is expected in French** (abbreviated months such as "janv.", "déc."). For an English interface, adapt `MOIS` in [`stats.mjs`](agents/stats-x/lib/stats.mjs).
- The "avent" post type matches one of my own post series: it is an example of series detection, to adapt to your own formats.

## See also

- [veille-ia-agent](https://github.com/ludwigmrs/veille-ia-agent): AI news monitoring that drafts X posts.
- [synthese-linkedin-agent](https://github.com/ludwigmrs/synthese-linkedin-agent): weekly digest and LinkedIn drafts.

## License

MIT
