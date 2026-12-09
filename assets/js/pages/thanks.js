// Runs on thanks.html. Reads the URL parameters set by the feedback form
// (thanks.html?type=Question&topic=algebra) to personalize the message.
// The sender's first name is not put in the URL (where it would stay in browser history);
// the feedback form leaves it in sessionStorage for this page to read once.

import { THANKS_NAME_KEY, findTopic } from '../modules/config.js';
import { getParam } from '../modules/url.js';
import { initNav } from '../modules/nav.js';

initNav();

function takeName() {
	try {
		const name = sessionStorage.getItem(THANKS_NAME_KEY);
		sessionStorage.removeItem(THANKS_NAME_KEY);
		return name;
	} catch {
		return null;
	}
}

const name = takeName();
const type = getParam('type');
const topic = findTopic(getParam('topic'));
const wantsReply = getParam('reply') !== 'no';

const REPLIES = {
	Question: wantsReply
		? 'We got your question and will reply to your email as soon as we can.'
		: 'We got your question. You asked us not to reply, so we will use it to make the lessons clearer.',
	Suggestion: 'Thanks for the idea! Suggestions like yours shape what we add next.',
	'Report a mistake': 'Thanks for catching that. We will double-check it and fix it quickly.',
	Compliment: 'That made our day. We are glad the site is helping!'
};

const title = document.querySelector('#thanks-title');
const message = document.querySelector('#thanks-message');
const link = document.querySelector('#back-to-topic');

// The form always sends a type, so a visit with no type and no name means nobody just sent
// anything (a bookmark, or a typed-in address). Don't thank them for feedback they didn't send.
if (!type && !name) {
	document.title = 'Feedback | Complex Math';
	document.querySelector('.checkmark').setAttribute('hidden', ''); // an <svg> has no .hidden property
	title.textContent = 'Have something to tell us?';
	message.textContent = 'Ask a question, suggest an improvement, or report a mistake. We read every message.';
	link.href = 'feedback.html';
	link.textContent = 'Send feedback';
	link.classList.replace('fa-arrow-left', 'fa-paper-plane');
	link.hidden = false;
} else {
	// textContent (not innerHTML) is used because these values come from outside the page.
	title.textContent = name ? `Thanks, ${name}!` : 'Thanks for your feedback!';
	message.textContent = REPLIES[type] || 'Your message was sent to the Complex Math team.';

	if (topic) {
		link.href = topic.page;
		link.textContent = `Back to ${topic.name}`;
		link.hidden = false;
	}
}
