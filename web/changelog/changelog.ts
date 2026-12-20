/**
 * The repository's CHANGELOG.md, as commit-and-tag-version writes it, turned into data for
 * the changelog page. Only that tool's shapes are understood: a release heading
 * (`## [1.2.0](compare-url) (2026-10-13)`, `## 0.1.0 (2026-10-13)`, or `###` for a patch
 * release in older versions of the tool), a section heading (`### Bug Fixes`), and bullets
 * that end in a commit link. Anything else (the preamble, blank lines) is skipped.
 */

/** One bullet: its text, still inline markdown, and the commit it came from. */
export type Change = {
    text: string;
    commit?: { hash: string; url: string };
};

export type Section = {
    /** As the tool writes it: "Features", "Bug Fixes", "⚠ BREAKING CHANGES". */
    title: string;
    changes: Change[];
};

export type Release = {
    version: string;
    /** YYYY-MM-DD. */
    date?: string;
    sections: Section[];
};

const RELEASE = /^#{2,3} \[?(\d+\.\d+\.\d+[^\]\s(]*)\]?(?:\([^)]*\))?(?: \((\d{4}-\d{2}-\d{2})\))?\s*$/;
const SECTION = /^### (.+?)\s*$/;
const BULLET = /^[*-] (.*)$/;
/** The ` ([abc1234](url))` the tool ends each bullet with. */
const COMMIT = /\s*\(\[([0-9a-f]{7,40})\]\(([^)\s]+)\)\)\s*$/;

export function parseChangelog(markdown: string): Release[] {
    const releases: Release[] = [];
    let release: Release | undefined;
    let section: Section | undefined;
    let change: Change | undefined;

    for (const line of markdown.split(/\r?\n/)) {
        const heading = RELEASE.exec(line);
        if (heading) {
            release = { version: heading[1], date: heading[2], sections: [] };
            releases.push(release);
            section = change = undefined;
            continue;
        }
        const title = SECTION.exec(line);
        if (title && release) {
            section = { title: title[1], changes: [] };
            release.sections.push(section);
            change = undefined;
            continue;
        }
        const bullet = BULLET.exec(line);
        if (bullet && section) {
            change = toChange(bullet[1]);
            section.changes.push(change);
            continue;
        }
        // A bullet that wrapped: indented lines belong to the one above.
        if (change && /^\s+\S/.test(line)) {
            const merged = toChange(`${change.commit ? stripCommit(change) : change.text} ${line.trim()}`);
            Object.assign(change, merged);
            continue;
        }
        if (line.trim() === '') change = undefined;
    }
    return releases;
}

function toChange(raw: string): Change {
    const commit = COMMIT.exec(raw);
    if (!commit) return { text: raw.trim() };
    return { text: raw.slice(0, commit.index).trim(), commit: { hash: commit[1], url: commit[2] } };
}

function stripCommit(change: Change): string {
    return `${change.text} ([${change.commit!.hash}](${change.commit!.url}))`;
}

/** A piece of inline markdown: plain text, `code`, **bold**, or a [link](url). */
export type Inline =
    | { kind: 'text'; text: string }
    | { kind: 'code'; text: string }
    | { kind: 'strong'; text: string }
    | { kind: 'link'; text: string; url: string };

const INLINE = /`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Splits a bullet's text into the few inline forms commit subjects use. */
export function parseInline(text: string): Inline[] {
    const parts: Inline[] = [];
    let last = 0;
    for (const match of text.matchAll(INLINE)) {
        if (match.index > last) parts.push({ kind: 'text', text: text.slice(last, match.index) });
        if (match[1] !== undefined) parts.push({ kind: 'code', text: match[1] });
        else if (match[2] !== undefined) parts.push({ kind: 'strong', text: match[2] });
        else parts.push({ kind: 'link', text: match[3], url: match[4] });
        last = match.index + match[0].length;
    }
    if (last < text.length) parts.push({ kind: 'text', text: text.slice(last) });
    return parts;
}

/** "2026-10-13" as "October 13, 2026", read as a calendar date (no time zone shift). */
export function formatDate(date: string): string {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
    });
}
