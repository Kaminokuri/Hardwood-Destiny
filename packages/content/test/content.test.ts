import { ContentPackSchema, type ContentPack } from '@hd/engine';
import { describe, expect, it } from 'vitest';
import { rawContent, resources } from '../src';

const content: ContentPack = ContentPackSchema.parse(rawContent);
const fr = resources.fr as Record<string, unknown>;

function lookup(namespace: string, key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>(
      (node, part) =>
        node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined,
      fr[namespace],
    );
}

describe('contenu narratif', () => {
  it('respecte le schéma du moteur', () => {
    expect(content.events.length).toBeGreaterThan(0);
  });

  it('a des identifiants uniques', () => {
    const ids = content.events.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ne programme que des suites qui existent', () => {
    const ids = new Set(content.events.map((e) => e.id));
    for (const event of content.events) {
      for (const option of event.options) {
        for (const effect of [...option.effects, ...option.onSuccess, ...option.onFailure]) {
          if ('followUp' in effect) {
            expect(ids.has(effect.followUp), `${event.id} → ${effect.followUp}`).toBe(true);
          }
        }
      }
    }
  });

  it('a tous ses textes en français', () => {
    for (const event of content.events) {
      expect(lookup('events', `${event.id}.title`), `${event.id}.title`).toBeTypeOf('string');
      expect(lookup('events', `${event.id}.text`), `${event.id}.text`).toBeTypeOf('string');
      if (
        event.dynamic === 'youth_club_choice' ||
        event.dynamic === 'academy_offers' ||
        event.dynamic === 'euro_offers'
      ) {
        // Filière française : un texte de résultat par voie choisie.
        expect(lookup('events', `${event.id}.results`), `${event.id}.results`).toBeTypeOf('object');
        if (event.dynamic === 'academy_offers') {
          expect(lookup('events', `${event.id}.textQuiet`), `${event.id}.textQuiet`).toBeTypeOf(
            'string',
          );
        }
        continue;
      }
      if (event.dynamic) {
        // Options générées par le moteur : un seul texte de résultat, avec variables.
        expect(lookup('events', `${event.id}.result`), `${event.id}.result`).toBeTypeOf('string');
        continue;
      }
      for (const option of event.options) {
        const base = `${event.id}.options.${option.id}`;
        expect(lookup('events', `${base}.label`), `${base}.label`).toBeTypeOf('string');
        if (option.check) {
          expect(lookup('events', `${base}.success`), `${base}.success`).toBeTypeOf('string');
          expect(lookup('events', `${base}.failure`), `${base}.failure`).toBeTypeOf('string');
        } else {
          expect(lookup('events', `${base}.result`), `${base}.result`).toBeTypeOf('string');
        }
      }
      if (event.scene.with) {
        expect(lookup('ui', `cast.${event.scene.with}`), event.scene.with).toBeTypeOf('string');
      }
    }
  });

  it('propose 4 options par événement, comme dans la vidéo de référence', () => {
    for (const event of content.events) expect(event.options, event.id).toHaveLength(4);
  });
});
