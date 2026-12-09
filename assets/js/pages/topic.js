// Runs on algebra.html, geometry.html and calculus.html.
// Each page says which topic it is with <body data-topic="...">; everything else comes from the JSON.
//
// The page shows ONE formula at a time. The formula menu (a sidebar grouped by category on large
// screens, a sticky drop-down with previous/next buttons on small screens) is always in view, so
// switching formulas never requires scrolling, however many formulas a topic grows to.
//
// URL parameters:
//   ?formula=<id>  which formula to show (the first one when missing or unknown)
//   &step=<n>      which slide of the worked example to open
// Picking a formula adds a history entry, so the browser's Back button returns to the previous one.

import { getTopic } from '../modules/data.js';
import { getParam, getNumberParam, setParams, buildUrl } from '../modules/url.js';
import { createSlideshow } from '../modules/slideshow.js';
import { createNoteEditor } from '../modules/note-editor.js';
import { escapeHtml, showLoading, showError } from '../modules/ui.js';
import { initNav } from '../modules/nav.js';

initNav();

const topicId = document.body.dataset.topic;
const view = document.querySelector('#formula-view');
const menu = document.querySelector('.formula-menu');
const menuList = document.querySelector('#formula-nav');
const header = document.querySelector('#site-header');
const SMALL_SCREEN = window.matchMedia('(max-width: 980px)');

let topic = null;

function formulaCard(formula, index) {
	const total = topic.formulas.length;
	const prev = topic.formulas[index - 1];
	const next = topic.formulas[index + 1];
	const pagerLink = (f, cls, label) => f
		? `<a class="${cls}" href="${buildUrl(topic.page, { formula: f.id })}" data-formula="${f.id}"><span>${label}</span>${escapeHtml(f.name)}</a>`
		: '';

	const card = document.createElement('article');
	card.className = 'formula-card';
	card.id = formula.id;
	card.setAttribute('aria-labelledby', `${formula.id}-title`);
	card.innerHTML = `
		<header class="formula-header">
			<p class="formula-count">Formula ${index + 1} of ${total}</p>
			<h3 id="${formula.id}-title" tabindex="-1">${escapeHtml(formula.name)}</h3>
			<p class="formula-display">${escapeHtml(formula.formula)}</p>
			<p class="formula-summary">${escapeHtml(formula.summary)}</p>
		</header>
		<div class="formula-facts card-part">
			<div class="fact">
				<h4><span class="icon solid fa-lightbulb" aria-hidden="true"></span>When to use it</h4>
				<p>${escapeHtml(formula.whenToUse)}</p>
			</div>
			<div class="fact watch-out">
				<h4><span class="icon solid fa-exclamation-triangle" aria-hidden="true"></span>Watch out</h4>
				<p>${escapeHtml(formula.watchOut)}</p>
			</div>
		</div>
		<section class="card-part" aria-labelledby="${formula.id}-example">
			<h4 class="part-label" id="${formula.id}-example"><span class="icon solid fa-play-circle" aria-hidden="true"></span>Worked example</h4>
			<p class="example-problem">${escapeHtml(formula.example)}</p>
			<p class="example-hint">Press Next and Back (or use the arrow keys) to go one step at a time.</p>
			<div class="slideshow-slot"></div>
		</section>
		<div class="note-slot"></div>
		<p class="formula-help">
			<a href="${buildUrl('feedback.html', { topic: topic.id, formula: formula.id })}"><span class="icon solid fa-question-circle" aria-hidden="true"></span>Still stuck on this one? Ask us a question</a>
		</p>
		${prev || next ? `<nav class="formula-pager" aria-label="More ${escapeHtml(topic.name.toLowerCase())} formulas">
			${pagerLink(prev, 'prev', 'Previous formula')}
			${pagerLink(next, 'next', 'Next formula')}
		</nav>` : ''}`;

	// Changing slides records the formula and step in the URL, so the exact slide can be shared.
	card.querySelector('.slideshow-slot').replaceWith(
		createSlideshow(formula, getStartStep(formula), (step) => setParams({ formula: formula.id, step }))
	);
	card.querySelector('.note-slot').replaceWith(createNoteEditor(topic, formula));
	return card;
}

// The step from the URL only applies to the formula the URL names.
function getStartStep(formula) {
	return getParam('formula') === formula.id ? getNumberParam('step', 1) : 1;
}

function findIndex(formulaId) {
	const index = topic.formulas.findIndex((f) => f.id === formulaId);
	return index === -1 ? 0 : index;
}

// Shows one formula. userAction is true when the student picked it (not on first load), which
// moves keyboard/screen-reader focus to the new heading so the change is announced, unless
// moveFocus is false (the small-screen drop-down keeps focus so it can be used again).
function showFormula(formulaId, { userAction = false, moveFocus = true } = {}) {
	const index = findIndex(formulaId);
	const formula = topic.formulas[index];

	const card = formulaCard(formula, index);
	if (userAction) card.classList.add('is-entering');
	view.replaceChildren(card);
	document.title = `${formula.name} | ${topic.name} | Complex Math`;

	menuList.querySelectorAll('a').forEach((link) => {
		if (link.dataset.formula === formula.id) link.setAttribute('aria-current', 'true');
		else link.removeAttribute('aria-current');
	});
	updatePicker(index);

	if (userAction) {
		// If the student had scrolled down the previous formula, start the new one at its top
		// (an instant jump, like opening a new page; no long animated scroll).
		const offset = header.offsetHeight + (SMALL_SCREEN.matches ? menu.offsetHeight : 0) + 16;
		const top = view.getBoundingClientRect().top - offset;
		if (top < 0) window.scrollTo({ top: window.scrollY + top, behavior: 'instant' });
		if (moveFocus) card.querySelector('h3').focus({ preventScroll: true });
	}
}

