<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Functional\Components;

use Jramke\FluidPrimitives\Domain\Dto\ListCollection;
use Jramke\FluidPrimitives\Enum\ButtonIndicatorState;
use Jramke\FluidPrimitives\Enum\FieldIndicatorType;
use Jramke\FluidPrimitives\Enum\FormState;
use Jramke\FluidPrimitives\Enum\ValidityMatch;
use Jramke\FluidPrimitives\Tests\Functional\FunctionalTestCase;
use Jramke\FluidPrimitives\Utility\ComponentNameUtility;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;

/**
 * A primitive renders the first state Zag.js renders for the same props, so nothing changes on the page when the
 * client hydrates. `Fixtures/contract-cases.json` holds what Zag renders, a copy of the file html-primitives ships: copy
 * it again when you update html-primitives, and this test names what the templates have to change.
 *
 * Not in here: the cases with a prop Fluid does not have (`open`, `value`), the items of a collection in groups, and
 * the parts of an uploaded file.
 *
 * @phpstan-type Part array{part: string, args: array<string, mixed>, attributes: array<string, string>}
 * @phpstan-type ZagCase array{component: string, props: array<string, mixed>, parts: list<Part>}
 */
final class ZagFirstStateTest extends FunctionalTestCase
{
    /** An attribute with one of these says the same as none. */
    private const array OFF = ['false', 'closed', 'unchecked', 'idle'];

