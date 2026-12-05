import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';

function createService() {
  const usersService = {
    findByEmailOrUsername: vi.fn().mockResolvedValue(null),
    findForAuth: vi.fn(),
    create: vi.fn(async (input: Record<string, unknown>) => ({
      id: 'user-1',
      ...input,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    })),
    toPublicUser: vi.fn((user: Record<string, unknown>) => ({
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      createdAt: '2026-01-01T00:00:00.000Z',
    })),
  };
  const jwt = { sign: vi.fn(() => 'signed-token') };
  const service = new AuthService(usersService as never, jwt as never);
  return { service, usersService, jwt };
}

describe('AuthService', () => {
  it('registers a user with a hashed password', async () => {
    const { service, usersService } = createService();

    const result = await service.register({
      email: 'Ada@Example.com',
      username: 'ada',
      displayName: 'Ada Lovelace',
      password: 'password123',
    });

    expect(result.token).toBe('signed-token');
    expect(result.user.username).toBe('ada');

    const saved = usersService.create.mock.calls[0][0] as {
      email: string;
      passwordHash: string;
    };
    expect(saved.email).toBe('ada@example.com');
    expect(saved.passwordHash).not.toBe('password123');
    expect(await bcrypt.compare('password123', saved.passwordHash)).toBe(true);
  });

  it('rejects a duplicate email or username', async () => {
    const { service, usersService } = createService();
    usersService.findByEmailOrUsername.mockResolvedValue({
      email: 'ada@example.com',
      username: 'ada',
    });

    await expect(
      service.register({ email: 'ada@example.com', username: 'ada2', password: 'password123' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('logs in with a valid password', async () => {
    const { service, usersService } = createService();
    usersService.findForAuth.mockResolvedValue({
      id: 'user-1',
      email: 'ada@example.com',
      username: 'ada',
      displayName: 'Ada Lovelace',
      passwordHash: await bcrypt.hash('password123', 10),
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    const result = await service.login({ identifier: 'ada', password: 'password123' });
    expect(result.token).toBe('signed-token');
    expect(result.user.displayName).toBe('Ada Lovelace');
  });

  it('rejects an invalid password', async () => {
    const { service, usersService } = createService();
    usersService.findForAuth.mockResolvedValue({
      id: 'user-1',
      username: 'ada',
      passwordHash: await bcrypt.hash('password123', 10),
    });

    await expect(
      service.login({ identifier: 'ada', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
