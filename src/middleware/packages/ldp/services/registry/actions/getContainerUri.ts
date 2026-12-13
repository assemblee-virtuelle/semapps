import type { ActionSchema } from 'moleculer';
import { getDatasetFromUri } from '../../../utils.ts';

/**
 * Find the container of a local resource
 */
const Schema = {
  visibility: 'public',
  params: {
    resourceUri: { type: 'string' }
  },
  cache: { keys: ['resourceUri'] },
  async handler(ctx) {
    const { resourceUri } = ctx.params;
    if (!resourceUri.startsWith(this.settings.baseUrl)) return null;

    const dataset = this.settings.podProvider ? getDatasetFromUri(resourceUri) : undefined;
    if (dataset && !(await ctx.call('triplestore.dataset.exist', { dataset }))) return null;

    const [containerUri]: string[] = await ctx.call('ldp.resource.getContainers', { resourceUri, dataset });
    // Not cached if null, as the resource may not be attached yet
    return containerUri || null;
  }
} satisfies ActionSchema;

export default Schema;
