// Runs on feedback.html: validates the form and sends it to Web3Forms, which emails it to the site.
// URL parameters: ?topic=<id>&formula=<id> pre-select the topic and formula (used by the
// "Still stuck?" links on each formula). After sending, the user goes to thanks.html with
// the feedback type and topic in the URL; their first name is passed in sessionStorage.

import { WEB3FORMS_ACCESS_KEY, WEB3FORMS_ENDPOINT, THANKS_NAME_KEY, TOPICS } from '../modules/config.js';
import { getTopics } from '../modules/data.js';
import { getParam, buildUrl } from '../modules/url.js';
import { validateForm, validateField, liveValidate } from '../modules/validation.js';
import { escapeHtml } from '../modules/ui.js';
import { initNav } from '../modules/nav.js';

initNav();

// Give up on a send that hasn't answered after this long, so the button never stays stuck.
const SEND_TIMEOUT_MS = 15000;

const form = document.querySelector('#feedback-form');
const topicSelect = form.elements.topic;
const formulaSelect = form.elements.formula;
const message = form.elements.message;
const email = form.elements.email;
const replyBox = form.elements.reply;
const counter = document.querySelector('#message-count');
const limitAnnouncer = document.querySelector('#message-limit');
const submitButton = form.querySelector('button[type="submit"]');
const status = document.querySelector('#form-status');

let topics = [];

// The topic choices come from the shared list in config.js, placed before "The website in general".
topicSelect.querySelector('option[value="general"]').before(...TOPICS.map((topic) => new Option(topic.name, topic.id)));

// The formula drop-down lists only the formulas in the chosen topic.
function fillFormulaOptions(selectedFormula = '') {
	const topic = topics.find((t) => t.id === topicSelect.value);
	formulaSelect.disabled = !topic;
	formulaSelect.innerHTML = '<option value="">Not about one formula</option>' +
		(topic ? topic.formulas.map((f) => `<option value="${f.id}">${escapeHtml(f.name)}</option>`).join('') : '');
	formulaSelect.value = topic && topic.formulas.some((f) => f.id === selectedFormula) ? selectedFormula : '';
}

// The visible counter updates silently; screen readers hear only when the limit gets close.
let limitLevel = 0; // 0 = plenty of room, 1 = near the limit, 2 = at the limit
function updateCounter() {
	const max = message.maxLength;
	const length = message.value.length;
	counter.textContent = `${length} / ${max}`;
	counter.classList.toggle('is-near-limit', length > max * 0.9);

	const level = length >= max ? 2 : length > max * 0.9 ? 1 : 0;
	if (level !== limitLevel && level > 0) {
		limitAnnouncer.textContent = level === 2
			? `You've reached the ${max} character limit.`
			: `${max - length} characters left.`;
	}
	limitLevel = level;
}

// The email is only needed when the sender wants a reply. Unchecking "You may email me a
// reply" makes it optional (a typed-in address must still look like one).
function updateEmailRequirement() {
	email.required = replyBox.checked;
	document.querySelector('#email-required').hidden = !replyBox.checked;
	document.querySelector('#email-optional').hidden = replyBox.checked;
	// Clear or refresh a message that was shown under the old rule.
	if (email.closest('.field').classList.contains('has-error')) validateField(form, 'email');
}

// AbortSignal.timeout is missing in older browsers (Safari before 16); build the same thing by hand there.
function timeoutSignal(ms) {
	if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
	const controller = new AbortController();
	setTimeout(() => controller.abort(), ms);
	return controller.signal;
}

async function init() {
	const topicParam = getParam('topic');
	if (topicParam && [...topicSelect.options].some((o) => o.value === topicParam)) {
		topicSelect.value = topicParam;
	}

	try {
		topics = await getTopics();
	} catch {
		topics = [];
	}
	fillFormulaOptions(getParam('formula'));
}

topicSelect.addEventListener('change', () => fillFormulaOptions());
message.addEventListener('input', updateCounter);
replyBox.addEventListener('change', updateEmailRequirement);
liveValidate(form);
updateCounter();
updateEmailRequirement();
init();

form.addEventListener('submit', async (event) => {
	event.preventDefault();
	status.textContent = '';
	status.className = 'form-status';

	if (!validateForm(form)) {
		status.textContent = 'Please fix the highlighted fields.';
		status.classList.add('error');
		return;
	}

	if (WEB3FORMS_ACCESS_KEY.startsWith('YOUR_')) {
		status.textContent = 'The feedback form is not connected yet. Add the Web3Forms access key in assets/js/modules/config.js.';
		status.classList.add('error');
		return;
	}

	const data = Object.fromEntries(new FormData(form));
	data.name = data.name.trim();
	data.message = data.message.trim();
	const topicName = topicSelect.selectedOptions[0].textContent;
	const formulaName = formulaSelect.value ? formulaSelect.selectedOptions[0].textContent : 'None';

	const payload = {
		access_key: WEB3FORMS_ACCESS_KEY,
		subject: `Complex Math feedback: ${data.type} about ${topicName}`,
		from_name: 'Complex Math website',
		botcheck: data.botcheck || '',
		Name: data.name,
		Email: data.email || 'Not given',
		'I am a': data.role,
		Topic: topicName,
		Formula: formulaName,
		'Feedback type': data.type,
		'Helpfulness (1-5)': data.rating,
		Message: data.message,
		'OK to reply': data.reply ? 'Yes' : 'No'
	};
	// Only set a reply-to address when the sender wants a reply and gave an email.
	if (data.reply && data.email) payload.replyto = data.email;

	submitButton.disabled = true;
	submitButton.classList.add('is-loading');

	try {
		let response;
		try {
			response = await fetch(WEB3FORMS_ENDPOINT, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
				body: JSON.stringify(payload),
				signal: timeoutSignal(SEND_TIMEOUT_MS)
			});
		} catch {
			throw new Error('We couldn\'t reach the server. Check your internet connection.');
		}

		// A blocked or failed request can come back as an HTML page instead of JSON.
		let result = {};
		try {
			result = await response.json();
		} catch {
			result = {};
		}
		if (!response.ok || !result.success) throw new Error('The server didn\'t accept the message.');

		// The first name stays out of the URL (and browser history); thanks.html reads it from this tab's session.
		try {
			sessionStorage.setItem(THANKS_NAME_KEY, data.name.split(/\s+/)[0]);
		} catch {
			// Storage blocked: the thanks page simply won't use the name.
		}
		window.location.href = buildUrl('thanks.html', {
			type: data.type,
			topic: data.topic,
			reply: data.reply ? null : 'no'
		});
	} catch (error) {
		status.textContent = `Sorry, your feedback could not be sent. ${error.message} Please try again in a moment.`;
		status.classList.add('error');
		submitButton.disabled = false;
		submitButton.classList.remove('is-loading');
	}
});
