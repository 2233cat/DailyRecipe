# CookCook Release Checklist

## Before release

- [ ] `pnpm typecheck`
- [ ] `pnpm lint`
- [ ] `pnpm test`
- [ ] `pnpm test:integration` with local Supabase
- [ ] `pnpm build`
- [ ] Supabase migrations applied in staging and production.
- [ ] DeepSeek, OCR, FCM, monitoring and storage secrets configured server-side.
- [ ] Privacy policy, content licensing and account deletion flow verified.
- [ ] Android release signed with the production keystore.

## Smoke tests

- [ ] Browse, search and filter recipes.
- [ ] Favorite and pin recipes.
- [ ] Generate and share all three menu templates.
- [ ] Add pantry lot manually and by photo.
- [ ] Confirm recognition draft into inventory.
- [ ] Trigger one due reminder and verify it is delivered once.
- [ ] Delete a test account and verify cascading deletion.

## Deployment

- [ ] Deploy web build and Edge Functions.
- [ ] Run database health checks.
- [ ] Verify `/privacy` and account deletion.
- [ ] Record release commit, migration versions and model versions.
