# Resume Creator

Build a resume in your browser: click any text on the page and type. It runs as a static site on GitHub Pages, and your data stays on your device.

- **Blocks**: text, experience/education, personal details, bullet lists and skills. Drag them, move them between columns, add or delete them.
- **Formatting**: bold, italic, underline, strikethrough, links and lists.
- **Design**: accent colour, font, text size, spacing, sidebar side and photo.
- **Language**: English or Dutch, based on your browser, with a switch in the top bar. Your own text is never translated.
- **Saving**: every change is stored in local storage. Export to JSON for a backup or to move to another browser, and import it again.
- **PDF**: "Save as PDF" opens the print window; choose *Save as PDF* there. The PDF has real, selectable text and clickable links.

The first visit shows fictional example data.

## Development

```sh
npm install
npm run dev        # start locally
npm run lint
npm test           # unit tests
npx playwright install chromium   # once
npm run test:e2e   # builds, then tests the build under /Resume-Creator/, including the PDF
```

## Deployment

Every push to `main` is tested and deployed by [pages.yml](.github/workflows/pages.yml). This needs one setting: **Settings → Pages → Source: GitHub Actions**.

See [docs/approach.md](docs/approach.md) for the choices behind this.
