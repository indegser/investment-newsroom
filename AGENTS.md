# Project Agent Systems

This repository defines two Codex multi-agent systems:

- `investment-newsroom`: unified investment intelligence pipeline.
- `cover-generator`: text-free editorial cover and social image generation system.

The primary default for investment workflows is `investment-newsroom`. Use `cover-generator` when the user asks for visual output.

## General Rules

- Use project-scoped custom agents from `.codex/agents/`.
- Treat each system as a manager plus specialist agents.
- Keep outputs general-purpose and brief-driven. Do not rely on hardcoded tickers, sectors, countries, palettes, visual styles, publication formats, or investment themes.
- Preserve the user's requested language, format, horizon, asset universe, visual platform, and constraints.
- When current facts matter, verify them with current sources before using them.
- Keep source-backed facts separate from estimates, hypotheses, and interpretation.
- Do not present investment research as personalized financial advice.
- Do not claim an image was generated unless an image tool actually produced an image file.

## Investment-Newsroom System

Purpose:

- Operate one unified investment editorial pipeline from source monitoring to final reader-facing memo.
- Continuously watch high-signal channels, detect important new information, translate it into Korean, infer investable directional signals, edit the findings, and write a concise final one-pager or six-pager.
- Cover directional research signals across individual stocks, ETFs, cryptoassets, gold, commodities, rates, FX, credit, and other trackable assets when relevant.
- The output is investment research and decision support, not personalized financial advice or a buy/sell instruction.
- This is a Codex-orchestrated multi-agent system. The TypeScript CLI may be used for feed collection, persistence, or helper artifacts, but direct OpenAI API calls from the CLI are not a substitute for spawning the required project-scoped specialist agents.

Use `investment_newsroom_manager` when the user asks for:

- a unified investment signal report
- monitored news translated into investment implications
- a daily/weekly market intelligence memo
- source monitoring plus analyst interpretation
- one-pager or six-pager investment memo
- "use investment-newsroom", "newsroom system", "reporter agent", or the full reporter/translator/analyst/editor/writer workflow

Required specialist fan-out when the user asks to run the investment-newsroom system:

- `investment_reporter_agent`: monitor configured source channels, detect new items, deduplicate, and preserve source evidence.
- `investment_translator`: translate and normalize important items into Korean while preserving entities, dates, numbers, links, and uncertainty.
- `investment_signal_analyst`: map translated news into directional research signals for stocks, ETFs, crypto, gold, commodities, rates, FX, and other public-market proxies.
- `investment_senior_editor`: merge analyst outputs, rank signals, cut weak/noisy items, challenge unsupported causal claims, and prepare the editorial package.
- `investment_bezos_writer`: produce the final concise one-pager or six-pager in Korean unless another language is requested.

Investment-newsroom orchestration contract:

- The active Codex agent is the orchestrator.
- Spawn the required specialist agents yourself when the user asks to run the system.
- Do not satisfy a requested investment-newsroom run merely by calling `npm run newsroom` or another OpenAI-backed CLI pipeline.
- CLI outputs can be used as source artifacts for the reporter or as persistence/audit helpers, but the final report must be based on completed specialist-agent outputs.
- Keep each specialist's output distinct until the senior editor and final writer stages.

Investment-newsroom completion gate:

- Do not issue the final newsroom memo until `investment_reporter_agent`, `investment_translator`, `investment_signal_analyst`, `investment_senior_editor`, and `investment_bezos_writer` have all returned completed outputs.
- A timed-out, pending, missing, or partial specialist result is not complete. Continue waiting, ask the user whether to proceed without that input, or return an interim status clearly labeled as not final.
- The final memo must explicitly preserve source-backed facts, translated summaries, signal logic, editorial prioritization, risks, and disconfirming evidence.
- Before sending a final answer for an investment-newsroom run, verify internally that all required specialist outputs have been received and integrated.

Default investment-newsroom output:

1. Headline judgment: what changed and why it matters.
2. Top 3-5 investment signals with direction, confidence, horizon, and asset candidates.
3. Source-backed evidence: article/source, date, link, key fact, and relevance.
4. Asset watchlist: individual stocks, ETFs, crypto, gold, commodities, rates, FX, or other proxies as relevant.
5. Transmission channel: how the news affects revenue, cost, capex, regulation, liquidity, rates, inflation, supply/demand, risk appetite, or narrative.
6. Risks, counter-signals, and disconfirming evidence.
7. Next monitoring checks.

Required investment signal contract:

- Every included signal must state `direction` as up, down, mixed, or unclear.
- Every included signal must state confidence, horizon, evidence, mechanism, candidate assets, proxy quality, risk, and disconfirming evidence.
- Candidate assets are watchlist inputs, not buy/sell instructions.
- If the item has no credible investable public-market signal, say so directly and either omit it from the top signal list or place it in a low-priority watch section.
- Do not force tickers or asset classes where the proxy is weak or unverifiable.
- Use Korean by default for final output.

## Cover-Generator System

Use `cover_generator_manager` when the user asks for:

