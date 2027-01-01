/// <reference path="../Fixtures/primitives-props.d.ts" />
import { expectTypeOf, test } from 'vitest';
import type { HydrationProps, HydrationPropsOf } from '../../Resources/Private/Client';
import type { Accordion } from '../../Resources/Private/Primitives/Accordion/Accordion';
import type { Button } from '../../Resources/Private/Primitives/Button/Button';
import type { Checkbox } from '../../Resources/Private/Primitives/Checkbox/Checkbox';
import type { CheckboxGroup } from '../../Resources/Private/Primitives/CheckboxGroup/CheckboxGroup';
import type { Clipboard } from '../../Resources/Private/Primitives/Clipboard/Clipboard';
import type { Collapsible } from '../../Resources/Private/Primitives/Collapsible/Collapsible';
import type { Combobox } from '../../Resources/Private/Primitives/Combobox/Combobox';
import type { DatePicker } from '../../Resources/Private/Primitives/DatePicker/DatePicker';
import type { Dialog } from '../../Resources/Private/Primitives/Dialog/Dialog';
import type { Field } from '../../Resources/Private/Primitives/Field/Field';
import type { FieldArray } from '../../Resources/Private/Primitives/FieldArray/FieldArray';
import type { Fieldset } from '../../Resources/Private/Primitives/Fieldset/Fieldset';
import type { FileUpload } from '../../Resources/Private/Primitives/FileUpload/FileUpload';
import type { Form } from '../../Resources/Private/Primitives/Form/Form';
import type { Input } from '../../Resources/Private/Primitives/Input/Input';
import type { Menu } from '../../Resources/Private/Primitives/Menu/Menu';
import type { NavigationMenu } from '../../Resources/Private/Primitives/NavigationMenu/NavigationMenu';
import type { NumberInput } from '../../Resources/Private/Primitives/NumberInput/NumberInput';
import type { Pagination } from '../../Resources/Private/Primitives/Pagination/Pagination';
import type { PasswordInput } from '../../Resources/Private/Primitives/PasswordInput/PasswordInput';
import type { Popover } from '../../Resources/Private/Primitives/Popover/Popover';
import type { RadioGroup } from '../../Resources/Private/Primitives/RadioGroup/RadioGroup';
import type { ScrollArea } from '../../Resources/Private/Primitives/ScrollArea/ScrollArea';
import type { Select } from '../../Resources/Private/Primitives/Select/Select';
import type { Slider } from '../../Resources/Private/Primitives/Slider/Slider';
import type { Switch } from '../../Resources/Private/Primitives/Switch/Switch';
import type { Tabs } from '../../Resources/Private/Primitives/Tabs/Tabs';
import type { Textarea } from '../../Resources/Private/Primitives/Textarea/Textarea';
import type { Toast } from '../../Resources/Private/Primitives/Toast/Toast';
import type { Toaster } from '../../Resources/Private/Primitives/Toaster/Toaster';
import type { Toc } from '../../Resources/Private/Primitives/Toc/Toc';
import type { Toggle } from '../../Resources/Private/Primitives/Toggle/Toggle';
import type { ToggleGroup } from '../../Resources/Private/Primitives/ToggleGroup/ToggleGroup';
import type { Tooltip } from '../../Resources/Private/Primitives/Tooltip/Tooltip';

interface Classes {
    accordion: typeof Accordion;
    button: typeof Button;
    checkbox: typeof Checkbox;
    checkboxGroup: typeof CheckboxGroup;
    clipboard: typeof Clipboard;
    collapsible: typeof Collapsible;
    combobox: typeof Combobox;
    datePicker: typeof DatePicker;
    dialog: typeof Dialog;
    field: typeof Field;
    fieldArray: typeof FieldArray;
    fieldset: typeof Fieldset;
    fileUpload: typeof FileUpload;
    form: typeof Form;
    input: typeof Input;
    menu: typeof Menu;
    navigationMenu: typeof NavigationMenu;
    numberInput: typeof NumberInput;
    pagination: typeof Pagination;
    passwordInput: typeof PasswordInput;
    popover: typeof Popover;
    radioGroup: typeof RadioGroup;
    scrollArea: typeof ScrollArea;
    select: typeof Select;
    slider: typeof Slider;
    switch: typeof Switch;
    tabs: typeof Tabs;
    textarea: typeof Textarea;
    toast: typeof Toast;
    toaster: typeof Toaster;
    toc: typeof Toc;
    toggle: typeof Toggle;
    toggleGroup: typeof ToggleGroup;
    tooltip: typeof Tooltip;
}

type Sent<K extends keyof Classes> = HydrationProps[`primitives:${K}`];
type Taken<K extends keyof Classes> = HydrationPropsOf<Classes[K]>;
type IsAny<T> = 0 extends 1 & T ? true : false;
type WithoutEmpty<T> = { [K in keyof T as [T[K]] extends [never] ? never : K]: T[K] };

/** By component, the props PHP sends that the class does not know. */
type Unknown = WithoutEmpty<{ [K in keyof Classes]: Exclude<keyof Sent<K>, keyof Taken<K>> }>;
/** By component, the props whose type in PHP does not fit the one of the class. */
type Misfits = WithoutEmpty<{
    [K in keyof Classes]: {
        [P in keyof Sent<K> & keyof Taken<K>]: IsAny<Sent<K>[P]> extends true
            ? never
            : [Sent<K>[P]] extends [Taken<K>[P]]
              ? never
              : P;
    }[keyof Sent<K> & keyof Taken<K>];
}>;

// `tsc` checks these, nothing runs. `ui:types` leaves a template out that only wraps a primitive, so a class that
// misses a prop would hide it from every `mountAll('ui:...', Class, ({ props }) => ...)`.
test('the class of a primitive takes every prop PHP sends for it', () => {
    // Zag.js 2 has no `portalled` any more
    expectTypeOf<Unknown>().toEqualTypeOf<{ popover: 'portalled' }>();
    // a list of strings, where the class names the directions
    expectTypeOf<Misfits>().toEqualTypeOf<{ toaster: 'swipeDirections' }>();
});
