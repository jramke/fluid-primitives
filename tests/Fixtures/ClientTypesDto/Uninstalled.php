<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;
use Vendor\NotInstalled\Base;

/** Loading it is an error while the other package is not installed. */
#[ExposeToClient]
final class Uninstalled extends Base
{
    public string $name = '';
}
