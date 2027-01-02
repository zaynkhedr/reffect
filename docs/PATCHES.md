# From issue to merge

How a change reaches `main`, whether it comes from a team member, a partner developer or an AI assistant.

**Issue → branch → commits → checks → patch or pull request → review → merge.**

## 1. Open an issue first

Every change starts with an issue, so that the problem is agreed before the work is done. The exceptions are
typo and broken-link fixes.

An issue states:

- **Problem:** what is wrong or missing, and for whom.
- **Proposal:** the intended change. For a visible change, attach a mockup and wait for approval.
- **Done when:** a short list that a reviewer can check.
- **Out of scope:** what this change deliberately leaves alone.

Never describe a security problem in a public issue (see [SECURITY.md](../SECURITY.md)).

## 2. One branch per issue

Use one branch, and one pull request, for each issue. Do not collect unrelated changes into one batch: a
batch is harder to review, and one faulty change holds back or reverts all the others.

```
<type>/<issue number>-<short-name>      feat/24-effects-grid      fix/31-rtl-tooltip
```

`type` is a Conventional Commits type: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `ci`, `chore`
or `content`.

- Branch from an up-to-date `main`, and keep the branch short-lived.
- Several commits on one branch are fine when they serve the same issue.
- When change B needs change A, merge A first, then branch B.

```bash
git switch main
git pull --ff-only
git switch -c feat/24-effects-grid
```

## 3. Commits

[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`, in the imperative, in
English. The body says why. Each commit builds on its own.

```
feat(studio): effects as a ruled grid

One box per category, so that each group reads as one.

Closes #24
```

## 4. Checks before sharing

```bash
pnpm install --frozen-lockfile
pnpm --filter @diamotion/design check
pnpm typecheck
pnpm test
pnpm build
```

For a visible change, also look at it in dark and light, in a right-to-left language, and at phone width.
Follow [DESIGN.md](DESIGN.md) for anything that has a look.

## 5. Patches

A pull request is the normal route. Use a patch file when the author cannot push to the repository.

### Create

Commit first, then:

```bash
git fetch origin
git rebase origin/main
git format-patch origin/main -o patches/
```

This writes one numbered file per commit. Do not redirect `--stdout` into a file from Windows PowerShell: it
can change the encoding and damage the patch. Do not commit the `patches/` folder.

Send with the patch: the issue number, the commit of `main` it is based on, what was tested and what was not.

### Apply

```bash
git switch main
git pull --ff-only
git switch -c feat/24-effects-grid
git am --whitespace=error path/to/0001-name.patch
git push -u origin feat/24-effects-grid
```

Apply several files in number order. If `git am` stops, run `git am --abort` and ask the author to rebase, or
retry with `git am --3way` and resolve the conflict yourself. Run the checks in section 4 after applying.

## 6. Code review

Nothing reaches `main` without a pull request and passing CI.

**Author**

- Keeps the pull request small, about one idea. Split it when a reviewer cannot read it in one sitting.
- Fills in the template, links the issue with `Closes #<number>` and adds screenshots.
- Reads the whole diff once before asking for review.

**Reviewer**

| Check | Question |
|---|---|
| Purpose | Does it solve the issue, and nothing else? |
| Correctness | Empty, error and edge cases? Saved projects still open? |
| Design | Uses `@diamotion/design`? Dark, light, right-to-left, phone? |
| Access | Keyboard, focus ring, names for icon-only buttons? |
| Language | New text in every language? Code and documentation in English? |
| Privacy | New service, dependency or stored data? Is the privacy policy still true? |
| Tests and docs | Behaviour covered, documents updated? |

Label each comment `blocking:`, `suggestion:` or `nit:`. Only `blocking` comments stop the merge. Comment on the
code, not the person, and say what would make it right.

Merge with **Squash and merge**, using a Conventional Commit title, then delete the branch.

With a single maintainer, the maintainer reviews their own pull request against the table above after CI
passes. Once a second maintainer joins, require one approval.

## 7. Rules for AI assistants

- Read this file and [CONTRIBUTING.md](../CONTRIBUTING.md) before changing anything, and fetch the current `main`.
- Draft the issue text first. For a visible change, show a design and wait for approval.
- One patch per issue. Keep to what was asked, and report anything else found instead of changing it.
- Verify that the patch applies to a fresh clone and that the checks pass there.
- State plainly what was tested, what was not, and which translations still need a native reader.
- Never push, rewrite history or add secrets. Describe designs on their own terms, without naming other
  platforms or products' design systems.
