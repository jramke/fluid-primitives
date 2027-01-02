#!/usr/bin/env node

// Copies the rules PHP reads out of the contract of html-primitives: when a part has which attribute
// before the client hydrates it. Run it again when you update html-primitives, or add a primitive.
import { readdirSync, readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';

// Fluid renders these another way than Zag: the proxy finds its viewport in the browser only
const OWN = new Set(['navigationMenu.viewportProxy']);

const contract = JSON.parse(
    readFileSync(fileURLToPath(import.meta.resolve('html-primitives/contract.json')), 'utf8')
);

const primitives = readdirSync(new URL('../Resources/Private/Primitives/', import.meta.url))
    .map(folder => folder[0].toLowerCase() + folder.slice(1))
    .filter(name => name in contract.components);

const firstState = {};
for (const name of primitives.toSorted()) {
    const { defaults, parts } = contract.components[name];
    firstState[name] = { ...(defaults && { defaults }), parts: {} };
    for (const [part, { firstState: attributes }] of Object.entries(parts)) {
        const rules = Object.entries(attributes)
            // without a condition the template writes the attribute itself
            .filter(([, rule]) => rule.when || rule.oneOf)
            .map(([attribute, { value, off, when, oneOf }]) => [
                attribute,
                { value, off, when, oneOf: oneOf?.map(({ value, when }) => ({ value, when })) },
            ]);
        if (rules.length > 0 && !OWN.has(`${name}.${part}`))
            firstState[name].parts[part] = Object.fromEntries(rules);
    }
}

const file = new URL('../Resources/Private/Contract/first-state.json', import.meta.url);
writeFileSync(file, JSON.stringify(firstState, null, 4) + '\n');
