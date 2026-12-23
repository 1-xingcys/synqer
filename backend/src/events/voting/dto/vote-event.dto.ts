import { IsArray, IsString, IsOptional, IsEnum } from 'class-validator';

export enum VoteMode {
  AVAILABLE = 'available', // picking the times they can make
  UNAVAILABLE = 'unavailable', // picking the times they cannot make
}

/** Body of PATCH /events/:eventId/voting/staged */
export class UpdateStagedVoteDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  addSlotIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  removeSlotIds?: string[];

  @IsOptional()
  @IsEnum(VoteMode)
  voteMode?: VoteMode;
}
