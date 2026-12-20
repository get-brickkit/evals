// bun grade.ts runs/<dir>                  grade raw streams, write results.json + summary.md next to them
// bun grade.ts results/<dir>/results.json  re-grade published answers against tasks.json, print only
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

type Task = { id: string; must: string[] };
type Row = {
  arm: string; model: string; effort: string; task: string; rep: string;
  isolated: boolean; finished: boolean; correct: boolean; missing: string[];
  toolCalls: number; tools: Record<string, number>; seconds: number; costUsd: number; answer: string;
};

const input = process.argv[2];
if (!input) throw new Error("usage: bun grade.ts <runs dir | results.json>");
const tasks: Task[] = JSON.parse(readFileSync(join(import.meta.dir, process.env.TASKS ?? "tasks.json"), "utf8")).tasks;

const grade = (task: string, answer: string) => {
  const must = tasks.find((t) => t.id === task)?.must;
  if (!must) throw new Error(`unknown task ${task}`);
  return must.filter((re) => !new RegExp(re, "i").test(answer));
};

let rows: Row[];
if (input.endsWith(".json")) {
  rows = (JSON.parse(readFileSync(input, "utf8")) as Row[]).map((r) => {
    const missing = grade(r.task, r.answer);
    return { ...r, missing, correct: r.finished && missing.length === 0 };
  });
} else {
  // runs/2026-12-20-injected → injected; a bare date is the no-memory arm
  const arm = basename(input).replace(/^\d{4}-\d{2}-\d{2}-?/, "") || "none";
  rows = readdirSync(input).filter((f) => f.endsWith(".jsonl")).map((f) => {
    const [model, effort, task, rep] = f.replace(/\.jsonl$/, "").split("-") as [string, string, string, string];
    const events = readFileSync(join(input, f), "utf8").split("\n").flatMap((l) => {
      try { return [JSON.parse(l)]; } catch { return []; }
    });
    const init = events.find((e) => e.type === "system" && e.subtype === "init");
    const result = events.find((e) => e.type === "result");
    const uses = events.filter((e) => e.type === "assistant")
      .flatMap((e) => e.message?.content ?? []).filter((c: { type: string }) => c.type === "tool_use");
    const tools: Record<string, number> = {};
    for (const u of uses) tools[u.name] = (tools[u.name] ?? 0) + 1;
    // drop the local checkout prefix so published answers carry repo paths only
    const answer: string = (result?.result ?? "").replace(/\/[^\s`'"()]*\/work\/[^\s`'"()/]+(\/?)/g, (_, slash) => (slash ? "" : "."));
    const finished = !!result && !result.is_error;
    const missing = grade(task, answer);
    return {
      arm,
      model, effort, task, rep,
      // the session saw Read, Grep and Glob, no auto-memory, and an MCP server only in the basic-memory arm
      isolated: !!init && init.tools.filter((t: string) => !t.startsWith("mcp__memory__")).sort().join() === "Glob,Grep,Read" && !init.memory_paths &&
        (arm === "basic-memory"
          ? init.mcp_servers.length === 1 && init.mcp_servers[0].name === "memory" && init.mcp_servers[0].status === "connected"
          : init.mcp_servers.length === 0),
      finished, correct: finished && missing.length === 0, missing,
      toolCalls: uses.length, tools,
      seconds: (result?.duration_ms ?? 0) / 1000, costUsd: result?.total_cost_usd ?? 0, answer,
    };
  });
}
rows.sort((a, b) => `${a.task}${a.model}${a.effort}${a.rep}`.localeCompare(`${b.task}${b.model}${b.effort}${b.rep}`));

const memoryCalls = (r: Row) => Object.entries(r.tools).reduce((a, [k, n]) => a + (k.startsWith("mcp__memory__") ? n : 0), 0);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const lines = [
  `${[...new Set(rows.map((r) => r.arm))].join(", ")}: ${rows.length} runs, ${rows.filter((r) => r.correct).length} correct, ${rows.filter((r) => !r.isolated).length} not isolated, ${rows.filter((r) => !r.finished).length} unfinished, $${rows.reduce((a, r) => a + r.costUsd, 0).toFixed(2)} total`,
  "",
  "| model | effort | correct | median tool calls (max) | median memory calls | median seconds | cost per run |",
  "| --- | --- | --- | --- | --- | --- | --- |",
];
for (const model of [...new Set(rows.map((r) => r.model))]) {
  for (const effort of [...new Set(rows.map((r) => r.effort))]) {
    const rs = rows.filter((r) => r.model === model && r.effort === effort);
    if (!rs.length) continue;
    lines.push(`| ${model} | ${effort} | ${rs.filter((r) => r.correct).length}/${rs.length} | ${median(rs.map((r) => r.toolCalls))} (${Math.max(...rs.map((r) => r.toolCalls))}) | ${median(rs.map(memoryCalls))} | ${median(rs.map((r) => r.seconds)).toFixed(1)} | $${(rs.reduce((a, r) => a + r.costUsd, 0) / rs.length).toFixed(4)} |`);
  }
}
lines.push("", "| task | correct | median tool calls (min to max) |", "| --- | --- | --- |");
for (const t of tasks) {
  const rs = rows.filter((r) => r.task === t.id);
  if (!rs.length) continue;
  const calls = rs.map((r) => r.toolCalls);
  lines.push(`| ${t.id} | ${rs.filter((r) => r.correct).length}/${rs.length} | ${median(calls)} (${Math.min(...calls)} to ${Math.max(...calls)}) |`);
}
const wrong = rows.filter((r) => !r.correct || !r.isolated);
if (wrong.length) {
  lines.push("", "Wrong, unfinished or not isolated:", "");
  for (const r of wrong) lines.push(`- ${r.model} ${r.effort} ${r.task} ${r.rep}: ${!r.isolated ? "NOT ISOLATED " : ""}${!r.finished ? "unfinished" : `missing ${r.missing.join(", ")}`}`);
}
const summary = lines.join("\n") + "\n";
console.log(summary);

// re-grading published results only prints; grading raw runs writes the files
if (!input.endsWith(".json")) {
  writeFileSync(join(input, "results.json"), JSON.stringify(rows, null, 1) + "\n");
  writeFileSync(join(input, "summary.md"), summary);
}
