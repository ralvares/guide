# Start here

## 1. Create the new repository

```bash
mkdir security-prep-kit && cd security-prep-kit
git init -b main
# copy CLAUDE.md and the docs/ folder from this zip into this folder
git add CLAUDE.md docs/
git commit -m "Add Prep Kit specification"
```

Create the empty repository on GitHub (or your internal Git host) whenever you like and push; nothing needs it until step 9.

## 2. Open Claude Code in the folder

```bash
claude
```

It reads `CLAUDE.md` automatically.

## 3. Run the build plan, one prompt per step

Paste these one at a time. After each, check the "Done when" line yourself, then send the next.

1. `Read CLAUDE.md and all four files in docs/. Then do step 0 of section 13 in docs/build-spec.md.`
2. `Do step 1.` — review the schemas carefully: they get frozen.
3. `Do step 2.`
4. `Do step 3.`
5. `Do step 4.` — review the JSON output carefully: the joins get frozen.
6. `Do step 5.` — open `npm run dev` and click through.
7. `Do step 6.`
8. `Do step 7.`
9. `Do step 8.`
10. `Do step 9.` — only when you are happy locally.

If a step goes wrong: `git reset --hard` to the previous step's commit and say `Redo step <n>, and this time …`.

## 4. After the build

The engine is frozen. Content arrives as YAML in pull requests, drafted with the authoring skill:

`Use the knowledge-graph-author skill in expand mode with the seed vulnerability-management/what-to-fix-first.`

Earlier labs (for example from openshift-security-framework) are added as links in `content/learn/labs.yaml`, never copied.
