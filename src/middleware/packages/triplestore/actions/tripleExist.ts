import { MIME_TYPES } from '@semapps/mime-types';
import type { ActionSchema } from 'moleculer';

const Schema = {
  visibility: 'public',
  params: {
    triple: {
      type: 'object'
    },
    dataset: {
      type: 'string',
      optional: true
    },
    graphName: {
      type: 'string',
      optional: true
    }
  },
  async handler(ctx) {
    const { triple, graphName } = ctx.params;
    const dataset = ctx.params.dataset || ctx.meta.dataset || this.settings.mainDataset;

    if (!(await ctx.call('triplestore.dataset.exist', { dataset })))
      throw new Error(`The dataset ${dataset} doesn't exist`);

    return await ctx.call('triplestore.query', {
      query: {
        type: 'query',
        queryType: 'ASK',
        where: [
          graphName
            ? {
                type: 'graph',
                name: { termType: 'NamedNode', value: graphName },
                patterns: [{ type: 'bgp', triples: [triple] }]
              }
            : { type: 'bgp', triples: [triple] }
        ]
      },
      accept: MIME_TYPES.JSON,
      dataset
    });
  }
} satisfies ActionSchema;

export default Schema;
