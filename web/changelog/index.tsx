import fs from 'fs';
import path from 'path';
import { GitHubLink, REPO_URL } from '../components/github-link';
import { SiteFooter } from '../components/site-footer';
import { formatDate, parseChangelog, parseInline, type Change } from './changelog';

/**
 * The repository's CHANGELOG.md, read when the page renders. Pages render in Node at build
 * time with the skrapa root (web/) as the working directory, so the file one level up is
 * the one commit-and-tag-version writes on every release.
 */
const releases = parseChangelog(fs.readFileSync(path.resolve('..', 'CHANGELOG.md'), 'utf8'));

/** A bullet's inline markdown, as elements. */
function ChangeText({ change }: { change: Change }) {
    return (
        <>
            {parseInline(change.text).map((part) => {
                switch (part.kind) {
                    case 'code':
                        return <code>{part.text}</code>;
                    case 'strong':
                        return <strong>{part.text}</strong>;
                    case 'link':
                        return (
                            <a href={part.url} target="_blank" rel="noopener">
                                {part.text}
                            </a>
                        );
                    default:
                        return part.text;
                }
            })}
            {change.commit ? (
                <>
                    {' '}
                    <a class="commit" href={change.commit.url} target="_blank" rel="noopener">
                        {change.commit.hash}
                    </a>
                </>
            ) : null}
        </>
    );
}

export function Page(): Skrapa.Page {
    return (
        <>
            <header class="nav">
                <a href="./" class="brand">
                    <img src="logo.svg" alt="" width="28" height="28" />
                    dev.localhost
                </a>
                <nav>
                    <a href="./">Home</a>
                    <a href="development/">Development</a>
                    <GitHubLink />
                </nav>
            </header>

            <div class="center">
                <h1>Changelog</h1>
                <div class="prose changelog">
                    {releases.map((release) => (
                        <article class="release" id={`v${release.version}`}>
                            <header class="release-head">
                                <h2>
                                    <a href={`${REPO_URL}/releases/tag/v${release.version}`} target="_blank" rel="noopener">
                                        {release.version}
                                    </a>
                                </h2>
                                {release.date ? <time datetime={release.date}>{formatDate(release.date)}</time> : null}
                            </header>
                            {release.sections.length === 0 ? <p>Maintenance release.</p> : null}
                            {release.sections.map((section) => (
                                <>
                                    <h3>{section.title}</h3>
                                    <ul>
                                        {section.changes.map((change) => (
                                            <li>
                                                <ChangeText change={change} />
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            ))}
                        </article>
                    ))}
                </div>
            </div>

            <SiteFooter />
        </>
    );
}
