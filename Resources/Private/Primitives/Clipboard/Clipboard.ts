import {
    registerClientPropConverters,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';
import { resolveTranslations, type ClipboardTranslationTexts } from './src/clipboard.translations';

// `triggerLabel` is a function of the copied state in Zag, a text per state on the wire.
const clipboardPropConverters = {
    translations: (texts: ClipboardTranslationTexts | undefined) => resolveTranslations(texts),
} satisfies ClientPropConverterMap;

registerClientPropConverters('clipboard', clipboardPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        clipboard: ConverterMachineProps<typeof clipboardPropConverters>;
    }
}

// The component is that of html-primitives; the props from Fluid's markup are converted before it gets them.
export { Clipboard } from 'html-primitives/clipboard';
