<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Tests\Fixtures\ClientTypesDto;

use DateTimeImmutable;
use Vendor\NotInstalled\Badge;

final class Store
{
    public static int $created = 0;

    /**
     * @param list<Day> $openOn
     */
    public function __construct(
        public string $name,
        public ?string $phone,
        public array $openOn,
        public Coordinates $position,
        public DateTimeImmutable $openedOn,
        public ?Badge $badge = null,
        public ?self $parent = null,
        protected string $note = '',
    ) {}
}
