import { cleanCacheByUri, getDatasetFromUri, hasType } from '@semapps/ldp';
import { MIME_TYPES } from '@semapps/mime-types';
import type { ServiceSchema } from 'moleculer';
import { ACTIVITY_TYPES, PUBLIC_URI } from '../../../constants.ts';
import ActivitiesHandlerMixin from '../../../mixins/activities-handler.ts';

/**
 * Give read access to an activity to its actor, its recipients (including the members of a local
 * recipient collection, like the followers) and to everyone if it is public
 * Give the same access to the objects of Create or Update activities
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

        if (name === 'activitypub.activity') {
          const { actor, recipients } = await this.actions.getAddressees({ activityUri: uri }, { parentCtx: ctx });
          return this.isAddressee(ctx, webId, [actor], recipients);
        } else {
          const { actors, recipients } = await this.actions.getObjectAddressees({ objectUri: uri }, { parentCtx: ctx });
          return (await this.isAddressee(ctx, webId, actors, recipients)) || undefined;
        }
      }
    },

    getObjectAddressees: {
      cache: { keys: ['objectUri'] },
      async handler(ctx) {
        const { objectUri } = ctx.params;
        // Starting with the object is much faster than with the types of activities
        // Activities with bto or bcc recipients are ignored, as they are used to notify changes to those who already have access
        const results: any[] = await ctx.call('triplestore.query', {
          query: `
            PREFIX as: <https://www.w3.org/ns/activitystreams#>
            SELECT ?activity ?actor ?recipient
            WHERE {
              GRAPH ?activity {
                ?activity as:object <${objectUri}> ; a ?type ; as:published ?published .
                FILTER(?type IN (as:Create, as:Update))
                FILTER NOT EXISTS { ?activity as:bto|as:bcc ?blindRecipient }
                { ?activity as:actor ?actor }
                UNION
                { ?activity as:to|as:cc ?recipient }
              }
            }
            ORDER BY DESC(?published)
          `,
          accept: MIME_TYPES.JSON,
          dataset: this.settings.podProvider ? getDatasetFromUri(objectUri) : undefined
        });
        // The last Create or Update activity defines who can read the object
        const lastResults = results.filter((r: any) => r.activity.value === results[0]?.activity.value);
        return {
          actors: lastResults.filter((r: any) => r.actor).map((r: any) => r.actor.value),
          recipients: lastResults.filter((r: any) => r.recipient).map((r: any) => r.recipient.value)
        };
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
  methods: {
    async isAddressee(ctx, webId, actors, recipients) {
      if (recipients.includes(PUBLIC_URI)) return true;
      if (webId === 'anon') return false;
      if (actors.includes(webId) || recipients.includes(webId)) return true;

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
  activities: {
    invalidateObject: {
      match: '*',
      async onEmit(this: any, ctx: any, activity: any) {
        if (!hasType(activity, ACTIVITY_TYPES.CREATE) && !hasType(activity, ACTIVITY_TYPES.UPDATE)) return;
        const objectUri = typeof activity.object === 'string' ? activity.object : activity.object?.id;
        if (this.broker.cacher && objectUri) {
          await cleanCacheByUri(this.broker.cacher, `${this.name}.getObjectAddressees`, objectUri);
        }
      }
    }
  },
  events: {
    'ldp.resource.deleted': {
      async handler(ctx: any) {
        if (this.broker.cacher) {
          await cleanCacheByUri(this.broker.cacher, `${this.name}.getAddressees`, ctx.params.resourceUri);
          await cleanCacheByUri(this.broker.cacher, `${this.name}.getObjectAddressees`, ctx.params.resourceUri);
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
