# Contributing to Diamotion

Thank you for your interest in Diamotion.

**License.** The code is proprietary (see the License section of the README). Publishing the source does not
grant a right to reuse or redistribute it. Agree on terms with the owner (@zaynovich) before contributing
substantial work.

## Setup

Node 22.18 or later and pnpm 12.

```bash
pnpm install
pnpm dev:web      # http://localhost:3000
pnpm dev:studio   # http://localhost:3001/studio
```

## Workflow

The full process, including branches, patches and code review, is in [docs/PATCHES.md](docs/PATCHES.md).

1. Open an issue before making a change (typo fixes excepted).
2. Create one branch per issue, from `main`.
3. Write commits in the [Conventional Commits](https://www.conventionalcommits.org/) style.
4. Run the checks below.
5. Open a pull request against `main`.

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm --filter @diamotion/design check
```

## Standards

- Looks and shared components come from `@diamotion/design` ([docs/DESIGN.md](docs/DESIGN.md)).
- `@diamotion/engine` imports no UI framework ([docs/ENGINE.md](docs/ENGINE.md)).
- Text shown to people is translated in every language; code, comments and documentation are in English.
- Use logical CSS properties so right-to-left languages work.
- UTF-8 with LF line endings.

## People on the About page

Add an entry to `apps/web/content/team.json` (`en` is required; other languages fall back to it). A `photo`
under `apps/web/public/team/` is optional. Only add someone who has agreed to be listed.

## Security

Do not report vulnerabilities in public issues. See [SECURITY.md](SECURITY.md).
