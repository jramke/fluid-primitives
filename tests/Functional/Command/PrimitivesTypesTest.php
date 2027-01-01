<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Functional\Command;

use Jramke\FluidPrimitives\Command\ClientPropsResolver;
use Jramke\FluidPrimitives\Command\TypeScriptTypes;
use Jramke\FluidPrimitives\Command\TypesFile;
use Jramke\FluidPrimitives\Component\ComponentPrimitivesCollection;
use Jramke\FluidPrimitives\Service\ComponentCollectionService;
use Jramke\FluidPrimitives\Tests\Functional\FunctionalTestCase;
use Jramke\FluidPrimitives\Utility\ComponentNameUtility;
use PHPUnit\Framework\Attributes\Test;

final class PrimitivesTypesTest extends FunctionalTestCase
{
    private const string FILE = __DIR__ . '/../../Fixtures/primitives-props.d.ts';

    /**
     * The props PHP sends for the primitives, which `tests/Client/primitives-props.test.ts` holds against the
     * props their classes take. `UPDATE_FIXTURES=1 composer test:functional -- --filter PrimitivesTypes` writes the
     * file again.
     */
    #[Test]
    public function theTypesOfThePrimitivesAreTheOnesTheClientTestsCompare(): void
    {
        $collection = new ComponentPrimitivesCollection();
        $resolver = new ClientPropsResolver($this->get(ComponentCollectionService::class));
        $types = new TypeScriptTypes();
        $components = [];
        foreach ($collection->getAvailableComponents() as $viewHelperName) {
            if (!$collection->isDeclaredRoot($viewHelperName)) {
                continue;
            }
            $name =
                'primitives:' .
                ComponentNameUtility::getComponentBaseNameFromViewHelperName($viewHelperName, isDeclaredRoot: true);
            $components[$name] = $resolver->resolve($collection, $viewHelperName, $types);
        }
        ksort($components);
        $content = TypesFile::render($components, $types->getClasses());

        if (getenv('UPDATE_FIXTURES') !== false) {
            file_put_contents(self::FILE, $content);
        }
        $this->assertSame(
            TypesFile::hashOf($content),
            TypesFile::hashOf((string)file_get_contents(self::FILE)),
            'A client prop of a primitive changed. Write the fixture again with UPDATE_FIXTURES=1.',
        );
    }
}
