<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Functional\Components;

use Jramke\FluidPrimitives\Contexts\GlobalContext;
use Jramke\FluidPrimitives\Registry\HydrationRegistry;
use Jramke\FluidPrimitives\Tests\Functional\FunctionalTestCase;
use PHPUnit\Framework\Attributes\Test;
use TYPO3\CMS\Core\Page\AssetCollector;

final class AccordionRenderingTest extends FunctionalTestCase
{
    private const array PARTS = ['item', 'item-header', 'item-trigger', 'item-content'];

    #[Test]
    public function marksEveryPartWithTheGeneratedRootIdAndTheValueOfItsItem(): void
    {
        $html = $this->renderTemplate($this->accordion('', 'item-1', 'item-2'));

        $rootIds = $this->valuesOf($html, 'data-accordion-root');
        $this->assertCount(1, $rootIds);
        $this->assertNotSame('', $rootIds[0]);

        foreach (self::PARTS as $part) {
            $attribute = 'data-accordion-' . $part;
            $this->assertSame([$rootIds[0], $rootIds[0]], $this->valuesOf($html, $attribute), $part);
            $this->assertSame(['item-1', 'item-2'], array_keys($this->elementsByValue($html, $attribute)), $part);
        }

        $item = $this->elementsByValue($html, 'data-accordion-item-trigger')['item-1'];
        $this->assertSame('button', $item->tag);
        $this->assertSame('button', $item->get('type'));
        $this->assertSame('h3', $this->elementsByValue($html, 'data-accordion-item-header')['item-1']->tag);
        $this->assertSame(
            'region',
            $this->elementsByValue($html, 'data-accordion-item-content')['item-1']->get('role'),
        );
    }

    #[Test]
    public function rendersAnItemOpenOnlyWhenItsValueIsInTheDefaultValue(): void
    {
        $html = $this->renderTemplate($this->accordion(
            'defaultValue="{0: \'item-1\', 1: \'item-2\'}"',
            'item-1',
            'item-2',
            'item-3',
        ));

        foreach (['item', 'item-header', 'item-trigger'] as $part) {
            foreach ($this->elementsByValue($html, 'data-accordion-' . $part) as $value => $element) {
                $this->assertSame(
                    $value === 'item-3' ? 'closed' : 'open',
                    $element->get('data-state'),
                    $part . ' ' . $value,
                );
            }
        }
        foreach ($this->elementsByValue($html, 'data-accordion-item-trigger') as $value => $trigger) {
            $this->assertSame($value === 'item-3' ? 'false' : 'true', $trigger->get('aria-expanded'), $value);
        }
        // open content has no data-state on load, so its open animation does not run before hydration
        foreach ($this->elementsByValue($html, 'data-accordion-item-content') as $value => $content) {
            $this->assertSame($value === 'item-3', $content->has('hidden'), $value);
            $this->assertSame($value === 'item-3' ? 'closed' : null, $content->get('data-state'), $value);
        }
    }

    #[Test]
    public function keepsClosedItemsFindableWithTheBrowserSearchWhenHiddenUntilFoundIsSet(): void
    {
        $contentsOf = fn(string $rootArguments): array => $this->elementsByValue(
            $this->renderTemplate($this->accordion($rootArguments, 'item-1', 'item-2')),
            'data-accordion-item-content',
        );

        $found = $contentsOf('hiddenUntilFound="{true}" defaultValue="{0: \'item-1\'}"');
        $this->assertFalse($found['item-1']->has('hidden'));
        $this->assertSame('until-found', $found['item-2']->get('hidden'));

        $plain = $contentsOf('defaultValue="{0: \'item-1\'}"');
        $this->assertTrue($plain['item-2']->has('hidden'));
        $this->assertNotSame('until-found', $plain['item-2']->get('hidden'));
    }

