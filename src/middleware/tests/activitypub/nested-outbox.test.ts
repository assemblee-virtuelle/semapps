import { ACTIVITY_TYPES, ActivitiesHandlerMixin } from '@semapps/activitypub';
import initialize from './initialize.ts';

jest.setTimeout(60_000);
let broker: any;

// More than the concurrency of the processOutbox queue
const NUM_ACTIVITIES = 6;
const accepts: any[] = [];

beforeAll(async () => {
  broker = await initialize(3000, 'testData', 'settings', 15);

  broker.createService({
    name: 'accept-offers',
    mixins: [ActivitiesHandlerMixin],
    activities: {
      acceptOffer: {
        match: { type: ACTIVITY_TYPES.OFFER },
        async onEmit(ctx: any, activity: any, emitterUri: string) {
          const emitter = await ctx.call('activitypub.actor.get', { actorUri: emitterUri });
          const accept = await ctx.call('activitypub.outbox.post', {
            collectionUri: emitter.outbox,
            type: ACTIVITY_TYPES.ACCEPT,
            object: activity.id,
            to: emitterUri
          });
          accepts.push(accept);
        }
      }
    }
  });

  await broker.waitForServices(['accept-offers']);
});

afterAll(async () => {
  if (broker) await broker.stop();
});

describe('Activities posted by outbox processors', () => {
  let alice: any;

  test('Create actor', async () => {
    const { webId } = await broker.call('auth.signup', {
      username: 'alice',
      email: 'alice@test.com',
      password: 'test',
      name: 'Alice'
    });

    alice = await broker.call('activitypub.actor.awaitCreateComplete', { actorUri: webId });
  });

  test('Many activities posting other activities at the same time do not halt the queue', async () => {
    const offers = await Promise.all(
      [...Array(NUM_ACTIVITIES).keys()].map(i =>
        broker.call(
          'activitypub.outbox.post',
          {
            collectionUri: alice.outbox,
            type: ACTIVITY_TYPES.OFFER,
            object: { type: 'Note', name: `Offer ${i}` },
            to: alice.id
          },
          { meta: { webId: alice.id } }
        )
      )
    );

    expect(offers).toHaveLength(NUM_ACTIVITIES);
    expect(accepts).toHaveLength(NUM_ACTIVITIES);
  }, 30_000);
});
