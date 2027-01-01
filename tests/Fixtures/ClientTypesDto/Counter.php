<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto;

final class Counter
{
    public static int $instances = 0;
    public ?int $count = null;
    /** @var array<string, bool> */
    public array $flags = [];
    public $untyped;
    protected int $hidden = 1;
}
