import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { arbitraryUtilities, auditDesignFile, auditDesignSystem } from './design-tokens.mjs';

test('presentation uses the shared color, typography and utility tokens', () => {
    const project = fileURLToPath(new URL('../../', import.meta.url));
    expect(auditDesignSystem(project)).toEqual([]);
});

test('the token check distinguishes component selectors and measured Radix values from design literals', () => {
    const selectors = '[&_svg:not([class*=size-])]:size-4 data-[state=active]:text-sm min-w-[var(--radix-select-trigger-width)]';
    expect(arbitraryUtilities(selectors)).toEqual([]);
    expect(arbitraryUtilities('data-[state=open]:text-[11px]')).toEqual(['data-[state=open]:text-[11px]']);
    expect(auditDesignFile('example.css', '.card { color: #aa33cc; font-size: 14px; }')).toHaveLength(2);
    expect(auditDesignFile('example.tsx', 'const style = { fontSize: 12 };')).toHaveLength(1);
});
