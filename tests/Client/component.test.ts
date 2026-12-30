import { createMachine } from '@zag-js/core';
import { afterEach, describe, expect, test } from 'vitest';
import { Component, Machine } from '../../Resources/Private/Client';
import partNaming from '../Fixtures/part-naming.json';

interface ProbeProps {
    id: string;
    label?: string;
}

const probeMachine = createMachine<{
    props: ProbeProps;
    state: 'idle';
    event: { type: 'PING' };
    action: string;
    effect: string;
}>({
    initialState: () => 'idle',
    states: { idle: {} },
});

class Probe extends Component<ProbeProps, { label: string | undefined }> {
    static componentName = 'probe';

    // a field initializer of the subclass: it only exists once `super()` returned
    calls: string[] = [];

    transformProps(props: ProbeProps) {
        this.calls.push('transformProps');
        return { ...props, label: `${props.label}!` };
    }

    initMachine(props: ProbeProps) {
        this.calls.push(`initMachine(${props.label})`);
        return new Machine(probeMachine, props);
    }

    initApi() {
        this.calls.push('initApi');
        return { label: this.machine.prop('label') };
    }

    render() {
        this.calls.push(`render(${this.api.label})`);
    }
}

let probe: Probe | undefined;

afterEach(() => {
    probe?.destroy();
    probe = undefined;
});

// the markers of a component are those of html-primitives, not the class Fluid exports
test.each(partNaming)(
    'a $componentName finds its $part part by the attribute the server renders',
    ({ componentName, part, rootId, attribute }) => {
        class Named extends Probe {
            static componentName = componentName;
        }
        const el = document.createElement('div');
        el.setAttribute(attribute, rootId);
        document.body.replaceChildren(el);

        probe = new Named({ id: rootId }).init();

        expect(probe.part(part)).toBe(el);
    }
);

describe('Component lifecycle', () => {
    test('nothing is built before init(), then the transformed props reach every step once', () => {
        probe = new Probe({ id: 'p1', label: 'raw' });

        expect(probe.calls).toEqual([]);
        for (const member of ['machine', 'api', 'markers', 'userProps'] as const) {
            expect(() => probe![member]).toThrow(`\`${member}\` was accessed before init()`);
        }

        probe.init();

        expect(probe.calls.slice(0, 4)).toEqual([
            'transformProps',
            'initMachine(raw!)',
            'initApi',
            'render(raw!)',
        ]);
        expect(probe.calls.filter(call => call === 'transformProps')).toHaveLength(1);
        expect(probe.userProps.label).toBe('raw!');
        expect(probe.markers.id).toBe('p1');
    });

    test('init() returns the instance, so a mount callback can return it directly', () => {
        probe = new Probe({ id: 'p1' });

        expect(probe.init()).toBe(probe);
    });

    test('a prop change and refresh() both connect a fresh api and render again', () => {
        probe = new Probe({ id: 'p1', label: 'raw' });
        probe.init();
        probe.calls.length = 0;

        probe.updateProps({ label: 'next' });
        // as on init, so a change goes through it too
        expect(probe.calls).toEqual(['transformProps', 'initApi', 'render(next!)']);

        probe.calls.length = 0;
        probe.refresh();
        expect(probe.calls).toEqual(['initApi', 'render(next!)']);
    });
});
