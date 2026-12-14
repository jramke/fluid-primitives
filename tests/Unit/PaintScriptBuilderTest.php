<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Unit;

use Jramke\FluidPrimitives\Registry\PaintScriptBuilder;
use Jramke\FluidPrimitives\Tests\TestCase;
use PHPUnit\Framework\Attributes\Test;

final class PaintScriptBuilderTest extends TestCase
{
    #[Test]
    public function joinsTheRuntimeAndThePaintFunctionsOfTheComponentsByTheirPath(): void
    {
        $fragments = json_decode(
            (string)file_get_contents(__DIR__ . '/../../Resources/Private/Paint/fragments.json'),
            true,
        );
        $builder = new PaintScriptBuilder();

        $script = $builder->build(['ui:tabs', 'ui:select', 'ui:molecules.checkboxGroup']);

        $this->assertStringContainsString('"ui:tabs":' . $fragments['components']['tabs']['code'], $script);
        $this->assertStringContainsString('"ui:select":' . $fragments['components']['select']['code'], $script);
        $this->assertStringNotContainsString('checkboxGroup', $script, 'no paint function, nothing for it');
        // every chunk once, also the ones both need
        preg_match_all('/m\[(\d+)\]=\(/', $script, $chunks);
        $this->assertSame(array_unique($chunks[1]), $chunks[1]);
        $this->assertContains((string)$fragments['runtime']['chunk'], $chunks[1]);
        $this->assertSame('', $builder->build(['ui:card']));
    }
}
