import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { SessionAuthGuard } from '../auth/guards';
import { CurrentUser } from '../auth/decorators';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * GET /users/search?q=query
   * 搜尋已註冊的使用者
   */
  @Get('search')
  @UseGuards(SessionAuthGuard)
  async searchUsers(@Query('q') query: string) {
    return this.usersService.searchUsers(query);
  }

  /** Records that the voting guide was shown, so it does not open again. */
  @Post('me/vote-guide/seen')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(SessionAuthGuard)
  async markVoteGuideSeen(@CurrentUser() userId: string): Promise<void> {
    await this.usersService.markVoteGuideSeen(userId);
  }

  /** Records that the results guide was shown, so it does not open again. */
  @Post('me/results-guide/seen')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(SessionAuthGuard)
  async markResultsGuideSeen(@CurrentUser() userId: string): Promise<void> {
    await this.usersService.markResultsGuideSeen(userId);
  }
}
