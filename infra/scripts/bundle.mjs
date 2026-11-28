// Bundles the backend's tsc output into one file per Lambda. esbuild can't emit decorator
// metadata, which Nest's dependency injection needs, so it bundles dist/*.js, not the sources.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const backend = join(root, '..', 'apps', 'backend');
const out = join(root, 'build');

const external = [
  '@aws-sdk/*', // provided by the Lambda runtime
  '@nestjs/microservices',
  '@nestjs/microservices/*',
  '@nestjs/websockets/*',
  '@fastify/static',
  'swagger-ui-dist', // read as files at runtime; copied next to the API bundle
];

rmSync(out, { recursive: true, force: true });
for (const [name, entry] of [
  ['api', 'lambda.js'],
  ['migrate', 'migrate-lambda.js'],
]) {
  await build({
    entryPoints: [join(backend, 'dist', entry)],
    outfile: join(out, name, 'index.js'),
    bundle: true,
    platform: 'node',
    target: 'node24',
    format: 'cjs',
    external,
    // Nest 12 is ESM-only and calls createRequire(import.meta.url), which CJS output lacks.
    define: { 'import.meta.url': '__import_meta_url' },
    banner: { js: "const __import_meta_url = require('node:url').pathToFileURL(__filename).href;" },
    logLevel: 'warning',
  });
}

const requireFromSwagger = createRequire(
  createRequire(join(backend, 'package.json')).resolve('@nestjs/swagger'),
);
const swaggerUi = dirname(requireFromSwagger.resolve('swagger-ui-dist/package.json'));
mkdirSync(join(out, 'api', 'node_modules'), { recursive: true });
cpSync(swaggerUi, join(out, 'api', 'node_modules', 'swagger-ui-dist'), {
  recursive: true,
  dereference: true,
});
console.log(`Bundled the API and migrate functions into ${out}`);
