# Investment Newsroom

This repository now contains two systems:

- `investment-newsroom`: a Codex-orchestrated multi-agent investment intelligence desk.
- `cover-generator`: a text-free editorial cover and social image generation system.

Legacy analyst/reporting commands and agents have been removed.

## Commands

```bash
npm run newsroom -- --mock-openai
npm run newsroom -- --topic ai_infrastructure --limit 5
npm run image -- --platform instagram "post text"
npm run image -- --platform linkedin --generate --variants 3 "post text"
```

## Investment Newsroom Multi-Agent System

The primary investment workflow is the Codex-orchestrated `investment-newsroom` system:

```text
investment_reporter_agent
  -> investment_translator
  -> investment_signal_analyst
  -> investment_senior_editor
  -> investment_bezos_writer
```

Ask Codex to run it with a prompt like:

```text
Use the investment-newsroom system.
Watch the configured sources, translate important items into Korean,
map them into directional investment signals, and produce a one-pager.
```

The TypeScript `newsroom` command is a helper for feed ingestion, persistence, smoke testing, and artifact generation. It is not the real multi-agent system because it does not spawn project-scoped Codex agents.

```bash
npm run newsroom
npm run newsroom -- --topic ai_infrastructure --limit 5
npm run newsroom -- --six-pager
npm run newsroom -- --mock-openai --db memory/reporter/newsroom-test.sqlite
```

Live helper runs use `OPENAI_API_KEY`. Mock runs use deterministic keyword scoring and placeholder Korean summaries.

## Cover And Social Images

The preferred creative workflow is the Codex `cover-generator` system. The local TypeScript image command remains as a fallback/API workflow.

```bash
npm run image -- --platform instagram "post text"
npm run image -- --platform linkedin --generate --variants 3 "post text"
npm run image -- --platform instagram --generate --final "post text"
```

Image generation uses OpenAI's image API when `--generate` is set:

```bash
OPENAI_API_KEY=sk-...
```

Outputs are written under:

```text
memory/newsroom/
memory/social_images/
```

## Configuration

- Newsroom feed helper config: `config/reporter-sources.yaml`
- Project agent definitions: `.codex/agents/`
- System docs: `docs/agent-systems/`
