# Database branching

Moved: see **Database changes** in [SEASON_SETUP.md](SEASON_SETUP.md). In short: local and Preview
use the Neon dev branch through `POSTGRES_URL`, migrations reach production only on the Production
deploy after a merge to `main`, and nothing on a developer machine connects to production.
