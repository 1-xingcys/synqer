export class UpdateStagedVoteResponseDto {
  success!: boolean;
  stagedSlotCount!: number;
}

export class CommitStagedVoteResponseDto {
  success!: boolean;
  committedSlots!: number;
}
