const test = require('node:test');
const assert = require('node:assert/strict');

const servicePath = require.resolve('../src/services/recipeImageService');
console.warn = () => {};

function loadService(accessKey) {
    delete process.env.UNSPLASH_ACCESS_KEY;
    if (accessKey) process.env.UNSPLASH_ACCESS_KEY = accessKey;
    delete require.cache[servicePath];
    return require(servicePath);
}

const recipe = { title: 'Lemon Garlic Roasted Chicken', ingredients: ['1 tsp lemon juice'], mealType: 'dinner' };
const photo = (id, extra) => ({
    id, alt_description: 'roasted chicken', urls: { regular: `https://images.unsplash.com/photo-${id}?w=1080` }, ...extra
});

test('backup photos follow the title', () => {
    const { stockImageFallback } = loadService();
    const same = (a, b) => assert.equal(stockImageFallback(a, 'dinner'), stockImageFallback(b, 'dinner'), a);

    same('Quinoa Salad with Toasted Almonds', 'Salad');
    same('Bacon-Wrapped Steak', 'Steak');
    same('Chicken Caesar Salad', 'Salad');
    assert.notEqual(stockImageFallback('French Toast', 'breakfast'), stockImageFallback('Avocado Toast', 'breakfast'));
    assert.notEqual(stockImageFallback('Roast Chicken', 'dinner'), stockImageFallback('Orange Juice', 'dinner'));
});

test('lemon juice in the ingredients does not lead to a drink photo', async () => {
    const { resolveRecipeImage, stockImageFallback } = loadService();
    global.fetch = async () => new Response('{}', { status: 403 }); // search is blocked

    assert.equal(await resolveRecipeImage(recipe), stockImageFallback(recipe.title, 'dinner'));
});

test('skips paid photos', async () => {
    const { resolveRecipeImage } = loadService();
    global.fetch = async () => Response.json({ results: [photo('paid', { premium: true }), photo('free')] });

    assert.match(await resolveRecipeImage(recipe), /photo-free/);
});

test('uses the official API when there is a key', async () => {
    const { resolveRecipeImage } = loadService('my-key');
    const requests = [];
    global.fetch = async (url, { headers }) => {
        requests.push({ host: new URL(url).host, key: headers.Authorization });
        return Response.json({ results: [photo('free')] });
    };

    await resolveRecipeImage(recipe);
    assert.deepEqual(requests[0], { host: 'api.unsplash.com', key: 'Client-ID my-key' });
});