// Formulas in their categories, in the order the categories first appear in the JSON.
// Formulas without a "category" share one unnamed group, so the menu still works without them.
function groupFormulas() {
	const groups = new Map();
	topic.formulas.forEach((formula, index) => {
		const name = formula.category || '';
		if (!groups.has(name)) groups.set(name, []);
		groups.get(name).push({ formula, index });
	});
	return [...groups].map(([name, items]) => ({ name, items }));
}

// Large screens: the sidebar list, with a small heading over each category.
function renderMenu() {
	const link = ({ formula }) => `<li><a href="${buildUrl(topic.page, { formula: formula.id })}" data-formula="${formula.id}">${escapeHtml(formula.name)}</a></li>`;
	const groups = groupFormulas();

	if (groups.length === 1 && !groups[0].name) {
		menuList.innerHTML = groups[0].items.map(link).join('');
		return;
	}
	menuList.innerHTML = groups.map((group, g) => `
		<li class="formula-group">
			<h3 class="formula-group-title" id="formula-group-${g}">${escapeHtml(group.name || 'Other')}</h3>
			<ol aria-labelledby="formula-group-${g}">${group.items.map(link).join('')}</ol>
		</li>`).join('');
}

// Small screens: a drop-down that jumps straight to any formula, grouped by category, with
// previous/next buttons beside it. Unlike a sideways-scrolling row of buttons, it stays the
// same size however many formulas a topic has, and the phone's own picker shows the whole list.
let picker = null;

function renderPicker() {
	const groups = groupFormulas();
	const option = ({ formula, index }) => `<option value="${formula.id}">${index + 1}. ${escapeHtml(formula.name)}</option>`;
	const options = groups.length === 1 && !groups[0].name
		? groups[0].items.map(option).join('')
		: groups.map((group) => `<optgroup label="${escapeHtml(group.name || 'Other')}">${group.items.map(option).join('')}</optgroup>`).join('');

	picker = document.createElement('div');
	picker.className = 'formula-picker';
	picker.innerHTML = `
		<button type="button" class="picker-step" data-step="-1" aria-label="Previous formula">
			<span class="icon solid fa-chevron-left" aria-hidden="true"></span>
		</button>
		<label class="picker-field">
			<span class="visually-hidden">Jump to a ${escapeHtml(topic.name.toLowerCase())} formula</span>
			<select>${options}</select>
		</label>
		<button type="button" class="picker-step" data-step="1" aria-label="Next formula">
			<span class="icon solid fa-chevron-right" aria-hidden="true"></span>
		</button>`;
	menu.append(picker);

	// Focus stays on the drop-down after a choice, so keyboard users can keep browsing with the arrow keys.
	picker.querySelector('select').addEventListener('change', (event) => goTo(event.target.value, { moveFocus: false }));
	picker.addEventListener('click', (event) => {
		const button = event.target.closest('.picker-step');
		if (!button) return;
		const next = topic.formulas[findIndex(getParam('formula')) + Number(button.dataset.step)];
		if (next) goTo(next.id, { moveFocus: false });
		// At the first or last formula the button switches off; keep focus somewhere useful.
		if (button.disabled) picker.querySelector('select').focus();
	});
}

function updatePicker(index) {
	if (!picker) return;
	picker.querySelector('select').value = topic.formulas[index].id;
	const [prev, next] = picker.querySelectorAll('.picker-step');
	prev.disabled = index === 0;
	next.disabled = index === topic.formulas.length - 1;
}

// Shows a formula the student picked and records it in the URL (a new history entry).
function goTo(formulaId, options = {}) {
	if (formulaId !== getParam('formula') || getParam('step')) {
		setParams({ formula: formulaId, step: null }, { push: true });
	}
	showFormula(formulaId, { userAction: true, ...options });
}

// Links to other formulas on this page (sidebar and previous/next) swap the formula in place
// instead of reloading the page, and record the choice in the URL.
function handleFormulaLinks(event) {
	const link = event.target.closest('a[data-formula]');
	if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
	event.preventDefault();
	goTo(link.dataset.formula);
}

// Shown above the formula; it disappears with the next formula the student opens.
function showMissingNotice(requestedId) {
	const notice = document.createElement('p');
	notice.className = 'message notice';
	notice.setAttribute('role', 'status');
	notice.textContent = `We couldn't find a formula called "${requestedId}", so here is ${topic.formulas[0].name}. Pick any formula from the list.`;
	view.prepend(notice);
}

async function init() {
	showLoading(view, 'Loading formulas…');

	try {
		topic = await getTopic(topicId);
		if (!topic) throw new Error(`No topic called "${topicId}" in the data file.`);
		if (!topic.formulas.length) throw new Error(`The topic "${topicId}" has no usable formulas.`);

		renderMenu();
		renderPicker();

		// A link to a formula that doesn't exist (mistyped, or renamed since it was shared)
		// opens the first formula, fixes the address bar, and says what happened.
		const requested = getParam('formula');
		const missing = requested && !topic.formulas.some((f) => f.id === requested);
		if (missing) setParams({ formula: topic.formulas[0].id, step: null });
		showFormula(getParam('formula'));
		if (missing) showMissingNotice(requested);

		menuList.addEventListener('click', handleFormulaLinks);
		view.addEventListener('click', handleFormulaLinks);

		// Back and Forward buttons: show whichever formula the URL now names.
		window.addEventListener('popstate', () => showFormula(getParam('formula'), { userAction: true }));
	} catch (error) {
		console.error(error); // details for developers; visitors get a plain message
		showError(view, 'The formulas couldn\'t be loaded. Please refresh the page to try again.');
	}
}

init();
