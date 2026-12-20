This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

JB was here

This game is served under the actfansports hub at `/playoffs` (`basePath`; see
[jmhans/actfansport](https://github.com/jmhans/actfansport)). Login and logout live on the hub, so run
both locally:

```bash
# in actfansports/hub
npm run dev                  # hub on :3000
# here
npx next dev -p 3002         # this game on :3002 (in PowerShell, `npm run dev -- -p 3002` loses the --)
```

Then open [http://localhost:3000/playoffs](http://localhost:3000/playoffs). `.env.local` needs the dev
database (never production), `APP_BASE_URL=http://localhost:3000`, the hub's `AUTH0_SECRET`, and
`NEXT_PUBLIC_GAMES_ON_HUB=f1,playoffs`.

**New season?** Follow [SEASON_SETUP.md](SEASON_SETUP.md). It covers creating the season, opening
joining, loading games and spreads, syncing players, and how database migrations reach production.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
