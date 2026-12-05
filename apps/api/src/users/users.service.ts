import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { User as PublicUser } from '@nextchat/shared';
import { Repository } from 'typeorm';
import { DEFAULT_AVATAR } from './constants/avatar.constant';
import type { UpdateProfileDto } from './dto/update-profile.dto';
import { User } from './entities/user.entity';
import type { CreateUserInput } from './interfaces/create-user.interface';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async findById(id: string): Promise<User> {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  /** Includes the password hash, which is excluded from normal selects. */
  findForAuth(identifier: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('LOWER(user.email) = LOWER(:identifier)', { identifier })
      .orWhere('LOWER(user.username) = LOWER(:identifier)', { identifier })
      .getOne();
  }

  findByEmailOrUsername(email: string, username: string): Promise<User | null> {
    return this.users.findOne({ where: [{ email }, { username }] });
  }

  async search(query: string | undefined, excludeId: string, limit = 20): Promise<User[]> {
    const builder = this.users
      .createQueryBuilder('user')
      .where('user.id != :excludeId', { excludeId })
      .orderBy('LOWER(user.displayName)', 'ASC')
      .addOrderBy('LOWER(user.username)', 'ASC')
      .take(limit);

    const trimmed = query?.trim();
    if (trimmed) {
      builder.andWhere(
        '(LOWER(user.displayName) LIKE :query OR LOWER(user.username) LIKE :query)',
        { query: `%${trimmed.toLowerCase()}%` },
      );
    }

    return builder.getMany();
  }

  create(input: CreateUserInput): Promise<User> {
    return this.users.save(this.users.create({ avatar: DEFAULT_AVATAR, ...input }));
  }

  async updateProfile(id: string, input: UpdateProfileDto): Promise<User> {
    const user = await this.findById(id);

    if (input.displayName !== undefined) user.displayName = input.displayName.trim();
    if (input.bio !== undefined) user.bio = input.bio.trim() || null;
    if (input.location !== undefined) user.location = input.location.trim() || null;

    return this.users.save(user);
  }

  toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar ?? DEFAULT_AVATAR,
      bio: user.bio ?? undefined,
      location: user.location ?? undefined,
      createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : undefined,
    };
  }
}
