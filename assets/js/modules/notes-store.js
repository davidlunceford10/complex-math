// Saves student notes in localStorage so they are still there after the browser is closed.
// A formula can have any number of notes. Every note is one object in an array saved
// under one key (NOTES_KEY):
// [{ id, formulaId, topicId, topicName, formulaName, text, created, updated }, ...]
//
// The functions that change notes return a status string instead of true/false, so the
// page can tell the student what actually went wrong:
//   'ok'       the change was saved
//   'empty'    the note text was blank
//   'missing'  the note no longer exists (for example, it was deleted in another tab)
//   'full'     the browser's storage for this site is full
//   'blocked'  the browser does not allow local storage (private mode, settings)

import { NOTES_KEY } from './config.js';

// The first version of the site saved one note per formula as an object keyed by formula id.
// Those notes are converted to the new list format the first time they are read.
function upgradeOldFormat(old) {
	return Object.entries(old)
		.filter(([, note]) => note && note.text)
		.map(([formulaId, note]) => {
			const date = note.updated || new Date().toISOString();
			return {
				id: makeId(),
				formulaId,
				topicId: note.topicId,
				topicName: note.topicName,
				formulaName: note.formulaName,
				text: note.text,
				created: date,
				updated: date
			};
		});
}

// Skips anything in storage that isn't a usable note (for example, if it was edited by hand).
const isNote = (note) => note && typeof note === 'object' && typeof note.id === 'string' && typeof note.text === 'string';

function makeId() {
	return window.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// localStorage can throw (private browsing, storage disabled), so every access is guarded.
// Returns the list of notes, or null when storage is blocked.
function readAll() {
	let raw = null;
	try {
		raw = localStorage.getItem(NOTES_KEY);
	} catch {
		return null;
	}

	let data;
	try {
		data = JSON.parse(raw);
	} catch {
		// The saved text is damaged. Keep a copy before the next save replaces it, so the
		// notes can still be recovered by hand from "<NOTES_KEY>.backup".
		backUp(raw);
		return [];
	}

	if (Array.isArray(data)) return data.filter(isNote);
	if (data && typeof data === 'object') {
		const upgraded = upgradeOldFormat(data);
		writeAll(upgraded);
		return upgraded;
	}
	return [];
}

function backUp(raw) {
	try {
		const key = `${NOTES_KEY}.backup`;
		if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
	} catch {
		// Nothing more can be done if storage refuses.
	}
}

const isQuotaError = (error) =>
	error?.name === 'QuotaExceededError' || error?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error?.code === 22;

// Returns 'ok', 'full' or 'blocked'.
function writeAll(notes) {
	try {
		localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
		return 'ok';
	} catch (error) {
		return isQuotaError(error) ? 'full' : 'blocked';
	}
}

const newestFirst = (a, b) => String(b.updated || '').localeCompare(String(a.updated || ''));

// Every note, newest first (an empty list when storage is blocked).
export function getAllNotes() {
	return (readAll() ?? []).sort(newestFirst);
}

// The notes for one formula, newest first.
export function getNotesFor(formulaId) {
	return getAllNotes().filter((note) => note.formulaId === formulaId);
}

// details: { formulaId, topicId, topicName, formulaName, text }. Returns a status string.
export function addNote(details) {
	const text = details.text.trim();
	if (!text) return 'empty';
	const notes = readAll();
	if (!notes) return 'blocked';
	const now = new Date().toISOString();
	notes.push({ ...details, text, id: makeId(), created: now, updated: now });
	return writeAll(notes);
}

// Returns a status string.
export function updateNote(id, text) {
	if (!text.trim()) return 'empty';
	const notes = readAll();
	if (!notes) return 'blocked';
	const note = notes.find((n) => n.id === id);
	if (!note) return 'missing';
	note.text = text.trim();
	note.updated = new Date().toISOString();
	return writeAll(notes);
}

// Returns a status string. Deleting a note that is already gone counts as 'ok'.
export function deleteNote(id) {
	const notes = readAll();
	if (!notes) return 'blocked';
	return writeAll(notes.filter((note) => note.id !== id));
}

export function clearNotes() {
	return writeAll([]);
}

// A plain-language explanation of a status other than 'ok', for showing to the student.
export function describeProblem(status) {
	switch (status) {
		case 'empty': return 'Write something first.';
		case 'missing': return 'This note was deleted in another tab.';
		case 'full': return 'Your browser\'s storage for this site is full, so the change could not be saved.';
		default: return 'Your browser blocked saving. Notes need local storage turned on.';
	}
}

// True when a "storage" event (a change made in another tab) is about the notes.
export const isNotesChange = (event) => event.key === NOTES_KEY || event.key === null;
