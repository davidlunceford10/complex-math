// Copies the shared header and footer into every page, so they are written once.
// Run from the project folder after editing anything in partials/:  node tools/build-pages.mjs
//
// Each page marks where the shared parts go:
//   <!-- include:header --> ... <!-- /include:header -->
//   <!-- include:footer --> ... <!-- /include:footer -->
// Everything between the markers is replaced. The page's own link in the main menu gets
// aria-current="page". The script also checks that every "?formula=" link in the pages
// names a formula that exists in data/formulas.json.

import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

// Each page, and which main-menu link is "the current page" (null: none of them).
const PAGES = {
	'index.html': 'index.html',
	'algebra.html': 'algebra.html',
	'geometry.html': 'geometry.html',
	'calculus.html': 'calculus.html',
	'notes.html': 'notes.html',
	'feedback.html': 'feedback.html',
	'thanks.html': null // a confirmation page, not one of the menu's destinations
};

const PARTIALS = ['header', 'footer'];
const partials = Object.fromEntries(PARTIALS.map((name) => [name, read(`partials/${name}.html`).replace(/\r\n/g, '\n').trimEnd()]));

const data = JSON.parse(read('data/formulas.json'));
const formulaIds = new Map(data.topics.map((topic) => [topic.page, new Set(topic.formulas.map((f) => f.id))]));

const problems = [];

for (const [page, current] of Object.entries(PAGES)) {
	const original = read(page);
	const newline = original.includes('\r\n') ? '\r\n' : '\n';
	let html = original.replace(/\r\n/g, '\n');

	for (const name of PARTIALS) {
		const pattern = new RegExp(`([ \\t]*<!-- include:${name} -->\\n)[\\s\\S]*?([ \\t]*<!-- /include:${name} -->)`);
		if (!pattern.test(html)) {
			problems.push(`${page}: missing the <!-- include:${name} --> ... <!-- /include:${name} --> markers.`);
			continue;
		}
		let content = partials[name];
		if (name === 'header' && current) {
			// Only a menu item (<li>), not the logo, which also links to index.html.
			const link = `<li><a href="${current}">`;
			if (!content.includes(link)) problems.push(`${page}: the header menu has no link to ${current}.`);
			content = content.replace(link, `<li><a href="${current}" aria-current="page">`);
		}
		html = html.replace(pattern, (match, start, end) => `${start}${content}\n${end}`);
	}

	for (const [, target, id] of html.matchAll(/href="([a-z]+\.html)\?formula=([^"&]+)/g)) {
		if (!formulaIds.get(target)?.has(id)) problems.push(`${page}: links to "${target}?formula=${id}", which is not in data/formulas.json.`);
	}

	html = html.replace(/\n/g, newline);
	if (html !== original) {
		writeFileSync(new URL(page, root), html);
		console.log(`Updated ${page}`);
	}
}

if (problems.length) {
	console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
	process.exitCode = 1;
} else {
	console.log('All pages are up to date and every formula link works.');
}
