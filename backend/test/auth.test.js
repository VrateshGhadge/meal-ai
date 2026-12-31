const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { startApi } = require('./helpers');

let api;
before(async () => {
    api = await startApi();
    await api.signUp('alice');
    await api.signUp('bobby');
});
after(() => api.stop());

const signIn = (email, password) => api.call('POST', '/auth/signin', { body: { email, password } });

test('signs in with a 7-day session and never returns the password', async () => {
    const result = await signIn('alice@example.com', 'secret123');
    const { iat, exp } = jwt.decode(result.data.token);

    assert.equal(result.status, 200);
    assert.equal(exp - iat, 7 * 24 * 60 * 60);
    assert.equal(result.data.user.password, undefined);
});

test('explains what is wrong with a sign-up', async () => {
    const signUp = (body) => api.call('POST', '/auth/signup', { body });
    const valid = { username: 'carol', email: 'carol@example.com', password: 'secret123' };

    const cases = [
        [{ ...valid, password: '123' }, 400, 'Password must be at least 6 characters'],
        [{ ...valid, email: 'nope' }, 400, 'Invalid email'],
        [{}, 400, 'Username is required'],
        [{ ...valid, email: 'ALICE@example.com' }, 409, 'User already exists'],
        [{ ...valid, username: 'alice' }, 409, 'Username already taken']
    ];
    for (const [body, status, message] of cases) {
        assert.deepEqual(await signUp(body), { status, success: false, message });
    }
});

test('rejects broken JSON and missing or fake tokens', async () => {
    assert.equal((await api.call('POST', '/auth/signin', { body: '{oops' })).status, 400);
    assert.equal((await api.call('GET', '/recipes')).status, 401);
    assert.equal((await api.call('GET', '/recipes', { token: 'fake' })).status, 401);
});

test('limits password guesses per account', async () => {
    const guesses = await Promise.all(Array.from({ length: 15 }, () => signIn('alice@example.com', 'wrong')));

    assert.equal(guesses.filter(guess => guess.status === 401).length, 10);
    assert.equal((await signIn('ALICE@example.com', 'secret123')).status, 429);
    assert.equal((await signIn('bobby@example.com', 'secret123')).status, 200, 'other accounts still work');
});

test('limits sign-ups per visitor', async () => {
    const attempt = (ip) => api.call('POST', '/auth/signup', { body: {}, headers: { 'cf-connecting-ip': ip } });
    for (let i = 0; i < 20; i++) assert.equal((await attempt('1.1.1.1')).status, 400);

    assert.equal((await attempt('1.1.1.1')).status, 429);
    assert.equal((await attempt('2.2.2.2')).status, 400, 'other visitors can still sign up');
});
