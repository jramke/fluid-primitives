import { normalizeProps } from './normalize-props';

/**
 * @internal
 *
 * The props of an indicator that exists once per state and shows in its own (`<ui:switch.indicator
 * state="checked">`), where Zag has one element whose `data-state` changes.
 */
export function stateIndicatorProps(state: string, active: boolean) {
    return normalizeProps.element({ hidden: active ? undefined : true, 'data-state': state });
}
