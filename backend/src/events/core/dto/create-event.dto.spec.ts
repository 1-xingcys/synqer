import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateEventDto } from './create-event.dto';

const base = { startTime: '09:00', endTime: '18:00', shareVoteToChat: true };

async function invalidFields(input: object) {
  const errors = await validate(plainToInstance(CreateEventDto, input), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.map((error) => error.property).sort();
}

describe('CreateEventDto candidate dates', () => {
  it('accepts dates without a range', async () => {
    expect(
      await invalidFields({ ...base, dates: ['2027-08-07', '2027-08-14'] }),
    ).toEqual([]);
  });

  it('still accepts a range without dates', async () => {
    expect(
      await invalidFields({
        ...base,
        startDate: '2027-08-07',
        endDate: '2027-08-08',
      }),
    ).toEqual([]);
  });

  it('still accepts the slot length older pages send', async () => {
    expect(
      await invalidFields({
        ...base,
        dates: ['2027-08-07'],
        slotDurationMin: 15,
      }),
    ).toEqual([]);
  });

  it('requires a range when dates are missing', async () => {
    expect(await invalidFields(base)).toEqual(['endDate', 'startDate']);
  });

  it.each<{ dates: unknown }>([
    { dates: [] },
    { dates: ['2027-08-07T00:00:00Z'] },
    { dates: ['2027-8-7'] },
    { dates: '2027-08-07' },
  ])('rejects %j', async ({ dates }) => {
    expect(await invalidFields({ ...base, dates })).toEqual(['dates']);
  });
});
