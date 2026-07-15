# VM-tipping 2026

En lukket, mobilvennlig tippekonkurranse for Fotball-VM 2026. Appen bruker Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth og Supabase Postgres med RLS.

Det brukes ikke eksterne kamp- eller resultat-API-er. Admin legger inn kamper, status og resultater manuelt, og appen beregner poeng fra disse dataene.

## Lokal setup

1. Installer Node.js 20 eller nyere.
2. Installer avhengigheter:

```bash
npm install
```

3. Kopier miljøfilen:

```bash
cp .env.example .env.local
```

4. Fyll inn Supabase-verdiene i `.env.local`.
5. Start appen:

```bash
npm run dev
```

Appen kjører lokalt på `http://localhost:3000`.

## Supabase setup

1. Opprett et Supabase-prosjekt.
2. Åpne SQL editor i Supabase.
3. Kjør hele innholdet i `supabase/schema.sql`.
4. Hent `Project URL`, `anon key` og `service_role key`.
5. Legg verdiene inn i `.env.local`.

RLS aktiveres i schemaet. Vanlige brukere kan lese kampoversikten, men kan bare opprette og endre egne tips for kamper de er koblet til og som ikke er låst. Admin kan lese og endre alt.

## Seed

Seed-scriptet oppretter én adminbruker og 7 deltakere i Supabase Auth, `profiles` og `participants`.

```bash
npm run seed
```

Standardpassord styres av miljøvariablene:

```bash
DEFAULT_ADMIN_PASSWORD=admin2026!
DEFAULT_USER_PASSWORD=vm2026!
```

Endre disse før ekte bruk.

## Innlogging

Brukerne logger inn med navn og passord på `/login`. Pseudo-epost brukes bare internt mot Supabase Auth:

- `admin@vm-tipping.local`
- `emil@vm-tipping.local`
- `tuva@vm-tipping.local`
- `vebjorn@vm-tipping.local`
- `bente@vm-tipping.local`
- `tiril@vm-tipping.local`
- `sindre@vm-tipping.local`
- `rune@vm-tipping.local`

E-post vises ikke i brukerflaten.

## Admin

Admin går til `/admin` etter innlogging. Der kan admin:

- opprette, redigere og slette kamper
- sette dato/tid, lag, fase, gruppe, status, resultat og lag videre
- koble kamper manuelt til deltakere
- se hvem som kan tippe og hvor mange som mangler tips
- endre deltakerpassord
- legge inn eller endre tips for alle deltakere
- sette innstillinger og faktiske bonusresultater
- trykke `Reberegn poeng`

Når en kamp opprettes eller lagene endres, kobler databasen automatisk Norge-kamper til alle deltakere og følgelag-kamper til riktig deltaker. Manuelle koblinger kommer i tillegg.

## Tips og låsing

Deltakere kan se alle kamper på `/app/kamper`, men `/app/tips` viser bare kampene de kan tippe på.

En kamp er en tippekamp for en deltaker hvis:

- kampen involverer Norge
- kampen involverer deltakerens følgelag
- admin har koblet kampen manuelt til deltakeren

Tips låses som standard 60 minutter før kampstart. Verdien kan endres av admin. Etter lock nekter RLS både nye tips og endringer.

## Poeng

Admin setter kampstatus til `Ferdig`, legger inn resultat og trykker `Reberegn poeng`.

Vanlige kamper:

- eksakt resultat: 3 poeng
- riktig H/U/B-utfall: 1 poeng
- feil tips: 0 poeng

Utslagskamper:

- resultatpoeng beregnes som i vanlige kamper
- riktig lag videre: 2 tilleggspoeng
- feil lag videre: 0 tilleggspoeng

Når Norge møter en deltakers følgelag, dobles hele kamppoengsummen for denne deltakeren. Det gjelder også eventuelle poeng for riktig lag videre. Kampen og Norge-statistikken telles fortsatt bare én gang. Norge valgt som selve følgelaget utløser ikke doble poeng.

Bonus:

- riktig Norge-sluttstadium: 3 poeng
- riktig VM-vinner: 5 poeng

## Leaderboard

Leaderboard hentes fra databasefunksjonen `get_leaderboard()` og sorteres slik:

1. Totalpoeng synkende
2. Antall riktige Norge-tips synkende
3. Like verdier gir delt plassering

Det brukes ingen flere tie-breakers.

## Tips fra andre

`get_match_prediction_status(match_id)` viser om andre har tippet. Før kampstart returneres konkrete tips som `null`. Etter kampstart kan alle se konkrete tips for den kampen.

## Tester

Kjør:

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```

Testene dekker tilknytning, låsing, scoring, tips-synlighet, leaderboard-sortering, delt plassering og at samme kamp ikke telles dobbelt.