    /**
     * The parts of each component around one item. `{props}` stands for the props of a case, `args` holds the
     * arguments of its item, and `item` the same with a value where the case has none.
     */
    private const array TEMPLATES = [
        'accordion' => '<primitives:accordion.root {props}>
            <primitives:accordion.item value="{item.value}" disabled="{args.disabled}">
                <primitives:accordion.itemHeader><primitives:accordion.itemTrigger><primitives:accordion.itemIndicator /></primitives:accordion.itemTrigger></primitives:accordion.itemHeader>
                <primitives:accordion.itemContent />
            </primitives:accordion.item>
        </primitives:accordion.root>',
        'button' => '<primitives:button {props}><f:if condition="{args.value}"><primitives:button.indicator state="{args.value}" /></f:if></primitives:button>',
        'checkbox' => '<primitives:checkbox.root {props}><primitives:checkbox.control><primitives:checkbox.indicator /></primitives:checkbox.control><primitives:checkbox.label /><primitives:checkbox.hiddenInput /></primitives:checkbox.root>',
        'checkboxGroup' => '<primitives:checkboxGroup.root {props}><primitives:checkboxGroup.label /></primitives:checkboxGroup.root>',
        'clipboard' => '<primitives:clipboard.root value="x" {props}><primitives:clipboard.label /><primitives:clipboard.control><primitives:clipboard.input /><primitives:clipboard.trigger /></primitives:clipboard.control></primitives:clipboard.root>',
        'collapsible' => '<primitives:collapsible.root {props}><primitives:collapsible.trigger /><primitives:collapsible.content /></primitives:collapsible.root>',
        'combobox' => '<primitives:combobox.root {props}>
            <primitives:combobox.label /><primitives:combobox.control><primitives:combobox.input /><primitives:combobox.trigger /><primitives:combobox.clearTrigger /></primitives:combobox.control>
            <primitives:combobox.positioner><primitives:combobox.content><primitives:combobox.empty /><primitives:combobox.list>
                <primitives:combobox.item item="{item}"><primitives:combobox.itemText /><primitives:combobox.itemIndicator /></primitives:combobox.item>
            </primitives:combobox.list></primitives:combobox.content></primitives:combobox.positioner>
        </primitives:combobox.root>',
        'datePicker' => '<primitives:datePicker.root {props}>
            <primitives:datePicker.label index="{item.index}" /><primitives:datePicker.control><primitives:datePicker.input index="{item.index}" /><primitives:datePicker.trigger /><primitives:datePicker.clearTrigger /></primitives:datePicker.control>
            <primitives:datePicker.positioner><primitives:datePicker.content><primitives:datePicker.monthSelect /><primitives:datePicker.yearSelect /><primitives:datePicker.view view="{item.view}">
                <primitives:datePicker.viewControl view="{item.view}"><primitives:datePicker.previousTrigger view="{item.view}" /><primitives:datePicker.viewTrigger view="{item.view}"><primitives:datePicker.rangeText /></primitives:datePicker.viewTrigger><primitives:datePicker.nextTrigger view="{item.view}" /></primitives:datePicker.viewControl>
                <primitives:datePicker.table view="{item.view}"><primitives:datePicker.tableHead /><primitives:datePicker.tableBody /></primitives:datePicker.table>
            </primitives:datePicker.view></primitives:datePicker.content></primitives:datePicker.positioner>
        </primitives:datePicker.root>',
        'dialog' => '<primitives:dialog.root {props}><primitives:dialog.trigger value="{args.value}" /><primitives:dialog.backdrop /><primitives:dialog.positioner><primitives:dialog.content><primitives:dialog.title /><primitives:dialog.description /><primitives:dialog.closeTrigger /></primitives:dialog.content></primitives:dialog.positioner></primitives:dialog.root>',
        'field' => '<primitives:field.root name="x" {props}><primitives:field.label /><primitives:field.control asChild="{true}"><input /></primitives:field.control><primitives:field.helperText /><primitives:field.errorText match="{args.match}" /><f:if condition="{args.type}"><primitives:field.indicator type="{args.type}" /></f:if></primitives:field.root>',
        'fieldset' => '<primitives:fieldset.root {props}><primitives:fieldset.legend /><primitives:fieldset.helperText /><primitives:fieldset.errorText /></primitives:fieldset.root>',
        'fileUpload' => '<primitives:fileUpload.root {props}><primitives:fileUpload.label /><primitives:fileUpload.dropzone><primitives:fileUpload.trigger /></primitives:fileUpload.dropzone><primitives:fileUpload.hiddenInput /><primitives:fileUpload.clearTrigger /></primitives:fileUpload.root>',
        'form' => '<primitives:form.root actionUri="/submit" {props}><primitives:form.content /><primitives:form.errorText /><primitives:form.successText /><f:if condition="{args.value}"><primitives:form.indicator state="{args.value}" /></f:if></primitives:form.root>',
        'input' => '<primitives:input.root {props}><primitives:input.label /><primitives:input.input /></primitives:input.root>',
        'menu' => '<primitives:menu.root {props}>
            <primitives:menu.contextTrigger value="{args.value}" /><primitives:menu.trigger value="{args.value}"><primitives:menu.indicator /></primitives:menu.trigger>
            <primitives:menu.positioner><primitives:menu.content value="{args.value}"><primitives:menu.arrow />
                <f:if condition="{args.type}"><f:then>
                    <primitives:menu.checkboxItem value="{item.value}" checked="{args.checked}" disabled="{args.disabled}"><primitives:menu.itemText /><primitives:menu.itemIndicator /></primitives:menu.checkboxItem>
                </f:then><f:else><primitives:menu.item value="{item.value}" disabled="{args.disabled}" /></f:else></f:if>
            <primitives:menu.separator /></primitives:menu.content></primitives:menu.positioner>
        </primitives:menu.root>',
        'navigationMenu' => '<primitives:navigationMenu.root {props}><primitives:navigationMenu.list>
            <primitives:navigationMenu.item value="{item.value}" disabled="{args.disabled}"><primitives:navigationMenu.trigger /><primitives:navigationMenu.triggerProxy /><primitives:navigationMenu.viewportProxy /><primitives:navigationMenu.itemIndicator /><primitives:navigationMenu.content /><primitives:navigationMenu.link current="{args.current}" /></primitives:navigationMenu.item>
            <primitives:navigationMenu.indicator><primitives:navigationMenu.arrow /></primitives:navigationMenu.indicator>
        </primitives:navigationMenu.list><primitives:navigationMenu.viewportPositioner><primitives:navigationMenu.viewport /></primitives:navigationMenu.viewportPositioner></primitives:navigationMenu.root>',
        'numberInput' => '<primitives:numberInput.root {props}><primitives:numberInput.label /><primitives:numberInput.control><primitives:numberInput.input /><primitives:numberInput.incrementTrigger /><primitives:numberInput.decrementTrigger /></primitives:numberInput.control><primitives:numberInput.valueText /><primitives:numberInput.scrubber /><primitives:numberInput.hiddenInput /></primitives:numberInput.root>',
        'pagination' => '<primitives:pagination.root {props}><primitives:pagination.firstTrigger /><primitives:pagination.previousTrigger /><primitives:pagination.item value="{item.number}" /><primitives:pagination.ellipsis index="{item.index}" /><primitives:pagination.nextTrigger /><primitives:pagination.lastTrigger /></primitives:pagination.root>',
        'passwordInput' => '<primitives:passwordInput.root {props}><primitives:passwordInput.label /><primitives:passwordInput.control><primitives:passwordInput.input /><primitives:passwordInput.visibilityTrigger /></primitives:passwordInput.control></primitives:passwordInput.root>',
        'popover' => '<primitives:popover.root {props}><primitives:popover.trigger value="{args.value}"><primitives:popover.indicator /></primitives:popover.trigger><primitives:popover.positioner><primitives:popover.content value="{args.value}"><primitives:popover.arrow /><primitives:popover.title /><primitives:popover.description /><primitives:popover.closeTrigger /></primitives:popover.content></primitives:popover.positioner></primitives:popover.root>',
        'radioGroup' => '<primitives:radioGroup.root {props}><primitives:radioGroup.label /><primitives:radioGroup.indicator />
            <primitives:radioGroup.item value="{item.value}" disabled="{args.disabled}" invalid="{args.invalid}"><primitives:radioGroup.itemControl /><primitives:radioGroup.itemText /><primitives:radioGroup.itemHiddenInput /></primitives:radioGroup.item>
        </primitives:radioGroup.root>',
        'select' => '<primitives:select.root {props}>
            <primitives:select.label /><primitives:select.control><primitives:select.trigger><primitives:select.valueText /><primitives:select.indicator /></primitives:select.trigger><primitives:select.clearTrigger /></primitives:select.control><primitives:select.hiddenSelect />
            <primitives:select.positioner><primitives:select.content><primitives:select.list>
                <primitives:select.item item="{item}"><primitives:select.itemText /><primitives:select.itemIndicator /></primitives:select.item>
            </primitives:select.list></primitives:select.content></primitives:select.positioner>
        </primitives:select.root>',
        'slider' => '<primitives:slider.root {props}><primitives:slider.label /><primitives:slider.valueText /><primitives:slider.control><primitives:slider.track><primitives:slider.range /></primitives:slider.track><primitives:slider.thumb index="{item.index}" disabled="{args.disabled}"><primitives:slider.hiddenInput /><primitives:slider.draggingIndicator /></primitives:slider.thumb></primitives:slider.control><primitives:slider.markerGroup><primitives:slider.marker value="{item.number}" /></primitives:slider.markerGroup></primitives:slider.root>',
        'switch' => '<primitives:switch.root {props}><primitives:switch.control><primitives:switch.thumb /></primitives:switch.control><primitives:switch.label /><primitives:switch.hiddenInput /></primitives:switch.root>',
        'tabs' => '<primitives:tabs.root {props}>
            <primitives:tabs.list><primitives:tabs.trigger value="{item.value}" disabled="{args.disabled}" /><primitives:tabs.indicator /></primitives:tabs.list>
            <primitives:tabs.content value="{item.value}" />
        </primitives:tabs.root>',
        'textarea' => '<primitives:textarea.root {props}><primitives:textarea.label /><primitives:textarea.textarea /></primitives:textarea.root>',
        'toc' => '<primitives:toc.root {props}><primitives:toc.nav><primitives:toc.title /><primitives:toc.list><primitives:toc.indicator /><primitives:toc.item value="{item.value}"><primitives:toc.link /></primitives:toc.item></primitives:toc.list></primitives:toc.nav></primitives:toc.root>',
        'toggle' => '<primitives:toggle.root {props}><primitives:toggle.indicator /></primitives:toggle.root>',
        'toggleGroup' => '<primitives:toggleGroup.root {props}><primitives:toggleGroup.item value="{item.value}" disabled="{args.disabled}" /></primitives:toggleGroup.root>',
        'tooltip' => '<primitives:tooltip.root {props}><primitives:tooltip.trigger value="{args.value}" /><primitives:tooltip.positioner><primitives:tooltip.content value="{args.value}"><primitives:tooltip.arrow /></primitives:tooltip.content></primitives:tooltip.positioner></primitives:tooltip.root>',
    ];

