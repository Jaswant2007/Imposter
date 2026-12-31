import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';

const engineOut = path.join(root, 'c_engine', isWin ? 'bst_engine.exe' : 'bst_engine');
const testOut = path.join(root, 'c_engine', isWin ? 'test_bst.exe' : 'test_bst');
const bstSrc = path.join(root, 'c_engine', 'bst.c');
const mainSrc = path.join(root, 'c_engine', 'main.c');
const testSrc = path.join(root, 'c_engine', 'test_bst.c');

const flags = ['-std=c11', '-O2', '-Wall', '-Wextra'];
if (isWin) flags.push('-static');

execFileSync('gcc', [...flags, '-o', engineOut, bstSrc, mainSrc], { stdio: 'inherit' });
execFileSync('gcc', [...flags, '-o', testOut, bstSrc, testSrc], { stdio: 'inherit' });
console.log('Built C BST engine and tests successfully.');
