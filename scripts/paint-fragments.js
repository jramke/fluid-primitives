// Resources/Private/Paint/fragments.json: the paint code of vanilla-primitives, which PHP joins into the
// paint script of a page (Classes/Registry/PaintScriptBuilder.php). A copy in the package, since a TYPO3
// installation has no node_modules. `--check` fails when it differs from the installed vanilla-primitives.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const source = readFileSync(
    createRequire(import.meta.url).resolve('vanilla-primitives/paint/fragments.json'),
    'utf8'
);
const target = new URL('../Resources/Private/Paint/fragments.json', import.meta.url);

if (process.argv.includes('--check')) {
    let current = '';
    try {
        current = readFileSync(target, 'utf8');
    } catch {}
    if (current !== source) {
        console.error('Resources/Private/Paint/fragments.json is outdated: run `npm run paint`.');
        process.exit(1);
    }
} else {
    writeFileSync(target, source);
}
