import rdf from '@rdfjs/data-model';
import type { ActionSchema } from 'moleculer';

import moleculer from 'moleculer';
const { Errors } = moleculer;

const { MoleculerError } = Errors;

function checkTriplesSubjectIsResource(triples: any, resourceUri: any) {
  for (const triple of triples) {
    switch (triple.subject.termType) {
      case 'NamedNode':
        // Ensure the subject is the same as the patched resource
        if (triple.subject.value !== resourceUri) {
          throw new MoleculerError('The SPARQL request must modify only the patched resource', 400, 'BAD_REQUEST');
        }
        break;
      case 'BlankNode':
        // Accept blank nodes, as they are necessarily linked to the patched resource
        break;
    }
  }
}

const Schema = {
  visibility: 'public',
  params: {
    resourceUri: {
      type: 'string'
    },
    triplesToAdd: {
      type: 'array',
      optional: true
    },
    triplesToRemove: {
      type: 'array',
      optional: true
    },
    skipInferenceCheck: {
      type: 'boolean',
      optional: true
    },
    webId: {
      type: 'string',
      optional: true
    }
  },
  async handler(ctx) {
    let { resourceUri, triplesToAdd, triplesToRemove, skipInferenceCheck, webId } = ctx.params;
    webId = webId || ctx.meta.webId || 'anon';

    if (await ctx.call('ldp.remote.isRemote', { resourceUri }))
      throw new MoleculerError('Remote resources cannot be patched', 403, 'FORBIDDEN');

    // const resourceExist = await ctx.call('ldp.resource.exist', { resourceUri, webId: 'system' });
    // if (!resourceExist) throw new MoleculerError('Resource not found', 404, 'FORBIDDEN');

    if (!triplesToAdd && !triplesToRemove)
      throw new MoleculerError('No triples to add or to remove', 400, 'BAD_REQUEST');

    if (webId !== 'system') {
      if (triplesToAdd) triplesToAdd = this.filterCreator(triplesToAdd, resourceUri);
      if (triplesToRemove) triplesToRemove = this.filterCreator(triplesToRemove, resourceUri);
    }

    // Build the SPARQL update
    const sparqlUpdate = {
      type: 'update',
      updates: []
    };

    if (triplesToRemove) {
      checkTriplesSubjectIsResource(triplesToRemove, resourceUri);
      // @ts-expect-error TS(2345): Argument of type '{ updateType: string; delete: { ... Remove this comment to see the full error message
      sparqlUpdate.updates.push({
        updateType: 'delete',
        delete: [{ type: 'graph', name: rdf.namedNode(resourceUri), triples: triplesToRemove }]
      });
    }

    if (triplesToAdd) {
      checkTriplesSubjectIsResource(triplesToAdd, resourceUri);
      // @ts-expect-error TS(2345): Argument of type '{ updateType: string; insert: { ... Remove this comment to see the full error message
      sparqlUpdate.updates.push({
        updateType: 'insert',
        insert: [{ type: 'graph', name: rdf.namedNode(resourceUri), triples: triplesToAdd }]
      });
    }

    await ctx.call('triplestore.update', {
      query: sparqlUpdate
    });

    const returnValues = {
      resourceUri,
      triplesAdded: triplesToAdd,
      triplesRemoved: triplesToRemove,
      skipInferenceCheck,
      webId,
      dataset: ctx.meta.dataset
    };

    if (this.broker.cacher) await ctx.call('ldp.cache.invalidateResource', { resourceUri, dataset: ctx.meta.dataset });

    if (!ctx.meta.skipEmitEvent) {
      ctx.emit('ldp.resource.patched', returnValues, { meta: { webId: null, dataset: null } });
    }

    return returnValues;
  }
} satisfies ActionSchema;

export default Schema;
