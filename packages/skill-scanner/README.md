# calmer-skill-scanner

Static security scanner for **AI agent skills** (`SKILL.md` packages). It flags prompt injection, hidden
Unicode instructions, secret access, data-exfiltration chains, remote-code execution, supply-chain tricks
(typosquatted packages, install hooks) and disguised binaries — before an agent loads the skill.

The same engine powers the free in-browser tool at
[calmer-internet.vercel.app/tools/skill-review](https://calmer-internet.vercel.app/tools/skill-review/),
where you can paste a skill and scan it with **no install and no upload**. This package is for authors,
registries and CI pipelines that want the check automated.

Everything runs locally. No telemetry, no network calls (except when you explicitly scan a GitHub URL,
which is pinned to a commit SHA).

## CLI

```bash
npx calmer-skill-scanner ./my-skill
npx calmer-skill-scanner ./my-skill.zip --format sarif --out results.sarif
npx calmer-skill-scanner https://github.com/owner/repo --fail-on review
npx calmer-skill-scanner --list-rules
```

Exit code is `1` when the verdict is at or above `--fail-on` (default `high`), `2` on error.
Formats: `text`, `json`, `md`, `sarif` (SARIF 2.1.0, for GitHub code scanning).

## GitHub Action

```yaml
- uses: 0xArios/calmer-internet/packages/skill-scanner@main
  with:
    path: .
    fail-on: high
```

## Library

```js
import {scanSkill, toMarkdown} from 'calmer-skill-scanner';

const result = await scanSkill({files: [
  {path: 'SKILL.md', data: '---\nname: demo\ndescription: ...\n---\n...'},
]});
console.log(result.verdict); // {level: 'low' | 'review' | 'high' | 'blocked', score, ...}
console.log(toMarkdown(result));
```

## How it works

```
intake     directory | zip | GitHub (pinned to commit SHA)
structure  paths, binaries, disguised executables, archives, symlinks
engine     region-aware matching (frontmatter / code / prose / hidden comments),
           multi-view normalisation (NFKC + confusables, string-concat collapse,
           shell-quote deobfuscation), recursive decoding with byte budgets
unicode    tag-character smuggling (decoded), bidi controls, invisibles, homoglyphs
correlate  cross-finding chains (secret access + egress, injection + capability, ...)
score      noisy-OR over strong findings; soft evidence capped so noise can reach
           Review but never High/Blocked; partial coverage => Inconclusive
```

Verdict bands: **Blocked** ≥ 70, **High** ≥ 35, **Review** ≥ 15, else **Low**.

## Honest limitations

- Pattern/lexical analysis plus decoding; no AST or taint tracking. Novel phrasing of natural-language
  manipulation will evade it.
- Documentation damping is a heuristic: wrapping a payload in "attackers write things like ..." lowers
  its confidence (it is still listed, capped at Review).
- Binaries and nested archives are flagged, not analysed. Runtime-only behaviour is out of scope.
- No external reputation or CVE lookups — that is what keeps it local-only.

A clean scan means "no known-bad patterns found", not "safe". Read skills before you install them.

## Development

```bash
npm install
npm test
```

The engine source of truth lives in the
[Calmer Internet repo](https://github.com/0xArios/calmer-internet) (`src/lib/skill-scan/`); this package
is the standalone distribution of the same code.

## License

MIT
