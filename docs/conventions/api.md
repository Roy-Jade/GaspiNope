# API

- **REST + JSON**, préfixe `/api/v1`, ressources au pluriel : `/api/v1/items`, `/api/v1/locations/{id}`.
- Verbes HTTP standards : `GET` lecture, `POST` création ou action, `PATCH` modification partielle, `DELETE` suppression.
- **Validation** : chaque entrée (body, params, query) et chaque réponse est décrite par un schéma Zod de `packages/shared`.
- **Identifiants** : UUIDv7.
- **Dates** : voir [data.md](data.md) (dates calendaires `YYYY-MM-DD`, horodatages ISO 8601 UTC).

## Erreurs — RFC 9457 « Problem Details »

```json
{
  "type": "https://gaspinope.local/problems/item-not-found",
  "title": "Item not found",
  "status": 404,
  "detail": "No item with id 0193…",
  "code": "ITEM_NOT_FOUND"
}
```

- `code` : identifiant métier stable, en `UPPER_SNAKE_CASE`. C'est lui que le front traduit en message français ; le front n'affiche jamais `title` ni `detail` bruts.
- Les codes existants sont listés dans `packages/shared`.
