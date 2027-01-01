<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Functional\Types;

use Jramke\FluidPrimitives\Component\ComponentPrimitivesCollection;
use Jramke\FluidPrimitives\Service\ComponentCollectionService;
use Jramke\FluidPrimitives\Tests\Functional\FunctionalTestCase;
use Jramke\FluidPrimitives\Types\ClientPropsResolver;
use Jramke\FluidPrimitives\Types\TypeScriptTypes;
use Jramke\FluidPrimitives\Types\TypesFile;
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
        $resolver = new ClientPropsResolver($this->get(ComponentCollectionService::class), new TypeScriptTypes());
        $content = TypesFile::render($resolver->resolveCollection(new ComponentPrimitivesCollection(), 'primitives'));

        if (getenv('UPDATE_FIXTURES') !== false) {
            file_put_contents(self::FILE, $content);
        }
        $this->assertStringEqualsFile(
            self::FILE,
            $content,
            'A client prop of a primitive changed. Write the fixture again with UPDATE_FIXTURES=1.',
        );
    }
}
