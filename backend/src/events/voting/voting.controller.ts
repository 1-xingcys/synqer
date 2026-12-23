import {
  Controller,
  Post,
  Patch,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { VoteService } from './services/vote.service';
import { UpdateStagedVoteDto } from './dto/vote-event.dto';
import {
  UpdateStagedVoteResponseDto,
  CommitStagedVoteResponseDto,
} from './dto/vote-response.dto';
import { SessionAuthGuard, CurrentUser } from '../../auth';

@Controller('events/:eventId/voting')
export class VotingController {
  constructor(private readonly voteService: VoteService) {}

  /**
   * PATCH /events/:eventId/voting/staged
   * Update the staged draft by adding and removing slots
   */
  @Patch('staged')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SessionAuthGuard)
  async updateStagedVotes(
    @Param('eventId') eventId: string,
    @Body() updateStagedVoteDto: UpdateStagedVoteDto,
    @CurrentUser() userId: string,
  ): Promise<UpdateStagedVoteResponseDto> {
    return this.voteService.updateStagedVotes(
      eventId,
      userId,
      updateStagedVoteDto,
    );
  }

  /**
   * POST /events/:eventId/voting/commit
   * Commit the staged draft into committed votes
   */
  @Post('commit')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SessionAuthGuard)
  async commitStagedVotes(
    @Param('eventId') eventId: string,
    @CurrentUser() userId: string,
  ): Promise<CommitStagedVoteResponseDto> {
    return this.voteService.commitStagedVotes(eventId, userId);
  }
}
