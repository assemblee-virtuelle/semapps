import type { ServiceSchema } from 'moleculer';
import ActivitiesHandlerMixin from '../../../mixins/activities-handler.ts';
import { ACTIVITY_TYPES, ACTOR_TYPES } from '../../../constants.ts';
import { collectionPermissionsWithAnonRead } from '../../../utils.ts';

const FollowService = {
  name: 'activitypub.follow' as const,
  mixins: [ActivitiesHandlerMixin],
  settings: {
    baseUri: null,
    followersCollectionOptions: {
      path: '/followers',
      attachToTypes: Object.values(ACTOR_TYPES),
      attachPredicate: 'https://www.w3.org/ns/activitystreams#followers',
      ordered: false,
      dereferenceItems: false,
      permissions: collectionPermissionsWithAnonRead
    },
    followingCollectionOptions: {
      path: '/following',
      attachToTypes: Object.values(ACTOR_TYPES),
      attachPredicate: 'https://www.w3.org/ns/activitystreams#following',
      ordered: false,
      dereferenceItems: false,
      permissions: collectionPermissionsWithAnonRead
    }
  },
  dependencies: ['activitypub.outbox', 'activitypub.collection'],
  async started() {
    await this.broker.call('activitypub.collections-registry.register', this.settings.followersCollectionOptions);
    await this.broker.call('activitypub.collections-registry.register', this.settings.followingCollectionOptions);
  },
  actions: {
    isFollowing: {
      async handler(ctx) {
        const { follower, following } = ctx.params;

        if (!this.isLocalActor(follower))
          throw new Error('The method activitypub.follow.isFollowing currently only works with local actors');

        const actor = await ctx.call('activitypub.actor.get', { actorUri: follower });
        return await ctx.call('activitypub.collection.includes', {
          collectionUri: actor.following,
          itemUri: following
        });
      }
    },

    listFollowers: {
      async handler(ctx) {
        const { collectionUri } = ctx.params;

        return await ctx.call('activitypub.collection.get', {
          resourceUri: collectionUri
        });
      }
    },

    listFollowing: {
      async handler(ctx) {
        const { collectionUri } = ctx.params;

        return await ctx.call('activitypub.collection.get', {
          resourceUri: collectionUri
        });
      }
    },

    updateCollectionsOptions: {
      async handler(ctx) {
        const { dataset } = ctx.params;
        await ctx.call('activitypub.collections-registry.updateCollectionsOptions', {
          collection: this.settings.followersCollectionOptions,
          dataset
        });
        await ctx.call('activitypub.collections-registry.updateCollectionsOptions', {
          collection: this.settings.followingCollectionOptions,
          dataset
        });
      }
    }
  },
  activities: {
    follow: {
      match: {
        type: ACTIVITY_TYPES.FOLLOW
      },
      async onReceive(ctx: any, activity: any) {
        const { '@context': context, ...activityObject } = activity;
        const actor = await ctx.call('activitypub.actor.get', { actorUri: activity.object });

        // @ts-expect-error TS(2339): Property 'updateCollection' does not exist on type '{ match... Remove this comment to see the full error message
        await this.updateCollection(ctx, 'add', activity.object, 'followers', activity.actor);

        // TODO don't accept Follow request if actor doesn't have followers/following collections
        await ctx.call('activitypub.outbox.post', {
          collectionUri: actor.outbox,
          '@context': 'https://www.w3.org/ns/activitystreams',
          actor: activity.object,
          type: ACTIVITY_TYPES.ACCEPT,
          object: activityObject,
          to: activity.actor
        });
      }
    },
    acceptFollow: {
      match: {
        type: ACTIVITY_TYPES.ACCEPT,
        object: {
          type: ACTIVITY_TYPES.FOLLOW
        }
      },
      async onReceive(ctx: any, activity: any) {
        // @ts-expect-error TS(2339): Property 'updateCollection' does not exist on type '{ match... Remove this comment to see the full error message
        await this.updateCollection(ctx, 'add', activity.object.actor, 'following', activity.object.object);
      }
    },
    undoFollow: {
      match: {
        type: ACTIVITY_TYPES.UNDO,
        object: {
          type: ACTIVITY_TYPES.FOLLOW
        }
      },
      async onEmit(ctx: any, activity: any) {
        // @ts-expect-error TS(2339): Property 'updateCollection' does not exist on type '{ match... Remove this comment to see the full error message
        await this.updateCollection(
          ctx,
          'remove',
          activity.object.actor || activity.actor,
          'following',
          activity.object.object
        );
      },
      async onReceive(ctx: any, activity: any) {
        // @ts-expect-error TS(2339): Property 'updateCollection' does not exist on type '{ match... Remove this comment to see the full error message
        await this.updateCollection(
          ctx,
          'remove',
          activity.object.object,
          'followers',
          activity.object.actor || activity.actor
        );
      }
    },
    undoAcceptFollow: {
      match: {
        type: ACTIVITY_TYPES.UNDO,
        object: {
          type: ACTIVITY_TYPES.ACCEPT,
          object: {
            type: ACTIVITY_TYPES.FOLLOW
          }
        }
      },
      async onReceive(ctx: any, activity: any) {
        // @ts-expect-error TS(2339): Property 'updateCollection' does not exist on type '{ match... Remove this comment to see the full error message
        await this.updateCollection(
          ctx,
          'remove',
          activity.object.object.actor || activity.actor,
          'following',
          activity.object.object.object
        );
      }
    }
  },
  methods: {
    isLocalActor(uri) {
      return uri.startsWith(this.settings.baseUri);
    },
    // Each side of the relation only updates the collection of its own actor,
    // as the other actor's collections may be stored in another dataset
    async updateCollection(ctx, action: 'add' | 'remove', actorUri, predicate: 'followers' | 'following', item) {
      if (!this.isLocalActor(actorUri)) return;
      const actor = await ctx.call('activitypub.actor.get', { actorUri });
      if (actor[predicate]) {
        await ctx.call(`activitypub.collection.${action}`, { collectionUri: actor[predicate], item });
      }
    }
  }
} satisfies ServiceSchema;

export default FollowService;

declare global {
  export namespace Moleculer {
    export interface AllServices {
      [FollowService.name]: typeof FollowService;
    }
  }
}
