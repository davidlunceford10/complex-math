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

const REPLIES = {
	Question: 'We got your question and will reply to your email as soon as we can.',
	Suggestion: 'Thanks for the idea! Suggestions like yours shape what we add next.',
	'Report a mistake': 'Thanks for catching that. We will double-check it and fix it quickly.',
	Compliment: 'That made our day. We are glad the site is helping!'
};

// textContent (not innerHTML) is used because these values come from outside the page.
document.querySelector('#thanks-title').textContent = name ? `Thanks, ${name}!` : 'Thanks for your feedback!';
document.querySelector('#thanks-message').textContent = REPLIES[type] || 'Your message was sent to the Complex Math team.';

if (topic) {
	const link = document.querySelector('#back-to-topic');
	link.href = topic.page;
	link.textContent = `Back to ${topic.name}`;
	link.hidden = false;
}