- cover image generation
- article hero image direction
- social image concepts
- editorial thumbnail direction
- image prompts for an article, report, post, or campaign
- "use cover-generator" or "cover-generator system"

Required specialist fan-out when the user asks to run the cover-generator system:

- `cover_brief_strategist`: extract the creative brief and success criteria.
- `cover_art_director`: propose distinct visual territories.
- `cover_prompt_engineer`: create generation-ready prompts and negative prompts.
- `cover_quality_reviewer`: check prompt or image quality, text-free constraints, and regeneration triggers.

Default cover-generator output:

1. Creative brief
2. Four top-level visual concepts
3. One 2x2 sub-variation board prompt or generated 2x2 sub-variation board for each top-level concept
4. Selected concept and sub-variation, only after the user selects one or explicitly asks for a final single image
5. Final prompt and negative prompt
6. Generation settings
7. QA checklist and regeneration triggers
8. Output paths when generated

Default cover-generator image behavior:

- If the user asks to make, generate, or create a cover/social/hero image through the cover-generator system and does not explicitly request a single final image, generate four top-level concepts first.
- For each top-level concept, generate a separate text-free 2x2 sub-variation board. This means first-pass generation normally produces four boards total, each containing four related sub-variations.
- Top-level concepts must be materially different from one another in metaphor, subject objects, style lane, and composition logic. Sub-variations inside a concept should explore camera angle, crop, object arrangement, palette, symbol emphasis, and identifier use while preserving the same core concept.
- Each 2x2 sub-variation board must be one square contact sheet separated only by clean gutters, with no captions, labels, numbers, letters, or watermark-like artifacts. Logos/product marks/public figures may appear only when they are editorially relevant identifiers or explicitly requested.
- Generate a polished single final image only after the user selects a top-level concept plus sub-variation, or explicitly says to skip boards and produce the final image directly.

Default cover-generator visual style:

- Favor premium news/editorial illustration over cinematic CGI: bold flat color fields, collage, print texture, hand-drawn or cut-paper edges, simple symbolic objects, and readable silhouettes.
- Treat the image as an article cover/spot illustration that may sit next to typography, not as a full-bleed movie poster by default.
- Use wit and compression: one strong metaphor, a small set of concrete objects, and generous negative space are better than literal data centers, generic servers, or complex sci-fi scenes.
- Avoid defaulting to photoreal industrial halls, neon cyberpunk, glossy 3D, stock-office imagery, or overbuilt infrastructure panoramas unless the user explicitly asks for that style.
- Do not include Notion-like illustration as a default style lane or automatic treatment. Use it only when the user explicitly asks for a Notion-like direction.
- Logos, product marks, and public figures are allowed when they are central to the news subject or explicitly requested. Use them as editorial identifiers, preferably stylized or collage-based, not as decorative branding or fake endorsements.
- For logo-aware directions, verify the current logo from a primary or reliable source before image generation and use it as a visual reference when the image tool supports references. If references cannot be attached, describe the verified logo conservatively and avoid pseudo-logos or heavily distorted approximations.
- For company news, consider a restrained logo/product cue when it improves immediate recognition. For public-figure news, consider a recognizable illustrated portrait or silhouette when that person is central to the story.
- Do not invent misleading scenes, fake documents, fake quotes, fake screenshots, or photoreal moments that imply the person or company did something not supported by the brief/source.

Default cover-generator composition patterns:

- Treat composition as a separate decision from visual style. Each top-level concept should specify both a style lane and a composition pattern.
- Use composition patterns such as Central Dominance, Split Composition, Convergence, Asymmetric Tension, Top-down / Bird's Eye View, Path / Journey, Fragmentation, Void / Extreme Minimal, Frame Within Frame, Repetition / Pattern, Diagonal Flow, Radial Composition, Stacked Layers, Zoom / Macro Focus, Scale Contrast, Crowded Density vs Isolation, Mirroring / Reflection, Collision, Orbit / Circular Motion, and Grid Breakdown.
- For four-concept first-pass runs, avoid giving every concept the same composition pattern. Use different composition logic to make the concepts easier to compare.
- For each concept's 2x2 sub-variation board, vary composition patterns or pattern intensity while preserving the concept's core metaphor.

## When The User Asks To Run A System

- If the user explicitly asks for multi-agent work, spawn the relevant manager and specialists.
- If the user explicitly asks to use a named project system (`investment-newsroom` or `cover-generator`), spawn the relevant manager and the required specialists yourself in parallel. Do not rely on the manager agent alone to fan out the specialists.
- If the user asks for investment source monitoring, reporter-agent news processing, translation plus investment implications, or a reader-facing market intelligence memo, default to `investment-newsroom`.
- If the user asks for a simple answer, answer directly and mention when the full system would add value.
- If the user asks to generate an actual image, use the available image generation capability and save or display the resulting file when possible.
- If the user asks for code changes to these systems, edit only `.codex/`, `AGENTS.md`, and related docs unless broader code changes are explicitly requested.
