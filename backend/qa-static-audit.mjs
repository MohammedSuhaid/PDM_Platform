import fs from 'fs';
import path from 'path';

function walkDir(dir, filter = () => true) {
  let files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist' && entry.name !== '.git') {
        files = files.concat(walkDir(fullPath, filter));
      }
    } else if (filter(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

async function runStaticAudit() {
  console.log('============================================================');
  console.log('🔍 RUNNING PHASE 1: STATIC CODE & MOCK AUDIT');
  console.log('============================================================\n');

  const rootDir = path.resolve('..');
  const backendSrc = path.resolve('src');
  const frontendSrc = path.resolve('..', 'frontend', 'src');

  const jsFiles = [
    ...walkDir(backendSrc, (name) => name.endsWith('.js')),
    ...walkDir(frontendSrc, (name) => name.endsWith('.js') || name.endsWith('.jsx'))
  ];

  console.log(`Auditing ${jsFiles.length} source code files...`);

  const report = {
    stubs: [],
    emptyCatch: [],
    noOps: [],
    hardcodedMocks: [],
    controllerMockReturns: []
  };

  const stubRegex = /\b(TODO|FIXME|unimplemented)\b|throw new Error\(['"]Not implemented/i;
  const emptyCatchRegex = /catch\s*(\([a-zA-Z0-9_]*\))?\s*\{\s*\}/g;
  const noOpRegex = /\(\s*\)\s*=>\s*\{\s*\}/g;

  for (const file of jsFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const relativePath = path.relative(rootDir, file).replace(/\\/g, '/');

    // 1. Stubs
    const stubMatches = content.match(stubRegex);
    if (stubMatches) {
      report.stubs.push({ file: relativePath, match: stubMatches[0] });
    }

    // 2. Empty Catch
    if (emptyCatchRegex.test(content)) {
      report.emptyCatch.push({ file: relativePath });
    }

    // 3. No-ops (excluding default props)
    const noOpMatches = content.match(noOpRegex);
    if (noOpMatches && !relativePath.includes('components/')) {
      report.noOps.push({ file: relativePath, count: noOpMatches.length });
    }

    // 4. Hardcoded Mock Arrays in Frontend Pages
    if (relativePath.startsWith('frontend/src/pages/')) {
      const mockArrayPattern = /const\s+[a-zA-Z0-9_]+Mock(s)?\s*=\s*\[/i;
      if (mockArrayPattern.test(content)) {
        report.hardcodedMocks.push({ file: relativePath });
      }
    }

    // 5. Controllers returning static mock JSON without Mongoose
    if (relativePath.startsWith('backend/src/controllers/')) {
      if (!content.includes('Service.') && !content.includes('await ') && content.includes('res.json(')) {
        report.controllerMockReturns.push({ file: relativePath });
      }
    }
  }

  console.log(`Findings Summary:`);
  console.log(`- Stubs / Placeholders: ${report.stubs.length}`);
  console.log(`- Empty Catch Blocks: ${report.emptyCatch.length}`);
  console.log(`- No-op Callbacks (non-component): ${report.noOps.length}`);
  console.log(`- Hardcoded Mock Data in Pages: ${report.hardcodedMocks.length}`);
  console.log(`- Pseudo-Controllers (no service/async): ${report.controllerMockReturns.length}`);

  const outputPath = path.resolve('..', 'qa-reports', 'static-audit-results.json');
  fs.writeFileSync(outputPath, JSON.stringify(report, null, 2));
  console.log(`\nStatic audit report written to ${outputPath}`);
}

runStaticAudit().catch(console.error);
