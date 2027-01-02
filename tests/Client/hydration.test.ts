import { createAnatomy } from '@zag-js/anatomy';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
    destroyComponentsWithin,
    getComponentInstance,
    getGlobals,
    getHydrationData,
    mount,
    mountAll,
    Template,
} from '../../Resources/Private/Client/src/lib';
import { partAttribute } from '../../Resources/Private/Client/src/lib/component-name';
import { getNestedComponents } from '../../Resources/Private/Client/src/lib/hydration';
import { getScopeKey, prepareItem } from '../../Resources/Private/Client/src/lib/nested-components';
import { Collapsible } from '../../Resources/Private/Primitives/Collapsible/Collapsible';
import partNaming from '../Fixtures/part-naming.json';
import { componentOf } from './component-of';

// Mounting, the instances and the hydration data of the components are those of html-primitives, tested
// there. These tests cover what Fluid adds: namespaced names with a class of their own, its own
// data block and the nested components of a stencil.

const field = (id: string, props: object = {}) => ({ props: { id, ids: {}, ...props } });

const block = (attribute: string, data: object) =>
    `<script type="application/json" ${attribute}>${JSON.stringify(data)}</script>`;

// a page of its own: the hydration data of the components, and Fluid's block if given
function seed(components: Record<string, object>, fluid?: object) {
    delete (globalThis as Record<symbol, unknown>)[Symbol.for('html-primitives')];
    window.FluidPrimitives = undefined as never;
    document.head.innerHTML =
        block('data-html-primitives', { components }) +
        (fluid ? block('data-fluid-primitives', fluid) : '');
}

beforeEach(() => {
    document.body.innerHTML = '';
    seed({});
});

describe('mounting components', () => {
    test('a class mounts under any name, with the props of the server or what a callback makes of them', () => {
        seed({
            'ui:collapsible': { c1: field('c1', { defaultOpen: true }) },
            'primitives:collapsible': { c2: field('c2') },
            'app:collapsible': { c3: { ...field('c3', { defaultOpen: true }), autoMount: false } },
        });
        document.body.innerHTML = ['c1', 'c2', 'c3']
            .map(id => `<div data-collapsible-root="${id}"></div>`)
            .join('');

        mountAll('ui:collapsible', Collapsible);
        mountAll('primitives:collapsible', Collapsible, ({ props }) =>
            new Collapsible({ ...props, defaultOpen: props.id === 'c2' }).init()
        );
        mountAll('app:collapsible', Collapsible);
        expect(getComponentInstance('app:collapsible', 'c3')).toBeUndefined();
        const mounted = mount('app:collapsible', 'c3', Collapsible);

        const open = (name: string, id: string) =>
            getComponentInstance<Collapsible>(name, id)?.api.open;
        expect(open('ui:collapsible', 'c1')).toBe(true);
        expect(open('primitives:collapsible', 'c2')).toBe(true);
        expect(open('app:collapsible', 'c3')).toBe(true);
        expect(mounted).toBe(getComponentInstance('app:collapsible', 'c3'));
    });

    test('a component without a root element is destroyed once the last of its parts left the page, its portaled content too', async () => {
        seed({ 'ui:collapsible': { c1: field('c1') } });
        // like a Popover: the trigger in the content, the content portaled to the end of the body
        document.body.innerHTML = `
            <section><button type="button" data-collapsible-trigger="c1">Toggle</button></section>
            <div data-portal><div data-collapsible-content="c1">Content</div></div>`;
        mountAll('ui:collapsible', Collapsible);
        const destroy = vi.spyOn(
            getComponentInstance<Collapsible>('ui:collapsible', 'c1')!,
            'destroy'
        );
        // the observer runs in a microtask, a removal is destroyed in the task after that
        const settled = async () => {
            await new Promise(resolve => setTimeout(resolve));
            await new Promise(resolve => setTimeout(resolve));
        };

        document.querySelector('section')!.remove();
        await settled();
        expect(destroy).not.toHaveBeenCalled();

        document.querySelector('[data-portal]')!.remove();
        await settled();
        expect(destroy).toHaveBeenCalledOnce();
    });

    test('a callback without an instance is told when its markup left, and runs again when it is back', async () => {
        seed({ 'ui:gallery': { g1: field('g1') } });
        document.body.innerHTML = '<div data-gallery-root="g1"></div>';
        const root = document.body.firstElementChild!;
        const signals: AbortSignal[] = [];
        mountAll('ui:gallery', ({ signal, selector }) => {
            expect(root.matches(selector('root'))).toBe(true);
            signals.push(signal);
        });
        const settled = async () => {
            await new Promise(resolve => setTimeout(resolve));
            await new Promise(resolve => setTimeout(resolve));
        };
        expect(signals.map(signal => signal.aborted)).toEqual([false]);

        root.remove();
        await settled();
        expect(signals.map(signal => signal.aborted)).toEqual([true]);

        document.body.append(root);
        await settled();
        expect(signals.map(signal => signal.aborted)).toEqual([true, false]);
    });

    test('a name needs its namespace', () => {
        expect(() => mountAll('collapsible', () => undefined)).toThrow(/namespace/);
    });
});

