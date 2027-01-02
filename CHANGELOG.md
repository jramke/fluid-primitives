# Changelog

What changed in each release of Fluid Primitives, newest first. Every release lists its breaking changes first, then the other changes under one heading per part of the library. The library follows [semantic versioning](https://semver.org), and the 1.0 betas may still change between releases.

## Unreleased

### Breaking changes

- The client runs on [html-primitives](https://github.com/jramke/html-primitives): mounting, the hydration data, `Component` and `Machine` are its own. The hydration data is a `<script type="application/json" data-html-primitives>` block of `components` keyed by the name you mount (`ui:toggleGroup`), the globals and the nested components of a stencil are in a block of their own, `data-fluid-primitives`. `window.FluidPrimitives` only holds `globals` and `nestedComponents`: read the rest with `getHydrationData()` and `getComponentInstance()`.
- **Client:** `Component.initHydrator()` is gone, and destroying an instance no longer logs with the `debug` global.
- **Client:** `devWarn()` and `isDebug()` are gone. Use `if (getGlobal('debug')) console.warn('…')` instead. ([#129](https://github.com/jramke/fluid-primitives/pull/129))
- **Client:** The classes of the primitives are html-primitives' own or extend them, so they have no `document`, `doc`, `namespace`, `getClientName()` or `spreadPropsByValue()`. A class of your own that extends `Component` from `fluid-primitives` keeps them, except `spreadPropsByOptionalValue()`.
- **Client:** A component finds its parts with `this.part(name)`, `this.optionalPart(name)` and `this.parts(name)`, a `mountAll()` callback gets the same three and `selector`, and a `Template` clone has `part()`, `optionalPart()` and `parts()` too. `part()` throws when the element is missing and the error names the part and its attribute, `optionalPart()` returns `null`. `ComponentHydrator` is gone: `new Template(combobox, 'itemTemplate')` takes the component itself, or the data of the mount callback, and does what `scopeKey()`, `setValue()` and `restampValue()` did. Instead of `new ComponentHydrator('gallery', rootId)`, use `getComponentInstance('ui:gallery', rootId)?.part('image')`, and clone a `Template` where you called `stamp()`. ([#129](https://github.com/jramke/fluid-primitives/pull/129))
- **Client:** On the instance of a primitive, TypeScript only accepts the parts of that primitive in `part()`, `optionalPart()` and `parts()`. Find a part you added to one with the `part` of the `mountAll()` callback, or with `(this as PartOwner).part('statusText')` in a class that extends the primitive. ([#129](https://github.com/jramke/fluid-primitives/pull/129))
- **Client:** An instance from `mount()` is destroyed when its markup leaves the page, like one from `mountAll()`. Call `mount()` again when the markup comes back.
- **Client:** A `mountAll()` callback that returns no instance runs again when its markup leaves the page and comes back. Before, it ran once. Return the component if you create one, or it starts a second time, and pass the new `signal` to every listener the callback adds, or an element that comes back has it twice.
- **Client:** `FieldAwareComponent` is gone. A component with a `control` part takes the state of the field around it: `defineComponent('rating', zag, { control: 'hiddenInput' })`, now exported by `fluid-primitives`. Call `syncEmptyValueInput(this, hasValue, disabled)` for a `<ui:emptyValueInput />`, and return the rule you gave `getFieldConstraint()` from `fieldConstraint()`.
- **Client:** The types `ToggleProps` of `fluid-primitives/toggle` and `MountRecord` are gone. Use `ConstructorParameters<typeof Toggle>[0]` for the props of a Toggle.
- **Client:** What a primitive passes to Zag for an item comes from its hydration data, not from the `data-disabled` of the element: pass it with `ui:part(item: {disabled: disabled})` in a template of your own. The `attributes` of a `Template` are for your CSS only.
- **Field, Form:** The events on the DOM start with `html-primitives:`: `html-primitives:field:dependencychange` instead of `fluid-primitives:field:dependencychange`.
- **Form:** `api.getFormProps()` is `api.getRootProps()`, as on every other component.
- The library runs on Zag.js 2.0.0-next.4. The entries below list what that changes for you. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Toc:** `ui:toc.root` renders a `<div>` and the new `ui:toc.nav` renders the `<nav>`: wrap the title and the list in a `ui:toc.nav`, and move the classes that style the navigation from the root to it. The nav carries the label that names it. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Tabs, RadioGroup:** The indicator carries no inline transition any more, your CSS animates it: add `transition: left 0.2s, width 0.2s` (and `top` and `height` for vertical tabs) to `[data-tabs-indicator]` or `[data-radio-group-indicator]`, and turn it off with `[data-instant]`. The indicator gets `data-instant` while it moves for another reason than a new selection: the first render, a resize, a changed `dir` or `orientation`. The `--transition-property`, `--transition-duration` and `--transition-timing-function` variables are gone, and `data-ssr` on the tab triggers and radio items is `data-indicator-pending`: it is also set until the indicator is measured, as inside a hidden panel. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Accordion:** The arrow keys, `Home` and `End` no longer move focus between the triggers, as in the WAI-ARIA accordion pattern: `Tab` reaches every trigger. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Menu:** `ui:menu.root` takes `popupType` (`menu` or `dialog`) instead of `composite`. Replace `composite="{false}"` with `popupType="{f:constant(name: 'Jramke\FluidPrimitives\Enum\MenuPopupType::Dialog')}"`. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **DatePicker:** The part `prevTrigger` is `previousTrigger`, as Zag.js spells it out: `primitives:datePicker.previousTrigger`, `ui:datePicker.previousTrigger` (the registry file `PrevTrigger.fluid.html` is `PreviousTrigger.fluid.html`) and `data-date-picker-previous-trigger` for your CSS. The language ids and the `translations` keys `prevTriggerDay`, `prevTriggerMonth` and `prevTriggerYear` are `previousTriggerDay`, `previousTriggerMonth` and `previousTriggerYear`. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **DatePicker:** The parts `tableHeader` and `tableHead` swapped names, to match Zag.js. The `<thead>` is `tableHead`: `primitives:datePicker.tableHead`, `ui:datePicker.tableHead` (the registry file `TableHeader.fluid.html` is `TableHead.fluid.html`) and `ui:part(name: 'tableHead')` where you mark your own `<thead>`; without it the calendar stays empty. In your CSS, swap both selectors: `[data-date-picker-table-head]` is the `<thead>` now, `[data-date-picker-table-header]` a weekday `<th>`. ([#129](https://github.com/jramke/fluid-primitives/pull/129))
- **DatePicker:** The content and the tables have no `aria-roledescription` any more, as Zag.js dropped it: an invented role name overrides the localized one of the screen reader. The language ids and `translations` keys `contentRoleDescription`, `tableRoleDescriptionDay`, `tableRoleDescriptionMonth` and `tableRoleDescriptionYear` are gone. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Combobox:** `combobox.empty` is a live region now, as the `empty` part of Zag.js: it stays on the page, so a screen reader reads the message when it shows, and a `<div>` inside it shows and hides. `class` and attributes land on that inner element, so move CSS that targets `[data-combobox-empty]` to its child. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Accordion:** The item content carries `data-state="open"` only while it animates open, and content open on load has none, as on Collapsible, so it no longer animates before hydration. Style open content through its item, which keeps `data-state="open"`: `[data-accordion-item][data-state=open] [data-accordion-item-content]`, or `in-data-[state=open]:` with Tailwind. The registry `ui:accordion.itemContent` animates with the `animate-collapsible-*` utilities of the [theme](/docs/core-concepts/styling#content-theme-tokens) now, run `ui:add` again to pick it up. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Pagination:** The part `prevTrigger` is `previousTrigger`: `primitives:pagination.previousTrigger`, `ui:pagination.previousTrigger` (the registry file is `PreviousTrigger.fluid.html`) and `data-pagination-previous-trigger` for your CSS. The `translations` key and language id `prevTriggerLabel` is `previousTriggerLabel`. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Toast:** A toast template needs the new `ui:toast.content` around the title and the description: the toast follows the height of its content, so without it a toast that grows after it appears overlaps the next one. The registry `Toaster` has it, run `ui:add` again to pick it up. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Select, Combobox, Menu, Popover, Tooltip, DatePicker, Dialog:** Zag.js no longer copies the `z-index` of the content onto the positioner, and the positioner is a stacking context of its own, so a `z-index` on the content has no effect. The registry sets `z-[var(--layer-index,0)]` on the positioner, the place of the popup in the stack of open layers, and drops the fixed `z-50`, so the popups only stay above your page when its root has `isolation: isolate` (see [Styling](/docs/core-concepts/styling#content-layering)). A tooltip is not part of that stack and keeps `z-50`. Run `ui:add` again to pick it up. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **NumberInput:** The value is a number: `defaultValue` takes one, the `onValueChange` details carry `value` as a number (or `null` for an empty input) and the text as `formattedValue`, and `valueAsNumber` is gone. The change reasons `increment-press` and `decrement-press` are `increment-trigger` and `decrement-trigger`. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **NumberInput:** The new `numberInput.hiddenInput` submits the value, the number itself instead of the formatted text, so render it inside the root of a number input in a form. The registry `ui:numberInput.input` renders it, run `ui:add` again to pick it up. The input has no `name` any more. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **NumberInput:** The input is a text field instead of a spinbutton, so VoiceOver on iOS reaches the triggers: it has no `role`, no `aria-value*` and no `translations.valueText` any more, and the new `roleDescription` translation names it ("number field", "Zahlenfeld"). ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **NumberInput:** `allowOverflow` and `clampValueOnBlur` are replaced by `allowOutOfRange`: the input refuses a typed value outside of `min` and `max`, and with `allowOutOfRange="{true}"` it keeps the value and marks the input invalid. Without `min` and `max` the value has no range, `Home` and `End` do nothing then. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Clipboard:** Copying needs the Clipboard API, which browsers only offer on https pages and on localhost: Zag.js dropped the `execCommand` fallback. A failed copy no longer shows the copied state. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **RadioGroup:** An item with `disabled="{false}"` or `invalid="{false}"` no longer opts out of a disabled or invalid group. The server rendered it enabled and the client disabled it on hydration. Leave `disabled` off the root and set it on the items instead.
- **Select, Combobox:** The items and their parts have no `data-selected` any more, and neither has the indicator a `data-disabled`, as Zag.js never wrote them. Style a selected item with `[data-state=checked]`. The select trigger has `aria-expanded` instead of `data-expanded`.
- **PasswordInput, RadioGroup, Accordion:** Attributes only the server wrote are gone: `aria-expanded` of the visibility trigger, `data-readonly` of the radio group root, `data-disabled` and `data-invalid` of the hidden radio input, and `aria-disabled` of an accordion trigger, which has the native `disabled`.
- **Contexts:** The methods that only told a template when to write an attribute are gone, as `ui:part` writes the first state of a primitive now: `dataAttributes` of Checkbox, Switch, Field and Fieldset, `getItemDataAttributes()` of RadioGroup, `getOptionItemState()`, `isContentOpen()` and `isItemHighlighted()` of Menu, `globalState` of NavigationMenu, `canIncrement` and `canDecrement` of NumberInput, `hasCollapsedSize` of Collapsible, and `isIndicatorHidden()` and the `…Hidden` properties of Button, Field, Fieldset and Form. `getItemState()` stays.
- **Clipboard, PasswordInput, Select:** A label that depends on a state is one entry of `translations` with a text per state. Replace `triggerLabelIdle` and `triggerLabelCopied` with `triggerLabel: {idle: '...', copied: '...'}`, `visibilityTriggerLabelHidden` and `visibilityTriggerLabelVisible` with `visibilityTrigger: {hidden: '...', visible: '...'}`, and `itemAnnouncement` and `itemAnnouncementSelected` with `itemAnnouncement: {other: '...', selected: '...'}`. A single text covers every state, so a `Select` with only an `itemAnnouncement` text needs a `selected` one too to announce the selection. The other old keys have no effect. In a template of your own, `{context.triggerLabel}` and `{context.visibilityTriggerLabel}` are the labels of the first render. The ids of the language file stay as they are. ([#130](https://github.com/jramke/fluid-primitives/pull/130))
- **Client:** The `translations` in a `mountAll()` callback are the texts of the server. The component makes functions of them, so `new Clipboard({ id, translations: { triggerLabel: { idle: '...', copied: '...' } } })` and `updateProps()` take texts too. ([#130](https://github.com/jramke/fluid-primitives/pull/130), [#131](https://github.com/jramke/fluid-primitives/pull/131))
- **Client:** The `props` in a `mountAll()` and `mount()` callback are what the server sent, and the classes convert them, in `new Select(props)` and in `updateProps()`. So in the callback the `collection` of a Select and a Combobox is plain data (`toListCollection(props.collection)` makes a `ListCollection` of it, or call `getSourceCollection()` on the instance), the dates and `ids` of a DatePicker are texts and its `timeZone` is missing unless you set it, the `autoHighlight` of a Menu can be the text `false`, and the `scrollEl` of a Toc is a selector. If your class extends a primitive and overrides `transformProps()`, start from `super.transformProps(props)`, as the conversion happens there. ([#131](https://github.com/jramke/fluid-primitives/pull/131))
- **Client:** `registerClientPropConverters()` and its types are gone. Convert a prop in the `mountAll()` callback, or override `transformProps()` in a class of your own. ([#131](https://github.com/jramke/fluid-primitives/pull/131))
- **Client:** The types of the props come from the class you pass to `mountAll()`, or from `HydrationProps`, which the new command `ui:types` fills. `HydrationPropsRegistry`, `HydrationPropsOverrides`, `HydrationPropsFor` and the other types around them are gone, and `jramke/fluid-types` has no effect on the props any more: run `vendor/bin/typo3 ui:types` instead and include `types.generated/*.d.ts` in your `tsconfig.json`. For a class no client prop refers to, use [spatie/typescript-transformer](https://github.com/spatie/typescript-transformer) itself. ([#131](https://github.com/jramke/fluid-primitives/pull/131))
- **Client:** The second argument of the `Component` constructor is an object: `super(props, { document })` instead of `super(props, document)`. ([#131](https://github.com/jramke/fluid-primitives/pull/131))
- **Client:** `resolveTranslations()` is gone. Use `translation()` of html-primitives, which `fluid-primitives` exports too: pass it as `translations` of `defineComponent()` or as `static translations` of a `ZagComponent`, and the prop takes a text with `%placeholders%` or one text per case. In a class that extends `Component`, call the result with the text. ([#130](https://github.com/jramke/fluid-primitives/pull/130))
- **Core:** The attribute of a part in your own components follows the naming of Zag.js where a digit or several capitals meet: `step2Label` of a `card` is `data-card-step2label` instead of `data-card-step2-label`, and `itemURL` is `data-card-item-u-rl`. The same goes for the component name, and for the key of a part with `context="{true}"` props: `{context.step2-item.sku}` is `{context.step2item.sku}`. Change the selectors in your CSS and these keys, `part('step2Label')` keeps working. No part of a primitive is affected. ([#129](https://github.com/jramke/fluid-primitives/pull/129))
- **Select, Combobox:** An item that is not selected has `aria-selected="false"` on the server too, not only once the client runs. Use `[aria-selected=true]` in your CSS.

### General changes

- **Client:** `updateProps()` takes the same props as the constructor: a callback you replace, such as `onOpenChange` of a Select or `onSubmit` of a Form, keeps what the component does around it.
- **Popover, Tooltip, Menu:** With several contents, the server only shows the one of the active trigger. With `defaultOpen` it showed all of them until the client hydrated.
- **NumberInput:** The increment and decrement triggers of a read-only input are disabled on the server.
- **NumberInput:** A value outside of `min` and `max` is marked invalid on the server too, not only once the client runs.
- **Field:** The error text of a disabled field is hidden on the server.
- **Tabs:** The indicator is hidden until the client placed it.
- **Select:** The clear trigger shows for a value that is not in the collection, as it does after hydration.
- **All primitives with a state:** The first render now matches Zag.js in every state a new test compares, such as `aria-expanded` of a dialog, popover and select trigger, `data-state` of an arrow and of the select and combobox root, `data-readonly` of the input and textarea root, and `aria-invalid` of a checkbox group and a slider thumb.
- **NavigationMenu:** The indicator is hidden on the server while no item is open. It was hidden only while one was open.
- **Accordion, Collapsible, Input, Textarea, Select, Switch:** The server writes the state the client writes: `aria-expanded` of an accordion trigger, `disabled` of a collapsible, `data-disabled`, `data-invalid` and `data-required` of an input and its label, `data-state` of a select item and of the indicators per state.
- **RadioGroup, FileUpload, Slider:** A read-only `RadioGroup` or `FileUpload` submits its value, and a disabled `Slider` doesn't, like native inputs, as Zag.js does now. The server render matches it. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Select, Combobox, Menu, Popover, Tooltip, Dialog, DatePicker:** Every `onOpenChange` and `onValueChange` of a client script gets a `reason` in its details, such as `trigger-click`, `escape-key`, `interact-outside`, `item-select` or `script`, and `api.setOpen(open, reason)` takes one. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- **Select, Combobox:** An empty `itemText` in an item you clone with `Template` shows the label of the item. ([#129](https://github.com/jramke/fluid-primitives/pull/129))

### Accordion

- `ui:accordion.root` takes `hiddenUntilFound`. Closed content stays searchable with the browser's find in page, and a match opens it. A style that resets `[hidden]` has to leave `[hidden='until-found']` alone. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- The item content runs on a collapsible, as in [Collapsible](/docs/components/collapsible): it exposes `--height` and `--width` for the `animate-collapsible-*` keyframes, stays visible until its close animation ends, and follows runtime changes of `hiddenUntilFound`. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Collapsible

- `ui:collapsible.root` takes `hiddenUntilFound`. Closed content stays searchable with the browser's find in page, and a match opens it. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Combobox

- A `Combobox` announces the number of results to screen readers while you type, and "No results" when nothing matches. The texts ship in English and German (`combobox.resultsCount`, `combobox.resultsCountOne`, `combobox.noResults`, `combobox.loading`), and `translations` overrides them: `resultsCount` takes a text with a `%count%` placeholder or one per plural form, `{one: '%count% result', other: '%count% results'}`, an empty text turns an announcement off. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- `ui:combobox.root` takes `loading`. While it is set, the list gets `aria-busy` and screen readers hear the loading text instead of "No results". ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### DatePicker

- The server renders the previous, next and view trigger `disabled` where they lead nowhere: in a disabled date picker, at `min` and `max`, and in the largest view. They were enabled until JavaScript ran.
- A root that is `invalid` has `data-invalid`, and the table of a disabled date picker `aria-disabled`, from the server on.
- The `<thead>` and `<tbody>` of a table have `data-view`, and `data-disabled` in a disabled date picker. The `<thead>` as a whole is `aria-hidden`, as in Zag.js, not only its weekdays. ([#129](https://github.com/jramke/fluid-primitives/pull/129))

### Dialog

- The registry `Dialog` content renders the backdrop only while the dialog is modal, so `modal="{false}"` gives a dialog without a backdrop. Run `ui:add` again to pick it up. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Field

- The function you pass as `validate` receives the `formValues` of the form by name, to compare with another field. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- In a form that is not a `Form`, a submit moves the focus to the first invalid field. The field suppresses the error bubble of the browser, and with it the focus the browser would have moved. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- The control of a field inside a `Fieldset` is described by the error text of the fieldset while it shows, as Zag.js does. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### FieldArray

- The row announcements are spoken from a live region inside the component, not at the end of the `<body>`. Inside a modal `Dialog` the screen reader skipped the region outside of it, so nothing was announced. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Fieldset

- The root has no `aria-invalid` and the error text no `aria-live` any more, as in Zag.js: a fieldset can't be invalid for assistive technology, the root names the error text in `aria-describedby` instead. `data-invalid` stays for your styles. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### FileUpload

- Screen readers hear which files were added and which one was removed. The texts ship in English and German (`fileUpload.filesAdded`, `fileUpload.fileDeleted`), and `translations` overrides them: `filesAdded` takes `%fileNames%` and `%count%`, also as one text per plural form, `fileDeleted` takes `%fileName%`. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- The delete trigger of a file you added follows `disabled` and `readOnly` when they change, and the preview of a removed file is released from memory right away. ([#129](https://github.com/jramke/fluid-primitives/pull/129))

### Input

- The word count is spoken from a live region inside the component, so a screen reader announces it inside a modal `Dialog` too. `Textarea` does the same. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Menu

- New `menu.viewport` part, and `menu.content` takes a `value`: render one content per trigger value inside the viewport, and the menu animates between them when you move from one trigger to the next, with `data-activation-direction` and `data-transitioning` to style the move. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- A `Menu` can filter its items. With `popupType` `dialog`, put a `menu.input`, a `menu.list` around the items and a `menu.empty` into the content: typing shows the items whose text contains the query, ignoring case and accents. `autoHighlight` on `ui:menu.root` highlights the first match as you type. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- The server renders `data-highlighted` on the item of `defaultHighlightedValue`, as Zag.js does.
- The `ariaLabel` of `ui:menu.root` names the menu after hydration too. The client replaced it with the label of the trigger. ([#131](https://github.com/jramke/fluid-primitives/pull/131))

### Pagination

- The `itemLabel` of the `translations` also takes a text of its own for the last page: `{last: '...', other: '...'}`. ([#130](https://github.com/jramke/fluid-primitives/pull/130))
- A link trigger that can't move to another page, such as the first trigger on the first page, has no `href` and carries `role="link"` and `aria-disabled="true"`, in the server render too. Before, the first and last trigger linked to the page that was already open. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Popover

- New `popover.viewport` part, and `popover.content` takes a `value`: render one content per trigger value inside the viewport, and the popover animates between them when you move from one trigger to the next, with `data-activation-direction` and `data-transitioning` to style the move. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Select

- A select opens the list over the trigger, with the selected item on top of the value of the trigger, as `alignItemWithTrigger` is on by default. Set `alignItemWithTrigger="{false}"` on the root to open the list below the trigger. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- A `Select` can filter its items. With the `dialog` popup type, put a `select.input` and a `select.empty` ("no results") into the content. The input keeps focus while the arrow keys move the highlight, and the new `onInputValueChange` option of the `Select` class takes your own filter: pass the result of `getSourceCollection().filter(...)` to `updateProps({ collection })`. The registry `Select` filters by label in its entry file, run `ui:add` again to pick it up. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Slider

- `slider.thumb` takes `disabled`, to disable one thumb of a range slider. A disabled thumb, and every thumb of a disabled slider, leaves its value out of the form. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- `ui:slider.root` takes `thumbLabels`, the accessible name of each thumb by its `index`. Without it every thumb of a range slider is named by the label of the slider. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- A `slider.marker` inside the filled range carries `data-in-range`, in the server render too, and the registry marker colors its dot with it instead of only at the value of the thumb. Run `ui:add` again to pick it up. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- `thumbSize` of `ui:slider.root` takes a single number for a square thumb. ([#125](https://github.com/jramke/fluid-primitives/pull/125))
- The range of a contained slider ends at the center of the thumb in the server render too, as Zag.js draws it now, so it no longer shifts by a few pixels on load. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Tabs

- The registry `ui:tabs.content` shows a focus ring while it has keyboard focus, like the triggers, so focus no longer seems lost after `Tab` from the list. Run `ui:add` again to pick it up. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Toast

- A toast can be swiped away toward the nearest edges of its placement. Turn its transition and text selection off while it has `data-swiping`, as the registry `Toast` does, and pass `swipeDirections` to the toaster to choose the directions. The registry `Toaster` gives its region a `z-index`, which Zag.js no longer sets. Run `ui:add` again to pick both up. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Toc

- `ui:toc.root` takes `multiple`. It is `true` by default and keeps every visible heading active, set `multiple="{false}"` to keep only the topmost visible heading active. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Tooltip

- New `tooltip.viewport` part, and `tooltip.content` takes a `value`: render one content per trigger value inside the viewport, and the tooltip animates between them when you move from one trigger to the next, with `data-activation-direction` and `data-transitioning` to style the move. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### `ui:part`

- `ui:ref` is `ui:part`, with the same arguments. `ui:ref` still works and logs a deprecation, it is removed in 2.0.
- `ui:part` takes `item`: the arguments of the item of a part with a `value`, such as `{disabled: itemState.disabled}`, which go into the hydration data instead of the markup. The client reads them there.

### `ui:useProps`

- A default you set with `defaults` for a `client` prop reaches the client again. The prop used to lose its `client` marking, so the client got neither the default nor a value you passed. ([#125](https://github.com/jramke/fluid-primitives/pull/125))

### Client

- `mountAll()` and `mount()` take the class of a component: `mountAll('ui:tabs', Tabs)` creates and starts every one on the page. A callback after it gets `props` typed by the class and by what your template adds or changes. The entry files of the registry are one line now. ([#131](https://github.com/jramke/fluid-primitives/pull/131))
- The `debug` global, on in the Development context, turns on the checks of html-primitives, with built assets too: the console warns when a component looked different before it hydrated, and `window.htmlPrimitives` holds the hydration data and the instances. ([#129](https://github.com/jramke/fluid-primitives/pull/129))
- The class of a primitive takes `parts`, a function per part that changes its props and its text on every render: `new Tabs({ ...props, parts: { trigger: ({ next }) => ({ ...next(), title: 'Tab' }) } })`. See [Change what a part gets](/docs/client-utilities/parts#content-change-what-a-part-gets). ([#129](https://github.com/jramke/fluid-primitives/pull/129))
- The callback of `mountAll()` and `mount()` gets a `signal`, which aborts when the instance is destroyed or the markup has left the page, and `selector`, the CSS selector of a part for `closest()`. A component has `selector()` too. ([#129](https://github.com/jramke/fluid-primitives/pull/129))
- An error in the callback of `mountAll()` no longer keeps the other instances and the rest of the script from starting. It is reported like any uncaught error, so `window.onerror` gets it, also for markup that arrives later. ([#130](https://github.com/jramke/fluid-primitives/pull/130))

### CLI

- New command `ui:types`: it writes the TypeScript types of the client props of your components to `types.generated/fluid-primitives.d.ts`, from the `client` props of the templates and the `#[ExposeToClient]` getters of the contexts. An object has the type of its `jsonSerialize()` or its public properties. Commit the file, and `vendor/bin/typo3 ui:types && git diff --exit-code types.generated` fails in your CI when it is not up to date. ([#131](https://github.com/jramke/fluid-primitives/pull/131))

### Core

- An object passed as a `client` prop no longer has to implement `JsonSerializable`: a plain object reaches the client with all of its public properties. An object without public properties or an internal class such as `DateTime` stops that component with an error, and so does any value JSON cannot encode, with the name of the prop. ([#123](https://github.com/jramke/fluid-primitives/pull/123))
- `getAvailableComponents()` lists a template named like its folder as a part when a `Root` is next to it, so `typo3 fluid:schema:generate` completes `<ui:input.input>`, not `<ui:input>`. A `Button/Button` without a `Root` stays `<ui:button>`. ([#129](https://github.com/jramke/fluid-primitives/pull/129))

## 1.0.0-beta.8

_2026-11-13_

### Breaking changes

- **Core:** TYPO3 14.1 or newer is required. The library registers the `ui` and `primitives` Fluid namespaces in `Configuration/Fluid/Namespaces.php`, because TYPO3 14.1 deprecated `$GLOBALS['TYPO3_CONF_VARS']['SYS']['fluid']['namespaces']`. Move your own `ui` entry there too, and require `jramke/fluid-primitives` in your sitepackage so its collection loads after the library's and wins. Entries left in `TYPO3_CONF_VARS` still load after both. `ui:add` finds a `vite` namespace registered in `Namespaces.php`. ([#114](https://github.com/jramke/fluid-primitives/issues/114))
- **Client, FieldArray:** `Template.componentNames` and the `componentNames` in the detail of `onItemAdded` are gone, and `ComponentHydrator.restampValue()` returns nothing. `mountAll()` mounts the components of a FieldArray row or a `Template` clone on its own, so remove the `mountAll()` calls from your `onItemAdded`. ([#113](https://github.com/jramke/fluid-primitives/pull/113))

### Pagination

- New `Pagination` component on `@zag-js/pagination`. Pass the TYPO3 paginator of your list to `paginator`, or `count` and `defaultPageSize`, and loop over `pages` of its context. For links, wrap the paginator in the new `UrlAwarePaginator` with a function that returns the URL of a page, for example built with the `UriBuilder` of your controller, or pass the URLs to `pageUrls`. To load pages without a reload, pass your endpoint to `fetchUrl` and load each page in `loadPage` of your client script: the address bar follows the page. The client renders the pages it shows from the `itemTemplate` and `ellipsisTemplate` parts. Add it with `ui:add pagination`. ([#118](https://github.com/jramke/fluid-primitives/pull/118))

### `ui:context`

- Works in a plain template too, such as a partial or the slot of a part with `asChild` in the template of a controller action, and reads the closest enclosing root there. ([#116](https://github.com/jramke/fluid-primitives/pull/116))

### Client

- `mountAll()` also mounts the components whose markup arrives later, such as a FieldArray row, a `Template` clone or HTML that Turbo or a `fetch()` swapped in, and destroys an instance once every element it rendered onto has left the page, a Popover or Dialog without a root element included. `mountWithin()` mounts inserted markup before your next line runs, and `destroyComponentsWithin()` destroys a Popover or Dialog in the element too. The library removes each hydration data block from the page once it read it. ([#113](https://github.com/jramke/fluid-primitives/pull/113))
- A component in a FieldArray row or a `Template` clone whose `rootId` also occurs inside an earlier part of its ids, such as `f` in `field:f:control`, gets ids no other clone has, so the label of each row belongs to the control of its own row. ([#113](https://github.com/jramke/fluid-primitives/pull/113))

### Core

- Every component root gets its own context instance, your own context classes included. A root of the same component inside another one no longer overwrites the outer root's variables, so its parts after the inner root render with their own `rootId` and props, and a context can keep state in its own fields. The constructor of a context takes services without `#[Autoconfigure(public: true)]` on the class, so you can remove that attribute from your contexts. ([#119](https://github.com/jramke/fluid-primitives/pull/119))

## 1.0.0-beta.7

_2026-11-06_

### Breaking changes

- **`ui:slotFilled`:** The ViewHelper is gone. Store the slot in a variable and test that: `<f:variable name="note" value="{f:slot() -> f:format.trim()}" />`, then `<f:if condition="{note}">`. This renders the slot once, where `{ui:slotFilled()}` followed by `<f:slot />` rendered it twice. Pass `name` to `f:slot` for a named slot. ([#101](https://github.com/jramke/fluid-primitives/pull/101))
- **`ui:context`:** `name` takes the component with its namespace, as you write its tag: `<ui:context name="ui:dialog" as="dialogContext" />` instead of `name="dialog"`. A context of the same component from another collection throws an `InvalidPropValueException`. A namespace you declare only in the page template does not reach the template of a component, so register the collection globally or declare its namespace in the template that uses `ui:context`. ([#107](https://github.com/jramke/fluid-primitives/pull/107))
- **Client:** `mount()` returns the instance that is already mounted for a `rootId` instead of creating a second one, like `mountAll()`, so an entry file that runs twice still mounts one instance. To mount a `rootId` again, call `destroy()` on its instance first, after which `getComponentInstance()` no longer returns it. ([#110](https://github.com/jramke/fluid-primitives/pull/110))
- **Toc:** `scrollBehavior` defaults to `auto` instead of `smooth`, and the component no longer forces `instant` for a visitor who prefers reduced motion. `auto` follows the CSS `scroll-behavior` of the element that scrolls, so set `motion-safe:scroll-smooth` on it, or pass `scrollBehavior="smooth"` to keep the old scrolling. ([`c248c76`](https://github.com/jramke/fluid-primitives/commit/c248c76))
- **Core:** `window.FluidPrimitives` exists once a function of the library has read the hydration data of the page. Read it through `getHydrationData()`, `getGlobals()` and `getComponentInstance()`, not from the window object, and remove code of your own that assigns `window.FluidPrimitives`: the library reads the hydration data only while it is unset. ([#111](https://github.com/jramke/fluid-primitives/pull/111))

### General changes

- **Accordion, Select, Combobox, Menu:** The registry `Accordion` item trigger, the `Select` trigger and items, and the `Combobox` and `Menu` items show a pointer cursor. Run `ui:add` again to pick it up. ([`baabad9`](https://github.com/jramke/fluid-primitives/commit/baabad9)) ([`f12663d`](https://github.com/jramke/fluid-primitives/commit/f12663d)) ([`8c4c88a`](https://github.com/jramke/fluid-primitives/commit/8c4c88a)) ([`d710c94`](https://github.com/jramke/fluid-primitives/commit/d710c94))
- **NumberInput, PasswordInput:** The registry `NumberInput` triggers and the `PasswordInput` visibility trigger keep the spaces between the inline elements of your own slot content, such as `<span>Show</span> <span>password</span>`. Run `ui:add` again to pick it up. ([`3c53ae5`](https://github.com/jramke/fluid-primitives/commit/3c53ae5))

### Collapsible

- Content that is open on load (`defaultOpen`) gets no `data-state`, so its open animation no longer plays before hydration. It also closes from its full height the first time, instead of from a `--height` of 0. ([`26fc2c1`](https://github.com/jramke/fluid-primitives/commit/26fc2c1))

### PasswordInput

- New `PasswordInput` component on `@zag-js/password-input`: a password input with a visibility trigger and one `indicator` per state, `autoComplete`, `ignorePasswordManagers`, translated trigger labels and Field support. Add it with `ui:add passwordInput`. ([#104](https://github.com/jramke/fluid-primitives/pull/104))

### RadioGroup

- A radio group with nothing checked submits `''` under its name, like the other controls, so Extbase can clear the property. Before, it submitted nothing. ([`af5ad2d`](https://github.com/jramke/fluid-primitives/commit/af5ad2d))

### Separator

- New `Separator` component: a `<div role="separator">` with `aria-orientation` and `data-orientation`, horizontal or vertical. It renders on the server only and needs no client script. Add it with `ui:add separator`. ([#106](https://github.com/jramke/fluid-primitives/pull/106))

### Slider

- Thumbs and markers sit where the client puts them before it hydrates, so the slider no longer jumps on load. They used to render hidden and in the flow, which shortened the track and shifted the range. A contained thumb reads its size from `--slider-thumb-width` (`--slider-thumb-height` when vertical) until the client measures it, so set the variable on `ui:slider.root` when you change the size of the thumb, as the registry `Slider` does (run `ui:add` again to pick it up). ([`2a570fc`](https://github.com/jramke/fluid-primitives/commit/2a570fc))

### Toast

- New `Toaster` and `Toast` components on `@zag-js/toast`. Render `<ui:toaster rootId="toaster" />` in your page layout with its placement, overlap and timing as props, and create toasts from any script through the `toast` store its entry file exports: with a type, an action, or a loading state that follows a promise. Without content, the registry toaster renders a toast template with an icon for four types. `toast.indicator` holds markup for one `ToastType`, such as its icon, and `toaster.toastTemplate` with a `type` the layout of one. A toast that changes its type swaps both in place, and a part keeps what its template puts into it while the toast has no text for it. For a toast of your own, extend `Toast` from `fluid-primitives/toast` and return it from `createToast()` of a `Toaster` subclass. Add them with `ui:add toaster toast`. ([#108](https://github.com/jramke/fluid-primitives/pull/108))

### `ui:context`

- With `provider`, `ui:context` reads the context of a provided root (see Core) from anywhere after its provider, outside a component too. ([#107](https://github.com/jramke/fluid-primitives/pull/107))

### `ui:detachable`

- New ViewHelper: add `<ui:detachable />` to a part template and the part takes `provider`. A wrapper built with `ui:useProps` adds its own `<ui:detachable />` to take `provider`. ([#107](https://github.com/jramke/fluid-primitives/pull/107))

### Client

- `mountAll()`, `mount()` and `getComponentInstance()` find a component whose name or `rootId` is also the name of an `Object.prototype` member, such as `constructor` or `toString`. Before, `mountAll()` skipped it as mounted. A `rootId` of `__proto__` throws an `InvalidPropValueException` while rendering. ([#110](https://github.com/jramke/fluid-primitives/pull/110))

### CLI

- `ui:add` takes several components at once (`typo3 ui:add form field`) and `--all` (`-a`) for every component of the registry. It checks all of them before it writes a file, so an unknown name or a file in the way of any of them writes nothing. ([#109](https://github.com/jramke/fluid-primitives/pull/109))

### Core

- Every root whose folder holds parts has a provider, `<name>.provider` (`ui:dialog.provider`, `ui:button.provider`). It takes the props of the root and a required `id`, and renders nothing. The root links to it with `provider`, takes its `rootId` and props from it, and throws a `ProvidedRootArgumentException` on a prop or `rootId` of its own. The triggers of Dialog, Popover, Tooltip and Menu (and the Menu context trigger) take `provider` too, so a trigger in the header can open a dialog from a content element. A part without its provider throws a `MissingProviderException`, a `provider` on a component that takes none (a part without `<ui:detachable />`) an `InvalidPropValueException`, a second provider a `DuplicateProviderException`, and a `Provider` template next to a root a `ReservedComponentNameException`. The registry `Dialog`, `Popover`, `Tooltip` and `Menu` triggers take `provider` as well, run `ui:add` again to pick it up. ([#107](https://github.com/jramke/fluid-primitives/pull/107))
- Component collections list their components and providers in `getAvailableComponents()`, so `typo3 fluid:schema:generate` includes them for autocompletion in your IDE. ([#107](https://github.com/jramke/fluid-primitives/pull/107))
- Two roots of one component with the same `rootId` throw a `HydrationException`, server-only ones too, where before only hydrated roots did. ([#107](https://github.com/jramke/fluid-primitives/pull/107))
- A component's own template sees the components around it, like its slot content does. A Field reaches a control you render inside a component of your own (`name`, `id`, `required` and `disabled` are on the input before hydration), and `ui:context` finds an enclosing component from the template of a nested one. ([#105](https://github.com/jramke/fluid-primitives/pull/105))
- Components of an uncached plugin (`USER_INT`) hydrate on a page from the page cache, next to the components of its cached content. Before, the hydration data of the uncached content replaced that of the page, so the cached components found none and `mount()` returned `undefined`. ([#111](https://github.com/jramke/fluid-primitives/pull/111))
- The hydration data is a `<script type="application/json">` block, so a Content-Security-Policy needs no nonce or hash for it. ([#111](https://github.com/jramke/fluid-primitives/pull/111))

## 1.0.0-beta.6

_2026-10-30_

### Breaking changes

- **Core:** `typo3fluid/fluid` has to be `^5.2`. ([#90](https://github.com/jramke/fluid-primitives/pull/90))
- **Core:** A template mistake throws an exception of `Jramke\FluidPrimitives\Exception` instead of a bare `\RuntimeException` or `\InvalidArgumentException`: a part outside its root is a `MissingContextException`, a missing prop a `MissingPropException`, a wrong value an `InvalidPropValueException`. Where you caught `\InvalidArgumentException` around a render, catch `ExceptionInterface` instead. ([#90](https://github.com/jramke/fluid-primitives/pull/90))
- **Field:** The `validationMode` of a `Field` is strict: `onBlur` validates on blur only and `onSubmit` on submit only, where both used to revalidate on every change once an error showed. The behaviour of the old `onBlur` default is the new `auto` mode, which is the default now. Set `validationMode="{f:constant(name: 'Jramke\FluidPrimitives\Enum\ValidationMode::Auto')}"` where you relied on an error clearing as the user fixes it in a field that sets `onBlur` or `onSubmit`. `validationMode` is no longer sent to the client unless a field sets one, so a field follows its form. ([#95](https://github.com/jramke/fluid-primitives/pull/95))
- **Form:** Every form control submits its name while empty, so Extbase can clear the property: an unchecked `Checkbox` or `Switch`, a `CheckboxGroup` with nothing checked, a `Select` and a `Combobox` or `DatePicker` without a value send `''` through an empty-value input, as `f:form.checkbox` does. A name that ends with `[]` is sent without the brackets (`tags`, not `tags[]`), which Extbase maps to an empty array or ObjectStorage instead of `['']`. An empty `Combobox` and `DatePicker` render no value input any more, so a `hiddenInput` part is there only while the control holds a value. The form values read an empty list as `[]`, and an unchecked box as `''`. ([#97](https://github.com/jramke/fluid-primitives/pull/97))
- **Select, Combobox, Slider, DatePicker:** `defaultValue` takes typed lists: `string|string[]` on `Select` and `Combobox` (an integer such as a uid throws now, it never selected an item), `float|integer|float[]|integer[]` on `Slider`, `DateTimeInterface|string|DateTimeInterface[]|string[]` on `DatePicker`. ([#97](https://github.com/jramke/fluid-primitives/pull/97))
- **Slider:** A range `Slider` submits under the `name` as you give it: end it with `[]` (`price[]`) for PHP to receive both values. The client used to add the `[]` after hydration only. ([#97](https://github.com/jramke/fluid-primitives/pull/97))

### General changes

- **Input, Textarea:** `ui:input.root` and `ui:textarea.root` take `maxLengthBehavior` (`Block`, `Warn` or `Invalid`). `Warn` and `Invalid` leave off the native `maxlength`, so a paste is not cut off: the word count switches to the new `wordCountOver` text ("Characters over the limit: 2"), and the root, the control and the count get `data-over-limit`, `data-at-limit` (exactly `maxLength` characters) and `data-max-length-behavior`, so `warn` can be styled apart from `invalid`. `Invalid` also makes a surrounding `Field` invalid with the `tooLong` validity, so `ui:field.errorText` with the `ValidityMatch::TooLong` match works and a form does not submit. The count is in UTF-16 units like the native `maxlength`, in the browser and in the server render, so an emoji counts twice and the count is never lower than `mb_strlen` or a `VARCHAR(n)` counts. The registry counter turns `text-destructive` over the limit and amber for `Warn` (run `ui:add` again to pick it up). ([#96](https://github.com/jramke/fluid-primitives/pull/96))
- **Field, Form:** `data-empty-value="<name>"` on an input tells `Field` and `Form` that it stands for an empty value: a field whose only input is such an input has no value, and one whose name ends with `[]` has an empty list. `extbase.post()` and `extbase.get()` send an empty list as `''`, where they used to leave it out and Extbase kept the old value. ([#97](https://github.com/jramke/fluid-primitives/pull/97))
- Every translation that a Zag.js machine wants as a function takes a text with `%placeholders%` in a template, and the function itself in a client script. `NumberInput` takes `valueText` (`%value%`), `Select` takes `itemAnnouncement` and `itemAnnouncementSelected` (`%label%`, `%value%`, with English and German defaults in the language file), and the `wordCount` and `wordCountOver` of `Input` and `Textarea` take a function of `{ count, max, over }`. `FileUpload` and `Clipboard` keep the functions a client script passes (`itemPreview`, `deleteFile`, `triggerLabel`) where they used to drop them. `fillPlaceholders()` and `resolveTranslations()` do this for a component of your own. ([#99](https://github.com/jramke/fluid-primitives/pull/99))
- **Tabs, NumberInput:** The registry `Tabs` trigger and the `NumberInput` increment and decrement triggers show a pointer cursor. The `NumberInput` triggers no longer set `pointer-events: none` when disabled, so repeated clicks on one do not select the text next to it. Run `ui:add` again to pick it up. ([#92](https://github.com/jramke/fluid-primitives/pull/92))
- **Popover, Tooltip:** The registry `Popover` and `Tooltip` scale and fade out of their trigger on every placement and skip the scale when a visitor prefers reduced motion. They used to slide down and blur on `transition-all`, which pointed the wrong way for content above its trigger. The `Popover` takes 250 ms instead of 150 ms. ([#94](https://github.com/jramke/fluid-primitives/pull/94))

### Client

- `destroyComponentsWithin()` forgets the hydration data of the components it destroys, so a later `mountAll()` does not mount a removed row again. ([#91](https://github.com/jramke/fluid-primitives/pull/91))

### Core

- Everything the library throws implements `Jramke\FluidPrimitives\Exception\ExceptionInterface`, so one `catch` takes it all. Fluid names the template file in the message of a ViewHelper that fails, and the exception of the library is the `getPrevious()` of the one you catch. ([#90](https://github.com/jramke/fluid-primitives/pull/90))
- `Typed::array()` narrows a value to an array with a default, like `Typed::string()` and the other `Typed` methods do for their types. ([#100](https://github.com/jramke/fluid-primitives/pull/100))

### Field

- A primitive can hand its `Field` a rule only it knows: `setConstraint()` on the field handle takes a function that returns a validity flag and a message, and a `FieldAwareComponent` returns one from `getFieldConstraint()`. The field runs it on every validation. ([#96](https://github.com/jramke/fluid-primitives/pull/96))

### FieldArray

- Removing a row of a `FieldArray` no longer breaks the components in the rows after it. A `Select`, `DatePicker` or `Popover` in a row that moved up kept reading and writing the ids it started with, so it stopped reacting, or opened the parts of a row you added later. A cloned row now keeps the root ids of its components until you remove it, and only the `data-value` of the row and the names of its fields change. ([#91](https://github.com/jramke/fluid-primitives/pull/91))
- The fields of a `FieldArray` outside a `Form` are renamed when you remove a row. Rows used to keep `people[1]` and `people[2]` after the first one was gone, and the next added row got `people[2]` too. ([#91](https://github.com/jramke/fluid-primitives/pull/91))

### Form

- `ui:form.root` takes `validationMode` (`auto`, `onBlur`, `onChange` or `onSubmit`) as the default for all its fields, and a field can still set its own. `inputDebounceMs` is a prop of `ui:form.root` as well, so you no longer need your own entry file to change how long fields wait for a pause in typing. ([#95](https://github.com/jramke/fluid-primitives/pull/95))

### NavigationMenu

- The registry `NavigationMenu` viewport no longer needs `tw-animate-css`: it opens and closes with the new `animate-viewport-in` and `animate-viewport-out` utilities. Copy their `--animate-viewport-*` theme entries from [Styling](/docs/core-concepts/styling) before you update the viewport. Projects that added the component earlier keep their copy. ([#98](https://github.com/jramke/fluid-primitives/pull/98))

### NumberInput

- `NumberInput` with `formatOptions` no longer formats the value while you type. Typing `1` into a currency input used to turn it into `$1.00` right away, now the value is formatted on blur and enter. The changes the input makes itself (arrow keys, the step buttons, the mouse wheel, the scrubber, formatting on blur) now fire a `change` event instead of an `input` event, once the input shows the new text, so a `Field` is told about them without the input reading its own old text back and a listener reads the new value. ([#93](https://github.com/jramke/fluid-primitives/pull/93))

### Textarea

- A `Textarea` default value that starts with a line break keeps it. The template wrote the value right behind the opening tag, where the HTML parser drops a first line break, so the value lost it and the count of the server-side render was one off. ([#96](https://github.com/jramke/fluid-primitives/pull/96))

### Toc

- `Toc` is a new primitive for a table of contents, built on the Zag.js `toc` machine. It watches the headings of the page with an `IntersectionObserver` and marks the items of the visible ones with `data-active` and their links with `aria-current="location"`. Pass the headings to `ui:toc.root` as `items`, a list of `Jramke\FluidPrimitives\Domain\Dto\TocItem` objects or of arrays, each with a `value` (the id of the heading) and a `depth`, and render a `ui:toc.item` for every one. The depth becomes the `--depth` CSS variable for indentation. `scrollEl` takes a CSS selector when the headings sit in a scroll container, `ui:toc.title` takes a `level`, and `ui:toc.indicator` follows the active items through `--top`, `--height` and `--left`. Nothing scrolls smoothly for a visitor who prefers reduced motion. ([#100](https://github.com/jramke/fluid-primitives/pull/100))

### `ui:emptyValueInput`

- Renders the input a control submits while it is empty. A context of your own takes `HasEmptyValueInputTrait` for the name of that input, and a `FieldAwareComponent` calls `syncEmptyValueInput()` to disable it while the control holds a value. ([#97](https://github.com/jramke/fluid-primitives/pull/97))

## 1.0.0-beta.5

_2026-10-26_

### Breaking changes

- **`ui:call`:** Escapes the text a method returns, like any other variable. Where you relied on HTML from it, use `f:format.raw`. ([#87](https://github.com/jramke/fluid-primitives/pull/87))
- **Core:** A `ListCollection` sends the client only the value, label, disabled flag and group of an item, at the paths its keys name. Every other key stays on the server and a template reads it from `item.original`. ([#87](https://github.com/jramke/fluid-primitives/pull/87))
- **`ui:attributes`:** An attribute name with a space, quote, `=`, `/`, `<`, `>` or `&` throws, and `href`, `src`, `action`, `formaction`, `poster`, `xlink:href`, `cite` and `data` leave out a `javascript:` or `vbscript:` URL. `skip` and `only` of `ui:attributes` match names without regard to case. ([#87](https://github.com/jramke/fluid-primitives/pull/87))
- **Collapsible:** `collapsedHeight` and `collapsedWidth` of a `Collapsible` have to be a CSS length or a `calc()`, `min()`, `max()` or `clamp()` expression, anything else throws. ([#87](https://github.com/jramke/fluid-primitives/pull/87))

### General changes

- The package declares `"sideEffects": false`. A component you import but never use, like `import { Select } from 'fluid-primitives/select'`, no longer ends up in your bundle. ([#88](https://github.com/jramke/fluid-primitives/pull/88))

### CLI

- `ui:add` reads the registry of the installed version from the Composer package. Nothing is fetched from GitHub any more, and a checkout of `main` gets its own templates. ([#87](https://github.com/jramke/fluid-primitives/pull/87))
- `ui:add` refuses a file name with a `.` or empty segment, does not write through a symlink out of the component folder, and reports a file it could not write instead of "Created". ([#87](https://github.com/jramke/fluid-primitives/pull/87))

### Core

- The hydration script keeps the whitespace of your data in production, so a label like `a  =  ( b )` is no longer saved as `a=(b)`. A site with a Content-Security-Policy gets a nonce for it. ([#87](https://github.com/jramke/fluid-primitives/pull/87))
- A form field named `__proto__[x]` is ignored, a quote in a root id cannot end the selector of a part, and a file name with `$&` is written as it is into ids and translations. `ui:ref(rootId:)` throws on a quote or backslash like a component's `rootId`. ([#87](https://github.com/jramke/fluid-primitives/pull/87))
- A `ListCollection` item with a number as its value or label is found by the client. Quoted values like `'1'` in an inline array no longer miss their item in `Select` and `Combobox`. The items no longer render a `data-item` attribute. ([`28e1504`](https://github.com/jramke/fluid-primitives/commit/28e1504))
- `asChild` keeps attribute values of the child element that contain `$` or `\`, like `title="Cost $10"`. A value such as `$0 onmouseover=...` no longer breaks out of its attribute and adds an event handler. ([#86](https://github.com/jramke/fluid-primitives/pull/86))

### Select

- A `Select` shows the selected label and the placeholder as text. An option like `<img src=x onerror=...>` no longer runs as markup, and `spreadProps` throws on a `children` prop. ([#87](https://github.com/jramke/fluid-primitives/pull/87))
- The item text and item indicator of a `Select` render inside a `ui:template`, so a stencil can hold an item the client clones, as in `Combobox`. ([`f4285d4`](https://github.com/jramke/fluid-primitives/commit/f4285d4))

### `ui:attributes`

- An attribute you forward with `attributes="{ui:attributes(asArray: true)}"` or through `spreadProps` is escaped once. `Tom & "Jerry"` no longer arrives as `Tom &amp; &quot;Jerry&quot;`. ([#86](https://github.com/jramke/fluid-primitives/pull/86))

## 1.0.0-beta.4

_2026-10-23_

### Breaking changes

- **Form:** Forms send through `extbase.post`. The `onSubmit` callback of a form no longer receives a `post` helper, call `extbase.post(...)` instead. The form element no longer renders `data-field-name-prefix` and `data-object-name`. ([#77](https://github.com/jramke/fluid-primitives/pull/77))
- **Client:** `extbase.get()` and `extbase.post()` reject with an `ExtbaseValidationError` when the server answers with a JSON `422`. Every other status still resolves as a `Response`. ([#77](https://github.com/jramke/fluid-primitives/pull/77))
- **Core:** `BaseContext` is now `DefaultContext`, marked `final` and `@internal`. A context that declares `getGlobals()` fails to load, and `globals` is a reserved prop name. ([#73](https://github.com/jramke/fluid-primitives/pull/73))
- **Form:** A form rendered outside an Extbase request needs both `extensionName` and `pluginName`. Without them it throws instead of rendering fields without a prefix. ([#70](https://github.com/jramke/fluid-primitives/pull/70))
- **CLI:** `ui:add` writes all of a component or nothing. When one of its files already exists the command fails with a non-zero exit code, add `--force` to overwrite them all. ([#71](https://github.com/jramke/fluid-primitives/pull/71))
- **`ui:attributes`:** Never replaces an attribute the tag sets itself. A `hidden`, `style` or `role` passed by the caller no longer renders a second time. ([#85](https://github.com/jramke/fluid-primitives/pull/85))
- **Client:** A component that overrides `init()` has to return `this`. ([#82](https://github.com/jramke/fluid-primitives/pull/82))
- **Core:** Two hydrated roots of the same component with the same `rootId` throw. A root that is only server-rendered can repeat its `rootId`. ([#76](https://github.com/jramke/fluid-primitives/pull/76))

### General changes

- **DatePicker, NumberInput:** `DatePicker` and `NumberInput` fall back to the global locale. `NumberInput` now honours its `locale` prop. ([#73](https://github.com/jramke/fluid-primitives/pull/73))

### CLI

- The component templates that `ui:add` copies load their entry file through a `%componentPath%` token. The command warns when the `vite` Fluid namespace is not registered. ([#72](https://github.com/jramke/fluid-primitives/pull/72))
- The registry keys of multi-word components are camelCase (`checkboxGroup`). `ui:add checkbox-group` keeps working. ([#74](https://github.com/jramke/fluid-primitives/pull/74))

### Client

- `devWarn()` and `isDebug()` print warnings in development only, for example when `mount()` finds no hydration data. ([#73](https://github.com/jramke/fluid-primitives/pull/73))
- `init()` returns the instance, so a mount callback fits on one line. `AsyncList.init()` does too. ([#82](https://github.com/jramke/fluid-primitives/pull/82))

### Core

- A global context holds request-wide data for the server and the client. Read it in templates with `{context.globals.locale}` and on the client with `getGlobal()`. It ships the `locale` and `debug` globals, and a project can alias its own `GlobalContextInterface`. ([#73](https://github.com/jramke/fluid-primitives/pull/73))
- Clearer errors for `asChild` with several children, a part used outside its root, and a missing `extensionName` or `pluginName` on a form. ([#69](https://github.com/jramke/fluid-primitives/pull/69), [#70](https://github.com/jramke/fluid-primitives/pull/70))
- `ListCollection` accepts plain objects as items with any combination of `itemToValueKey`, `itemToStringKey` and `isItemDisabledKey`. ([#67](https://github.com/jramke/fluid-primitives/pull/67))

### Form

- `ui:add form` ships a working `onSubmit` that shows the `message` of the JSON response. The form maps the errors of a `422` to the form and to its fields. ([#77](https://github.com/jramke/fluid-primitives/pull/77))
- A form field name prefix is derived from the plugin that handles the action. It used to follow the plugin of the current request. ([#70](https://github.com/jramke/fluid-primitives/pull/70))

## 1.0.0-beta.3

_2026-10-14_

### CLI

- `ui:add` reads the component registry of a prerelease from its own tag. ([#66](https://github.com/jramke/fluid-primitives/pull/66))

## 1.0.0-beta.2

_2026-10-14_

### General changes

- **Toggle, ToggleGroup:** New `Toggle` and `ToggleGroup` primitives. ([`c94e22a`](https://github.com/jramke/fluid-primitives/commit/c94e22a), [`53c347e`](https://github.com/jramke/fluid-primitives/commit/53c347e))

### CLI

- `ui:add` reads the component registry from the tag of the installed version, so the files you copy match your library version. The registry is served from `raw.githubusercontent.com`. ([#65](https://github.com/jramke/fluid-primitives/pull/65))

## 1.0.0-beta.1

_2026-10-12_

First beta release of Fluid Primitives 1.0.

Install it with `composer require jramke/fluid-primitives:^1.0@beta` and `npm install fluid-primitives@beta`.
