<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Command;

use Jramke\FluidPrimitives\Exception\ConfigurationException;
use Jramke\FluidPrimitives\Utility\Typed;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;
use TYPO3\CMS\Core\Core\Environment;
use TYPO3\CMS\Core\Utility\GeneralUtility;

#[AsCommand(name: 'ui:types', description: 'Write the TypeScript types of the client props of your own components')]
class ComponentTypesCommand extends Command
{
    public function __construct(
        private readonly ClientPropsResolver $clientPropsResolver,
        private readonly ExposedClassFinder $exposedClassFinder,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->setHelp(
            'Writes one .d.ts file with the props of every component of your collections that the client gets, and ' .
            'the classes they refer to, but not the globals. mountAll(\'ui:storeMap\', ({ props }) => ...) then knows its props. A ' .
            'component that only wraps a primitive is left out: pass the class of the primitive to mountAll().',
        );
        $this->addOption(
            'output',
            'o',
            InputOption::VALUE_REQUIRED,
            'The file to write, relative to the root of the project. Your tsconfig.json has to include it.',
            'types.generated/fluid-primitives.d.ts',
        );
        $this->addOption(
            'check',
            null,
            InputOption::VALUE_NONE,
            'Write nothing and fail when the file is not up to date, for CI. You can format the file.',
        );
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $option = Typed::string($input->getOption('output'));
        $file = str_starts_with($option, '/') ? $option : Environment::getProjectPath() . '/' . $option;

        $types = new TypeScriptTypes();
        try {
            $components = $this->clientPropsResolver->resolveAll($types);
            foreach ($this->exposedClassFinder->find() as $class) {
                $types->typeOf($class);
            }
        } catch (ConfigurationException $exception) {
            $io->error($exception->getMessage());
            return Command::FAILURE;
        }
        $content = TypesFile::render($components, $types->getClasses());

        if (Typed::bool($input->getOption('check'))) {
            if (is_file($file) && TypesFile::hashOf((string)file_get_contents($file)) === TypesFile::hashOf($content)) {
                $io->success($option . ' is up to date.');
                return Command::SUCCESS;
            }
            $io->error($option . ' is not up to date. Run ui:types and commit the file.');
            return Command::FAILURE;
        }

        if (is_file($file) && TypesFile::hashOf((string)file_get_contents($file)) === null) {
            $io->error($option . ' exists and is not a file of ui:types. Delete it or choose another one.');
            return Command::FAILURE;
        }
        GeneralUtility::mkdir_deep(dirname($file));
        if (file_put_contents($file, $content) === false) {
            $io->error('Could not write ' . $file);
            return Command::FAILURE;
        }

        $this->warnAboutUntyped($io, $components, $types->getUntyped());
        $io->success(sprintf('Wrote the types of %d components to %s.', count($components), $option));

        return Command::SUCCESS;
    }

    /**
     * @param array<string, array<string, array{type: string, optional: bool}>> $components
     * @param list<string> $untyped
     */
    private function warnAboutUntyped(SymfonyStyle $io, array $components, array $untyped): void
    {
        foreach ($components as $name => $props) {
            foreach ($props as $prop => $declared) {
                if ($declared['type'] === TypeScriptSyntax::ANY) {
                    $untyped[] = sprintf('%s: %s', $name, $prop);
                }
            }
        }
        if ($untyped === []) {
            return;
        }

        $io->warning(sprintf(
            'Without a type of their own, and "any" in the file: %d. Write string[] or a class instead of array, ' .
            'and @return array{...} on jsonSerialize().%s',
            count($untyped),
            $io->isVerbose() ? '' : ' Run with -v to list them.',
        ));
        if ($io->isVerbose()) {
            $io->listing($untyped);
        }
    }
}
