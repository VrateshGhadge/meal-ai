const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTargets, findMissedTarget } = require('../src/services/nutritionTargets');

const text = (target) => target && `${target.rule} ${target.amount}`;

test('finds calorie targets', () => {
    const cases = {
        'under 500 calories': 'at most 500',
        'no more than 600 cal': 'at most 600',
        'at least 800 kcal': 'at least 800',
        'a 500-calorie lunch': 'about 500',
        '1,200 calories': 'about 1200',
        'ready in 20 min 500 calories': 'about 500',
        'I follow a 2000 calorie diet': null,
        '2000 calories a day': null,
        '200g chicken and 2 eggs': null
    };
    for (const [prompt, expected] of Object.entries(cases)) {
        assert.equal(text(parseTargets(prompt).calories), expected, prompt);
    }
});

test('finds protein targets', () => {
    const cases = {
        '40g protein': 'about 40',
        '40g of protein': 'about 40',
        'at least 40 grams of protein': 'at least 40',
        'under 20g protein': 'at most 20',
        'high protein': null
    };
    for (const [prompt, expected] of Object.entries(cases)) {
        assert.equal(text(parseTargets(prompt).protein), expected, prompt);
    }
});

test('checks a recipe against its targets', () => {
    const missed = (prompt, calories, protein) =>
        findMissedTarget({ calories, protein: `${protein}g` }, parseTargets(prompt));

    assert.equal(missed('under 500 calories', 500, 10), null);
    assert.equal(missed('under 500 calories', 501, 10), 'at most 500 calories');
    assert.equal(missed('500 calories', 570, 10), null);
    assert.equal(missed('500 calories', 600, 10), 'about 500 calories');
    assert.equal(missed('40g protein', 500, 80), null, 'more protein is fine');
    assert.equal(missed('40g protein', 500, 30), 'about 40g of protein');
});
