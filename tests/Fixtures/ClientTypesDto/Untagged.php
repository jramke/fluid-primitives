<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;

/** Only a method has the attribute, so the class is none to write. */
final class Untagged
{
    public string $name = '';

    #[ExposeToClient]
    public function getName(): string
    {
        return $this->name;
    }
}
