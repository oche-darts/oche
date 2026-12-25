# Oche

Oche is een darts-scorebord met een eigen coach. Deze repository bevat de code; de app zelf staat op
**https://oche-darts.github.io/oche/**.

## Installeren

1. Open https://oche-darts.github.io/oche/ in Chrome.
2. Klik rechts in de adresbalk op het installeericoon, of in Oche op **Techniek testen → Installeer Oche**.
3. Oche krijgt een eigen icoon en opent voortaan in een eigen venster, ook zonder internet.

## Je gegevens

Je gegevens staan niet op GitHub, maar in Chrome op je eigen apparaat. Back-ups komen in een map die je zelf kiest.

## Bijwerken

Een nieuwe versie haalt Oche vanzelf op bij de volgende start met internet. Je gegevens blijven staan.

## Huidige stand

Stap 5 (v.1.05): X01 met spelers, gasten en teams, een caller met de stem Michael en Oche als mascotte, invoer per pijl en checkout-routes onder de restscore.

## Voor ontwikkelaars

```
npm ci
npm run dev      # lokaal starten
npm run build    # bouwen naar dist/
```

Elke push naar `main` wordt via GitHub Actions automatisch op GitHub Pages gezet.

### De stem van de caller opnieuw maken

De vaste zinnen staan als geluidsbestanden in `public/stem/`. Ze zijn gemaakt met de stem Michael van
[Kokoro](https://github.com/hexgrad/kokoro) (Apache-2.0) en komen uit de zinnen in `src/kern/stemzinnen.ts`.
Na een wijziging van die zinnen maak je de ontbrekende bestanden zo (ffmpeg moet geïnstalleerd zijn):

```
node scripts/maak-stem.mjs
```
