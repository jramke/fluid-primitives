<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Functional\Command;

use Jramke\FluidPrimitives\Command\ComponentTypesCommand;
use Jramke\FluidPrimitives\Service\ComponentCollectionService;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesBaseComponentCollection;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesBrokenComponentCollection;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesComponentCollection;
use Jramke\FluidPrimitives\Tests\Functional\FunctionalTestCase;
use Jramke\FluidPrimitives\Types\ClientPropsResolver;
use Jramke\FluidPrimitives\Types\TypeScriptTypes;
use PHPUnit\Framework\Attributes\Test;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;

final class ComponentTypesCommandTest extends FunctionalTestCase
{
    protected function tearDown(): void
    {
        unset($GLOBALS['TYPO3_CONF_VARS']['SYS']['fluid']['namespaces']['typesFixture']);
        parent::tearDown();
    }

    #[Test]
    public function writesTheClientPropsOfTheComponentsFluidRenders(): void
    {
        // Fluid renders a component of the last collection that has it: the Select and the Divider of the base package
        // are replaced, the Divider by one without client props.
        $tester = $this->runCommand(ClientTypesBaseComponentCollection::class, ClientTypesComponentCollection::class);

        $this->assertSame(Command::SUCCESS, $tester->getStatusCode(), $tester->getDisplay());
        $expected = <<<'TS'
        // Written by `vendor/bin/typo3 ui:types`, which overwrites every change.
        // prettier-ignore
        import 'fluid-primitives';

        // prettier-ignore
        declare module 'fluid-primitives' {
            interface HydrationProps {
                "typesFixture:examples.countdown": {
                    until: number | string;
                };
                "typesFixture:select": {
                    collection: import('fluid-primitives').CollectionWire<any>;
                    disabled?: boolean;
                    searchUrl: string;
                    defaultValue?: string[];
                    translations: {
                        clearTriggerLabel: string;
                        itemAnnouncement: {
                            other: string;
                            selected: string;
                        };
                    };
                };
                "typesFixture:storeMap": {
                    markers: {
                        label?: string;
                        lat: number;
                        lng: number;
                    }[];
                    zoom: number;
                    apiKey?: string;
                    options?: any;
                    center?: {
                        label?: string;
                        lat: number;
                        lng: number;
                    };
                    selected: string | null;
                };
                "typesFixture:tabs": {
                    loopFocus: boolean;
                    defaultValue?: string;
                    orientation: "horizontal" | "vertical";
                    activationMode: "automatic" | "manual";
                    virtualFocus: boolean;
                    deselectable?: boolean;
                };
            }
        }

        TS;
        $this->assertSame($expected, file_get_contents($this->instancePath . '/types/components.d.ts'));
    }

    #[Test]
    public function namesTheComponentWhoseTemplateCannotBeRead(): void
    {
        $tester = $this->runCommand(ClientTypesBrokenComponentCollection::class);

        $this->assertSame(Command::FAILURE, $tester->getStatusCode());
        $this->assertStringContainsString('<typesFixture:tabs.root>', $tester->getDisplay());
    }

    private function runCommand(string ...$collections): CommandTester
    {
        $GLOBALS['TYPO3_CONF_VARS']['SYS']['fluid']['namespaces']['typesFixture'] = $collections;
        $tester = new CommandTester(new ComponentTypesCommand(
            new ClientPropsResolver($this->get(ComponentCollectionService::class), new TypeScriptTypes()),
        ));
        $tester->execute(['--output' => 'types/components.d.ts']);

        return $tester;
    }
}
