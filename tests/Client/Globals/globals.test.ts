import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { getGlobal, getGlobals } from '../../../Resources/Private/Client/src/lib';
import { warn } from '../../../Resources/Private/Client/src/lib/debug';

function setGlobals(globals: Record<string, unknown> | undefined) {
    window.FluidPrimitives = { globals };
}

function removeFluidPrimitives() {
    // @ts-expect-error a page without a component or a global read has no object at all
    delete window.FluidPrimitives;
}

beforeEach(() => {
    document.body.innerHTML = '';
    removeFluidPrimitives();
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('getGlobal', () => {
    beforeEach(() => {
        setGlobals({
            locale: 'de-DE',
            'dotted.key': 'literal',
            dotted: { key: 'nested' },
            lightbox: {
                icons: { close: '<svg/>' },
                list: [{ name: 'first' }, { name: 'second' }],
            },
            empty: {},
            nothing: null,
        });
    });

    test('reads a top level key', () => {
        expect(getGlobal('locale')).toBe('de-DE');
    });

    test('walks nested objects with a dot path', () => {
        expect(getGlobal('lightbox.icons.close')).toBe('<svg/>');
        expect(getGlobal('lightbox.icons')).toEqual({ close: '<svg/>' });
    });

    test('walks into arrays by index', () => {
        expect(getGlobal('lightbox.list.1.name')).toBe('second');
    });

    test('prefers a key that literally contains a dot', () => {
        expect(getGlobal('dotted.key')).toBe('literal');
    });

    test('keeps null and empty values', () => {
        expect(getGlobal('nothing', 'fallback')).toBeNull();
        expect(getGlobal('empty')).toEqual({});
    });

    test('returns undefined or the fallback for a missing path and never throws', () => {
        expect(getGlobal('missing')).toBeUndefined();
        expect(getGlobal('lightbox.missing.deeper')).toBeUndefined();
        expect(getGlobal('locale.deeper')).toBeUndefined();
        expect(getGlobal('nothing.deeper', 'x')).toBe('x');
        expect(getGlobal('missing', 42)).toBe(42);
        expect(getGlobal('lightbox.icons.toString')).toBeUndefined();
    });

    test('works without window.FluidPrimitives', () => {
        removeFluidPrimitives();

        expect(getGlobals()).toBeNull();
        expect(getGlobal('locale')).toBeUndefined();
        expect(getGlobal('locale', 'en')).toBe('en');
    });
});

describe('the warnings of the library', () => {
    test('show in the console with the debug global only', () => {
        const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});

        setGlobals({ debug: false });
        warn('hidden');
        setGlobals({});
        warn('hidden');
        removeFluidPrimitives();
        warn('hidden');
        setGlobals({ debug: true });
        warn('visible');

        expect(spy.mock.calls).toEqual([['[fluid-primitives] visible']]);
    });
});
