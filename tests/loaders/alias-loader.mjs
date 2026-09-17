// 测试专用 ESM loader：把项目的 tsconfig 路径别名（@/*、@components/* 等）映射到 src/，
// 让 node --test 可以直接以 type-stripping 方式导入服务端 TS 模块做行为级测试。
// 补齐 bundler 风格的解析：别名映射、目录 → index.ts、无扩展名 → .ts/.tsx。
// 仅在 tests/ 内使用，不参与 Next 构建。
import { fileURLToPath } from "node:url";
import { stat } from "node:fs/promises";

const aliases = {
  "@/": "src/",
  "@components/": "src/components/",
  "@constants/": "src/constants/",
  "@utils/": "src/lib/",
  "@i18n/": "src/i18n/",
  "@assets/": "public/assets/",
};

const root = new URL("../../", import.meta.url).href;
const extensions = [".ts", ".tsx", ".mjs", ".js"];

async function firstExistingFile(candidates) {
  for (const candidate of candidates) {
    try {
      if ((await stat(fileURLToPath(candidate))).isFile()) return candidate;
    } catch {
      // try next
    }
  }
  return null;
}

function bundlerCandidates(url) {
  const base = url.replace(/\/$/, "");
  const results = [base];
  if (!/\.[a-z]+$/i.test(base.split("/").pop() || "")) {
    for (const extension of extensions) results.push(base + extension);
    for (const extension of extensions) results.push(`${base}/index${extension}`);
  }
  return results;
}

export async function resolve(specifier, context, nextResolve) {
  // 1) 项目别名 → src/ 下的绝对路径
  for (const [alias, target] of Object.entries(aliases)) {
    if (!specifier.startsWith(alias)) continue;
    const mapped = new URL(target + specifier.slice(alias.length), root).href;
    const resolved = await firstExistingFile(bundlerCandidates(mapped));
    if (!resolved) return nextResolve(specifier, context);
    return nextResolve(
      resolved,
      context.parentURL ? { ...context, parentURL: undefined } : context
    );
  }
  // 2) 相对导入：默认解析失败时按 bundler 规则补扩展名/目录入口
  if (specifier.startsWith("./") || specifier.startsWith("../")) {
    try {
      return await nextResolve(specifier, context);
    } catch {
      if (!context.parentURL) throw new Error("relative import without parent URL");
      const parent = new URL(specifier, context.parentURL).href;
      const resolved = await firstExistingFile(bundlerCandidates(parent));
      if (!resolved) throw new Error(`Cannot resolve ${specifier} from ${context.parentURL}`);
      return nextResolve(resolved, context);
    }
  }
  return nextResolve(specifier, context);
}
