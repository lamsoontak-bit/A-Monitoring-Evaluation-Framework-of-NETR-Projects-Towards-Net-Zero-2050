// T01 acceptance: the §5 dependency rule is enforced by lint, not by convention.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

async function restrictedImportErrors(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  if (!result) throw new Error(`ESLint returned no result for ${filePath}`);
  return result.messages
    .filter((m) => m.ruleId === 'no-restricted-imports')
    .map((m) => m.message);
}

describe('Architecture §5 dependency rule', () => {
  it('blocks React in src/domain/', async () => {
    const errors = await restrictedImportErrors(
      "import { useState } from 'react';\nexport const hook = useState;\n",
      'src/domain/fixture.ts',
    );
    expect(errors).toHaveLength(1);
  });

  it('blocks components/, views/ and state/ imports in src/domain/', async () => {
    const errors = await restrictedImportErrors(
      [
        "import { Badge } from '../components/StatusBadge';",
        "import { Overview } from '../views/PortfolioOverview/Overview';",
        "import { AppState } from '../state/AppState';",
        'export { Badge, Overview, AppState };',
        '',
      ].join('\n'),
      'src/domain/fixture.ts',
    );
    expect(errors).toHaveLength(3);
  });

  it('allows domain modules to import each other', async () => {
    const errors = await restrictedImportErrors(
      "import { attainment } from './calculations';\nexport { attainment };\n",
      'src/domain/fixture.ts',
    );
    expect(errors).toEqual([]);
  });

  it('blocks views/ imports in src/components/', async () => {
    const errors = await restrictedImportErrors(
      "import { Overview } from '../views/PortfolioOverview/Overview';\nexport { Overview };\n",
      'src/components/fixture.tsx',
    );
    expect(errors).toHaveLength(1);
  });

  it('allows views/ to import components/ and domain/', async () => {
    const errors = await restrictedImportErrors(
      [
        "import { Badge } from '../../components/StatusBadge';",
        "import { attainment } from '../../domain/calculations';",
        'export { Badge, attainment };',
        '',
      ].join('\n'),
      'src/views/PortfolioOverview/fixture.tsx',
    );
    expect(errors).toEqual([]);
  });
});
