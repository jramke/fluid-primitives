<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Functional\Hydration;

use Jramke\FluidPrimitives\Contexts\GlobalContext;
use Jramke\FluidPrimitives\Domain\Dto\ListCollection;
use Jramke\FluidPrimitives\Exception\HydrationException;
use Jramke\FluidPrimitives\Registry\HydrationRegistry;
use Jramke\FluidPrimitives\Tests\Fixtures\CircularObject;
use Jramke\FluidPrimitives\Tests\Fixtures\HydrationEdgeCasesCollection;
use Jramke\FluidPrimitives\Tests\Fixtures\PlainObject;
use Jramke\FluidPrimitives\Tests\Fixtures\PrivateStateObject;
use Jramke\FluidPrimitives\Tests\Functional\FunctionalTestCase;
use PHPUnit\Framework\Attributes\Test;
use TYPO3\CMS\Core\Page\AssetCollector;
use TYPO3Fluid\Fluid\Core\ViewHelper\InvalidArgumentValueException;

/**
 * Covers {@see \Jramke\FluidPrimitives\Service\Component\ComponentHydrationCollector}'s object-prop
 * conversion hook and required-prop null-safety fix end to end, through real component rendering -
 * {@see \Jramke\FluidPrimitives\Tests\Fixtures\HydrationEdgeCasesCollection} exercises the two
 * fail-fast paths; {@see \Jramke\FluidPrimitives\Domain\Dto\ListCollection}'s own
 * `ClientTypeAwareInterface` implementation is covered by rendering Select/Combobox for real.
 */
