// Settings shared by every page. Change values here instead of hunting through the code.

// Web3Forms access key. Get one free at https://web3forms.com by entering the site's
// email address (complex_math_feedback@proton.me); the key is emailed to that inbox.
// Access keys are designed to be public, so it is safe to keep this in front-end code.
export const WEB3FORMS_ACCESS_KEY = 'f5e25b05-02ce-4478-9752-2848b296e093';
export const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

// Where the math content lives (topics, formulas and their steps).
export const DATA_URL = 'data/formulas.json';

// The localStorage key that holds every saved note.
export const NOTES_KEY = 'complexMath.notes';

// The sessionStorage key the feedback form uses to hand the sender's first name to thanks.html.
export const THANKS_NAME_KEY = 'complexMath.thanksName';

// The site's topics, in menu order. Each id matches a topic in data/formulas.json and its page.
// The notes filters, the feedback form's topic list, and the thanks page all read this list.
export const TOPICS = [
	{ id: 'algebra', name: 'Algebra', page: 'algebra.html' },
	{ id: 'geometry', name: 'Geometry', page: 'geometry.html' },
	{ id: 'calculus', name: 'Calculus', page: 'calculus.html' }
];

export const findTopic = (id) => TOPICS.find((topic) => topic.id === id);
