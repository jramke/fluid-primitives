<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto;

use JsonSerializable;

final class Labels implements JsonSerializable
{
    public int $count = 0;

    /** @return array<string, string> */
    #[\Override]
    public function jsonSerialize(): array
    {
        return [];
    }
}
