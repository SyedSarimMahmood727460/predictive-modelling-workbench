import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { promises as fs } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";

function parseArgs(argv) {
  const args = {
    datasetId: "",
    inputDir: "",
    output: "",
    previewRows: 12
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    const next = argv[i + 1];

    if (token === "--dataset-id" && next) {
      args.datasetId = next;
      i += 1;
      continue;
    }
    if (token === "--input-dir" && next) {
      args.inputDir = next;
      i += 1;
      continue;
    }
    if (token === "--output" && next) {
      args.output = next;
      i += 1;
      continue;
    }
    if (token === "--preview-rows" && next) {
      const parsed = Number(next);
      if (Number.isFinite(parsed) && parsed > 0) {
        args.previewRows = Math.round(parsed);
      }
      i += 1;
      continue;
    }
  }

  if (!args.datasetId || !args.inputDir || !args.output) {
    throw new Error(
      "Usage: node scripts/build-dataset-snapshot.mjs --dataset-id <id> --input-dir <dir> --output <file> [--preview-rows 12]"
    );
  }

  return args;
}

function parseTickValue(row) {
  const columns = row.split(",");
  const ticks = columns[0]?.trim() ?? "";
  const value = columns.slice(1).join(",").trim();
  return { ticks, value };
}

async function scanCsv(filePath, previewLimit) {
  const stream = createReadStream(filePath, { encoding: "utf8" });
  const rl = createInterface({ input: stream, crlfDelay: Infinity });

  let rowCountApprox = 0;
  let minValue = null;
  let maxValue = null;
  const preview = [];

  for await (const rawLine of rl) {
    const line = rawLine.trim();
    if (!line) continue;

    rowCountApprox += 1;
    const parsed = parseTickValue(line);

    if (preview.length < previewLimit) {
      preview.push({ ticks: parsed.ticks, value: parsed.value });
    }

    const numeric = Number(parsed.value);
    if (Number.isFinite(numeric)) {
      minValue = minValue === null ? numeric : Math.min(minValue, numeric);
      maxValue = maxValue === null ? numeric : Math.max(maxValue, numeric);
    }
  }

  return {
    rowCountApprox,
    minValue,
    maxValue,
    preview
  };
}

async function main() {
  const { datasetId, inputDir, output, previewRows } = parseArgs(process.argv.slice(2));
  const root = process.cwd();
  const sourceDir = path.resolve(root, inputDir);
  const outputPath = path.resolve(root, output);

  const entries = await fs.readdir(sourceDir, { withFileTypes: true });
  const csvEntries = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".csv"))
    .sort((a, b) => a.name.localeCompare(b.name));

  const hash = createHash("sha1");
  const files = [];

  for (const entry of csvEntries) {
    const filePath = path.join(sourceDir, entry.name);
    const stat = await fs.stat(filePath);

    hash.update(entry.name);
    hash.update("|");
    hash.update(String(stat.size));
    hash.update("|");
    hash.update(String(stat.mtimeMs));
    hash.update("\n");

    const stats = await scanCsv(filePath, previewRows);

    files.push({
      name: entry.name,
      sizeBytes: stat.size,
      rowCountApprox: stats.rowCountApprox,
      minValue: stats.minValue,
      maxValue: stats.maxValue,
      preview: stats.preview
    });

    console.log(`scanned: ${entry.name}`);
  }

  const payload = {
    datasetId,
    generatedAt: new Date().toISOString(),
    source: {
      type: "csv-snapshot",
      directory: inputDir,
      signature: hash.digest("hex").slice(0, 16)
    },
    files
  };

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(payload, null, 2), "utf8");

  console.log(`snapshot written: ${outputPath}`);
  console.log(`files: ${files.length}`);
}

main().catch((error) => {
  console.error(error?.message || String(error));
  process.exit(1);
});
