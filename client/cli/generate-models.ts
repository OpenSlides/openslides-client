import * as fs from 'fs';
import * as yaml from 'js-yaml';
import * as path from 'path';
import * as prettier from 'prettier';
import { ClassDeclaration, Project, Scope } from 'ts-morph';

import { getCollectionsYaml, snakeToPascal } from './utils';

const DESTINATION = path.resolve(path.join(__dirname, `../src/app/domain/models`));
const REQUESTABLE_FIELDS_PROPERTY = `REQUESTABLE_FIELDS`;

/**
 * Meta data of a single model field as defined in meta/collections/<collection>.yml.
 * Only the keys relevant for this generator are typed; unknown keys are ignored.
 */
interface FieldMeta {
    type?: string;
    restriction_mode?: string;
    required?: boolean;
    unique?: boolean;
    [key: string]: unknown;
}

interface ModelMeta {
    fields: Record<string, FieldMeta>;
}

interface CliOptions {
    /** Don't write any files; exit with 1 if any generated content would change. */
    check: boolean;
}

interface ModelResult {
    modelName: string;
    className: string;
    /** Fields added to REQUESTABLE_FIELDS by this run. */
    added: string[];
    /** Fields removed from REQUESTABLE_FIELDS by this run. */
    removed: string[];
    /** Fields present in the meta but missing in the model class (and not restricted). */
    missingFields: string[];
    changed: boolean;
}

function parseArgs(argv: string[]): CliOptions {
    return {
        check: argv.includes(`--check`)
    };
}

/**
 * Builds a map of file basename -> full path for all files below `dir`.
 * Files with a duplicate basename are tracked so callers can warn about them.
 */
function buildFileIndex(dir: string): Map<string, string[]> {
    const index = new Map<string, string[]>();
    if (!fs.existsSync(dir)) {
        console.warn(`Models directory does not exist: ${dir}`);
        return index;
    }

    const walk = (current: string): void => {
        for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
            const fullPath = path.join(current, entry.name);
            if (entry.isDirectory()) {
                walk(fullPath);
            } else {
                const existing = index.get(entry.name) ?? [];
                existing.push(fullPath);
                index.set(entry.name, existing);
            }
        }
    };
    walk(dir);
    return index;
}

function findModelFile(index: Map<string, string[]>, modelName: string): string | null {
    // Meta names use underscores (e.g. `list_of_speakers`), file names use dashes.
    const fileName = `${modelName.replace(/[_]/g, `-`)}.ts`;
    const matches = index.get(fileName);
    if (!matches || matches.length === 0) {
        return null;
    }
    if (matches.length > 1) {
        console.warn(`Multiple model files for ${modelName} found:\n  ${matches.join(`\n  `)}\nUsing the first match.`);
    }
    return matches[0];
}

/**
 * Collects the names of all instance properties of a class, including inherited
 * ones from the full base-type chain (not only the direct base class).
 */
function collectPropertyNames(classNode: ClassDeclaration): string[] {
    const names = new Set<string>();
    // getApparentProperties() resolves the full property set across the type hierarchy.
    for (const symbol of classNode.getType().getApparentProperties()) {
        names.add(symbol.getName());
    }
    return [...names];
}

