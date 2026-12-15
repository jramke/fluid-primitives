import { Checkbox as CroquisCheckbox } from '@croquis/ui/checkbox';
import type * as checkbox from '@zag-js/checkbox';
import {
    registerClientPropConverters,
    syncEmptyValueInput,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';

// `defaultChecked` is declared type="mixed" (it's `boolean | 'indeterminate'`, and PHP has no
// closed type for that union) so it resolves to `unknown` on the wire - this converter just tells
// TS what it actually is (Zag's own CheckedState) rather than transforming the value itself.
const checkboxPropConverters = {
    defaultChecked: (defaultChecked: checkbox.Props['defaultChecked']) => defaultChecked,
} satisfies ClientPropConverterMap;

registerClientPropConverters('checkbox', checkboxPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        checkbox: ConverterMachineProps<typeof checkboxPropConverters>;
    }
}

/** A checkbox. Inside a CheckboxGroup it takes its state from the group. */
export class Checkbox extends CroquisCheckbox {
    render(): void {
        super.render();
        syncEmptyValueInput(this, this.api.checked, this.api.disabled);
    }
}
