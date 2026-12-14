import type { ActionSchema } from 'moleculer';

const Schema = {
  visibility: 'public',
  params: {
    containerUri: { type: 'string' },
    resourceUri: { type: 'string' },
    webId: {
      type: 'string',
      optional: true
    }
  },
  async handler(ctx) {
    const containerUri = ctx.params.containerUri.replace(/\/+$/, '');
    const childUri = ctx.params.resourceUri.replace(/\/+$/, '');

    return await ctx.call('triplestore.query', {
      query: `
        PREFIX ldp: <http://www.w3.org/ns/ldp#>
        ASK
        WHERE {
          VALUES ?container { <${containerUri}> <${containerUri}/> }
          VALUES ?child { <${childUri}> <${childUri}/> }
          GRAPH ?container { ?container ldp:contains ?child . }
        }
      `
    });
  }
} satisfies ActionSchema;

export default Schema;
