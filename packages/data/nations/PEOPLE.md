# Personnes réelles

Un fichier par pays, dans son dossier : `nations/<pays>/people.json` (ex. `nations/fr/people.json`),
au format :

```json
{
  "meta": { "season": "2026-27", "sources": ["…"], "updatedAt": "AAAA-MM-JJ" },
  "people": [
    {
      "id": "p.prenom-nom",
      "kind": "staff",
      "birthYear": 1980,
      "affiliations": [{ "season": "2026-27", "teamId": "nba.bos", "role": "head_coach" }]
    }
  ]
}
```

- Le **nom affiché** va dans `packs/real/names.json` → `people`, jamais ici.
- **Aucun mineur réel** : un joueur n'est ajouté qu'à partir de ses 18 ans (voir `docs/DATA_MODEL.md`).
- Rôles courants : `head_coach`, `assistant_coach`, `gm`, `trainer`, `player`, `agent`.

Les données seront saisies au fil des étapes (lycée 0.6, NCAA 0.8, NBA/agents 0.9-0.10).
