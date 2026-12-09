const assert = require('node:assert/strict');
const { test } = require('node:test');
const jwt = require('jsonwebtoken');
const { createApp } = require('../app');
const { createAuthMiddleware } = require('../lib/auth');

process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-characters';

const publicUser = {
  id: 'session-user',
  name: 'Test User',
  email: 'test@example.com',
  role: 'NORMAL',
  active: true,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

async function createHarness(overrides = {}) {
  const events = [];
  const actor = overrides.actor || publicUser;
  const user = {
    findUnique: async ({ where }) => {
      events.push(`user.findUnique:${where.id || where.email}`);
      if (where.id === actor.id) return actor;
      return null;
    },
    findMany: async () => {
      events.push('users.findMany');
      return [];
    },
    create: async ({ data, select }) => {
      const created = {
        id: 'created-user',
        ...data,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      };
      return select
        ? Object.fromEntries(Object.keys(select).map((key) => [key, created[key]]))
        : created;
    },
    update: async ({ where, data, select }) => {
      const updated = { id: where.id, ...data, createdAt: publicUser.createdAt };
      return select
        ? Object.fromEntries(Object.keys(select).map((key) => [key, updated[key]]))
        : updated;
    },
    ...overrides.user,
  };
  const book = {
    findMany: async () => [],
    findUnique: async () => null,
    update: async ({ where, data }) => ({ id: where.id, ...data }),
    updateMany: async () => ({ count: 1 }),
    count: async () => 0,
    ...overrides.book,
  };
  const loan = {
    findMany: async () => [],
    findUnique: async () => null,
    findFirst: async () => null,
    create: async ({ data }) => ({ id: 'loan-1', ...data }),
    update: async ({ where, data }) => ({ id: where.id, ...data }),
    updateMany: async () => ({ count: 1 }),
    count: async () => 0,
    ...overrides.loan,
  };
  const prisma = {
    user,
    book,
    loan,
    $transaction: async (callback) => callback(prisma),
    $queryRaw: async (strings) => {
      events.push(`lock:${strings.join('?')}`);
      return [];
    },
    $executeRaw: async (strings) => {
      events.push(`execute:${strings.join('?')}`);
      return 1;
    },
    ...overrides.prisma,
  };
  const app = createApp(prisma);
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const tokenFor = (subject = actor.id, role = actor.role) =>
    jwt.sign({ sub: subject, role }, process.env.JWT_SECRET);

  return {
    events,
    prisma,
    tokenFor,
    close: () => new Promise((resolve) => server.close(resolve)),
    request: (path, options = {}) => {
      const headers = new Headers(options.headers);
      if (options.token) headers.set('Authorization', `Bearer ${options.token}`);
      if (options.body !== undefined) headers.set('Content-Type', 'application/json');
      return fetch(`${baseUrl}${path}`, {
        ...options,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
    },
  };
}

test('database failures in authentication are forwarded as server errors', async () => {
  const databaseError = new Error('database unavailable');
  const middleware = createAuthMiddleware({
    user: { findUnique: async () => { throw databaseError; } },
  }).authenticate;
  let forwardedError;

  await middleware(
    { headers: { authorization: `Bearer ${jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET)}` } },
    {},
    (error) => { forwardedError = error; }
  );

  assert.equal(forwardedError, databaseError);
});

test('JWT secrets shorter than 32 characters are rejected', () => {
  const { getJwtSecret } = require('../lib/auth');
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'too-short';

  assert.throws(() => getJwtSecret(), /pelo menos 32 caracteres/);
  process.env.JWT_SECRET = originalSecret;
});

test('invalid bearer tokens are rejected as unauthorized', async (t) => {
  const harness = await createHarness();
  t.after(harness.close);

  const response = await harness.request('/api/auth/me', { token: 'not-a-valid-token' });
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.match(body.message, /Token inválido/);
});

test('registration always creates a normal user and never returns the password hash', async (t) => {
  const harness = await createHarness({
    user: {
      findUnique: async () => null,
    },
  });
  t.after(harness.close);

  const response = await harness.request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'New User',
      email: 'new@example.com',
      password: 'strong-enough-password',
      role: 'SUPER_ADMIN',
      active: false,
    },
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.user.role, 'NORMAL');
  assert.equal(body.user.active, true);
  assert.equal(Object.hasOwn(body.user, 'passwordHash'), false);
  assert.equal(jwt.verify(body.token, process.env.JWT_SECRET).role, 'NORMAL');
});

test('registration rejects passwords shorter than twelve characters', async (t) => {
  const harness = await createHarness();
  t.after(harness.close);

  const response = await harness.request('/api/auth/register', {
    method: 'POST',
    body: { name: 'New User', email: 'new@example.com', password: 'short-pass' },
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /12 caracteres/);
});

test('login limits repeated requests from the same client', async (t) => {
  const harness = await createHarness();
  t.after(harness.close);

  let finalResponse;
  for (let attempt = 0; attempt < 11; attempt += 1) {
    finalResponse = await harness.request('/api/auth/login', {
      method: 'POST',
      body: { email: 'unknown@example.com', password: 'invalid-password' },
    });
  }

  assert.equal(finalResponse.status, 429);
  const body = await finalResponse.json();
  assert.match(body.message, /Muitas tentativas/);
});

test('ordinary users cannot access the user administration endpoint', async (t) => {
  const harness = await createHarness();
  t.after(harness.close);

  const response = await harness.request('/api/users', { token: harness.tokenFor() });

  assert.equal(response.status, 403);
  assert.equal(harness.events.some((event) => event === 'users.findMany'), false);
});

test('book updates lock the book before calculating available copies', async (t) => {
  const bookRecord = {
    id: 'book-1',
    active: true,
    totalQuantity: 3,
    availableQuantity: 2,
  };
  const harness = await createHarness({
    actor: { ...publicUser, role: 'ADMIN' },
    book: {
      findUnique: async () => {
        harness.events.push('book.findUnique');
        return bookRecord;
      },
      update: async ({ where, data }) => ({ ...bookRecord, id: where.id, ...data }),
    },
    loan: {
      count: async () => {
        harness.events.push('loan.count');
        return 1;
      },
    },
  });
  t.after(harness.close);

  const response = await harness.request('/api/books/book-1', {
    method: 'PATCH',
    token: harness.tokenFor(),
    body: { totalQuantity: 4 },
  });

  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.book.availableQuantity, 3);
  assert.ok(harness.events.indexOf('lock:SELECT id FROM "Book" WHERE id = ? FOR UPDATE') < harness.events.indexOf('book.findUnique'));
  assert.ok(harness.events.indexOf('book.findUnique') < harness.events.indexOf('loan.count'));
});

test('user deactivation locks the user before checking outstanding loans', async (t) => {
  const targetUser = { ...publicUser, id: 'target-user', active: true };
  const harness = await createHarness({
    actor: { ...publicUser, role: 'SUPER_ADMIN' },
    user: {
      findUnique: async ({ where }) => {
        harness.events.push(`user.findUnique:${where.id}`);
        if (where.id === 'session-user') return { ...publicUser, role: 'SUPER_ADMIN' };
        return where.id === targetUser.id ? targetUser : publicUser;
      },
      update: async ({ where, data, select }) => {
        const updated = { ...targetUser, ...data, id: where.id };
        return Object.fromEntries(Object.keys(select).map((key) => [key, updated[key]]));
      },
    },
    loan: {
      count: async () => {
        harness.events.push('loan.count');
        return 0;
      },
    },
  });
  t.after(harness.close);

  const response = await harness.request('/api/users/target-user', {
    method: 'DELETE',
    token: harness.tokenFor(),
  });

  assert.equal(response.status, 200);
  assert.ok(harness.events.indexOf('lock:SELECT id FROM "User" WHERE id = ? FOR UPDATE') < harness.events.indexOf('user.findUnique:target-user'));
  assert.ok(harness.events.indexOf('user.findUnique:target-user') < harness.events.indexOf('loan.count'));
});

test('a concurrent duplicate return does not put the same copy back twice', async (t) => {
  const harness = await createHarness({
    actor: { ...publicUser, role: 'ADMIN' },
    loan: {
      findUnique: async () => ({
        id: 'loan-1',
        bookId: 'book-1',
        userId: 'user-1',
        status: 'ACTIVE',
      }),
      updateMany: async () => ({ count: 0 }),
    },
  });
  t.after(harness.close);

  const response = await harness.request('/api/loans/loan-1/return', {
    method: 'PATCH',
    token: harness.tokenFor(),
  });

  assert.equal(response.status, 409);
  assert.equal(harness.events.some((event) => event.startsWith('execute:')), false);
});

test('only an administrator can register a return and restock the book', async (t) => {
  const harness = await createHarness({
    actor: { ...publicUser, role: 'ADMIN' },
    loan: {
      findUnique: async () => ({
        id: 'loan-1',
        bookId: 'book-1',
        userId: 'user-1',
        status: 'ACTIVE',
      }),
      updateMany: async () => ({ count: 1 }),
    },
  });
  t.after(harness.close);

  const response = await harness.request('/api/loans/loan-1/return', {
    method: 'PATCH',
    token: harness.tokenFor(),
  });

  assert.equal(response.status, 200);
  assert.equal(harness.events.filter((event) => event.startsWith('execute:')).length, 1);
});
