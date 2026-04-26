# Cover-Generator Multi-Agent System

`cover-generator` is a general-purpose editorial image system for cover, hero, thumbnail, and social images.

## Agents

- `cover_generator_manager`: scopes the image job, coordinates specialists, and integrates the final direction.
- `cover_brief_strategist`: extracts the creative problem, audience, platform, and constraints.
- `cover_art_director`: creates distinct visual territories.
- `cover_prompt_engineer`: writes image-generation-ready prompts and negative prompts.
- `cover_quality_reviewer`: reviews prompts or generated images against the brief.

## Standard Run Pattern

Use a prompt like:

```text
Use the cover-generator system. Create a text-free editorial cover direction for this article: [text].
Spawn brief, art direction, prompt, and QA specialists. Generate 3 directions and select one.
```

For actual image generation:

```text
Use the cover-generator system and generate four top-level concepts first.
For each concept, generate a separate 2x2 text-free sub-variation board.
Aspect ratio: [square/portrait/wide].
Style constraints: [brand, medium, tone, forbidden elements].
```

Generate a polished single final image only after the user selects a top-level concept plus sub-variation, or explicitly asks to skip board mode.

## Creative Principles

- Start from the brief and source material.
- Do not hardcode a fixed palette, layout, metaphor, or topic.
- Use concrete visual objects and a clear composition.
- Default to premium news/editorial illustration rather than cinematic CGI: bold color fields, collage, print grain, cut-paper or hand-drawn edges, simple symbolic objects, and strong silhouettes.
- Think article cover or spot illustration first. Leave room for surrounding typography when useful, and avoid solving every brief as a full-bleed industrial scene.
- Prefer one sharp metaphor with a few concrete objects over literal data centers, generic server racks, glossy 3D, or neon sci-fi complexity.
- Do not include Notion-like line illustration as a default style lane or automatic treatment. Use it only when the user explicitly asks for a Notion-like direction.
- Use real-world identifiers when editorially useful. Company logos, product shapes, and public-figure likenesses may appear if they are central to the article or requested by the user, especially in news-cover contexts.
- For logo-aware directions, first find a current logo reference from a primary or reliable source. Use that visual reference when generation tooling supports it; otherwise describe the verified logo accurately and avoid distorted pseudo-logos.
- Treat those identifiers carefully: stylize or collage them, avoid fake endorsements, avoid fake quotes/screenshots/documents, and keep source-backed facts separate from visual interpretation.
- Keep generated images text-free unless the user explicitly asks otherwise or a restrained logo/wordmark is an editorially necessary identifier.
- Avoid generic stock scenes, decorative-only gradients, fake UI, decorative logos, watermarks, and readable labels.
- Use four top-level concepts as the default first-pass structure. For each concept, use a 2x2 contact sheet of sub-variations unless the user explicitly requests a final single image. Optional style treatments should be applied within these concept boards rather than replacing the board structure.
- Separate style from composition. Each top-level concept should name a style lane and a composition pattern, then use the 2x2 sub-variation board to explore related composition variants.

## Composition Patterns

Use these as reusable composition options:

- Central Dominance: large central object, tiny scale figures or objects, strong focal point.
- Split Composition: two opposing sides, central tension line, contrasting color systems.
- Convergence: multiple paths or elements flowing toward one central point.
- Asymmetric Tension: off-center subject, large negative space, intentional imbalance.
- Top-down / Bird's Eye View: overhead map-like arrangement on a plane.
- Path / Journey: long perspective path toward a destination.
- Fragmentation: broken layers, floating pieces, deconstructed form.
- Void / Extreme Minimal: small subject in vast empty space.
- Frame Within Frame: subject enclosed in a window, document, portal, screen-like frame, or box.
- Repetition / Pattern: repeated elements in grid or rhythmic flow.
- Diagonal Flow: strong movement from one corner to another.
- Radial Composition: elements radiating from a central point.
- Stacked Layers: clear foreground, midground, background separation.
- Zoom / Macro Focus: close crop on a detail or texture.
- Scale Contrast: very large and very small objects together.
- Crowded Density vs Isolation: dense area contrasted with empty calm area.
- Mirroring / Reflection: symmetrical or reflected dual forms.
- Collision: large elements moving toward impact.
- Orbit / Circular Motion: elements rotating around a central core.
- Grid Breakdown: strict grid partially disrupted.

## Output Contract

The final package should include:

- Creative brief
- 4 top-level visual concepts
- 4 separate 2x2 sub-variation board prompts or generated boards
- Selected concept and sub-variation
- Final prompt
- Negative prompt
- Generation settings
- QA checklist and regeneration triggers
- Output paths when images are generated
