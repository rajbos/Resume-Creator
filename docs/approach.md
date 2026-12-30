# Approach

GitHub Pages only serves static files, so everything has to happen in the browser.

## PDF export

| Option | Text in PDF | Matches the editor | Verdict |
| --- | --- | --- | --- |
| Browser print (`window.print`) | Real text and links | Yes, same HTML and CSS | **Chosen** |
| html2canvas + jsPDF, html2pdf.js | An image: not selectable or searchable, bad for applicant tracking systems | Mostly | Rejected |
| @react-pdf/renderer, pdfmake | Real text | No, needs a second copy of the layout | Rejected |

The cost is one extra step: the user picks "Save as PDF" in the print window.

Browsers decide on page breaks themselves, which would make the preview a guess. So the app calculates the breaks ([paginate.ts](../src/paginate.ts)): a unit that would be cut moves to the next page, and a heading stays with its first item. The screen shows the result, and on paper the same spots become real page breaks. A test compares the pages of a generated PDF with the screen.

A single item taller than a page can't be kept whole. The browser splits it, and the preview is then approximate from that point.

## Libraries

| Need | Choice | On GitHub Pages |
| --- | --- | --- |
| Build | Vite, relative `base` | Works under any path, including forks. There are no routes, so no 404 workaround |
| UI | React, TypeScript | Static bundle |
| Rich text | TipTap | Runs in the browser. Its schema also drops unknown markup from imported files |
| Drag and drop | dnd-kit | Runs in the browser, with keyboard support |
| Import checks | zod | Runs in `jitless` mode, because its default uses `eval` |
| Fonts | Fontsource | Bundled with the site, no font CDN |

The browser tests check this on the production build, served under `/Resume-Creator/`. They fail on any console error, missing file or request to another site.

## Privacy and safety

- A Content Security Policy in the built page blocks every other origin, so resume data can't be sent anywhere.
- Imported JSON is validated. Photos must be embedded PNG, JPEG or WebP, and links can only be `http(s)`, `mailto` or `tel`.
- Unreadable saved data is kept under a separate key instead of being overwritten.

## Limits

- Paper size is A4.
- PDF output is tested in Chromium only.
- Local storage belongs to one browser and is lost when site data is cleared. JSON export is the backup.
