# evals

Reproducible evals for coding agents on real repos. Every run, answer and grade is in this repo, so you can check the numbers or run them on your own code.

## Do agents need memory to find code?

Agents were asked 14 "where is the code for X" questions about [brick](https://github.com/get-brickkit/brick), a 960-file TypeScript framework. Before the runs, every file written for agents was deleted: `CLAUDE.md`, `AGENTS.md` and `skills/`. Each question was asked cold, in a fresh headless Claude Code session, in three arms:

| arm | memory | runs | correct | mean tool calls | mean seconds | total cost |
| --- | --- | --- | --- | --- | --- | --- |
| `none` | no memory at all | 252 | 252 | 3.39 | 8.1 | $8.38 |
| `basic-memory` | notes in a memory server the agent can query | 252 | 252 | 3.75 | 7.8 | $9.97 |
| `injected` | the same notes pasted into the system prompt | 252 | 252 | 2.74 | 6.7 | $5.87 |

Each arm is 14 questions × 3 models (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`) × 2 efforts (medium, high) × 3 runs. Results are from 2026-12-20.

What the numbers say:

- **Memory was not needed to be right.** All 756 runs found the right file and symbol. With no memory, the median was 3 tool calls.
- **A memory server the agent has to ask was overhead.** The agent queried it in only 61 of 252 runs. Most of those calls listed projects; 15 searched the notes, and none read a note. The 11 extra tool definitions it adds to every prompt made the arm cost 19% more.
- **Injected notes helped a little.** Pasting the same notes into the prompt cut tool calls by 19%, time by 17% and cost by 30%. Accuracy stayed the same. Writing the notes cost one extra session: 60 seconds and $0.27.
- **High effort bought nothing here.** Every model got every question right at medium effort.

Per-model tables are in each arm's `summary.md`:
[none](results/2026-12-20-none/summary.md),
[basic-memory](results/2026-12-20-basic-memory/summary.md),
[injected](results/2026-12-20-injected/summary.md).
The notes the memory held are in [results/2026-12-20-memory](results/2026-12-20-memory).

## How a run works

The questions are written the way a ticket comes in, with no file names, for example: "Ops wants to keep chat messages longer before they are deleted. Where is the retention period configured, and what is its default value?" All 14 are in [tasks.json](tasks.json), with the commit they were checked against.

Every run is one `claude -p` call in an export of brick at that commit. The agent gets `Read`, `Grep` and `Glob`, and no Bash, so it cannot read anything outside the repo.

- `none` runs with `--safe-mode`, which turns off CLAUDE.md, memory, MCP servers, hooks and plugins.
- `basic-memory` adds a [basic-memory](https://github.com/basicmachines-co/basic-memory) MCP server, read-only. Because `--safe-mode` also drops MCP servers, this arm turns off settings, hooks, auto-memory and slash commands one by one.
- `injected` runs like `none`, with the notes passed in `--append-system-prompt`. This is how memory hooks hand recalled context to the agent.

The notes come from [seed.sh](seed.sh): one Sonnet session explores the repo and writes notes for "a future you". Its prompt never mentions the questions.

[grade.ts](grade.ts) marks a run correct when the final answer matches every regex in the task's `must` list, such as the file name and the symbol. It also reads each session's start event and marks the run `isolated` only if the agent saw the expected tools and MCP servers and no auto-memory. All 756 runs were isolated.

## Check the published results

You need [Bun](https://bun.sh).

```sh
bun grade.ts results/2026-12-20-none/results.json
```

This grades the stored answers again against `tasks.json` and prints the summary. Change a regex in `tasks.json` to tighten the grade and see what fails. Each row in `results.json` holds the full answer, the tool calls by name, time, cost and the `isolated` flag, so you can read any answer yourself.

## Run it yourself

You need Claude Code (tested with 2.1.352, which has `--safe-mode`), `git`, `jq`, Bun, and [uv](https://docs.astral.sh/uv/) for the `basic-memory` arm. Runs use your own Claude login or API key and cost what the table above shows.

```sh
./run.sh                         # no-memory arm, 252 runs
./seed.sh                        # write the memory notes once
ARM=basic-memory ./run.sh
ARM=injected ./run.sh
bun grade.ts runs/<date>-<arm>   # writes results.json and summary.md
```

Settings are environment variables: `MODELS` (default `"opus sonnet haiku"`), `EFFORTS` (`"medium high"`), `REPS` (`3`), `PARALLEL` (`6`) and `OUT`. Stopped runs resume: a run with a finished result is skipped. For a quick try, use `MODELS=haiku EFFORTS=medium REPS=1 ./run.sh`, which is 14 runs for about $0.03.

## Use your own repo

Copy `tasks.json` and change:

- `repo` and `commit`: the repo to clone and the commit to test.
- `strip`: paths to delete first, such as your agent docs.
- `tasks`: each with an `id`, a `prompt`, and `must`, a list of case-insensitive regexes that a correct answer has to match.

Then run `TASKS=my-tasks.json ./run.sh` and `TASKS=my-tasks.json bun grade.ts runs/<dir>`.

Find each answer by hand before you run anything, and read some answers after. Here, one answer key first listed one place in the code where there were two. A regex can also pass an answer that names the right file for the wrong reason.

## Limits

- These are lookup questions. Finding the code is the first step of a change, not the change.
- brick is strict: lint puts each kind of code in a file with its suffix, such as `*.listener.ts` and `*.table.ts`. A repo with less structure may give different numbers. Running this eval on such a repo is the test that matters next.
- One memory tool and one set of notes. A memory built over months of real sessions could hold more than one exploring session wrote.
- Hosted memory services such as supermemory were not tested. They need an account and send your code to their servers.

## License

MIT