describe("Fluid's own data block", () => {
    test('combines the block of the cached content and the one of the uncached content, once', () => {
        document.head.innerHTML =
            block('data-fluid-primitives', {
                globals: { locale: 'en_US', debug: false },
                nestedComponents: {
                    'field-array:fa1:itemTemplate': [{ name: 'ui:field', id: 'f1' }],
                },
            }) + block('data-fluid-primitives', { globals: { debug: true }, nestedComponents: {} });

        expect(getGlobals()).toEqual({ locale: 'en_US', debug: true });
        expect(getNestedComponents('field-array:fa1:itemTemplate')).toEqual([
            { name: 'ui:field', id: 'f1' },
        ]);
        // later lookups use what the first one read, which took the blocks out of the page
        expect(document.head.innerHTML).toBe('');
    });

    test('reports a block that is no valid JSON, takes it out of the page and reads the others', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        document.head.innerHTML =
            '<script type="application/json" data-fluid-primitives>{"glob</script>' +
            block('data-fluid-primitives', { globals: { locale: 'de_DE' } });

        expect(getGlobals()?.locale).toBe('de_DE');
        expect(error).toHaveBeenCalledOnce();
        expect(document.head.innerHTML).toBe('');
    });
});

describe('the parts of an instance', () => {
    test.each(partNaming)(
        'names the $part part of $componentName exactly like the server renders it',
        ({ componentName, part, value, rootId, attribute, scopeKey }) => {
            const owner = componentOf(componentName, rootId);

            expect(partAttribute(componentName, part)).toBe(attribute);
            expect(owner.selector(part)).toBe(`[${attribute}="${rootId}"]`);
            expect(getScopeKey(owner, part, value)).toBe(scopeKey);
            // a Zag machine of your own finds the part by this name
            const { attr } = createAnatomy(componentName.replaceAll('.', '-'), [part]).build()[
                part
            ];
            expect(attr).toBe(attribute);
        }
    );

    test('keeps a quote or bracket of a root id inside the attribute selector', () => {
        const rootId = 'a"],[data-dialog-root';
        const own = document.createElement('div');
        own.setAttribute('data-dialog-root', rootId);
        const other = document.createElement('div');
        other.setAttribute('data-dialog-root', 'other');
        document.body.replaceChildren(other, own);

        expect(componentOf('dialog', rootId).parts('root')).toEqual([own]);
    });

    test('finds the parts of its own root id anywhere in the document, portaled content included', () => {
        document.body.innerHTML = `
            <div data-dialog-root="d1"><button id="inside" data-dialog-close-trigger="d1"></button></div>
            <div id="portal">
                <button id="portaled" data-dialog-close-trigger="d1"></button>
                <button id="other" data-dialog-close-trigger="d2"></button>
            </div>
        `;
        const dialog = componentOf('dialog', 'd1');

        expect(dialog.parts('closeTrigger').map(el => el.id)).toEqual(['inside', 'portaled']);
        expect(dialog.part('closeTrigger')?.id).toBe('inside');
        expect(dialog.part('closeTrigger', document.getElementById('portal')!)?.id).toBe(
            'portaled'
        );
        expect(dialog.part('closeTrigger', document.querySelector('[data-dialog-root]')!)?.id).toBe(
            'inside'
        );
    });
});

