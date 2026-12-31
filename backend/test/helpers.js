// Runs the real API against a throwaway in-memory database, with fake replies
// from the AI and photo services. The .env file is never loaded.
const { once } = require('node:events');
const { MongoMemoryServer } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'only-for-tests-only-for-tests-only';
process.env.OPENROUTER_API_KEY = 'test-key';
for (const name of ['MONGO_URL', 'OPENROUTER_MODEL', 'IMAGE_MODEL', 'GEMINI_API_KEY', 'UNSPLASH_ACCESS_KEY']) {
    delete process.env[name];
}

// Request logs and expected warnings would bury the test results.
console.log = console.warn = console.error = () => {};

const recipeReply = {
    title: 'Lemon Garlic Chicken Rice',
    ingredients: ['200g chicken', '1 cup rice', '1 tsp lemon juice'],
    steps: ['Cook the rice until soft', 'Fry the chicken until done'],
    mealType: 'Dinner',
    nutrition: { calories: 520, protein: '32.5g', carbs: 48, fat: '14 g' }
};
const aiSays = (recipe) => Response.json({ choices: [{ message: { content: JSON.stringify(recipe) } }] });

// Tests replace ai.reply to change what the models answer. It gets the prompt and
// the number of this attempt; ai.calls counts the requests.
const ai = { calls: 0, reply: () => aiSays(recipeReply) };

const realFetch = global.fetch;
global.fetch = async (url, options) => {
    const { hostname } = new URL(url);
    if (hostname === '127.0.0.1') return realFetch(url, options);
    if (hostname === 'unsplash.com') return Response.json({ results: [] });
    if (hostname === 'openrouter.ai') {
        ai.calls++;
        return ai.reply(JSON.parse(options.body).messages.at(-1).content, ai.calls);
    }
    throw new Error(`Unexpected request to ${hostname}`);
};

async function startApi() {
    const mongo = await MongoMemoryServer.create();
    const app = require('../src/app');
    await mongoose.connect(mongo.getUri('test'));
    await Promise.all(Object.values(mongoose.models).map(model => model.init())); // wait for the indexes

    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const call = async (method, path, { token, body, headers } = {}) => {
        const response = await realFetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...(token && { Authorization: `Bearer ${token}` }),
                ...headers
            },
            body: typeof body === 'string' ? body : JSON.stringify(body)
        });
        return { status: response.status, ...await response.json() };
    };

    const signUp = async (username) => {
        const { data } = await call('POST', '/auth/signup', {
            body: { username, email: `${username}@example.com`, password: 'secret123' }
        });
        return { token: data.token, id: data.user._id };
    };

    const stop = async () => {
        server.close();
        server.closeAllConnections();
        await mongoose.disconnect();
        await mongo.stop();
    };

    return { call, signUp, stop };
}

module.exports = { startApi, ai, aiSays, recipeReply };