    /** The arguments a part takes as an enum. */
    private const array ENUMS = [
        'button' => ['value' => ButtonIndicatorState::class],
        'field' => ['type' => FieldIndicatorType::class, 'match' => ValidityMatch::class],
        'form' => ['value' => FormState::class],
    ];

    /**
     * Where Fluid renders something else than Zag on purpose, with the reason. A difference that is not in this list
     * fails, and so does one in the list that is gone.
     */
    private const array KNOWN = [
        // for your CSS: the styling docs target `[data-accordion-item-trigger][data-disabled]`
        'accordion' => ['itemTrigger[data-disabled] is on, not off'],
        // Zag writes it too from 2.0.0-next.7 on
        'combobox' => ['input[data-disabled] is on, not off'],
        // Zag hides the proxy until it finds a viewport on the page, which it cannot look for on a server
        'navigationMenu' => ['viewportProxy[hidden] is off, not on'],
    ];

    protected function setUp(): void
    {
        parent::setUp();
        // a form needs the plugin namespace of an Extbase request
        $this->setExtbasePlugin('Test', 'Form');
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function components(): iterable
    {
        foreach (array_keys(self::TEMPLATES) as $component) {
            yield $component => [$component];
        }
    }

    #[Test]
    #[DataProvider('components')]
    public function rendersTheFirstStateZagRenders(string $component): void
    {
        $cases = $this->cases();
        $attributes = array_keys(array_merge(...array_column(
            array_merge(...array_column($cases, 'parts')),
            'attributes',
        )));

        $differences = [];
        $compared = 0;
        foreach ($cases as $case) {
            if ($case['component'] !== $component || !$this->takesProps($component, $case['props'])) {
                continue;
            }

            $partsByArguments = [];
            foreach ($case['parts'] as $part) {
                $partsByArguments[(string)json_encode($part['args'])][] = $part;
            }

            foreach ($partsByArguments as $arguments => $parts) {
                if (!$this->takesArguments($component, $parts[0]['args'])) {
                    continue;
                }

                $html = $this->renderCase($component, $case['props'], $parts[0]['args']);
                foreach ($parts as ['part' => $part, 'attributes' => $expected]) {
                    // a primitive of one element, such as the button, has its name alone
                    $tag = $part === 'root' ? "$component(\.root)?[\s>]" : "$component\.$part\b";
                    if (preg_match("/<primitives:$tag/", self::TEMPLATES[$component]) !== 1) {
                        continue;
                    }

                    $element = $this->elementWith($html, sprintf(
                        'data-%s-%s',
                        ComponentNameUtility::camelCaseToLowerCaseDashed($component),
                        ComponentNameUtility::camelCaseToLowerCaseDashed($part),
                    ));
                    foreach ($attributes as $name) {
                        $zag = $this->state($name, $expected[$name] ?? null);
                        $fluid = $this->state($name, $element->get($name));
                        $compared++;
                        if ($zag !== $fluid) {
                            $differences[sprintf('%s[%s] is %s, not %s', $part, $name, $fluid, $zag)] ??=
                                json_encode($case['props']) . ' ' . $arguments;
                        }
                    }
                }
            }
        }

        $this->assertGreaterThan(0, $compared);
        $known = self::KNOWN[$component] ?? [];
        $this->assertSame([], array_diff_key($differences, array_flip($known)), 'Differs from Zag, with a case each');
        $this->assertSame([], array_values(array_diff($known, array_keys($differences))), 'Take these out of KNOWN');
    }

    /**
     * @param array<string, mixed> $props
     * @param array<string, mixed> $arguments
     */
    private function renderCase(string $component, array $props, array $arguments): string
    {
        if ($component === 'menu') {
            // its items are in the template
            unset($props['collection']);
        }

        $template = str_replace(
            '{props}',
            implode(' ', array_map(static fn(string $name): string => "$name=\"{props.$name}\"", array_keys($props))),
            self::TEMPLATES[$component],
        );
        // an argument the item does not pass is left out, an empty one would be `false`
        $template = (string)preg_replace_callback(
            '/ \w+="{args\.(\w+)}"/',
            static fn(array $match): string => array_key_exists($match[1], $arguments) ? $match[0] : '',
            $template,
        );
        if (is_array($props['collection'] ?? null)) {
            $props['collection'] = new ListCollection($props['collection']['items']);
        }
        foreach ($this->typesOf($component) as $name => $type) {
            if (isset($props[$name]) && enum_exists($type)) {
                $props[$name] = $type::from($props[$name]);
            }
        }

        $value = $arguments['value'] ?? null;
        foreach (self::ENUMS[$component] ?? [] as $name => $enum) {
            if (isset($arguments[$name])) {
                $arguments[$name] = $enum::from($arguments[$name]);
            }
        }

        return $this->renderTemplate($template, [
            'props' => $props,
            'args' => $arguments,
            'item' => [
                ...$arguments,
                'value' => $value ?? 'a',
                'number' => is_int($value) ? $value : 1,
                'index' => $arguments['index'] ?? 0,
                'view' => $arguments['view'] ?? 'day',
            ],
        ]);
    }

    /**
     * @param array<string, mixed> $props
     */
    private function takesProps(string $component, array $props): bool
    {
        if (
            // its items have to be in the list of the root
            $component === 'toc' && !isset($props['items']) ||
            // a page below the first one is the first one, for the machine too
            $component === 'pagination' && ($props['defaultPage'] ?? 1) < 1 ||
            // no thumb at all
            $component === 'slider' && ($props['defaultValue'] ?? null) === [] ||
            // the day of the test decides
            $component === 'datePicker' &&
            (isset($props['min']) || isset($props['max'])) &&
            !isset($props['defaultValue']) &&
            !isset($props['defaultFocusedValue'])
        ) {
            return false;
        }

        $types = $this->typesOf($component);
        foreach ($props as $name => $value) {
            $isTaken = match (true) {
                // the length of a collapsed content is text in Fluid, `40px`
                in_array($name, ['collapsedHeight', 'collapsedWidth'], strict: true) => false,
                $name === 'collection' => !isset($value['groupByKey']),
                ($types[$name] ?? '') === 'string[]' => is_array($value),
                default => isset($types[$name]),
            };
            if (!$isTaken) {
                return false;
            }
        }

        return true;
    }

    /**
     * @return array<string, string> The type of every prop of the root
     */
    private function typesOf(string $component): array
    {
        $directory = __DIR__ . '/../../../Resources/Private/Primitives/' . ucfirst($component);
        $root = $directory . '/Root.fluid.html';
        if (!is_file($root)) {
            $root = $directory . '/' . ucfirst($component) . '.fluid.html';
        }

        preg_match_all('/<ui:prop name="(\w+)" type="([^"]+)"/', (string)file_get_contents($root), $declared);

        return array_combine($declared[1], $declared[2]);
    }

    /**
     * @param array<string, mixed> $arguments
     */
    private function takesArguments(string $component, array $arguments): bool
    {
        preg_match_all('/\{(?:args|item)(?:\.(\w+))?\}/', self::TEMPLATES[$component], $taken);
        // a whole `{item}` takes its value and whether it is disabled
        $names = in_array('', $taken[1], strict: true) ? ['value', 'disabled'] : $taken[1];
        if (in_array('number', $names, strict: true)) {
            $names[] = 'value';
        }

        foreach (self::ENUMS[$component] ?? [] as $name => $enum) {
            $value = $arguments[$name] ?? null;
            if ($value !== null && (!is_string($value) || $enum::tryFrom($value) === null)) {
                return false;
            }
        }

        return array_diff(array_keys($arguments), $names) === [];
    }

    /**
     * What an attribute says: a bare one and one with any value are the same, except where the value is the state.
     */
    private function state(string $name, ?string $value): string
    {
        return match (true) {
            $value === null, in_array($value, self::OFF, strict: true) => 'off',
            $name === 'data-state', str_starts_with($name, 'aria-'), $value === 'until-found' => $value,
            default => 'on',
        };
    }

    /**
     * @return list<ZagCase>
     */
    private function cases(): array
    {
        /** @var array{cases: list<ZagCase>} $file */
        $file = json_decode(
            (string)file_get_contents(__DIR__ . '/../../Fixtures/contract-cases.json'),
            associative: true,
            flags: JSON_THROW_ON_ERROR,
        );

        return $file['cases'];
    }
}
