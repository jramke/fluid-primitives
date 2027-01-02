<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto;

use JsonSerializable;

final class UndocumentedPayload implements JsonSerializable
{
    public int $count = 0;

    #[\Override]
    public function jsonSerialize(): array
    {
        return [];
    }
}
