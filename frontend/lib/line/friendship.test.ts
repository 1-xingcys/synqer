const mockLiff = {
  isInClient: jest.fn(),
  isApiAvailable: jest.fn(),
  getFriendship: jest.fn(),
  requestFriendship: jest.fn(),
};

jest.mock("@line/liff", () => ({ __esModule: true, default: mockLiff }));

import {
  addOfficialAccount,
  AddFriendResult,
  canAddOfficialAccount,
} from "./friendship";

beforeEach(() => {
  process.env.NEXT_PUBLIC_LINE_LIFF_ID = "test-liff-id";
  jest.spyOn(console, "error").mockImplementation(() => {});
  mockLiff.isInClient.mockReturnValue(true);
  mockLiff.isApiAvailable.mockReturnValue(true);
  mockLiff.getFriendship.mockResolvedValue({ friendFlag: false });
  mockLiff.requestFriendship.mockReset().mockResolvedValue(undefined);
});

afterEach(() => jest.restoreAllMocks());

describe("canAddOfficialAccount", () => {
  it("is true for someone who is not a friend yet", async () => {
    expect(await canAddOfficialAccount()).toBe(true);
  });

  it("is false for a friend", async () => {
    mockLiff.getFriendship.mockResolvedValue({ friendFlag: true });
    expect(await canAddOfficialAccount()).toBe(false);
  });

  it("is false outside LINE or where the window cannot open", async () => {
    mockLiff.isApiAvailable.mockReturnValue(false);
    expect(await canAddOfficialAccount()).toBe(false);

    mockLiff.isApiAvailable.mockReturnValue(true);
    mockLiff.isInClient.mockReturnValue(false);
    expect(await canAddOfficialAccount()).toBe(false);
  });

  it("is false when LINE cannot say", async () => {
    mockLiff.getFriendship.mockRejectedValue(new Error("not linked"));
    expect(await canAddOfficialAccount()).toBe(false);
  });
});

describe("addOfficialAccount", () => {
  it("checks again once the window closes", async () => {
    expect(await addOfficialAccount()).toBe(AddFriendResult.NotAdded);

    mockLiff.getFriendship.mockResolvedValue({ friendFlag: true });
    expect(await addOfficialAccount()).toBe(AddFriendResult.Added);
  });

  it("tells backing out from a window that would not open", async () => {
    mockLiff.requestFriendship.mockRejectedValue({ code: "UNAUTHORIZED" });
    expect(await addOfficialAccount()).toBe(AddFriendResult.NotAdded);

    mockLiff.requestFriendship.mockRejectedValue({ code: "FORBIDDEN" });
    expect(await addOfficialAccount()).toBe(AddFriendResult.Failed);
  });
});
