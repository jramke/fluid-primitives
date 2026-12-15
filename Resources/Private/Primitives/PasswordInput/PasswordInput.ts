import { PasswordInput as CroquisPasswordInput } from '@croquis/ui/password-input';
import {
    registerClientPropConverters,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';
import {
    resolveTranslations,
    type PasswordInputTranslationTexts,
} from './src/password-input.translations';

// `visibilityTrigger` is a function of the visible state in Zag, a label per state on the wire.
const passwordInputPropConverters = {
    translations: (texts: PasswordInputTranslationTexts | undefined) => resolveTranslations(texts),
} satisfies ClientPropConverterMap;

registerClientPropConverters('passwordInput', passwordInputPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        passwordInput: ConverterMachineProps<typeof passwordInputPropConverters>;
    }
}

/** A password input whose value can be shown. */
export class PasswordInput extends CroquisPasswordInput {
    getPartProps(part: string, args: Record<string, unknown>, el?: HTMLElement) {
        const props = super.getPartProps(part, args, el);
        if (part !== 'indicator' || args.value === undefined) return props;
        // one per state, where Zag has one element whose `data-state` changes
        const active = (args.value === 'visible') === this.api.visible;
        return { ...props, hidden: active ? undefined : true };
    }
}