final class ComponentHydrationCollectorTest extends FunctionalTestCase
{
    /**
     * Hydration now requires a component's collection to be globally registered (see
     * ComponentIdentityResolver::resolve()) - registering it only on this one view's own resolver
     * (as every other test in this file used to, and still does for the *ViewHelper-resolution*
     * side) is no longer enough on its own for the namespace-identifier reverse lookup to succeed.
     */
    protected function setUp(): void
    {
        parent::setUp();
        $GLOBALS['TYPO3_CONF_VARS']['SYS']['fluid']['namespaces']['hydrationFixture'] = [
            HydrationEdgeCasesCollection::class,
        ];
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['TYPO3_CONF_VARS']['SYS']['fluid']['namespaces']['hydrationFixture']);
        parent::tearDown();
    }

    #[Test]
    public function throwsWhenARequiredClientPropIsExplicitlyNull(): void
    {
        $view = $this->getView();
        $view
            ->getRenderingContext()
            ->getViewHelperResolver()
            ->addNamespace('hydrationFixture', new HydrationEdgeCasesCollection());

        $this->expectException(InvalidArgumentValueException::class);
        $this->expectExceptionMessage('requiredProp');

        $this->renderTemplate('<hydrationFixture:edgeCases requiredProp="{explicitNull}" />', ['explicitNull' => null]);
    }

    #[Test]
    public function doesNotThrowWhenARequiredClientPropIsActuallyProvided(): void
    {
        $view = $this->getView();
        $view
            ->getRenderingContext()
            ->getViewHelperResolver()
            ->addNamespace('hydrationFixture', new HydrationEdgeCasesCollection());

        $html = $this->renderTemplate('<hydrationFixture:edgeCases requiredProp="a real value" />');

        $hydrationData = HydrationRegistry::getInstance()->getAll();
        $edgeCaseData = array_values($hydrationData['hydrationFixture']['edgeCases'])[0];

        $this->assertStringContainsString('data-edge-cases-root="', $html);
        $this->assertSame('a real value', $edgeCaseData['props']['requiredProp']);
    }

    /**
     * The `ids` prop every root component takes is the only way to give a ref'd part an id - for a custom
     * component just as for a primitive - and it's the same map the client machine receives, so the
     * server-rendered id and the one the client uses can't disagree.
     */
    #[Test]
    public function rendersAnIdForARefDeclaredThroughTheRootsIdsPropAndShipsItToTheClient(): void
    {
        $view = $this->getView();
        $view
            ->getRenderingContext()
            ->getViewHelperResolver()
            ->addNamespace('hydrationFixture', new HydrationEdgeCasesCollection());

        $html = $this->renderTemplate(
            '<hydrationFixture:edgeCases requiredProp="a real value" rootId="my-root" ids="{root: \'my-explicit-root-id\'}" />',
        );

        $this->assertStringContainsString('id="my-explicit-root-id" data-edge-cases-root="my-root"', $html);
        $edgeCaseData = HydrationRegistry::getInstance()->getAll()['hydrationFixture']['edgeCases']['my-root'];
        $this->assertSame(['root' => 'my-explicit-root-id'], $edgeCaseData['props']['ids']);
    }

    #[Test]
    public function sendsAPlainObjectAsItsPublicProperties(): void
    {
        $this->useEdgeCasesCollection();

        $this->renderTemplate('<hydrationFixture:edgeCases requiredProp="value" objectProp="{obj}" rootId="plain" />', [
            'obj' => new PlainObject(),
        ]);

        $props = HydrationRegistry::getInstance()->getAll()['hydrationFixture']['edgeCases']['plain']['props'];
        $this->assertSame('{"value":"shipped"}', json_encode($props['objectProp']));
    }

    #[Test]
    public function rejectsAnObjectTheClientCouldNotUse(): void
    {
        $this->useEdgeCasesCollection();

        foreach ([new PrivateStateObject(), new \DateTimeImmutable()] as $object) {
            $this->assertRenderThrows(
                HydrationException::class,
                sprintf('"objectProp" for component "edgeCases" is a "%s" instance', $object::class),
                fn() => $this->renderTemplate('<hydrationFixture:edgeCases requiredProp="value" objectProp="{obj}" />', [
                    'obj' => $object,
                ]),
            );
        }
    }

    #[Test]
    public function aValueJsonCannotEncodeFailsWithItsPropAndLeavesTheRegistryUsable(): void
    {
        $this->useEdgeCasesCollection();

        $template = '<hydrationFixture:edgeCases requiredProp="{required}" objectProp="{object}" />';
        $cases = [
            'requiredProp' => ['required' => "\xB1\x31", 'object' => null],
            'objectProp' => ['required' => 'value', 'object' => new CircularObject()],
        ];
        foreach ($cases as $prop => $variables) {
            $this->assertRenderThrows(
                HydrationException::class,
                sprintf('prop "%s" of the component "hydrationFixture:edgeCases" cannot be encoded as JSON', $prop),
                fn() => $this->renderTemplate($template, $variables),
            );
        }

        // Positive control: the failed entries are not stored, so a later component still renders.
        $this->renderTemplate($template, ['required' => 'fine', 'object' => null]);
        $this->assertCount(1, HydrationRegistry::getInstance()->getAll()['hydrationFixture']['edgeCases']);
    }

    /**
     * The attributes lose where a digit meets a capital, as Zag's do, so the name the client mounts the
     * component under cannot come from them.
     */
    #[Test]
    public function keepsTheNameOfAComponentThatItsAttributesDoNot(): void
    {
        $this->useEdgeCasesCollection();
        // a registry that writes into the AssetCollector of this test, as GlobalContextTest does
        $registry = new \ReflectionProperty(HydrationRegistry::class, 'instance');
        $registry->setValue(null, new HydrationRegistry($this->get(AssetCollector::class), new GlobalContext()));

        $html = $this->renderTemplate('<hydrationFixture:step2Card rootId="delivery" open="{true}" />');

        $block = $this->get(AssetCollector::class)->getInlineJavaScripts()['html-primitives-data']['source'];
        $registry->setValue(null, null);
        $this->assertSame(['delivery'], $this->valuesOf($html, 'data-step2card-root'));
        $this->assertSame(['delivery'], $this->valuesOf($html, 'data-step2card-step2label'));
        $entry = json_decode((string)$block, true)['components']['hydrationFixture:step2Card']['delivery'] ?? [];
        $this->assertTrue($entry['props']['open'] ?? null);
        $this->assertSame(['morning' => ['disabled' => true]], $entry['items'] ?? null);
    }

    private function useEdgeCasesCollection(): void
    {
        $this
            ->getView()
            ->getRenderingContext()
            ->getViewHelperResolver()
            ->addNamespace('hydrationFixture', new HydrationEdgeCasesCollection());
    }

    /**
     * Select and Combobox both accept a `collection` prop typed as {@see ListCollection}, which
     * implements `ClientTypeAwareInterface` - confirms the collector leaves it as the real
     * `ListCollection` instance (not a lossy array conversion) for both, the same value its own
     * `jsonSerialize()` later turns into the wire payload the client's `ListCollectionData` type
     * describes.
     */
    #[Test]
    public function leavesListCollectionUntouchedForSelectAndCombobox(): void
    {
        $collection = new ListCollection([['value' => 'opt-1', 'label' => 'Option 1']]);

        $this->renderTemplate(
            '<primitives:select.root collection="{collection}"><primitives:select.control><primitives:select.trigger>Select</primitives:select.trigger></primitives:select.control></primitives:select.root>',
            ['collection' => $collection],
        );
        $selectData = array_values(HydrationRegistry::getInstance()->getAll()['primitives']['select'])[0];
        $this->assertSame($collection, $selectData['props']['collection']);

        HydrationRegistry::getInstance()->clear();

        $this->renderTemplate('<primitives:combobox.root collection="{collection}" />', ['collection' => $collection]);
        $comboboxData = array_values(HydrationRegistry::getInstance()->getAll()['primitives']['combobox'])[0];
        $this->assertSame($collection, $comboboxData['props']['collection']);
    }
}
