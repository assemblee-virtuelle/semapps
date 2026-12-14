import rdf from '@rdfjs/data-model';
import { MIME_TYPES } from '@semapps/mime-types';
import type { ActionSchema } from 'moleculer';

import moleculer from 'moleculer';
const { Errors } = moleculer;

const { MoleculerError } = Errors;

const Schema = {
  visibility: 'public',
  params: {
    resource: 'object',
    webId: {
      type: 'string',
      optional: true
    },
    contentType: {
      type: 'string'
    }
  },
  async handler(ctx) {
    let { resource, contentType, body } = ctx.params;
    const webId = ctx.params.webId || ctx.meta.webId || 'anon';
    const resourceUri = resource.id || resource['@id'];

    if (await ctx.call('ldp.remote.isRemote', { resourceUri }))
      throw new MoleculerError('Remote resources cannot be created', 403, 'FORBIDDEN');

    const { controlledActions } = {
      ...(await ctx.call('ldp.registry.getByUri', { resourceUri })),
      ...ctx.params
    };

    const resourceExist = await ctx.call('ldp.resource.exist', { resourceUri, webId });
    if (resourceExist) {
      throw new MoleculerError(`A resource already exist with URI ${resourceUri}`, 400, 'BAD_REQUEST');
    }

    // Adds the default context, if it is missing
    if (contentType === MIME_TYPES.JSON && !resource['@context']) {
      resource = {
        '@context': await ctx.call('jsonld.context.get'),
        ...resource
      };
    }

    if (contentType !== MIME_TYPES.JSON && !resource.body)
      throw new MoleculerError('The resource must contain a body member (a string)', 400, 'BAD_REQUEST');

    let newTriples = await this.bodyToTriples(body || resource, contentType);
    if (webId !== 'system') {
      newTriples = this.filterCreator(newTriples, resourceUri);
      if (webId.startsWith('http')) {
        newTriples.push(
          rdf.quad(rdf.namedNode(resourceUri), rdf.namedNode('http://purl.org/dc/terms/creator'), rdf.namedNode(webId))
        );
      }
    }

    newTriples = this.removeDuplicatedBlankNodes(newTriples);

    // The graph is created explicitly, so that it exists even without triples
    await ctx.call('triplestore.update', {
      query: `
        CREATE GRAPH <${resourceUri}> ;
        INSERT DATA { GRAPH <${resourceUri}> { ${this.triplesToString(newTriples)} } }
      `
    });

    // TODO See if using controlledAction is still necessary now blank nodes are automatically detected
    const newData = await ctx.call(
      (controlledActions && controlledActions.get) || 'ldp.resource.get',
      {
        resourceUri,
        accept: MIME_TYPES.JSON,
        webId
      },
      { meta: { $cache: false } }
    );

    const returnValues = {
      resourceUri,
      newData,
      webId,
      dataset: ctx.meta.dataset
    };

    if (!ctx.meta.skipEmitEvent) {
      ctx.emit('ldp.resource.created', returnValues, { meta: { webId: null, dataset: null } });
    }

    return returnValues;
  }
} satisfies ActionSchema;

export default Schema;
