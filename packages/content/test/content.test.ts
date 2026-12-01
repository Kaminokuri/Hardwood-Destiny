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

  it('n’utilise que des effets qui peuvent agir là où l’événement apparaît', () => {
    // Étapes avec des matchs, par phase : un « +6 points » sans match ne ferait rien.
    const withGames = new Map(
      content.calendar.map((c) => [
        c.phase,
        new Set(c.season.filter((s) => s.games || s.stage === 'postseason').map((s) => s.stage)),
      ]),
    );
    const NBA_ONLY = ['trade', 'extension', 'sponsorRaise', 'sponsorSwitch'];
    const problems: string[] = [];
    for (const event of content.events) {
      const phases = ([] as string[]).concat(event.phase);
      for (const option of event.options) {
        const all = [...option.effects, ...option.onSuccess, ...option.onFailure];
        for (const effect of all) {
          const kind = Object.keys(effect)[0]!;
          if (kind === 'gameStat' || kind === 'gameResult') {
            for (const phase of phases) {
              const stages = event.when.stage ?? [];
              const ok = withGames.get(phase as never) ?? new Set();
              if (stages.length === 0 || stages.some((st) => !ok.has(st)))
                problems.push(`${event.id}.${option.id} : ${kind} hors des matchs (${phase})`);
            }
          }
          if (NBA_ONLY.includes(kind) && phases.some((p) => p !== 'nba'))
            problems.push(`${event.id}.${option.id} : ${kind} hors de la NBA`);
          if (kind === 'callUp' && phases.some((p) => p !== 'g_league' && p !== 'nba'))
            problems.push(`${event.id}.${option.id} : appel en NBA hors de la G League`);
          if (kind === 'euroExtension' && phases.some((p) => p !== 'euro_pro'))
            problems.push(`${event.id}.${option.id} : prolongation européenne hors d’Europe`);
          if (kind === 'transferSchool' && phases.some((p) => p !== 'high_school'))
            problems.push(`${event.id}.${option.id} : transfert de lycée hors du lycée`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('propose 4 options par événement, comme dans la vidéo de référence', () => {
    // Seule exception : l'identité de jeu (2.7), trois propositions selon le profil.
    for (const event of content.events) {
      expect(event.options, event.id).toHaveLength(event.dynamic === 'play_style' ? 3 : 4);
    }
  });
});
