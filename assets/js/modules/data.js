// Loads the math content from data/formulas.json and offers helpers to look things up.

import { DATA_URL } from './config.js';

let request = null;

// Ids end up in URLs, element ids and file names, so they are limited to these characters.
const VALID_ID = /^[a-z0-9-]+$/;
const FORMULA_TEXT_FIELDS = ['name', 'formula', 'summary', 'whenToUse', 'watchOut', 'example'];

const isText = (value) => typeof value === 'string' && value.trim() !== '';

function isUsableStep(step) {
	return step && isText(step.title) && isText(step.text) && Array.isArray(step.work);
}

function isUsableFormula(formula) {
	return formula && VALID_ID.test(formula.id) &&
		FORMULA_TEXT_FIELDS.every((field) => isText(formula[field])) &&
		Array.isArray(formula.steps) && formula.steps.length > 0 && formula.steps.every(isUsableStep);
}

// Drops any topic or formula the pages can't display (a typo in the JSON, a missing field)
// and says which one in the console, instead of letting one bad entry break a whole page.
function cleanTopics(topics) {
	return topics
		.filter((topic) => {
			const ok = topic && VALID_ID.test(topic.id) && isText(topic.name) && isText(topic.page) && Array.isArray(topic.formulas);
			if (!ok) console.warn(`${DATA_URL}: skipped a topic that is missing its id, name, page or formulas.`, topic);
			return ok;
		})
		.map((topic) => ({
			...topic,
			formulas: topic.formulas.filter((formula) => {
				const ok = isUsableFormula(formula);
				if (!ok) console.warn(`${DATA_URL}: skipped formula "${formula?.id}" in ${topic.id} (bad id, missing text, or no usable steps).`);
				return ok;
			})
		}));
}

// Fetch the JSON once and reuse the same promise on later calls.
export function getTopics() {
	if (!request) {
		request = fetch(DATA_URL)
			.then((response) => {
				if (!response.ok) throw new Error(`Could not load ${DATA_URL} (status ${response.status})`);
				return response.json();
			})
			.then((data) => {
				if (!Array.isArray(data?.topics)) throw new Error(`${DATA_URL} has no "topics" list.`);
				return cleanTopics(data.topics);
			})
			.catch((error) => {
				request = null; // allow a retry on the next call
				throw error;
			});
	}
	return request;
}

export async function getTopic(topicId) {
	const topics = await getTopics();
	return topics.find((topic) => topic.id === topicId);
}

// Step pictures follow a naming pattern: images/steps/<formula-id>-<step number>.svg
export const stepImage = (formulaId, stepNumber) => `images/steps/${formulaId}-${stepNumber}.svg`;
