import { sanitizeSparqlQuery } from '@semapps/triplestore';
import type { ActionSchema } from 'moleculer';

const Schema = {
  visibility: 'public',
  params: {
    containerUri: 'string',
    webId: { type: 'string', optional: true }
  },
  async handler(ctx) {
    const { containerUri } = ctx.params;
    const webId = ctx.params.webId || ctx.meta.webId || 'anon';

    await ctx.call('triplestore.update', {
      query: sanitizeSparqlQuery`
        DELETE
        WHERE {
          <${containerUri}> ?p1 ?o1 .
        }
      `
    });

    // Detach the container from parent containers after deletion, otherwise the permissions may fail
    const parentContainers = await ctx.call('ldp.resource.getContainers', { resourceUri: containerUri });
    for (const parentContainerUri of parentContainers) {
      await ctx.call('ldp.container.detach', {
        containerUri: parentContainerUri,
        resourceUri: containerUri,
        webId: 'system'
      });
    }

    const returnValues = {
      containerUri,
      dataset: ctx.meta.dataset,
      webId
    };

    if (this.broker.cacher) await ctx.call('ldp.cache.invalidateContainer', { containerUri });

    if (!ctx.meta.skipEmitEvent) {
      ctx.emit('ldp.container.deleted', returnValues, { meta: { webId: null, dataset: null } });
    }

    return returnValues;
  }
} satisfies ActionSchema;

export default Schema;
