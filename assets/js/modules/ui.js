// Small display helpers shared by several pages.

// Escape text before putting it inside an HTML string, so typed-in notes can't inject markup.
export function escapeHtml(text) {
	return String(text)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

export function showLoading(container, message = 'Loading…') {
	container.innerHTML = `
		<div class="loader" role="status">
			<span class="spinner" aria-hidden="true"></span>
			<span>${escapeHtml(message)}</span>
		</div>`;
}

export function showError(container, message) {
	container.innerHTML = `
		<div class="message error" role="alert">
			<p><strong>Something went wrong.</strong> ${escapeHtml(message)}</p>
		</div>`;
}

// Adds "is-visible" to each element as it scrolls into view, which starts its CSS animation.
export function revealOnScroll(elements) {
	document.documentElement.classList.add('js-reveal');

	if (!('IntersectionObserver' in window)) {
		elements.forEach((el) => el.classList.add('is-visible'));
		return;
	}

	const observer = new IntersectionObserver((entries) => {
		for (const entry of entries) {
			if (entry.isIntersecting) {
				entry.target.classList.add('is-visible');
				observer.unobserve(entry.target);
			}
		}
	}, { threshold: 0.1 });

	elements.forEach((el, i) => {
		el.style.setProperty('--delay', `${(i % 3) * 120}ms`);
		observer.observe(el);
	});
}

// Two-step delete without confirm() (which is easy to dismiss by accident): the first press
// "arms" the button and changes its label, and a second press confirms. The button disarms
// itself after a few seconds or when focus leaves it, so a stray click later can't delete.
// announce(text) is optional and tells screen-reader users what changed.
// Returns true when this press is the confirming one.
export function confirmPress(button, { prompt = 'Click again to delete', timeout = 4000, announce } = {}) {
	if (button.dataset.armed) return true;

	const label = button.textContent;
	let timer = 0;
	const disarm = () => {
		clearTimeout(timer);
		button.removeEventListener('blur', disarm);
		if (!button.isConnected || !button.dataset.armed) return;
		delete button.dataset.armed;
		button.textContent = label;
		button.classList.remove('danger');
	};

	button.dataset.armed = 'true';
	button.textContent = prompt;
	button.classList.add('danger');
	timer = setTimeout(disarm, timeout);
	button.addEventListener('blur', disarm);
	if (announce) announce(`${prompt}.`);
	return false;
}

// Plays the "is-removing" animation on an element, then calls done(). If the animation never
// finishes (animations turned off by an extension or user style sheet, element hidden),
// done() still runs after `fallback` milliseconds, so a delete can never get stuck.
export function removeWithAnimation(element, done, { fallback = 600 } = {}) {
	let finished = false;
	const finish = () => {
		if (finished) return;
		finished = true;
		clearTimeout(timer);
		element.removeEventListener('animationend', onEnd);
		done();
	};
	// Ignore animations of elements inside this one; only its own animation counts.
	const onEnd = (event) => { if (event.target === element) finish(); };
	const timer = setTimeout(finish, fallback);
	element.addEventListener('animationend', onEnd);
	element.classList.add('is-removing');
}

// Formats an ISO date such as "2026-10-22T18:00:00Z" as "Oct 22, 2026".
export function formatDate(iso) {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return 'on an unknown date';
	return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
