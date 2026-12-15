import { cleanCacheByUri, getDatasetFromUri, hasType } from '@semapps/ldp';
import { MIME_TYPES } from '@semapps/mime-types';
import type { ServiceSchema } from 'moleculer';
import { ACTIVITY_TYPES, PUBLIC_URI } from '../../../constants.ts';
import ActivitiesHandlerMixin from '../../../mixins/activities-handler.ts';

/**
 * Give read access to an activity to its actor, its recipients (including the members of a local
 * recipient collection, like the followers) and to everyone if it is public
 * Give read access to everyone to the objects of public Create or Update activities
 */
const AuthorizerSchema = {
  name: 'activitypub.authorizer' as const,
  mixins: [ActivitiesHandlerMixin],
  settings: {
    baseUri: null,
    podProvider: false
  },
  dependencies: ['permissions', 'ldp.registry'],
  async started() {
    // Called last, as other authorizers are cheaper
    await this.broker.call('permissions.addAuthorizer', { actionName: `${this.name}.hasPermission`, priority: 30 });
  },
  actions: {
    hasPermission: {
      async handler(ctx) {
        const { uri, type, mode, webId } = ctx.params;
        if (type !== 'resource' || mode !== 'acl:Read' || !uri.startsWith(this.settings.baseUri)) return undefined;

        const containerUri = await ctx.call('ldp.registry.getContainerUri', { resourceUri: uri });
        if (!containerUri) return undefined;
        const { name }: any = await ctx.call('ldp.registry.getByUri', { containerUri });
        if (name !== 'activitypub.activity') {
          const { isPublic } = await this.actions.isPublicObject({ objectUri: uri }, { parentCtx: ctx });
          return isPublic || undefined;
        }

        const { actor, recipients } = await this.actions.getAddressees({ activityUri: uri }, { parentCtx: ctx });
        if (recipients.includes(PUBLIC_URI)) return true;
        if (webId === 'anon') return false;
        if (actor === webId || recipients.includes(webId)) return true;

        for (const recipientUri of recipients) {
          if (
            recipientUri.startsWith(this.settings.baseUri) &&
            (await ctx.call('activitypub.collection.includes', { collectionUri: recipientUri, itemUri: webId }))
          ) {
            return true;
          }
        }

        return false;
      }
    },

    isPublicObject: {
      cache: { keys: ['objectUri'] },
      async handler(ctx) {
        const { objectUri } = ctx.params;
        // Starting with the object is much faster than with the types of activities
        const isPublic = await ctx.call('triplestore.query', {
          query: `
            PREFIX as: <https://www.w3.org/ns/activitystreams#>
            ASK {
              GRAPH ?activity {
                ?activity as:object <${objectUri}> ; a ?type ; as:to as:Public .
                FILTER(?type IN (as:Create, as:Update))
              }
            }
          `,
          accept: MIME_TYPES.JSON,
          dataset: this.settings.podProvider ? getDatasetFromUri(objectUri) : undefined
        });
        // An object, as null values are not cached
        return { isPublic };
      }
    },

    getAddressees: {
      cache: { keys: ['activityUri'] },
      async handler(ctx) {
        const { activityUri } = ctx.params;
        const results: any[] = await ctx.call('triplestore.query', {
          query: `
            PREFIX as: <https://www.w3.org/ns/activitystreams#>
            SELECT ?actor ?recipient
            WHERE {
              GRAPH <${activityUri}> {
                { <${activityUri}> as:actor ?actor }
                UNION
                { <${activityUri}> as:to|as:cc|as:bto|as:bcc ?recipient }
              }
            }
          `,
          accept: MIME_TYPES.JSON,
          dataset: this.settings.podProvider ? getDatasetFromUri(activityUri) : undefined
        });
        return {
          actor: results.find((r: any) => r.actor)?.actor.value || null,
          recipients: results.filter((r: any) => r.recipient).map((r: any) => r.recipient.value)
        };
      }
    }
  },
  activities: {
    invalidateObject: {
      match: '*',
      async onEmit(this: any, ctx: any, activity: any) {
        if (!hasType(activity, ACTIVITY_TYPES.CREATE) && !hasType(activity, ACTIVITY_TYPES.UPDATE)) return;
        const objectUri = typeof activity.object === 'string' ? activity.object : activity.object?.id;
        if (this.broker.cacher && objectUri) {
          await cleanCacheByUri(this.broker.cacher, `${this.name}.isPublicObject`, objectUri);
        }
      }
    }
  },
  events: {
    'ldp.resource.deleted': {
      async handler(ctx: any) {
        if (this.broker.cacher) {
          await cleanCacheByUri(this.broker.cacher, `${this.name}.getAddressees`, ctx.params.resourceUri);
          await cleanCacheByUri(this.broker.cacher, `${this.name}.isPublicObject`, ctx.params.resourceUri);
        }
      }
    }
  }
} satisfies ServiceSchema;

export default AuthorizerSchema;

declare global {
  export namespace Moleculer {
    export interface AllServices {
      [AuthorizerSchema.name]: typeof AuthorizerSchema;
    }
  }
}
