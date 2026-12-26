import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyCommand, type Command } from '../src/core/commands';

// The same file runs in the Android engine's tests (apps/android/engine), so the two cannot drift apart unnoticed.
const fixture = JSON.parse(readFileSync(new URL('../../../fixtures/edit.json', import.meta.url), 'utf8'));

describe('shared fixtures', () => {
  it('edit.json gives the expected project', () => {
    let project = fixture.project;
    for (const command of fixture.commands as Command[]) {
      const result = applyCommand(project, command);
      if (!result.ok) throw new Error(JSON.stringify(result));
      project = result.value;
    }
    expect(project).toEqual(fixture.expected);
  });
});