    #[Test]
    public function disablesAnItemNativelyOnItsOwnOrThroughTheRootAndLetsItOverrideTheRoot(): void
    {
        $item = static fn(string $value, string $arguments = ''): string => (
            '
            <primitives:accordion.item value="' . $value . '" ' . $arguments . '>
                <primitives:accordion.itemHeader>
                    <primitives:accordion.itemTrigger>Trigger</primitives:accordion.itemTrigger>
                </primitives:accordion.itemHeader>
                <primitives:accordion.itemContent>Content</primitives:accordion.itemContent>
            </primitives:accordion.item>
        '
        );
        $disabled = static fn($element): array => [
            $element->has('disabled'),
            $element->get('aria-disabled'),
            $element->has('data-disabled'),
        ];

        $rootDisabled = $this->renderTemplate(
            '<primitives:accordion.root disabled="{true}">' .
            $item('inherits') .
            $item('overrides', 'disabled="{false}"') .
            '</primitives:accordion.root>',
        );
        $triggers = $this->elementsByValue($rootDisabled, 'data-accordion-item-trigger');
        $this->assertSame([true, 'true', true], $disabled($triggers['inherits']));
        $this->assertSame([false, 'false', false], $disabled($triggers['overrides']));

        // a registry that writes into the AssetCollector of this test, as GlobalContextTest does
        $registry = new \ReflectionProperty(HydrationRegistry::class, 'instance');
        $registry->setValue(null, new HydrationRegistry($this->get(AssetCollector::class), new GlobalContext()));
        $itemDisabled = $this->renderTemplate(
            '<primitives:accordion.root>' .
            $item('off', 'disabled="{true}"') .
            $item('on') .
            $item('overrides', 'disabled="{false}"') .
            '</primitives:accordion.root>',
        );
        $triggers = $this->elementsByValue($itemDisabled, 'data-accordion-item-trigger');
        $this->assertSame([true, 'true', true], $disabled($triggers['off']));
        $this->assertSame([false, 'false', false], $disabled($triggers['on']));
        // the header carries the same state and value, the client spreads it by value
        $header = $this->elementsByValue($itemDisabled, 'data-accordion-item-header')['off'];
        $this->assertTrue($header->has('data-disabled'));
        $this->assertSame('off', $header->get('data-value'));
        // the item's own argument goes to the client in the hydration data
        $block = $this->get(AssetCollector::class)->getInlineJavaScripts()['html-primitives-data']['source'];
        $entries = json_decode((string)$block, true)['components']['primitives:accordion'];
        $registry->setValue(null, null);
        // `false` too, which enables an item of a disabled accordion
        $this->assertSame(
            [['off' => ['disabled' => true], 'overrides' => ['disabled' => false]]],
            array_values(array_column($entries, 'items')),
        );
    }

    #[Test]
    public function passesOrientationOnToEveryPart(): void
    {
        $html = $this->renderTemplate($this->accordion(
            'orientation="{f:constant(name: \'Jramke\FluidPrimitives\Enum\Orientation::Horizontal\')}"',
            'item-1',
        ));

        foreach (['root', 'item', 'item-trigger', 'item-content'] as $part) {
            $this->assertSame(
                'horizontal',
                $this->elementWith($html, 'data-accordion-' . $part)->get('data-orientation'),
                $part,
            );
        }
    }

    #[Test]
    public function registersOneRootWithItsClientProps(): void
    {
        $this->renderTemplate($this->accordion(
            'multiple="{true}" collapsible="{false}" defaultValue="{0: \'item-1\'}"',
            'item-1',
            'item-2',
        ));

        $accordions = HydrationRegistry::getInstance()->getAll()['primitives']['accordion'];

        // items, triggers and the like are parts of the root, not roots of their own
        $this->assertCount(1, $accordions);
        $props = array_values($accordions)[0]['props'];
        $this->assertTrue($props['multiple']);
        $this->assertFalse($props['collapsible']);
        $this->assertSame(['item-1'], $props['defaultValue']);
    }

    private function accordion(string $rootArguments, string ...$values): string
    {
        $items = '';
        foreach ($values as $value) {
            $items .= '
                <primitives:accordion.item value="' . $value . '">
                    <primitives:accordion.itemHeader>
                        <primitives:accordion.itemTrigger>Trigger</primitives:accordion.itemTrigger>
                    </primitives:accordion.itemHeader>
                    <primitives:accordion.itemContent>Content</primitives:accordion.itemContent>
                </primitives:accordion.item>
            ';
        }

        return '<primitives:accordion.root ' . $rootArguments . '>' . $items . '</primitives:accordion.root>';
    }
}
