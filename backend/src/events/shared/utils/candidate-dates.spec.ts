import {
  countCalendarDays,
  expandDateRange,
  parseCandidateDates,
} from './candidate-dates';

const isoDays = (dates: Date[] | null) =>
  dates?.map((date) => date.toISOString().slice(0, 10));

describe('parseCandidateDates', () => {
  it('sorts and deduplicates days across months and years', () => {
    const result = parseCandidateDates([
      '2028-01-01',
      '2027-12-31',
      '2027-11-06',
      '2027-12-31',
    ]);

    expect(isoDays(result)).toEqual(['2027-11-06', '2027-12-31', '2028-01-01']);
  });

  it('anchors every day at UTC midnight', () => {
    expect(parseCandidateDates(['2027-08-07'])).toEqual([
      new Date('2027-08-07T00:00:00.000Z'),
    ]);
  });

  it('accepts a leap day', () => {
    expect(isoDays(parseCandidateDates(['2028-02-29']))).toEqual([
      '2028-02-29',
    ]);
  });

  it.each(['2027-02-30', '2027-13-01', '2027-8-7', 'not-a-date'])(
    'rejects %s',
    (value) => {
      expect(parseCandidateDates(['2027-08-07', value])).toBeNull();
    },
  );
});

describe('expandDateRange', () => {
  it('includes both ends and crosses a month boundary', () => {
    const result = expandDateRange(
      new Date('2027-08-30'),
      new Date('2027-09-02'),
    );

    expect(isoDays(result)).toEqual([
      '2027-08-30',
      '2027-08-31',
      '2027-09-01',
      '2027-09-02',
    ]);
  });

  it('returns one day when both ends match', () => {
    const day = new Date('2027-08-07');
    expect(isoDays(expandDateRange(day, day))).toEqual(['2027-08-07']);
  });
});

describe('expandDateRange with a reversed range', () => {
  // Such rows exist from before the range was validated; reading must not throw.
  it('returns no days', () => {
    expect(
      expandDateRange(new Date('2025-12-13'), new Date('2025-12-11')),
    ).toEqual([]);
  });
});

describe('countCalendarDays', () => {
  it('counts both ends', () => {
    expect(
      countCalendarDays(new Date('2027-08-30'), new Date('2027-09-02')),
    ).toBe(4);
  });
});
