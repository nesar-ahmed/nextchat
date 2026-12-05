import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

describe('NextChat API (e2e)', () => {
  let app: INestApplication;
  let aliceToken = '';
  let bobToken = '';
  let aliceId = '';
  let bobId = '';
  let carolToken = '';
  let directConversationId = '';

  beforeAll(async () => {
    process.env.DATABASE_PATH = ':memory:';
    process.env.JWT_SECRET = 'e2e-test-secret';

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/app.setup');

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('protects chat routes by default', async () => {
    await request(app.getHttpServer()).get('/api/chat/messages').expect(401);
  });

  it('registers users', async () => {
    const alice = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'alice@example.com',
        username: 'alice',
        displayName: 'Alice Doe',
        password: 'password123',
      })
      .expect(201);

    aliceToken = alice.body.token as string;
    aliceId = alice.body.user.id as string;
    expect(aliceToken).toBeTruthy();

    const bob = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'bob@example.com',
        username: 'bob',
        password: 'password123',
      })
      .expect(201);

    bobToken = bob.body.token as string;
    bobId = bob.body.user.id as string;
    expect(bob.body.user.displayName).toBe('bob');
  });

  it('rejects duplicate registration', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'alice@example.com', username: 'alice2', password: 'password123' })
      .expect(409);
  });

  it('logs in and returns the current user', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ identifier: 'alice@example.com', password: 'password123' })
      .expect(200);

    aliceToken = login.body.token as string;

    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(me.body.username).toBe('alice');
  });

  it('returns and updates the authenticated user profile', async () => {
    const profile = await request(app.getHttpServer())
      .get('/api/users/me')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(profile.body.username).toBe('alice');

    const updated = await request(app.getHttpServer())
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        displayName: 'Alice Doe',
        bio: 'Testing the profile endpoint.',
        location: 'Wonderland',
      })
      .expect(200);

    expect(updated.body.displayName).toBe('Alice Doe');
    expect(updated.body.bio).toBe('Testing the profile endpoint.');
    expect(updated.body.location).toBe('Wonderland');
    expect(updated.body.avatar).toBe('default.svg');

    const publicProfile = await request(app.getHttpServer())
      .get(`/api/users/${aliceId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(publicProfile.body.username).toBe('alice');
  });

  it('validates profile update input', async () => {
    await request(app.getHttpServer())
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ displayName: '' })
      .expect(400);
  });

  it('searches users for direct conversations', async () => {
    const results = await request(app.getHttpServer())
      .get('/api/users/search?query=bob')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(results.body.some((user: { username: string }) => user.username === 'bob')).toBe(true);
    expect(results.body.every((user: { id: string }) => user.id !== aliceId)).toBe(true);
  });

  it('creates direct conversations and exchanges messages', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/chat/conversations/direct')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ userId: bobId })
      .expect(201);

    directConversationId = created.body.id as string;
    expect(created.body.type).toBe('direct');
    expect(created.body.participant.username).toBe('bob');

    const reused = await request(app.getHttpServer())
      .post('/api/chat/conversations/direct')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ userId: bobId })
      .expect(201);

    expect(reused.body.id).toBe(directConversationId);

    const conversations = await request(app.getHttpServer())
      .get('/api/chat/conversations')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(conversations.body.some((item: { type: string }) => item.type === 'global')).toBe(true);
    expect(
      conversations.body.some((item: { id: string }) => item.id === directConversationId),
    ).toBe(true);

    const sent = await request(app.getHttpServer())
      .post(`/api/chat/conversations/${directConversationId}/messages`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ content: 'Hi Bob!' })
      .expect(201);

    expect(sent.body.conversationId).toBe(directConversationId);
    expect(sent.body.sender.username).toBe('alice');

    const bobConversations = await request(app.getHttpServer())
      .get('/api/chat/conversations')
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(200);

    const bobSummary = bobConversations.body.find(
      (item: { id: string }) => item.id === directConversationId,
    );
    expect(bobSummary.unreadCount).toBe(1);
    expect(bobSummary.lastMessage.content).toBe('Hi Bob!');

    const history = await request(app.getHttpServer())
      .get(`/api/chat/conversations/${directConversationId}/messages`)
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(200);

    expect(history.body).toHaveLength(1);
    expect(history.body[0].content).toBe('Hi Bob!');

    await request(app.getHttpServer())
      .post(`/api/chat/conversations/${directConversationId}/read`)
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(204);

    const afterRead = await request(app.getHttpServer())
      .get('/api/chat/conversations')
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(200);

    const readSummary = afterRead.body.find(
      (item: { id: string }) => item.id === directConversationId,
    );
    expect(readSummary.unreadCount).toBe(0);
  });

  it('prevents users from reading conversations they do not belong to', async () => {
    const carol = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'carol@example.com',
        username: 'carol',
        password: 'password123',
      })
      .expect(201);

    carolToken = carol.body.token as string;

    await request(app.getHttpServer())
      .get(`/api/chat/conversations/${directConversationId}/messages`)
      .set('Authorization', `Bearer ${carolToken}`)
      .expect(404);
  });

  it('rejects invalid direct conversation requests', async () => {
    await request(app.getHttpServer())
      .post('/api/chat/conversations/direct')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ userId: aliceId })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/chat/conversations/direct')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ userId: 'not-a-user-id' })
      .expect(400);
  });

  it('filters conversations and paginates messages', async () => {
    const filtered = await request(app.getHttpServer())
      .get('/api/chat/conversations?query=bob')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(filtered.body).toHaveLength(1);
    expect(filtered.body[0].id).toBe(directConversationId);

    const before = await request(app.getHttpServer())
      .get(
        `/api/chat/conversations/${directConversationId}/messages?before=1970-01-01T00:00:00.000Z`,
      )
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(before.body).toEqual([]);

    await request(app.getHttpServer())
      .get(`/api/chat/conversations/${directConversationId}/messages?before=not-a-date`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(400);
  });

  it('rejects messages and read requests from non-participants', async () => {
    await request(app.getHttpServer())
      .post(`/api/chat/conversations/${directConversationId}/messages`)
      .set('Authorization', `Bearer ${carolToken}`)
      .send({ content: 'I should not be here' })
      .expect(404);

    await request(app.getHttpServer())
      .post(`/api/chat/conversations/${directConversationId}/read`)
      .set('Authorization', `Bearer ${carolToken}`)
      .expect(404);
  });

  it('validates direct conversation messages', async () => {
    await request(app.getHttpServer())
      .post(`/api/chat/conversations/${directConversationId}/messages`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ content: '   ' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/chat/conversations/${directConversationId}/messages`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ content: 'x'.repeat(2001) })
      .expect(400);
  });

  it('starts with an empty chat and sends a persisted message', async () => {
    const empty = await request(app.getHttpServer())
      .get('/api/chat/messages')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(200);

    expect(empty.body).toEqual([]);

    const sent = await request(app.getHttpServer())
      .post('/api/chat/messages')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ content: 'Hello from Alice 👋' })
      .expect(201);

    expect(sent.body.content).toBe('Hello from Alice 👋');
    expect(sent.body.sender.id).toBe(aliceId);

    const history = await request(app.getHttpServer())
      .get('/api/chat/messages?limit=20')
      .set('Authorization', `Bearer ${bobToken}`)
      .expect(200);

    expect(history.body).toHaveLength(1);
    expect(history.body[0].sender.username).toBe('alice');
  });

  it('validates message input', async () => {
    await request(app.getHttpServer())
      .post('/api/chat/messages')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ content: '   ' })
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/chat/messages?limit=500')
      .set('Authorization', `Bearer ${aliceToken}`)
      .expect(400);
  });
});
