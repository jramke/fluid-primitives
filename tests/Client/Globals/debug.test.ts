import { debug } from 'html-primitives';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { mount, mountAll, mountWithin } from '../../../Resources/Private/Client/src/lib';

const frame = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)));

const globals = (data: object) =>
    `<script type="application/json" data-fluid-primitives>${JSON.stringify({ globals: data })}</script>`;

// a component that looks different once it is mounted, which is what the checks report
const widget = (id: string) =>
    `<script type="application/json" data-html-primitives>${JSON.stringify({
        components: { 'ui:widget': { [id]: { props: { id } } } },
    })}</script><div data-widget-root="${id}" data-state="closed"></div>`;

const mountWidgets = () =>
    mountAll('ui:widget', ({ part }) => part('root')?.setAttribute('data-state', 'open'));

const states = () =>
    [...document.querySelectorAll('[data-widget-root]')].map(el => el.getAttribute('data-state'));

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
    // the switch of html-primitives as on a fresh page: neither turned on nor off
    delete (globalThis as any)[Symbol.for('html-primitives')]?.debug;
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(async () => {
    document.body.innerHTML = '';
    await frame();
    debug(false);
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
});

describe('the debug global', () => {
    test('turns the checks on in a production build, for the first mount too', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        document.body.innerHTML = globals({ debug: true }) + widget('a');
        mountWidgets();
        await frame();

        expect(states()).toEqual(['open']);
        expect(warn).toHaveBeenCalledWith(
            expect.stringContaining('ui:widget "a" looked different')
        );
        expect(window.htmlPrimitives).toBeDefined();
    });

    test('turns them off in a development build', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        document.body.innerHTML = globals({ debug: false }) + widget('b');
        mountWidgets();
        await frame();

        expect(states()).toEqual(['open']);
        expect(warn).not.toHaveBeenCalled();
        expect(window.htmlPrimitives).toBeUndefined();
    });

    test('counts for the components it arrives with, after a page without globals', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        mountWidgets();
        expect(window.htmlPrimitives).toBeUndefined();

        document.body.innerHTML = globals({ debug: true }) + widget('c');
        await frame();

        expect(states()).toEqual(['open']);
        expect(warn).toHaveBeenCalledWith(
            expect.stringContaining('ui:widget "c" looked different')
        );
    });

    test('counts for the components mountWithin() starts right away', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        mountWidgets();

        document.body.innerHTML = globals({ debug: true }) + widget('d');
        mountWithin(document.body);
        expect(states()).toEqual(['open']);
        await frame();

        expect(warn).toHaveBeenCalledWith(
            expect.stringContaining('ui:widget "d" looked different')
        );
    });

    test('leaves a later debug() call alone', () => {
        vi.stubEnv('NODE_ENV', 'production');
        document.body.innerHTML = globals({ debug: false });
        mountWidgets();
        debug();
        mountWidgets();

        expect(window.htmlPrimitives).toBeDefined();
    });

    test('shows why mount() of a rootId without hydration data returns undefined', () => {
        vi.stubEnv('NODE_ENV', 'production');
        document.body.innerHTML = globals({ debug: true });

        expect(mount('ui:widget', 'nope', () => undefined)).toBeUndefined();
        expect(warn).toHaveBeenCalledWith(
            expect.stringContaining('no hydration data for ui:widget "nope"')
        );
    });
});
