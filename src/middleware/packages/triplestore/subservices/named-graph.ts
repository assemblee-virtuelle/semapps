import type { ServiceSchema } from 'moleculer';

const NamedGraphService = {
  name: 'triplestore.named-graph' as const,
  actions: {
    create: {
      params: {
        uri: { type: 'string' },
        dataset: { type: 'string', optional: true }
      },
      async handler(ctx) {
        const { uri, dataset } = ctx.params;

        // Fails if the graph already exists. An empty INSERT DATA would not create it.
        await ctx.call('triplestore.update', { query: `CREATE GRAPH <${uri}>`, dataset });

        return uri;
      }
    },

    exist: {
      params: {
        uri: { type: 'string' },
        dataset: { type: 'string', optional: true }
      },
      async handler(ctx) {
        const { uri, dataset } = ctx.params;

        return await ctx.call('triplestore.query', { query: `ASK { GRAPH <${uri}> {} }`, dataset });
      }
    },

    clear: {
      params: {
        uri: { type: 'string' },
        dataset: { type: 'string', optional: true }
      },
      async handler(ctx) {
        const { uri, dataset } = ctx.params;

        await ctx.call('triplestore.update', { query: `CLEAR GRAPH <${uri}>`, dataset });
      }
    },

    delete: {
      params: {
        uri: { type: 'string' },
        dataset: { type: 'string', optional: true }
      },
      async handler(ctx) {
        const { uri, dataset } = ctx.params;

        // Deleting all triples would leave an empty graph
        await ctx.call('triplestore.update', { query: `DROP GRAPH <${uri}>`, dataset });
      }
    }
  }
} satisfies ServiceSchema;

export default NamedGraphService;

declare global {
  export namespace Moleculer {
    export interface AllServices {
      [NamedGraphService.name]: typeof NamedGraphService;
    }
  }
}
