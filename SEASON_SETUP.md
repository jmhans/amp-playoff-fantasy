# Setting up a new season

A once-a-year checklist for starting a new playoff season. Past seasons stay as they are: their
entries, picks and scores remain viewable (read-only) through the season pills on **Participants**
and **Player Stats**.

The **Admin → Seasons** page shows a live checklist of the steps below for the active season.

## How seasons work

- **A season's year is the NFL regular season.** `2026` = the 2026 regular season, whose playoffs
  are played in Jan–Feb 2027. ESPN uses the same numbering, so the games loader asks ESPN for
  `dates=2026&seasontype=3`.
- **Exactly one season is active.** Every page, the stats cron job, the admin tools and the hub's
  "My games" card follow the active season. The others are history.
- **Entries belong to a season.** An entry (a row in `participants`) is a team name in one season.
  A login can own several. Each season people **join** again and get new entries, so last season's
  rows are never touched. Joining closes at the first Wild Card kickoff.
- **Weeks:** 1 Wild Card, 2 Divisional, 3 Conference, 5 Super Bowl. ESPN's week 4 is the Pro Bowl,
  which the game skips.
- **Players** form one catalogue across all seasons. Each player's current team is refreshed by
  **Sync Players**, which also marks anyone no longer on a synced team's roster as `FA` (free agent),
  so that player can't be picked. Old picks and stats keep their players.

## The steps

### 1. Any time before the playoffs: create the season and open joining

1. **Admin → Seasons → Add season**: year `2026`, name e.g. `2026 Playoffs` (the default).
2. Click **Make active** on it. The previous season becomes read-only history.
3. Tell everyone. On **Participants**, logged-in users see **Join 2026 Playoffs**. It has one-click
   buttons to bring back last season's entry names, or they can type a new name. The hub's "My games"
   card also shows returning players a "Join" link while joining is open.
4. For someone who won't join themselves, use **Admin → Seasons → Add an entry**. The entry appears
   unclaimed and that person can claim it after logging in.

You can do this weeks ahead. Picks can't be made yet: a player can only be picked once that
player's team has a game loaded for that week.

### 2. When the playoff field is set (after the last regular-season week)

1. **Admin → Manage Spreads → Week 1.** This pulls the six Wild Card games from ESPN. If ESPN still
   shows no games, the matchups aren't final yet; try again later.
2. **Enter each spread** and click **Save Spreads**. Saving stores the games, so do it even before
   you have every line (you can come back to it).
   - A spread is **the home team's line as a sportsbook prints it**: home favoured by 3 → `-3`; home
     getting 3 → `3`. (Last year: Rams at Panthers was `10.5`, because the Rams were favoured.) The
     screen rounds to the nearest half point.
   - The first Wild Card kickoff becomes the **Week 1 lock** and the **join deadline**.
3. **Admin → Sync Players.**
   - Click **Select teams in this season's games** to select the 12 Wild Card teams.
   - **Tick the two #1 seeds by hand.** They have a bye and aren't in any Wild Card game.
   - Leave QB, RB, WR and TE selected, then click **Import**. It can take a few minutes.
   - The log lists players marked `FA`. Skim it; injured-reserve players can drop off ESPN's roster
     too.
4. Optional: **Admin → Manage Projections**. The automated projections use the active season's
   regular-season averages from ESPN.
5. Check **Admin → Seasons**: entries, Wild Card games, players and the Week 1 line should all have
   ticks.

### 3. Each following week

As soon as the next round's matchups are known (usually Sunday or Monday night):

1. **Manage Spreads → Week 2** (then 3, then 5): games load from ESPN; enter the spreads; save.
   Picks for that week unlock in the player picker once its games are saved.
2. If a player you expected isn't in the picker, re-run **Sync Players** for that team. Late
   signings aren't in the catalogue until a sync runs.

Stats update on their own. The cron job runs at 06:00 UTC Sun, Mon and Tue in January and February,
and anyone can press **Refresh Stats** on Participants (non-admins at most every 10 minutes).
**Admin → Update Stats** forces a week at any time.

## Database changes (developers)

- **Local and Preview use the dev database; nothing local ever touches production.** The app,
  drizzle-kit and `scripts/migrate.ts` all read one variable, `POSTGRES_URL` (falling back to
  `AMP_PLAYOFF_POSTGRES_URL`). Each environment supplies its own value, and `.env.local` holds only
  the dev branch (Neon `ep-spring-surf`). The migrate script refuses to run against production
  (`ep-shiny-dew`) from a machine.
- **Changing the schema:** edit `app/lib/db/schema.ts`, run `npm run db:generate`, review the SQL in
  `drizzle/`, then run `npm run db:migrate` (applies it to dev).
  - The migrator runs each statement on its own, outside any transaction. Write SQL that is safe to
    re-run (`IF NOT EXISTS`, `DO $$ … EXCEPTION WHEN duplicate_object …`). A half-applied migration
    can then be re-run cleanly.
- **Production gets migrations when it deploys.** `npm run build` runs
  `scripts/migrate.ts --vercel-build`, which migrates only when `VERCEL_ENV=production`, i.e. the
  deploy after a merge to `main`. Preview builds and local builds skip it.
  - So a pull request's preview only works if its migration has already been applied to the
    database the preview uses (dev, by `npm run db:migrate`).
- **Migration history** is kept in `ampplayoffs.__drizzle_migrations`. The Neon database is shared
  with amp-pickem, which uses `drizzle.__drizzle_migrations`. Drizzle only applies migrations newer
  than the newest row in its table, so a shared table can make one app silently skip the other's
  migrations. The first run copied this app's rows over from the shared table.
- **Fresh data for local work:** in Neon, reset the dev branch from its parent (production), then
  run `npm run db:migrate` if `main` has migrations that production doesn't have yet.
