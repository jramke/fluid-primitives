import { PasswordInput as BasePasswordInput } from 'html-primitives/password-input';

/** A password input whose value can be shown. */
export class PasswordInput extends BasePasswordInput {
    getPartProps(part: string, args: Record<string, unknown>, el?: HTMLElement) {
        const props = super.getPartProps(part, args, el);
        if (part !== 'indicator' || args.value === undefined) return props;
        // one per state, where Zag has one element whose `data-state` changes
        const active = (args.value === 'visible') === this.api.visible;
        return { ...props, hidden: active ? undefined : true };
    }
}
