# ILUMI INTERIOR · 3D štúdio

Testovacia PWA pre dodaný model `Skrinka.glb`. React 19, TypeScript, Vite, Three.js, React Three Fiber, Drei, Zustand a Tailwind CSS 4.

## Spustenie

Vyžaduje Node.js 22.12+ (overené s Node 24).

```powershell
npm.cmd install
npm.cmd run dev
```

PC: http://localhost:5173/. Na mobile alebo tablete pripojenom do tej istej siete otvorte adresu `Network`, ktorú vypíše Vite. Prístup môže závisieť od lokálneho firewallu. Obyčajná LAN adresa cez HTTP slúži na testovanie 3D; inštalácia PWA a service worker vyžadujú HTTPS alebo localhost.

```powershell
npm.cmd run check:model
npm.cmd run build
npm.cmd run preview
```

Produkčná PWA sa dá overiť na http://localhost:4173/. Service worker je aktívny až v produkčnom zostavení. Po prvom úspešnom uložení má aplikácia lokálne HTML, JavaScript, fonty, GLB aj HDRI; importované assety sa neťahajú z CDN. Offline fungovanie vyžaduje dokončenie uloženia a nevymazanú cache prehliadača.

## Ovládanie

- Myš: ľavé tlačidlo otáča, koliesko približuje, pravé tlačidlo posúva.
- Dotyk: jeden prst otáča; dva prsty približujú a posúvajú.
- Kliknutie na dvierka otvorí/zavrie každé samostatne. Jemný krúžok pri vnútornej hrane označuje interaktívne miesto; je klikateľný, dostupný cez Tab a má dotykovú plochu 44 × 44 px. Krúžky sledujú pohyb dvierok a skrývajú sa za geometriou modelu.
- Jediný viditeľný panel obsahuje oddialenie, priblíženie, automatické otáčanie a reset.
- Podvečer je jediné pevné osvetlenie, expozícia zostáva 1. Kvalita sa automaticky prispôsobuje primárnemu dotykovému ovládaniu zariadenia.
- Model zaberá celú obrazovku na PC, tablete aj mobile.
- Otvorenie ktorýchkoľvek dvierok spustí `public/Erika.mp3` v slučke. Otvorenie druhých dvierok skladbu nereštartuje. Hudba sa zastaví a vráti na začiatok až po dokončení zatvorenia oboch dvierok, vrátane zatvorenia cez reset. MP3 je zahrnutá aj v offline cache PWA.

Rozhranie bolo na základe používateľom označenej snímky zjednodušené: odstránené sú hlavička a branding, prezentačné texty, bočný panel, výber osvetlenia a jasu, panel dvierok, voľba kvality, rozmery, tlačidlo celej obrazovky, pohľady, nápoveda a stavová päta. Pri bežnom používaní ostáva iba model a štyri malé tlačidlá kamery. Inštalácia PWA je naďalej dostupná cez samotný prehliadač.

## Model a kvalita

Originál `Skrinka.glb` ostáva zachovaný. Pripravená kópia je v `public/models/skrinka.glb`. `npm.cmd run assets:prepare` ju obnoví z originálu, opraví nekovové materiály a vytvorí ikony a vzorku dreva. Po príprave treba znovu zostaviť aplikáciu.

Konkrétne dvierka dodaného exportu mapuje `DOOR_NODES` v `src/model.ts`: `3DGeom-4` = ľavé, `3DGeom-5` = pravé. Pri importe sa zapečú svetové transformácie modelu, zachovajú jeho fyzické rozmery, zarovná podlaha a vytvoria nové pivoty na vonkajších hranách dvierok. Otváranie je 105°. Model sa pohybuje po lokálnej osi Y. Pri inom GLB treba skontrolovať názvy dielov, os a umiestnenie pántov; univerzálny import ľubovoľnej skrinky nie je súčasťou tejto verzie.

Export obsahuje vnútri skrinky fotografiu; aplikácia ju zachováva ako súčasť dodaného modelu.

Použité sú PBR materiály, HDRI odrazy, ACES tone mapping, PCSS mäkké tiene, kontaktné tiene a vo vysokej kvalite N8AO na zatienenie v spojoch. Automatická kvalita volí úspornejší režim na zariadeniach s primárnym dotykovým ovládaním. Renderovanie prebieha na požiadanie; pokračuje počas pohybu kamery/dvierok alebo automatického otáčania.

Ide o rasterizáciu v reálnom čase. Pre ďalšie zvýšenie realizmu pomôžu zaoblené hrany v geometrii a samostatné roughness/normal mapy konkrétneho dreva. Dodané textúry obsahujú iba farebnú mapu. Path tracing môže byť ďalší voliteľný režim pre statický záber na výkonnom PC; nie je implementovaný v tejto mobilnej testovacej verzii.

HDRI: [Studio Small 03, Greg Zaal / Poly Haven](https://polyhaven.com/a/studio_small_03), CC0; lokálna kópia z repozitára [drei-assets](https://github.com/pmndrs/drei-assets). Font Manrope je pribalený cez Fontsource s licenciou v príslušnom balíku.

## GitHub a Vercel

Zdrojový repozitár: [milansturzapremiera/skrinka](https://github.com/milansturzapremiera/skrinka). Projekt je pripravený na import do Vercel. Build: `npm run build`; výstup: `dist`; nastavenia sú vo `vercel.json`. Žiadne API kľúče ani backend nie sú potrebné. Nasadenie aplikácie na Vercel zatiaľ nebolo vykonané.

## Overenie

`check:model` používa skutočný GLB a GLTFLoader (bez dekódovania obrázkov v Node). Overuje zachovanie všetkých piatich mesh objektov a ich pozícií, mierku, orientáciu, pevné pivoty a otváranie oboch dvierok smerom von.

Desktopová scéna a otvorenie oboch dvierok boli vizuálne skontrolované v Chrome. Fyzický mobil/tablet, dotykové gestá a inštaláciu/offline režim na týchto zariadeniach treba ešte preveriť.
