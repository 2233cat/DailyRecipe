# Rollback Plan

1. Stop promoting the new web build and restore the previous deployment artifact.
2. Keep additive database migrations in place. Do not run destructive down migrations unless a reviewed rollback migration exists.
3. Revert Edge Functions to the previous known good version.
4. Keep the previous model and prompt version identifiers.
5. Roll back Android by publishing a new versionCode containing the previous web bundle and native configuration.
6. Record the failed commit, error evidence and rollback timestamp in `history.md`.
