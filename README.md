# Complex Math

Step-by-step guides to the algebra, geometry, and calculus formulas students use most. WDD 231 team project by Agustina Echegaray and David Lunceford.

## Running it

The pages load `data/formulas.json` with `fetch` and use ES modules, so they must be served over HTTP. Opening the files directly (`file://`) won't work. Use any static server from the project folder, for example:

- VS Code's **Live Server** extension, or
- `npx serve .`, or
- `python -m http.server`

## Where each requirement is met

| Requirement | Where to look |
|---|---|
| Validated form | [feedback.html](feedback.html) uses the browser's built-in rules (`required`, `minlength`, `pattern`, `type="email"`). [validation.js](assets/js/modules/validation.js) turns them into friendly messages beside each field, re-checks text with spaces trimmed, and re-validates as the user fixes a field. The email is required only when the sender asks for a reply. |
| Local storage | [notes-store.js](assets/js/modules/notes-store.js) saves notes under `complexMath.notes`, reports why a save failed (storage full, blocked, note deleted elsewhere), and keeps a backup of damaged data. Used by [note-editor.js](assets/js/modules/note-editor.js), [notes.js](assets/js/pages/notes.js), and the note count on the home page. Pages update when notes change in another tab. |
| API / JSON data | [data.js](assets/js/modules/data.js) fetches [formulas.json](data/formulas.json) once, checks it, and shares it. [feedback.js](assets/js/pages/feedback.js) POSTs the form to the Web3Forms API, with a timeout and error handling. |
| Drop-down menu | [nav.js](assets/js/modules/nav.js) is the small-screen menu: it closes with Escape, the backdrop, a link, or tabbing away. Topic pages also have a formula drop-down on small screens ([topic.js](assets/js/pages/topic.js)). |
| CSS animation | [complex-math.css](assets/css/complex-math.css) has `@keyframes` for scroll-in reveals, slide transitions, the saved checkmark, note removal, and the thanks-page checkmark, plus the 3D flip cards on the home page. All of it respects `prefers-reduced-motion`. |
| Responsive design | Breakpoints at 980, 800, and 736 px; `srcset` images; a sidebar formula menu on large screens and a sticky drop-down on small ones. |
| Accessibility and UX | Skip link, visible focus outlines, labelled regions, live regions for status messages and slide changes, `inert` on the hidden flip-card face, focus management after deletes, and `<noscript>` messages. |
| URL parameters | [url.js](assets/js/modules/url.js) helpers. Topic pages: `?formula=<id>&step=<n>` (Back and Forward work; unknown ids are corrected with a notice). Feedback: `?topic=&formula=` pre-fill the form. Notes: `?topic=` filters. Thanks: `?type=&topic=&reply=` personalize the message. |
| Modular code | ES modules: shared settings in [config.js](assets/js/modules/config.js), reusable modules in [assets/js/modules/](assets/js/modules/), and one small script per page in [assets/js/pages/](assets/js/pages/). |

## Project layout

```
index.html, algebra.html, geometry.html, calculus.html, notes.html, feedback.html, thanks.html
partials/      shared header and footer (copied into every page by tools/build-pages.mjs)
data/          formulas.json: topics, formulas, and their worked-example steps
assets/css/    main.css (base template), complex-math.css (site styles)
assets/js/     modules/ (shared code) and pages/ (one script per page)
images/        photos, favicon, and the generated step pictures in images/steps/
tools/         Node scripts for maintainers (not loaded by the site)
```

## Editing content

- **Header or footer:** edit `partials/header.html` or `partials/footer.html`, then run `node tools/build-pages.mjs`. It copies them into every page, marks each page's own menu link as current, and checks that every `?formula=` link names a real formula.
- **Formulas:** edit `data/formulas.json`, then run `node tools/generate-step-images.mjs` to redraw the step pictures. Ids may use only lowercase letters, numbers, and hyphens. An entry with a missing field or no steps is skipped, with a warning in the browser console.
- **Topics:** add the topic to `data/formulas.json`, to `TOPICS` in [config.js](assets/js/modules/config.js), and copy one of the topic pages with a new `data-topic`.
