<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Unit;

use Jramke\FluidPrimitives\Registry\HydrationScriptBuilder;
use Jramke\FluidPrimitives\Tests\TestCase;
use PHPUnit\Framework\Attributes\Test;

final class HydrationScriptBuilderTest extends TestCase
{
    private const array ACCORDION = ['autoMount' => true, 'props' => ['id' => '«f1»', 'multiple' => true]];

    #[Test]
    public function writesEachComponentUnderItsNamespaceAndCamelCasePath(): void
    {
        $registry = [
            'ui' => [
                'toggle-group' => ['«f1»' => self::ACCORDION],
                'molecules' => ['checkbox-group' => ['«f2»' => ['autoMount' => false, 'props' => ['id' => '«f2»']]]],
            ],
            'app' => ['card' => ['«f3»' => self::ACCORDION]],
        ];

        $data = json_decode((new HydrationScriptBuilder())->components($registry, development: false), true);

        $this->assertSame(
            ['ui:toggleGroup', 'ui:molecules.checkboxGroup', 'app:card'],
            array_keys($data['components']),
        );
        // `autoMount` only when it keeps the component from mounting
        $this->assertSame(['props' => ['id' => '«f1»', 'multiple' => true]], $data['components']['app:card']['«f3»']);
        $this->assertFalse($data['components']['ui:molecules.checkboxGroup']['«f2»']['autoMount']);
    }

    #[Test]
    public function prettyPrintsInDevelopmentAndMinifiesToASingleLineOtherwise(): void
    {
        $builder = new HydrationScriptBuilder();
        $registry = ['ui' => ['accordion' => ['«f1»' => self::ACCORDION]]];

        $development = $builder->components($registry, development: true);
        $this->assertStringContainsString("\n", $development);

        $production = $builder->components($registry, development: false);
        $this->assertStringNotContainsString("\n", $production);
        $this->assertSame(json_decode($development, true), json_decode($production, true));
    }

    #[Test]
    public function keepsTheTextOfTheDataAsItIsWhenMinified(): void
    {
        $label = "a  =  ( b ) ;  c\t{ d }";

        $js = (new HydrationScriptBuilder())->components([
            'ui' => ['select' => ['«f1»' => ['autoMount' => true, 'props' => ['label' => $label]]]],
        ], development: false);

        $this->assertStringContainsString('"label":' . json_encode($label), $js);
    }

    #[Test]
    public function escapesScriptTagBreakoutInBothBlocksAndModes(): void
    {
        $builder = new HydrationScriptBuilder();
        $breakout = '</script><script>alert(1)</script>';
        $registry = ['ui' => ['accordion' => ['«f1»' => ['autoMount' => true, 'props' => ['label' => $breakout]]]]];

        foreach ([true, false] as $development) {
            $mode = $development ? 'development' : 'production';
            $this->assertStringNotContainsString('</script>', $builder->components($registry, $development), $mode);
            $this->assertStringNotContainsString(
                '</script>',
                (string)$builder->fluidData(['label' => $breakout], [], $development),
                $mode,
            );
        }
    }

    #[Test]
    public function writesTheGlobalsAndNestedComponentsIntoFluidsOwnBlockOnlyWhenThereAreAny(): void
    {
        $builder = new HydrationScriptBuilder();
        $nested = ['ui:field-array:«f0»:itemTemplate' => [['name' => 'ui:field', 'id' => '«f1»']]];

        $data = json_decode((string)$builder->fluidData(null, $nested, development: false), true);
        $this->assertSame(['nestedComponents' => $nested], $data);
        // the globals as a map, also when there are none
        $this->assertSame('{"globals":{}}', $builder->fluidData([], [], development: false));
        $this->assertNull($builder->fluidData(null, [], development: false));
    }
}
