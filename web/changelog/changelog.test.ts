import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { formatDate, parseChangelog, parseInline } from './changelog';

const SAMPLE = `# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [0.2.0](https://github.com/o/r/compare/v0.1.1...v0.2.0) (2026-12-01)


### ⚠ BREAKING CHANGES

* **server:** the API moved to a Unix socket

### Features

* **app:** restart a running app from the menu bar ([abc1234](https://github.com/o/r/commit/abc1234))
* add \`--port\`, a flag that
  wraps onto a second line ([def5678](https://github.com/o/r/commit/def5678))

### [0.1.1](https://github.com/o/r/compare/v0.1.0...v0.1.1) (2026-10-13)


### Bug Fixes

* **server:** serve the API on a Unix socket ([99ed375](https://github.com/o/r/commit/99ed375))

## 0.1.0 (2026-10-13)
`;

describe('web/changelog/changelog.ts - parseChangelog', () => {
    const releases = parseChangelog(SAMPLE);

    test('reads every release, newest first, with its date', () => {
        assert.deepEqual(
            releases.map((r) => [r.version, r.date]),
            [
                ['0.2.0', '2026-12-01'],
                ['0.1.1', '2026-10-13'],
                ['0.1.0', '2026-10-13'],
            ]
        );
    });

    test('groups bullets under their section', () => {
        assert.deepEqual(
            releases[0].sections.map((s) => [s.title, s.changes.length]),
            [
                ['⚠ BREAKING CHANGES', 1],
                ['Features', 2],
            ]
        );
        assert.deepEqual(releases[2].sections, []);
    });

    test('takes the commit link off the end of a bullet', () => {
        assert.deepEqual(releases[0].sections[1].changes[0], {
            text: '**app:** restart a running app from the menu bar',
            commit: { hash: 'abc1234', url: 'https://github.com/o/r/commit/abc1234' },
        });
        assert.equal(releases[0].sections[0].changes[0].commit, undefined);
    });

    // A long subject wraps onto an indented line, and its commit link ends up on that line.
    test('joins a wrapped bullet and still finds its commit', () => {
        assert.deepEqual(releases[0].sections[1].changes[1], {
            text: 'add `--port`, a flag that wraps onto a second line',
            commit: { hash: 'def5678', url: 'https://github.com/o/r/commit/def5678' },
        });
    });

    test('reads the repository changelog', () => {
        const real = fs.readFileSync(path.join(__dirname, '../../CHANGELOG.md'), 'utf8');
        const parsed = parseChangelog(real);
        assert.ok(parsed.length > 0);
        for (const release of parsed) assert.match(release.version, /^\d+\.\d+\.\d+/);
    });
});

describe('web/changelog/changelog.ts - parseInline, formatDate', () => {
    test('splits scopes, code and links from plain text', () => {
        assert.deepEqual(parseInline('**app:** add `x` per [docs](https://a.b) now'), [
            { kind: 'strong', text: 'app:' },
            { kind: 'text', text: ' add ' },
            { kind: 'code', text: 'x' },
            { kind: 'text', text: ' per ' },
            { kind: 'link', text: 'docs', url: 'https://a.b' },
            { kind: 'text', text: ' now' },
        ]);
    });

    test('formats a date as a calendar day, whatever the time zone', () => {
        assert.equal(formatDate('2026-10-13'), 'October 13, 2026');
    });
});
