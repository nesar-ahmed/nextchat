import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { SearchUsersDto, UpdateProfileDto, UserResponseDto } from './dto';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get the authenticated user profile' })
  @ApiOkResponse({ type: UserResponseDto, description: 'Current user profile' })
  me(@CurrentUser() user: User): UserResponseDto {
    return this.usersService.toPublicUser(user);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update the authenticated user profile' })
  @ApiOkResponse({ type: UserResponseDto, description: 'Updated user profile' })
  async updateMe(
    @CurrentUser() user: User,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    const updated = await this.usersService.updateProfile(user.id, dto);
    return this.usersService.toPublicUser(updated);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search users to start a direct conversation' })
  @ApiOkResponse({ type: [UserResponseDto], description: 'Matching users' })
  async search(
    @CurrentUser() user: User,
    @Query() query: SearchUsersDto,
  ): Promise<UserResponseDto[]> {
    const users = await this.usersService.search(query.query, user.id, query.limit);
    return users.map((match) => this.usersService.toPublicUser(match));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a user profile by id' })
  @ApiOkResponse({ type: UserResponseDto, description: 'User profile' })
  @ApiNotFoundResponse({ description: 'User not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<UserResponseDto> {
    return this.usersService.toPublicUser(await this.usersService.findById(id));
  }
}
