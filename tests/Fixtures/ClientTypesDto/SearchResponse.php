<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;

/** No component refers to it: the answer of an action, which a script fetches. */
#[ExposeToClient]
final class SearchResponse
{
    /**
     * @param Store[] $stores
     */
    public function __construct(
        public array $stores,
        public ?self $next = null,
    ) {}
}
