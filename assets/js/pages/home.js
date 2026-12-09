// Runs on index.html: fills the flip cards and "Formula of the Day" from the JSON,
// shows how many notes are saved, and handles flipping the topic cards.

import { getTopics } from '../modules/data.js';
import { getAllNotes } from '../modules/notes-store.js';
import { buildUrl } from '../modules/url.js';
import { escapeHtml, revealOnScroll } from '../modules/ui.js';
import { initNav } from '../modules/nav.js';

initNav();

const cards = [...document.querySelectorAll('.flip-card')];

// Only the face that is showing can be reached with the keyboard or a screen reader.
function setFlipped(card, flipped) {
	card.classList.toggle('is-flipped', flipped);
	card.querySelector('.flip-front').inert = flipped;
	card.querySelector('.flip-back').inert = !flipped;
	card.querySelector(flipped ? '.flip-back .flip-toggle' : '.flip-front .flip-toggle').focus();
}

cards.forEach((card) => {
	card.querySelector('.flip-back').inert = true;
	// A click anywhere on the card flips it, except on a link (which should navigate)
	// or while the user is selecting text. The flip buttons stay for keyboard users.
	card.addEventListener('click', (event) => {
		if (event.target.closest('a')) return;
		if (!event.target.closest('button') && window.getSelection().toString()) return;
		setFlipped(card, !card.classList.contains('is-flipped'));
	});
});

revealOnScroll([...document.querySelectorAll('.reveal')]);

function fillFlipCards(topics) {
	for (const topic of topics) {
		const listEl = document.querySelector(`.flip-card[data-topic="${topic.id}"] .formula-links`);
		if (!listEl) continue;
		listEl.innerHTML = topic.formulas.map((formula) => `
			<li><a href="${buildUrl(topic.page, { formula: formula.id })}">${escapeHtml(formula.name)}</a></li>
		`).join('');
	}
}

// The same formula is featured all day, and a different one tomorrow.
function fillSpotlight(topics) {
	const spotlight = document.querySelector('#spotlight-content');
	const all = topics.flatMap((topic) => topic.formulas.map((formula) => ({ topic, formula })));
	const dayNumber = Math.floor(Date.now() / 86400000);
	const { topic, formula } = all[dayNumber % all.length];

	spotlight.innerHTML = `
		<header>
			<p>${escapeHtml(topic.name)}</p>
			<h4><a href="${buildUrl(topic.page, { formula: formula.id })}">${escapeHtml(formula.name)}</a></h4>
		</header>
		<p class="formula-display">${escapeHtml(formula.formula)}</p>
		<p>${escapeHtml(formula.summary)}</p>
		<a href="${buildUrl(topic.page, { formula: formula.id, step: 1 })}" class="button icon solid fa-play-circle">Walk through it</a>`;
}

function showNoteCount() {
	const count = getAllNotes().length;
	const el = document.querySelector('#note-count');
	if (count) el.textContent = ` You have ${count} saved ${count === 1 ? 'note' : 'notes'}.`;
}

showNoteCount();

getTopics()
	.then((topics) => {
		fillFlipCards(topics);
		fillSpotlight(topics);
	})
	.catch((error) => {
		console.error(error); // details for developers; visitors get a plain message
		document.querySelector('#spotlight-content').innerHTML =
			'<p>We couldn\'t load today\'s formula. Please refresh the page to try again.</p>';
		// Without the list, each card back points to its topic page instead of saying "Loading" forever.
		for (const card of cards) {
			const topicLink = card.querySelector('.topic-link');
			card.querySelector('.formula-links').innerHTML =
				`<li>The formula list didn't load. <a href="${topicLink.getAttribute('href')}">Open ${escapeHtml(topicLink.textContent)}</a> to see them all.</li>`;
		}
	});
