<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesContexts;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;
use Jramke\FluidPrimitives\Contexts\AbstractComponentContext;
use Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto\Coordinates;

final class StoreMapContext extends AbstractComponentContext
{
    /** Replaces the `center` prop, which is a string. */
    #[ExposeToClient(excludeIfNull: true)]
    public function getCenter(): ?Coordinates
    {
        return null;
    }

    #[ExposeToClient]
    public function getSelected(): ?string
    {
        return null;
    }
}
