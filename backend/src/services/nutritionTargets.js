// Finds calorie and protein targets in a prompt, such as "under 500 calories" or
// "40g of protein", so a recipe can be checked against them before it is saved.

const AT_MOST = 'under|below|less than|fewer than|no more than|at most|up to|max(?:imum)?(?: of)?';
// Not the "min" in "ready in 20 min".
const AT_LEAST = 'over|above|more than|at least|(?<!\\d\\s*)min(?:imum)?(?: of)?';

const UNITS = {
    // "a 2000 calorie diet" or "2000 calories a day" isn't a target for one meal.
    calories: '(?:kcal|cal(?:orie)?s?)\\b(?!\\s*(?:diet|a day|per day|/\\s*day|daily))',
    protein: '(?:g|gms?|grams?)\\s*(?:of\\s+)?protein\\b'
};

function findTarget(text, unit) {
    const match = text.match(new RegExp(`(?:\\b(${AT_MOST})\\s+|\\b(${AT_LEAST})\\s+)?\\b(\\d+)\\s*-?\\s*${unit}`));
    if (!match) return null;
    return { amount: Number(match[3]), rule: match[1] ? 'at most' : match[2] ? 'at least' : 'about' };
}

function parseTargets(prompt) {
    const text = prompt.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, '$1'); // 1,200 -> 1200
    return {
        calories: findTarget(text, UNITS.calories),
        protein: findTarget(text, UNITS.protein),
        highProtein: /high[\s-]protein/.test(text)
    };
}

// Extra instructions for the AI.
function describeTargets({ calories, protein, highProtein }) {
    const rules = [];
    if (calories) rules.push(`have ${calories.rule} ${calories.amount} calories`);
    if (protein) rules.push(`have ${protein.rule} ${protein.amount}g of protein`);
    if (highProtein && !protein) rules.push('be HIGH PROTEIN (35g+ protein)');
    return rules.map(rule => `\n\nIMPORTANT: This recipe MUST ${rule}.`).join('');
}

function isMet({ amount, rule }, actual, { moreIsFine = false } = {}) {
    if (rule === 'at most') return actual <= amount;
    if (rule === 'at least') return actual >= amount;
    // "about": within 15%
    return actual >= amount * 0.85 && (moreIsFine || actual <= amount * 1.15);
}

// Says which target a recipe misses, or returns null if it meets them all.
function findMissedTarget(nutrition, { calories, protein }) {
    if (calories && !isMet(calories, nutrition.calories)) {
        return `${calories.rule} ${calories.amount} calories`;
    }
    if (protein && !isMet(protein, parseFloat(nutrition.protein), { moreIsFine: true })) {
        return `${protein.rule} ${protein.amount}g of protein`;
    }
    return null;
}

module.exports = { parseTargets, describeTargets, findMissedTarget };
