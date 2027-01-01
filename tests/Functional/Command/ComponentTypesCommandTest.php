<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Functional\Command;

use Jramke\FluidPrimitives\Command\ClientPropsResolver;
use Jramke\FluidPrimitives\Command\ComponentTypesCommand;
use Jramke\FluidPrimitives\Command\ExposedClassFinder;
use Jramke\FluidPrimitives\Service\ComponentCollectionService;
use Jramke\FluidPrimitives\Service\PackageResolver;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesBaseComponentCollection;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesBrokenComponentCollection;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesComponentCollection;
use Jramke\FluidPrimitives\Tests\Functional\FunctionalTestCase;
use PHPUnit\Framework\Attributes\Test;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Tester\CommandTester;
use TYPO3\CMS\Core\Utility\GeneralUtility;

final class ComponentTypesCommandTest extends FunctionalTestCase
{
    private const string FILE = 'types.generated/fluid-primitives.d.ts';

    protected function setUp(): void
    {
        parent::setUp();
        $GLOBALS['TYPO3_CONF_VARS']['SYS']['fluid']['namespaces']['typesFixture'] = [
            // Fluid renders a component of the last collection that has it
            ClientTypesBaseComponentCollection::class,
            ClientTypesComponentCollection::class,
        ];
        @unlink($this->instancePath . '/' . self::FILE);
    }

    protected function tearDown(): void
    {
        unset($GLOBALS['TYPO3_CONF_VARS']['SYS']['fluid']['namespaces']['typesFixture']);
        parent::tearDown();
    }

    #[Test]
    public function writesTheClientPropsOfTheOwnComponentsAndTheClassesTheyReferTo(): void
    {
        $tester = $this->runCommand();

        $this->assertSame(Command::SUCCESS, $tester->getStatusCode(), $tester->getDisplay());
        // The Divider has no client props, and the one of the base package is not rendered. The Tabs and the FancyTabs
        // around them only wrap a primitive, whose class types them. The Select adds a prop, the Chips change one.
        $expected = <<<'TS'
        export {};

        declare global {
            namespace Jramke.FluidPrimitives.Domain.Dto {
                type ListCollection = import('fluid-primitives').CollectionWire<any>;
            }
            namespace Jramke.FluidPrimitives.Tests.Fixtures.ClientTypesDto {
                type Coordinates = {
                    label?: string;
                    lat: number;
                    lng: number;
                };
                type Day = 'mo' | 'Sunday\'s';
                type SearchResponse = {
                    stores: globalThis.Jramke.FluidPrimitives.Tests.Fixtures.ClientTypesDto.Store[];
                    next: globalThis.Jramke.FluidPrimitives.Tests.Fixtures.ClientTypesDto.SearchResponse | null;
                };
                type Store = {
                    name: string;
                    phone: string | null;
                    openOn: globalThis.Jramke.FluidPrimitives.Tests.Fixtures.ClientTypesDto.Day[];
                    position: globalThis.Jramke.FluidPrimitives.Tests.Fixtures.ClientTypesDto.Coordinates;
                    openedOn: any;
                    badge: any;
                };
            }
        }

        declare module 'fluid-primitives' {
            interface HydrationProps {
                'typesFixture:chips': {
                    virtualFocus: boolean;
                    defaultValue?: number;
                };
                'typesFixture:examples.countdown': {
                    until: number | string;
                };
                'typesFixture:select': {
                    collection: globalThis.Jramke.FluidPrimitives.Domain.Dto.ListCollection;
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
                'typesFixture:storeMap': {
                    stores: globalThis.Jramke.FluidPrimitives.Tests.Fixtures.ClientTypesDto.Store[];
                    zoom: number;
                    apiKey?: string;
                    options?: any;
                    center?: globalThis.Jramke.FluidPrimitives.Tests.Fixtures.ClientTypesDto.Coordinates;
                    selected: string | null;
                };
            }
        }

        TS;
        $this->assertStringEndsWith("\n\n" . $expected, $this->file());
    }

    #[Test]
    public function checkFailsForAnOutdatedFileButNotForAFormattedOne(): void
    {
        $this->assertSame(Command::FAILURE, $this->runCommand(['--check' => true])->getStatusCode());
        $this->assertFileDoesNotExist($this->instancePath . '/' . self::FILE);

        $this->runCommand();
        $formatted = str_replace(['    ', "'"], ["\t", '"'], $this->file());
        file_put_contents($this->instancePath . '/' . self::FILE, $formatted);
        $this->assertSame(Command::SUCCESS, $this->runCommand(['--check' => true])->getStatusCode());

        // the SearchResponse is gone
        $check = $this->runCommand(['--check' => true], classesDirectory: __DIR__ . '/../../Fixtures/Contexts');
        $this->assertSame(Command::FAILURE, $check->getStatusCode());
        $this->assertStringContainsString('not up to date', $check->getDisplay());
        $this->assertSame($formatted, $this->file());
    }

    #[Test]
    public function namesWhatBecameAnyOnlyWhenVerbose(): void
    {
        $this->assertStringNotContainsString('typesFixture:storeMap', $this->runCommand()->getDisplay());

        $output = $this->runCommand(verbosity: OutputInterface::VERBOSITY_VERBOSE)->getDisplay();
        $this->assertStringContainsString('typesFixture:storeMap: options', $output);
        $this->assertStringContainsString('ClientTypesDto\Store: openedOn', $output);
    }

    #[Test]
    public function leavesAFileAloneThatItDidNotWrite(): void
    {
        $file = $this->instancePath . '/types.generated/global.d.ts';
        GeneralUtility::mkdir_deep(dirname($file));
        file_put_contents($file, "declare const mine: string;\n");

        $tester = $this->runCommand(['--output' => 'types.generated/global.d.ts']);

        $this->assertSame(Command::FAILURE, $tester->getStatusCode());
        $this->assertSame("declare const mine: string;\n", file_get_contents($file));
    }

    #[Test]
    public function namesTheComponentWhoseTemplateCannotBeRead(): void
    {
        $GLOBALS['TYPO3_CONF_VARS']['SYS']['fluid']['namespaces']['typesFixture'] = [
            ClientTypesBrokenComponentCollection::class,
        ];

        $tester = $this->runCommand();

        $this->assertSame(Command::FAILURE, $tester->getStatusCode());
        $this->assertStringContainsString('typesFixture:tabs', $tester->getDisplay());
        $this->assertFileDoesNotExist($this->instancePath . '/' . self::FILE);
    }

    /** @param array<string, mixed> $input */
    private function runCommand(
        array $input = [],
        string $classesDirectory = __DIR__ . '/../../Fixtures/ClientTypesDto',
        int $verbosity = OutputInterface::VERBOSITY_NORMAL,
    ): CommandTester {
        $packageResolver = $this->createStub(PackageResolver::class);
        $packageResolver->method('getLocalClassesDirectories')->willReturn([$classesDirectory]);
        $tester = new CommandTester(
            new ComponentTypesCommand(
                new ClientPropsResolver($this->get(ComponentCollectionService::class)),
                new ExposedClassFinder($packageResolver),
            ),
        );
        $tester->execute($input, ['verbosity' => $verbosity]);

        return $tester;
    }

    private function file(): string
    {
        return (string)file_get_contents($this->instancePath . '/' . self::FILE);
    }
}
