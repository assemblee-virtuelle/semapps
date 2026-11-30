import { MIME_TYPES } from '@semapps/mime-types';
import type { ActionSchema } from 'moleculer';

const Schema = {
  visibility: 'public',
  params: {
    uri: {
      type: 'string'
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
    const dataset = ctx.params.dataset || ctx.meta.dataset || this.settings.mainDataset;

    if (!(await ctx.call('triplestore.dataset.exist', { dataset })))
      throw new Error(`The dataset ${dataset} doesn't exist`);

    const results = await ctx.call('triplestore.query', {
      query: `
        SELECT ?p ?v
        ${ctx.params.graphName ? `FROM <${ctx.params.graphName}>` : ''}
        WHERE {
          <${ctx.params.uri}> ?p ?v
        }
      `,
      accept: MIME_TYPES.JSON,
      dataset
    });

    return results.length;
  }
} satisfies ActionSchema;

export default Schema;