function buildFieldsetInitializer(className: string, fieldset: string[]): string {
    return `[${fieldset.map(f => `\`${f}\``).join(`, `)}]`;
}

async function processModel(
    project: Project,
    fileIndex: Map<string, string[]>,
    modelName: string,
    modelMeta: ModelMeta,
    options: CliOptions
): Promise<ModelResult | null> {
    const className = snakeToPascal(modelName);
    const result: ModelResult = {
        modelName,
        className,
        added: [],
        removed: [],
        missingFields: [],
        changed: false
    };

    const file = findModelFile(fileIndex, modelName);
    if (!file) {
        console.warn(`No model file for ${modelName} found`);
        return null;
    }

    const tsFile = project.getSourceFileOrThrow(file);
    const classNode = tsFile.getClass(className);
    if (!classNode) {
        console.warn(`Class ${className} not found in ${file}`);
        return null;
    }

    const existingProps = collectPropertyNames(classNode);
    const fieldset: string[] = [];
    for (const [modelProp, fieldMeta] of Object.entries(modelMeta.fields ?? {})) {
        if (existingProps.includes(modelProp)) {
            fieldset.push(modelProp);
        } else if (fieldMeta?.restriction_mode !== `G`) {
            result.missingFields.push(modelProp);
        }
    }

    let fieldsetProp = classNode.getProperty(REQUESTABLE_FIELDS_PROPERTY);
    if (!fieldsetProp) {
        fieldsetProp = classNode.addProperty({
            isStatic: true,
            isReadonly: true,
            scope: Scope.Public,
            name: REQUESTABLE_FIELDS_PROPERTY,
            type: `(keyof ${className})[]`
        });
    } else {
        fieldsetProp.setType(`(keyof ${className})[]`);
    }

    const newInitializer = buildFieldsetInitializer(className, fieldset);
    const currentInitializer = fieldsetProp.getInitializer()?.getText() ?? ``;
    // Compare field-by-field: the current file may be prettier-formatted (multi-line),
    // so raw text comparison would report false drift.
    const parseFields = (text: string): string[] => (text.match(/`[^`]+`/g) ?? []).map(f => f.slice(1, -1));
    const currentFields = parseFields(currentInitializer);
    const hasDrift = currentFields.length !== fieldset.length || currentFields.some((f, i) => f !== fieldset[i]);

    if (hasDrift) {
        result.added = fieldset.filter(f => !currentFields.includes(f));
        result.removed = currentFields.filter(f => !fieldset.includes(f));
        result.changed = true;

        if (!options.check) {
            fieldsetProp.setInitializer(newInitializer);
            // Format the whole file with prettier so the output matches the repo style
            // and `--check` runs produce no further diffs.
            const formatted = await prettier.format(tsFile.getFullText(), {
                filepath: file,
                ...(await prettier.resolveConfig(file))
            });
            fs.writeFileSync(file, formatted, `utf8`);
        }
    }

    for (const missingField of result.missingFields) {
        console.warn(`${className}: ${missingField} missing`);
    }

    return result;
}

async function main(): Promise<number> {
    const options = parseArgs(process.argv.slice(2));

    const yamlSource = getCollectionsYaml();
    if (!yamlSource) {
        console.error(`Could not read collections meta data.`);
        return 1;
    }

    const models: Record<string, ModelMeta> | undefined = (
        yaml.load(yamlSource) as { models?: Record<string, ModelMeta> }
    )?.models;
    if (!models) {
        console.error(`No models found in collections meta data.`);
        return 1;
    }

    const project = new Project({ useInMemoryFileSystem: false });
    project.addSourceFilesAtPaths(`${DESTINATION}/**/*.ts`);
    const fileIndex = buildFileIndex(DESTINATION);

    const results: ModelResult[] = [];
    for (const [modelName, modelMeta] of Object.entries(models)) {
        const result = await processModel(project, fileIndex, modelName, modelMeta, options);
        if (result) {
            results.push(result);
        }
    }

    // Summary
    const changed = results.filter(r => r.changed);
    const withMissing = results.filter(r => r.missingFields.length > 0);
    console.log(`\nProcessed ${results.length} models.`);
    if (changed.length > 0) {
        console.log(`Fieldsets would change (${changed.length}):`);
        for (const r of changed) {
            const parts: string[] = [];
            if (r.added.length > 0) {
                parts.push(`+${r.added.join(`, `)}`);
            }
            if (r.removed.length > 0) {
                parts.push(`-${r.removed.join(`, `)}`);
            }
            console.log(`  ${r.className}: ${parts.join(` | `)}`);
        }
    }
    if (withMissing.length > 0) {
        console.log(`${withMissing.length} models have fields missing in the client:`);
        for (const r of withMissing) {
            console.log(`  ${r.className}: ${r.missingFields.join(`, `)}`);
        }
    }

    if (options.check) {
        if (changed.length > 0) {
            console.error(`\nGenerated fieldsets are out of date. Run \`npm run generate-models\` to update them.`);
            return 1;
        }
        console.log(`All generated fieldsets are up to date.`);
        return 0;
    }

    return 0;
}

main().then(
    exitCode => process.exit(exitCode),
    error => {
        console.error(`generate-models failed:`, error);
        process.exit(1);
    }
);

