import { copyFile } from 'node:fs/promises';
import * as esbuild from 'esbuild';

const shared = {
  entryPoints: ['src/index.js'],
  bundle: true,
  platform: 'browser',
  target: 'es2020',
};

await esbuild.build({
  ...shared,
  format: 'esm',
  outfile: 'dist/fido2bank.mjs',
});

await esbuild.build({
  ...shared,
  format: 'iife',
  globalName: 'Fido2BankBundle',
  outfile: 'dist/fido2bank.js',
  footer: {
    js: 'globalThis.Fido2Bank=Fido2BankBundle.Fido2Bank;globalThis.Fido2BankError=Fido2BankBundle.Fido2BankError;',
  },
});

await copyFile('src/fido2bank.d.ts', 'dist/fido2bank.d.ts');
