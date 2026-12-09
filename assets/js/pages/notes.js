// Runs on notes.html: lists every note saved in localStorage, newest first.
// URL parameter: ?topic=<id> shows only that topic's notes (an unknown id shows them all).

import { TOPICS, findTopic } from '../modules/config.js';
import { getAllNotes, deleteNote, clearNotes, describeProblem, isNotesChange } from '../modules/notes-store.js';
import { getParam, buildUrl } from '../modules/url.js';
import { escapeHtml, formatDate, confirmPress, removeWithAnimation } from '../modules/ui.js';
import { initNav } from '../modules/nav.js';

initNav();

const list = document.querySelector('#notes-list');
const filters = document.querySelector('#note-filters');
const clearArea = document.querySelector('#clear-area');
const status = document.querySelector('#notes-status');
const topicFilter = findTopic(getParam('topic'))?.id ?? '';

const announce = (text) => { status.textContent = text; };

function renderFilters() {
	const choices = [{ id: '', name: 'All topics' }, ...TOPICS];
	filters.innerHTML = choices.map((topic) => {
		const active = topicFilter === topic.id;
		return `<li><a href="${buildUrl('notes.html', { topic: topic.id })}" ${active ? 'aria-current="page" class="active"' : ''}>${escapeHtml(topic.name)}</a></li>`;
	}).join('');
}

// Notes saved by an older version of the site (or edited by hand) may be missing their topic.
function noteCard(note) {
	const topic = findTopic(note.topicId);
	const topicName = note.topicName || topic?.name || 'Unknown topic';
	const lessonLink = topic
		? `<a href="${escapeHtml(buildUrl(topic.page, { formula: note.formulaId }))}" class="button small icon solid fa-edit">Open lesson</a>`
		: '';
	return `
		<article class="note-card" data-id="${escapeHtml(note.id)}">
			<header>
				<p>${escapeHtml(topicName)} · saved ${formatDate(note.updated)}</p>
				<h3 tabindex="-1">${escapeHtml(note.formulaName || 'Formula note')}</h3>
			</header>
			<p class="note-text">${escapeHtml(note.text)}</p>
			<footer>
				${lessonLink}
				<button type="button" class="button small alt icon solid fa-trash-alt" data-action="delete">Delete</button>
			</footer>
		</article>`;
}

function render() {
	const notes = getAllNotes().filter((note) => !topicFilter || note.topicId === topicFilter);

	clearArea.hidden = notes.length === 0 || Boolean(topicFilter);

	if (!notes.length) {
		list.innerHTML = `
			<div class="empty-notes">
				<p class="icon solid fa-sticky-note" aria-hidden="true"></p>
				<h3 tabindex="-1">No notes ${topicFilter ? 'for this topic ' : ''}yet</h3>
				<p>Open any formula, write in the <strong>My notes on this formula</strong> box under the worked example, and press Save. Your notes will show up here.</p>
				<p>${TOPICS.map((topic) => `<a href="${topic.page}" class="button small">${escapeHtml(topic.name)}</a>`).join('\n')}</p>
			</div>`;
		return;
	}

	list.innerHTML = notes.map(noteCard).join('');
}

// After a delete the focused button is gone, so focus moves to the next note (or the one
// before it, or the "No notes" heading) instead of falling back to the top of the page.
function focusAfterDelete(position) {
	const headings = [...list.querySelectorAll('h3')];
	const target = headings[Math.min(position, headings.length - 1)];
	if (target) target.focus();
}

list.addEventListener('click', (event) => {
	const button = event.target.closest('button[data-action="delete"]');
	if (!button) return;
	const card = button.closest('.note-card');
	if (card.classList.contains('is-removing')) return;
	if (!confirmPress(button, { announce })) return;

	const position = [...list.querySelectorAll('.note-card')].indexOf(card);
	removeWithAnimation(card, () => {
		const result = deleteNote(card.dataset.id);
		render();
		focusAfterDelete(position);
		announce(result === 'ok' ? 'Note deleted.' : describeProblem(result));
	});
});

document.querySelector('#clear-all').addEventListener('click', () => {
	document.querySelector('#clear-confirm').hidden = false;
	document.querySelector('#clear-confirm-yes').focus();
});

document.querySelector('#clear-confirm-yes').addEventListener('click', () => {
	const result = clearNotes();
	document.querySelector('#clear-confirm').hidden = true;
	render();
	focusAfterDelete(0);
	announce(result === 'ok' ? 'All notes deleted.' : describeProblem(result));
});

document.querySelector('#clear-confirm-no').addEventListener('click', () => {
	document.querySelector('#clear-confirm').hidden = true;
	document.querySelector('#clear-all').focus();
});

// A note saved or deleted in another tab shows up here without a reload.
window.addEventListener('storage', (event) => {
	if (isNotesChange(event)) render();
});

renderFilters();
render();
