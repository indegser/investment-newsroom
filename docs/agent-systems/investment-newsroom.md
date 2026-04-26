# Investment Newsroom Multi-Agent System

`investment-newsroom` is the unified Codex-orchestrated multi-agent system for this repository. It replaces the idea of separate reporter and analyst workflows with one editorial investment intelligence desk.

The goal is to continuously watch high-signal channels, translate important material into Korean, infer investable directional signals, edit the findings into a coherent package, and produce a concise one-pager or six-pager for readers.

This system is not the TypeScript CLI by itself. The CLI can collect feeds, persist state, and produce helper artifacts, but the multi-agent system runs when the Codex orchestrator spawns and coordinates the project-scoped agents below.

## Pipeline

```text
Reporter Agent
  -> Korean Translator
  -> Investment Signal Analyst
  -> Senior Editor
  -> Bezos-Style Writer
```

## Agents

- `investment_newsroom_manager`: scopes the run and coordinates the full newsroom pipeline.
- `investment_reporter_agent`: monitors configured source channels, finds new material, deduplicates, and preserves source evidence.
- `investment_translator`: translates and normalizes source material into Korean without adding unsupported investment claims.
- `investment_signal_analyst`: maps news into directional research signals for stocks, ETFs, crypto, gold, commodities, rates, FX, and other public-market proxies.
- `investment_senior_editor`: ranks signals, removes duplication, challenges weak claims, and prepares the editorial package.
- `investment_bezos_writer`: writes the final Korean one-pager or six-pager in a concise executive memo style.

## Standard Run Pattern

Use a prompt like:

```text
Use the investment-newsroom system.
Watch the configured sources for [topic/source universe/time window].
Translate important items into Korean.
Map them to directional signals across stocks, ETFs, crypto, gold, commodities, rates, and FX.
Produce a one-pager for a busy investment reader.
```

## Codex Orchestration Contract

When the user asks to run `investment-newsroom`, the active Codex agent acts as the orchestrator.

The orchestrator must:

- Spawn the required specialist agents rather than replacing them with direct OpenAI API calls.
- Use CLI outputs such as `npm run reporter` or `npm run newsroom` only as source/context artifacts when useful.
- Preserve each specialist's output as a distinct input to the final synthesis.
- Enforce the completion gate before producing a final memo.
- Label any missing or timed-out specialist result as partial instead of silently filling the gap.

Recommended sequence:

```text
1. Spawn investment_reporter_agent.
2. When reporter output is available, provide it to investment_translator.
3. Provide reporter + translator outputs to investment_signal_analyst.
4. Provide reporter + translator + analyst outputs to investment_senior_editor.
5. Provide senior editor package to investment_bezos_writer.
6. The orchestrator performs final sanity checks and returns the final memo.
```

Parallelism:

- The reporter may run source collection in parallel by source/topic.
- Translation can run in parallel by item batch after reporter output exists.
- Signal analysis can run in parallel by topic or asset class after translated inputs exist.
- Senior editing and final writing are sequential gates.

For deeper research:

```text
Use the investment-newsroom system and produce a six-pager.
Audience: [reader].
Horizon: [intraday/weekly/monthly/structural].
Asset universe: [public equities, ETFs, crypto, macro assets, etc.].
Constraints: [language, sources, exclusions, risk lens].
```

## Completion Gate

Do not produce a final report until all required roles are complete:

- `investment_reporter_agent`
- `investment_translator`
- `investment_signal_analyst`
- `investment_senior_editor`
- `investment_bezos_writer`

If any role is pending, timed out, missing, or partial, return an interim status or ask whether to proceed with a clearly labeled partial report.

## Output Contract

The final one-pager should include:

- Headline judgment
- Top 3-5 signals
- Asset watchlist with direction, confidence, horizon, and proxy quality
- Key evidence with source links
- Main risks and disconfirming evidence
- Next monitoring checks

The final six-pager should include:

- Executive summary
- Situation narrative
- Evidence and signal analysis
- Asset implications across relevant public-market proxies
- Scenario map
- Risks and disconfirming evidence
- Monitoring plan
- Source footnotes

## Investment Signal Rules

- Signals are research inputs, not buy/sell instructions.
- Each signal must include evidence, mechanism, direction, confidence, horizon, candidate assets, proxy quality, and disconfirming evidence.
- If no credible public-market exposure exists, say so directly.
- Keep source-backed facts separate from interpretation.
- Prefer Korean final output unless the user requests otherwise.
