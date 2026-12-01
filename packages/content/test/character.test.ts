import { CHARACTER_TAGS, ContentPackSchema, characterOf } from '@hd/engine';
import { describe, expect, it } from 'vitest';
import { rawContent } from '../src';

const content = ContentPackSchema.parse(rawContent);

describe('caractère des choix (2.7)', () => {
  it('étiquette une large part des options, sans qu’un caractère écrase les autres', () => {
    const options = content.events.flatMap((e) => e.options);
    const count = (tag: string | undefined) =>
      options.filter((o) => characterOf(o) === tag).length / options.length;
    expect(count(undefined)).toBeLessThan(0.35);
    for (const tag of CHARACTER_TAGS) {
      expect(count(tag), tag).toBeGreaterThan(0.08);
      expect(count(tag), tag).toBeLessThan(0.3);
    }
  });
});
