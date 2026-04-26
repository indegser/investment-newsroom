import { defaultNewsroomOptions, runNewsroom } from "./newsroom";
import {
  parseSocialImageAspect,
  parseSocialImagePlatform,
  readSocialImageText,
  runSocialImagePipeline
} from "./socialImagePipeline";

async function main(): Promise<void> {
  const command = process.argv[2] || "newsroom";
  const args = process.argv.slice(3);
  const positionalArgs = args;

  if (!["image", "newsroom"].includes(command)) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  if (command === "newsroom") {
    await runNewsroomCommand(args);
    return;
  }

  if (command === "image") {
    await runImageCommand(args);
    return;
  }

}

function printUsage(): void {
  console.log("사용법:");
  console.log("  npm run image -- --platform instagram \"post text\"");
  console.log("  npm run image -- --input path/to/post.md --platform linkedin --generate --variants 3");
  console.log("  npm run newsroom -- --mock-openai");
  console.log("  npm run newsroom -- --topic ai_infrastructure --limit 5");
}

async function runNewsroomCommand(args: string[]): Promise<void> {
  const options = parseNewsroomArgs(args);
  const result = await runNewsroom(options);

  console.log(result.markdown);
  console.log("");
  console.log("Newsroom run complete");
  console.log(`Run ID: ${result.runId}`);
  console.log(`Fetched: ${result.reporter.fetchedCount}`);
  console.log(`New: ${result.reporter.newCount}`);
  console.log(`Scored: ${result.reporter.scoredCount}`);
  console.log(`Important: ${result.reporter.importantCount}`);
  console.log(`Markdown: ${result.markdownPath}`);
  console.log(`JSON: ${result.jsonPath}`);

  if (result.reporter.sourceErrors.length > 0) {
    console.log("");
    console.log("Source errors:");
    for (const error of result.reporter.sourceErrors) {
      console.log(`- ${error}`);
    }
  }
}

function parseNewsroomArgs(args: string[]) {
  const defaults = defaultNewsroomOptions();
  const result = {
    ...defaults,
    mockOpenAi: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--config") {
      result.configPath = args[index + 1];
      index += 1;
    } else if (arg === "--db") {
      result.dbPath = args[index + 1];
      index += 1;
    } else if (arg === "--output-dir") {
      result.outputDir = args[index + 1];
      index += 1;
    } else if (arg === "--topic") {
      Object.assign(result, { topicId: args[index + 1] });
      index += 1;
    } else if (arg === "--mock-openai") {
      result.mockOpenAi = true;
    } else if (arg === "--limit") {
      Object.assign(result, { maxItemsPerSource: Number(args[index + 1]) });
      index += 1;
    } else if (arg === "--min-score") {
      Object.assign(result, { minRelevanceScore: Number(args[index + 1]) });
      index += 1;
    } else if (arg === "--six-pager") {
      result.format = "six-pager";
    }
  }

  return result;
}

async function runImageCommand(args: string[]): Promise<void> {
  const options = parseImageArgs(args);
  const text = await readSocialImageText(options.inputPath, options.inlineText);
  const plan = await runSocialImagePipeline({
    text,
    platform: options.platform,
    aspect: options.aspect,
    generate: options.generate,
    model: options.model,
    quality: options.quality,
    variants: options.variants,
    mode: options.mode,
    only: options.only
  });

  console.log(`이미지 브리프: ${plan.outputMarkdownPath}`);
  console.log(`이미지 플랜: ${plan.outputJsonPath}`);
  console.log(`선택 콘셉트: ${plan.selectedConcept.title}`);
  console.log(`모델: ${plan.input.model}`);
  console.log(`사이즈: ${plan.prompt.size}`);
  if (plan.imagePaths.length > 0) {
    console.log("이미지:");
    for (const path of plan.imagePaths) {
      console.log(`- ${path}`);
    }
  } else {
    console.log("이미지 생성은 건너뜀. 실제 생성은 --generate를 붙여 실행한다.");
  }
}

function parseImageArgs(args: string[]): {
  inputPath?: string;
  inlineText?: string;
  platform?: "instagram" | "linkedin";
  aspect?: "square" | "portrait" | "wide";
  generate: boolean;
  model?: string;
  quality?: "low" | "medium" | "high";
  variants?: number;
  mode?: "direction" | "final";
  only?: string;
} {
  const positional: string[] = [];
  const result: ReturnType<typeof parseImageArgs> = { generate: false };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--generate") {
      result.generate = true;
    } else if (arg === "--final") {
      result.mode = "final";
    } else if (arg === "--direction") {
      result.mode = "direction";
    } else if (arg === "--mode") {
      const mode = args[index + 1];
      result.mode = mode === "direction" || mode === "final" ? mode : undefined;
      index += 1;
    } else if (arg === "--input") {
      result.inputPath = args[index + 1];
      index += 1;
    } else if (arg === "--platform") {
      result.platform = parseSocialImagePlatform(args[index + 1]);
      index += 1;
    } else if (arg === "--aspect") {
      result.aspect = parseSocialImageAspect(args[index + 1]);
      index += 1;
    } else if (arg === "--model") {
      result.model = args[index + 1];
      index += 1;
    } else if (arg === "--quality") {
      const quality = args[index + 1];
      result.quality = quality === "low" || quality === "medium" || quality === "high" ? quality : undefined;
      index += 1;
    } else if (arg === "--variants") {
      const variants = Number(args[index + 1]);
      result.variants = Number.isFinite(variants) ? variants : undefined;
      index += 1;
    } else if (arg === "--only") {
      result.only = args[index + 1];
      index += 1;
    } else {
      positional.push(arg);
    }
  }

  result.inlineText = positional.join(" ").trim();
  return result;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exitCode = 1;
});
