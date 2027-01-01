import { expectTypeOf, test } from 'vitest';
import { mount, mountAll } from '../../Resources/Private/Client';
import { DatePicker } from '../../Resources/Private/Primitives/DatePicker/DatePicker';
import { Select } from '../../Resources/Private/Primitives/Select/Select';

// what `ui:types` writes for a template of your own, and for one that wraps a primitive, adds a prop and changes one
declare module 'fluid-primitives' {
    interface HydrationProps {
        'test:storeMap': { center: { lat: number; lng: number }; zoom?: number };
        'test:select': {
            disabled?: boolean;
            positioning?: any;
            required: string;
            searchUrl?: string;
        };
    }
}

// `tsc` checks these, nothing runs: no page has these components
test('a class types the props of its callback, the template adds what it declares itself', () => {
    mountAll('test:select', Select, ({ props }) => {
        expectTypeOf(props.disabled).toEqualTypeOf<boolean | undefined>();
        expectTypeOf(props.searchUrl).toEqualTypeOf<string | undefined>();
        expectTypeOf(props.required).toEqualTypeOf<string>();
        expectTypeOf(props.positioning).not.toBeAny();
        expectTypeOf(props.multiple).toEqualTypeOf<boolean | undefined>();
        // @ts-expect-error a function is not in the page
        void props.onValueChange;
        return new Select({ ...props, required: props.required === 'yes' }).init();
    });
    mountAll('test:datePicker', DatePicker, ({ props }) => {
        expectTypeOf(props.min).toEqualTypeOf<string | undefined>();
        return new DatePicker(props).init();
    });
    mountAll('test:select', Select, ({ props, optionalPart }) => {
        if (!optionalPart('list')) return;
        return new Select({ ...props, required: true }).init();
    });
    // @ts-expect-error the callback of a class returns the instance
    mountAll('test:select', Select, () => {});
    expectTypeOf(mount('test:select', 's1', Select)).toEqualTypeOf<Select | undefined>();
});

test('a name without a class has the props the template declares, or untyped ones', () => {
    mountAll('test:storeMap', ({ props, part }) => {
        expectTypeOf(props.id).toEqualTypeOf<string>();
        expectTypeOf(props.center.lat).toEqualTypeOf<number>();
        expectTypeOf(props.zoom).toEqualTypeOf<number | undefined>();
        expectTypeOf(part('canvas')).toEqualTypeOf<HTMLElement>();
        // @ts-expect-error not in the template
        void props.zom;
    });
    mountAll('test:unknown', ({ props }) => {
        expectTypeOf(props.id).toEqualTypeOf<string>();
        expectTypeOf(props.anything).toBeAny();
    });
});
