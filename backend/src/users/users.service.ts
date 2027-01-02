import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { User, AuthIdentity } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async upsertUserFromIdentity(
    provider: string,
    providerUserId: string,
    email?: string,
    displayName?: string,
    avatarUrl?: string,
  ): Promise<User> {
    // Check if AuthIdentity exists
    const existingIdentity = await this.prisma.authIdentity.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
      include: {
        user: true,
      },
    });

    if (existingIdentity) {
      // Update user info if provided
      if (email || displayName || avatarUrl) {
        const updatedUser = await this.prisma.user.update({
          where: { id: existingIdentity.userId },
          data: {
            ...(email && { primaryEmail: email }),
            ...(displayName && { displayName }),
            ...(avatarUrl && { avatarUrl }),
          },
        });
        return updatedUser;
      }
      return existingIdentity.user;
    }

    // Create new User and AuthIdentity
    const newUser = await this.prisma.user.create({
      data: {
        displayName,
        primaryEmail: email,
        avatarUrl,
        identities: {
          create: {
            provider,
            providerUserId,
            providerEmail: email,
          },
        },
      },
    });

    return newUser;
  }

  async findUserById(
    userId: string,
  ): Promise<(User & { identities: AuthIdentity[] }) | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        identities: true,
      },
    });
  }

  /** Keeps the first time when called again. */
  async markVoteGuideSeen(userId: string): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id: userId, voteGuideSeenAt: null },
      data: { voteGuideSeenAt: new Date() },
    });
  }

  /** Keeps the first time when called again. */
  async markResultsGuideSeen(userId: string): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id: userId, resultsGuideSeenAt: null },
      data: { resultsGuideSeenAt: new Date() },
    });
  }

  /**
   * 搜尋已註冊的使用者
   */
  async searchUsers(query: string, limit = 20) {
    if (!query || query.length < 2) {
      return [];
    }

    const users = await this.prisma.user.findMany({
      where: {
        OR: [
          { displayName: { contains: query, mode: 'insensitive' } },
          { primaryEmail: { contains: query, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        displayName: true,
        primaryEmail: true,
        avatarUrl: true,
      },
      take: limit,
      orderBy: { displayName: 'asc' },
    });

    return users;
  }
}
