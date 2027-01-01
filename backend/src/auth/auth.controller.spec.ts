import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    getGoogleAuthUrl: jest.fn(),
    getLineAuthUrl: jest.fn(),
    handleGoogleCallback: jest.fn(),
    handleLineCallback: jest.fn(),
    handleLiffLogin: jest.fn(),
  };

  const mockUsersService = {
    findUserById: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: UsersService, useValue: mockUsersService },
        {
          provide: ConfigService,
          useValue: { get: (key: string) => process.env[key] },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it.each([
    [null, false],
    [new Date('2027-01-01T00:00:00Z'), true],
  ])(
    'reports whether the voting guide was seen (%s)',
    async (voteGuideSeenAt, expected) => {
      mockUsersService.findUserById.mockResolvedValue({
        id: 'user-1',
        displayName: 'Voter',
        primaryEmail: null,
        avatarUrl: null,
        identities: [{ provider: 'line' }],
        voteGuideSeenAt,
      });

      await expect(controller.getMe('user-1')).resolves.toEqual({
        id: 'user-1',
        displayName: 'Voter',
        primaryEmail: null,
        avatarUrl: null,
        providers: ['line'],
        hasSeenVoteGuide: expected,
      });
    },
  );
});
