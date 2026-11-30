import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import postcss from 'postcss';
import ts from 'typescript';

const hexColor = /#[a-f\d]{3}(?:[a-f\d]{5}|[a-f\d]{3}|[a-f\d])?(?![\w-])/gi;
const rawSize = /(?:^|[^\w-])(?:\d*\.)?\d+(?:px|pt|pc|in|cm|mm|q|em|rem|ex|ch|vw|vh|vmin|vmax|cqw|cqi|%)(?![\w-])/i;
const cssKeyword = /^(?:inherit|initial|unset|revert(?:-layer)?|0)$/;
const tokenOnly = /^(?:var\(--[\w-]+\)|--[\w-]+)$/;
const utilityPrefix = /^!?-?[a-z][\w-]*-\[/i;

// Variants can contain nested selectors and colons, e.g.
// [&_svg:not([data-size])]:size-4. Only inspect the generated utility.
function afterVariants(candidate) {
    let depth = 0;
    let start = 0;
    for (let i = 0; i < candidate.length; i++) {
        const char = candidate[i];
        if (char === '[') depth++;
        if (char === ']') depth--;
        if (char === ':' && depth === 0) start = i + 1;
    }
    return candidate.slice(start);
}

export function arbitraryUtilities(text) {
    const violations = [];
    for (const original of text.split(/\s+/)) {
        const word = afterVariants(original);
        const start = word.indexOf('[');
        if (start < 0 || (!utilityPrefix.test(word) && start !== 0)) continue;
        const last = word.lastIndexOf(']');
        if (last < start) continue;
        const raw = word.slice(start + 1, last);
        if (start === 0 && !/^-?[\w-]+:/.test(raw)) continue;
        const value = raw.replace(/^(?:[\w-]+):/, '');
        if (!tokenOnly.test(value)) violations.push(original);
    }
    return violations;
}

function cssValue(prop, value) {
    if (hexColor.test(value)) {
        hexColor.lastIndex = 0;
        return 'raw hex color';
    }
    if (prop.toLowerCase() === 'font-size' && !cssKeyword.test(value) && !tokenOnly.test(value.trim())) return 'non-token font size';
    if (prop.toLowerCase() === 'font' && rawSize.test(value)) return 'non-token shorthand font size';
    return null;
}

export function auditDesignFile(filename, source) {
    const findings = [];
    const report = (line, problem, sample) => findings.push({ filename, line, problem, sample });
    if (filename.endsWith('.css')) {
        const css = postcss.parse(source, { from: filename });
        css.walkDecls((decl) => {
            const problem = cssValue(decl.prop, decl.value);
            if (problem) report(decl.source.start.line, problem, decl.toString());
        });
        css.walkAtRules('apply', (rule) => {
            for (const found of arbitraryUtilities(rule.params)) report(rule.source.start.line, 'arbitrary utility', found);
        });
        return findings;
    }
    const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, filename.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    function walk(node) {
        const line = () => file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
        if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
            const color = node.text.match(hexColor)?.[0];
            if (color) report(line(), 'raw hex color', color);
            for (const found of arbitraryUtilities(node.text)) report(line(), 'arbitrary utility', found);
        }
        if (ts.isPropertyAssignment(node) && /^(?:fontSize|['"]font-size['"])$/.test(node.name.getText(file))) {
            const value = node.initializer;
            if (ts.isNumericLiteral(value) || (ts.isStringLiteralLike(value) && cssValue('font-size', value.text))) {
                report(line(), 'non-token inline font size', value.getText(file));
            }
        }
        ts.forEachChild(node, walk);
    }
    walk(file);
    return findings;
}

export function auditDesignSystem(projectRoot) {
    const findings = [];
    const generated = new Set(['resources/js/actions', 'resources/js/routes', 'resources/js/wayfinder']);
    function visit(folder) {
        for (const entry of readdirSync(folder, { withFileTypes: true })) {
            const pathname = join(folder, entry.name);
            const name = relative(projectRoot, pathname).replaceAll('\\', '/');
            if (generated.has(name) || name === 'resources/css/tokens.css') continue;
            if (entry.isDirectory()) visit(pathname);
            else if (entry.isFile() && /\.(?:css|[jt]sx?)$/.test(name) && !name.endsWith('.d.ts')) {
                findings.push(...auditDesignFile(name, readFileSync(pathname, 'utf8')));
            }
        }
    }
    visit(join(projectRoot, 'resources/css'));
    visit(join(projectRoot, 'resources/js'));
    return findings;
}
