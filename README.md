# Quizzer

Aplicació web minimalista per estudiar amb feedback diagnòstic immediat (opció per opció) i fer simulacres d’examen cronometrats amb penalització configurable.

## Afegir nous bancs de preguntes

### Opció 1: Al navegador (sense tocar codi)
1. Obre la web publicada i fes clic a **Importar JSON**.
2. Arrossega o enganxa un fitxer `.json` (pots baixar una plantilla funcional des de **Descarregar plantilla**).
3. El banc es valida i es desa localment al `localStorage` del navegador.

### Opció 2: Al repositori (auto-detectat)
Afegeix un fitxer `src/data/quizzes/<id>/pack.json` seguint l’esquema de la plantilla i fes `push` a `main`. L’aplicació el detecta automàticament en fer build i desplega a GitHub Pages.

## Desenvolupament local

```bash
npm install
npm run validate
npm run dev
```

## Validació i caducitat automàtica

- `npm run validate` comprova l’esquema JSON, les explicacions de cada opció, la sintaxi KaTeX i que no hi hagi dades personals.
- Qualsevol banc amb un camp `"expiresAt"` en format ISO 8601 s’elimina automàticament al navegador (inclòs el seu progrés a `localStorage`) i al repositori mitjançant el workflow `.github/workflows/purge-expired.yml`, que reescriu `main` a un únic commit net i redesplega GitHub Pages.
