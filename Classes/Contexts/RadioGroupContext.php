<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Contexts;

use Jramke\FluidPrimitives\Traits\HasEmptyValueInputTrait;
use Jramke\FluidPrimitives\Utility\Typed;

class RadioGroupContext extends AbstractComponentContext
{
    use HasEmptyValueInputTrait;

    /**
     * @param array{ value:string, disabled?:bool|null, invalid?:bool|null } $itemProps
     */
    public function getItemDataAttributes(array $itemProps): array
    {
        $itemState = $this->getItemState($itemProps);

        return [
            'disabled' => $itemState['disabled'],
            'readonly' => $this->get('readOnly') ?? null,
            'invalid' => $itemState['invalid'],
            'state' => $itemState['checked'] ? 'checked' : 'unchecked',
            'orientation' => $this->get('orientation') ?? null,
        ];
    }

    /**
     * @param array{ value:string, disabled?:bool|null, invalid?:bool|null } $itemProps
     */
    public function getItemState(array $itemProps): array
    {
        return [
            'value' => $itemProps['value'],
            'disabled' => Typed::bool($itemProps['disabled'] ?? null) || Typed::bool($this->get('disabled')),
            'invalid' => Typed::bool($itemProps['invalid'] ?? null) || Typed::bool($this->get('invalid')),
            'checked' => $this->get('defaultValue') === $itemProps['value'],
        ];
    }
}