describe('the nested components of a cloned row', () => {
    test('get ids of their own in a clone made with the data of a mount callback', () => {
        seed(
            { 'ui:teamList': { t1: field('t1') }, 'primitives:field': { fld: field('fld') } },
            {
                nestedComponents: {
                    'team-list:t1:row-template': [{ name: 'primitives:field', id: 'fld' }],
                },
            }
        );
        document.body.innerHTML = `
            <template data-team-list-row-template="t1">
                <div data-team-list-row="t1"><p data-field-root="fld"></p></div>
            </template>`;
        let row: Template | undefined;
        mount('ui:teamList', 't1', data => {
            row = new Template(data, 'rowTemplate', { value: '7' });
        });

        expect(row!.part('row').dataset.value).toBe('7');
        const id = row!.querySelector('p')!.getAttribute('data-field-root')!;
        expect(id).not.toBe('fld');
        expect(getHydrationData('primitives:field', id)).toBeDefined();
    });

    // a FieldArray row (own part `item`) holding a Field, the way PHP renders it and records it
    const row = (value: string, fieldId: string) => `
        <div data-field-array-item="fa1" data-value="${value}">
            <div data-field-root="${fieldId}" data-name="people[${value}][name]">
                <label id="field:${fieldId}:label" data-field-label="${fieldId}"></label>
                <input id="field:${fieldId}:control" data-field-control="${fieldId}">
            </div>
            <button data-field-array-remove-trigger="fa1" data-value="${value}"></button>
        </div>
    `;
    const fieldEntry = (id: string, name: string) =>
        field(id, { name, ids: { control: `field:${id}:control` } });
    const attr = (el: Element, selector: string, name: string) =>
        el.querySelector(selector)!.getAttribute(name);

    test('prepareItem gives a cloned row its value and its nested Field a fresh id and hydration data', () => {
        seed(
            { 'primitives:field': { fld: fieldEntry('fld', 'people[][name]') } },
            {
                nestedComponents: {
                    'field-array:fa1:item-template': [{ name: 'primitives:field', id: 'fld' }],
                },
            }
        );
        document.body.innerHTML = `<template>${row('', 'fld')}</template>`;
        const clone = document.querySelector('template')!.content.firstElementChild!;
        const fieldArray = componentOf('fieldArray', 'fa1');

        prepareItem(fieldArray, clone, '3', 'itemTemplate');

        // the row's own parts take the value, the nested Field is another component's scope
        expect(clone.getAttribute('data-value')).toBe('3');
        expect(attr(clone, '[data-field-array-remove-trigger]', 'data-value')).toBe('3');
        expect(attr(clone, '[data-field-root]', 'data-value')).toBeNull();
        // every reference to the stencil's Field id follows it, ids included. The new id says
        // nothing about the value: the row moves, the id stays.
        expect(attr(clone, '[data-field-root]', 'data-field-root')).toBe('fld:1');
        expect(attr(clone, 'label', 'data-field-label')).toBe('fld:1');
        expect(attr(clone, 'input', 'data-field-control')).toBe('fld:1');
        expect(attr(clone, 'input', 'id')).toBe('field:fld:1:control');
        // the clone's hydration data is a copy, the stencil's stays for the next clone
        const fields = getHydrationData('primitives:field');
        expect(Object.keys(fields)).toEqual(['fld', 'fld:1']);
        expect(fields['fld:1'].props).toMatchObject({
            id: 'fld:1',
            name: 'people[3][name]',
            ids: { control: 'field:fld:1:control' },
        });
    });

    test('prepareItem remaps a rootId that also occurs inside an earlier segment of an id', () => {
        // `f` is also the first letter of the `field:` prefix
        seed(
            {
                'primitives:field': {
                    f: field('f', {
                        name: 'people[][name]',
                        ids: { control: 'field:f:control', description: 'contact-f' },
                    }),
                },
            },
            {
                nestedComponents: {
                    'field-array:fa1:item-template': [{ name: 'primitives:field', id: 'f' }],
                },
            }
        );
        document.body.innerHTML = `<template>${row('', 'f')}</template>`;
        const clone = document.querySelector('template')!.content.firstElementChild!;
        const fieldArray = componentOf('fieldArray', 'fa1');

        prepareItem(fieldArray, clone, '0', 'itemTemplate');

        expect(attr(clone, 'label', 'id')).toBe('field:f:1:label');
        expect(attr(clone, 'input', 'id')).toBe('field:f:1:control');
        // an id of the project's own that contains the rootId, joined by something else than `:`
        expect(getHydrationData('primitives:field', 'f:1')!.props.ids).toEqual({
            control: 'field:f:1:control',
            description: 'contact-f:1',
        });
    });

    test('every clone of a stencil gets ids no other clone has, whatever its value', () => {
        seed(
            { 'primitives:field': { fld: fieldEntry('fld', 'people[][name]') } },
            {
                nestedComponents: {
                    'field-array:fa1:item-template': [{ name: 'primitives:field', id: 'fld' }],
                },
            }
        );
        document.body.innerHTML = `<template>${row('', 'fld')}</template>`;
        const stencil = document.querySelector('template')!.content.firstElementChild!;
        const fieldArray = componentOf('fieldArray', 'fa1');
        const clone = (value: string) => {
            const el = stencil.cloneNode(true) as Element;
            prepareItem(fieldArray, el, value, 'itemTemplate');
            return attr(el, '[data-field-root]', 'data-field-root');
        };

        expect([clone('0'), clone('0'), clone('7')]).toEqual(['fld:1', 'fld:2', 'fld:3']);
        expect(Object.keys(getHydrationData('primitives:field'))).toEqual([
            'fld',
            'fld:1',
            'fld:2',
            'fld:3',
        ]);
    });

    test('prepareItem writes a value like $& literally instead of expanding it', () => {
        seed(
            { 'primitives:field': { fld: fieldEntry('fld', 'people[][name]') } },
            {
                nestedComponents: {
                    'field-array:fa1:item-template': [{ name: 'primitives:field', id: 'fld' }],
                },
            }
        );
        document.body.innerHTML = `<template>${row('', 'fld')}</template>`;
        const clone = document.querySelector('template')!.content.firstElementChild!;
        const fieldArray = componentOf('fieldArray', 'fa1');

        prepareItem(fieldArray, clone, '$&', 'itemTemplate');

        const fields = getHydrationData('primitives:field');
        expect(clone.getAttribute('data-value')).toBe('$&');
        expect(fields['fld:1'].props.name).toBe('people[$&][name]');
    });

    test('destroyComponentsWithin destroys what renders inside the element and forgets its data, nothing already detached elsewhere', () => {
        const collapsible = (id: string) => `
            <div data-collapsible-root="${id}">
                <button type="button" data-collapsible-trigger="${id}">Toggle</button>
            </div>`;
        seed({ 'primitives:collapsible': { c1: field('c1'), c2: field('c2'), c3: field('c3') } });
        document.body.innerHTML = `<section>${collapsible('c1')}</section>${collapsible('c2')}${collapsible('c3')}`;
        mountAll('primitives:collapsible', ({ props }) => new Collapsible(props as never).init());
        // detached to be moved somewhere else
        document.querySelector('[data-collapsible-root="c3"]')!.remove();

        destroyComponentsWithin(document.querySelector('section')!);

        const name = 'primitives:collapsible';
        expect(['c1', 'c2', 'c3'].map(id => Boolean(getComponentInstance(name, id)))).toEqual([
            false,
            true,
            true,
        ]);
        expect(Object.keys(getHydrationData(name))).toEqual(['c2', 'c3']);
    });
});
