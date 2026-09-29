import { z } from 'zod';

const HexColor = z.string().regex(/^#[0-9A-F]{6}$/, 'Couleur attendue au format #RRGGBB');

/** Métadonnées obligatoires de tout fichier de données : on sait d'où il vient et quand le mettre à jour. */
export const DatasetMetaSchema = z.object({
  season: z.string().regex(/^\d{4}-\d{2}$/),
  sources: z.array(z.string()).min(1),
  updatedAt: z.string(),
  notes: z.string().optional(),
});

export const TeamLevelSchema = z.enum(['high_school', 'ncaa', 'g_league', 'nba']);
export type TeamLevel = z.infer<typeof TeamLevelSchema>;

/** Identifiant d'équipe : « niveau.code », ex. « nba.bos ». Aucune donnée de nom ici. */
export const TeamIdSchema = z.string().regex(/^[a-z_]+\.[a-z0-9_-]+$/);

export const TeamSchema = z.object({
  id: TeamIdSchema,
  level: TeamLevelSchema,
  leagueId: z.string(),
  conferenceId: z.string().optional(),
  divisionId: z.string().optional(),
  location: z.object({
    country: z.string().length(2),
    /** État américain, province canadienne… (code). */
    region: z.string(),
  }),
  colors: z.object({ primary: HexColor, secondary: HexColor }),
  affiliateId: TeamIdSchema.optional(),
  tags: z.array(z.string()).optional(),
});
export type Team = z.infer<typeof TeamSchema>;

export const TeamsFileSchema = z.object({
  meta: DatasetMetaSchema,
  teams: z.array(TeamSchema),
});

/** Personne réelle (joueur, staff, agent…) et ses rattachements par saison. Nom dans le pack. */
export const PersonSchema = z.object({
  id: z.string().regex(/^p\.[a-z0-9-]+$/),
  kind: z.enum(['player', 'staff', 'agent', 'executive', 'media']),
  birthYear: z.number().int().optional(),
  affiliations: z.array(
    z.object({
      season: z.string().regex(/^\d{4}-\d{2}$/),
      teamId: TeamIdSchema.optional(),
      agencyId: z.string().optional(),
      role: z.string(),
      position: z.enum(['PG', 'SG', 'SF', 'PF', 'C']).optional(),
    }),
  ),
  traits: z.array(z.string()).optional(),
});
export type Person = z.infer<typeof PersonSchema>;

/** Pack de noms : tout ce qui est un nom propre réel, isolé pour pouvoir être remplacé. */
export const NamePackSchema = z.object({
  meta: z.object({ id: z.string(), label: z.string() }),
  leagues: z.record(z.string(), z.object({ name: z.string(), fullName: z.string() })),
  conferences: z.record(z.string(), z.string()),
  divisions: z.record(z.string(), z.string()),
  teams: z.record(
    z.string(),
    z.object({ city: z.string(), name: z.string(), short: z.string().min(2).max(4) }),
  ),
  people: z.record(z.string(), z.object({ first: z.string(), last: z.string() })),
});
export type NamePack = z.infer<typeof NamePackSchema>;

export const UsStateSchema = z.object({
  code: z.string().regex(/^[A-Z]{2}$/),
  region: z.enum(['northeast', 'midwest', 'south', 'west']),
});
export type UsState = z.infer<typeof UsStateSchema>;

export const UsStatesFileSchema = z.object({
  meta: DatasetMetaSchema,
  states: z.array(UsStateSchema),
});
