import { MIME_TYPES } from '@semapps/mime-types';
import type { ActionSchema } from 'moleculer';

import moleculer from 'moleculer';
const { Errors } = moleculer;

const { MoleculerError } = Errors;

const Schema = {
  visibility: 'public',
  params: {
    resourceUri: { type: 'string' },
    accept: { type: 'string', default: MIME_TYPES.JSON },
    jsonContext: {
      type: 'multi',
      rules: [{ type: 'array' }, { type: 'object' }, { type: 'string' }],
      optional: true
    },
    webId: { type: 'string', optional: true }
  },
  cache: {
    // The same remote resource may be stored in several datasets (Pod provider config), and the permissions
    // are checked by the triplestore query, so the webId and the dataset must be part of the cache key.
    // The cache is cleared by ldp.remote.store and ldp.remote.delete (and ldp.cache.invalidateResource).
    // The TTL is a safety net in case a stored remote resource is modified directly in the triplestore.
    keys: ['resourceUri', 'accept', 'jsonContext', 'webId', '#webId', '#dataset'],
    ttl: 60 * 60 * 24
  },
  async handler(ctx) {
    const { resourceUri, jsonContext } = ctx.params;
    const webId = ctx.params.webId || ctx.meta.webId || 'anon';

    // No options will be returned by ldp.registry.getByUri unless the resource is in a local container (this is the case for activities)
    // TODO Store the context of the original resource ?
    const { accept } = {
      ...(await ctx.call('ldp.registry.getByUri', { resourceUri })),
      ...ctx.params
    };

    if (!(await ctx.call('triplestore.named-graph.exist', { uri: resourceUri }))) {
      throw new MoleculerError(`Resource Not found ${resourceUri} in dataset ${ctx.meta.dataset}`, 404, 'NOT_FOUND');
    }

    // Stored copies have the rights of the containers they are attached to
    if (
      webId !== 'system' &&
      !(await ctx.call('permissions.has', { uri: resourceUri, type: 'resource', mode: 'acl:Read', webId }))
    ) {
      throw new MoleculerError('Forbidden', 403, 'ACCESS_DENIED', { status: 'Forbidden' });
    }

    let result = await ctx.call('triplestore.query', {
      query: `
        ${await ctx.call('ontologies.getRdfPrefixes')}
        CONSTRUCT { ?s ?p ?o }
        WHERE { GRAPH <${resourceUri}> { ?s ?p ?o } }
      `,
      accept
    });

    if (accept === MIME_TYPES.JSON) {
      result = await ctx.call('jsonld.parser.frameAndEmbed', { input: result, rootNode: resourceUri, jsonContext });
    }

    return result;
  }
} satisfies ActionSchema;

export default Schema;
