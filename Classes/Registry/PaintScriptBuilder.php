<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Registry;

/**
 * Joins the paint script of a page: the code that writes the first state of its components from their props
 * while the page parses, before they mount. It comes from vanilla-primitives as fragments that share one scope
 * (`Resources/Private/Paint/fragments.json`, copied by `npm run paint`): the runtime, chunks several components
 * share, and one paint function per component. A page gets the runtime, each chunk it needs once, and the paint
 * functions of its components, as `composePaint()` of vanilla-primitives does.
 */
final class PaintScriptBuilder
{
    private const string FRAGMENTS = __DIR__ . '/../../Resources/Private/Paint/fragments.json';

    /** @var array{runtime: array{chunk: int, start: string}, chunks: array<string, array{code: string, deps: list<int>}>, components: array<string, array{code: string, deps: list<int>}>}|null */
    private static ?array $fragments = null;

    /**
     * The script for the components of the page, by the names they hydrate under (`ui:tabs`, `ui:datePicker`). A
     * name paints as the component of the package its path names: `ui:tabs` as Tabs. Empty when none of them has
     * a paint function.
     *
     * @param list<string> $names
     */
    public function build(array $names): string
    {
        self::$fragments ??= $this->read();
        $fragments = self::$fragments;
        $paints = [];
        foreach ($names as $name) {
            $separator = strpos($name, needle: ':');
            $path = $separator === false ? $name : substr($name, $separator + 1);
            if (array_key_exists($path, $fragments['components'])) {
                $paints[$name] = $fragments['components'][$path];
            }
        }
        if ($paints === []) {
            return '';
        }
        ksort($paints);

        // every chunk once, after the chunks it needs
        $chunks = [];
        $this->addChunk($fragments['chunks'], $fragments['runtime']['chunk'], $chunks);
        $functions = [];
        foreach ($paints as $name => $fragment) {
            foreach ($fragment['deps'] as $dep) {
                $this->addChunk($fragments['chunks'], $dep, $chunks);
            }
            $functions[] = json_encode($name, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES) . ':' . $fragment['code'];
        }

        $code = sprintf(
            '(()=>{"use strict";let m=[];%sm[%d].%s({%s})})()',
            implode('', $chunks),
            $fragments['runtime']['chunk'],
            $fragments['runtime']['start'],
            implode(',', $functions),
        );

        // in a string of the code, `<\/script` is the same text and cannot end the script element
        return str_replace(search: '</script', replace: '<\/script', subject: $code);
    }

    /**
     * Adds chunk `$id` after the chunks it needs, unless it is there already.
     *
     * @param array<string, array{code: string, deps: list<int>}> $all every chunk of the fragments, by id
     * @param array<int, string> $chunks the code of the chunks so far, by id, in order
     */
    private function addChunk(array $all, int $id, array &$chunks): void
    {
        if (array_key_exists($id, $chunks)) {
            return;
        }
        // taken before its deps, so a cycle cannot recurse forever; filled once they are in
        $chunks[$id] = '';
        $code = $all[(string)$id]['code'];
        foreach ($all[(string)$id]['deps'] as $dep) {
            $this->addChunk($all, $dep, $chunks);
        }
        unset($chunks[$id]);
        $chunks[$id] = $code;
    }

    /** @return array{runtime: array{chunk: int, start: string}, chunks: array<string, array{code: string, deps: list<int>}>, components: array<string, array{code: string, deps: list<int>}>} */
    private function read(): array
    {
        /** @var array{runtime: array{chunk: int, start: string}, chunks: array<string, array{code: string, deps: list<int>}>, components: array<string, array{code: string, deps: list<int>}>} */
        return json_decode((string)file_get_contents(self::FRAGMENTS), associative: true, flags: JSON_THROW_ON_ERROR);
    }
}
