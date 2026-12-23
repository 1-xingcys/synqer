export const eventJoinKeys = {
  all: ["eventJoin"] as const,
  public: (eventId: string) =>
    [...eventJoinKeys.all, "public", eventId] as const,
};
