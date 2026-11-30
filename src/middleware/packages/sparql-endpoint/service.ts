import path from 'path';
import urlJoin from 'url-join';
import type { ServiceSchema } from 'moleculer';
import getRoute from './getRoute.ts';

const SparqlEndpointService = {
  name: 'sparqlEndpoint' as const,
  settings: {
    defaultAccept: 'text/turtle',
    podProvider: false
  },
  dependencies: ['triplestore', 'api', 'ldp'],
  async started() {
    const basePath = await this.broker.call('ldp.getBasePath');
    if (this.settings.podProvider) {
      await this.broker.call('api.addRoute', {
        route: getRoute(path.join(basePath, '/:username([^/.][^/]+)/sparql')),
        toBottom: false
      });
    } else {
      await this.broker.call('api.addRoute', { route: getRoute(path.join(basePath, '/sparql')), toBottom: false });
    }
  },
  actions: {
    query: {
      async handler(ctx) {
        const query = ctx.params.query || ctx.params.body;
        const accept = ctx.params.accept || ctx.meta.headers?.accept || this.settings.defaultAccept;

        if (this.settings.podProvider) {
          const [account] = await ctx.call('auth.account.find', { query: { username: ctx.params.username } });
          if (!account) throw new Error(`No account found with username ${ctx.params.username}`);

          if (account.webId !== ctx.meta.webId) {
            throw new Error(`You can only query your own SPARQL endpoint`);
          }
        } else {
          // The results cannot be filtered according to the permissions, so only admins can query the whole dataset
          await ctx.call('permissions.check', {
            uri: await ctx.call('ldp.getBaseUrl'),
            type: 'container',
            mode: 'acl:Control',
            webId: ctx.meta.webId || 'anon'
          });
        }

        const response = await ctx.call('triplestore.query', {
          query,
          accept,
          dataset: this.settings.podProvider ? ctx.params.username : undefined
        });

        if (ctx.meta.$responseType === undefined) {
          ctx.meta.$responseType = ctx.meta.responseType || accept;
        }

        return response;
      }
    }
  },
  events: {
    'webid.created': {
      async handler(ctx) {
        const { webId } = ctx.params;
        if (this.settings.podProvider) {
          await ctx.call('activitypub.actor.addEndpoint', {
            actorUri: webId,
            predicate: 'http://rdfs.org/ns/void#sparqlEndpoint',
            endpoint: urlJoin(webId, 'sparql')
          });
        }
      }
    }
  }
} satisfies ServiceSchema;

export default SparqlEndpointService;

declare global {
  export namespace Moleculer {
    export interface AllServices {
      [SparqlEndpointService.name]: typeof SparqlEndpointService;
    }
  }
}
