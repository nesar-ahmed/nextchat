import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthResponse, User as PublicUser } from '@nextchat/shared';
import * as bcrypt from 'bcryptjs';
import type { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim().toLowerCase();

    const existing = await this.usersService.findByEmailOrUsername(email, username);
    if (existing) {
      throw new ConflictException(
        existing.email === email ? 'Email is already registered' : 'Username is already taken',
      );
    }

    const user = await this.usersService.create({
      email,
      username,
      displayName: dto.displayName?.trim() || dto.username,
      passwordHash: await bcrypt.hash(dto.password, 10),
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.usersService.findForAuth(dto.identifier.trim());

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Incorrect email, username, or password');
    }

    return this.buildAuthResponse(user);
  }

  async validateToken(token: string): Promise<User> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Your session has expired. Please sign in again.');
    }

    try {
      return await this.usersService.findById(payload.sub);
    } catch {
      throw new UnauthorizedException('Your account is no longer available.');
    }
  }

  toPublicUser(user: User): PublicUser {
    return this.usersService.toPublicUser(user);
  }

  private buildAuthResponse(user: User): AuthResponse {
    const payload: JwtPayload = { sub: user.id, username: user.username };
    return {
      token: this.jwt.sign(payload),
      user: this.usersService.toPublicUser(user),
    };
  }
}
