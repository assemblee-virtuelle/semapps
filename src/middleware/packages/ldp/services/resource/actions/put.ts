import { MIME_TYPES } from '@semapps/mime-types';
import type { ActionSchema } from 'moleculer';
import { cleanUndefined } from '../../../utils.ts';

import moleculer from 'moleculer';
const { Errors } = moleculer;

const { MoleculerError } = Errors;

const Schema = {
  visibility: 'public',
  params: {
    resource: {
      type: 'object'
    },
    webId: {
      type: 'string',
      optional: true
    },
    body: {
      type: 'string',
      optional: true
    },
    contentType: {
      type: 'string'
    }
  },
  async handler(ctx) {
    let { resource, contentType, body } = ctx.params;
    let { webId } = ctx.params;
    webId = webId || ctx.meta.webId || 'anon';
    let newData;

    // Remove undefined values as this may cause problems
    resource = resource && cleanUndefined(resource);

    const resourceUri = resource.id || resource['@id'];

    if (await ctx.call('ldp.remote.isRemote', { resourceUri }))
      throw new MoleculerError(
        `Remote resource ${resourceUri} cannot be modified (dataset: ${ctx.meta.dataset})`,
        403,
        'FORBIDDEN'
      );

    // Save the current data, to be able to send it through the event
    // If the resource does not exist, it will throw a 404 error
    const oldData = await ctx.call(
      'ldp.resource.get',
      {
        resourceUri,
        accept: MIME_TYPES.JSON,
        webId
      },
      {
        meta: {
          $cache: false
        }
      }
    );

    // Adds the default context, if it is missing
    if (contentType === MIME_TYPES.JSON && !resource['@context']) {
      resource = {
        '@context': await ctx.call('jsonld.context.get'),
        ...resource
      };
    }

    const oldTriples = await this.bodyToTriples(oldData, MIME_TYPES.JSON);
    let newTriples = await this.bodyToTriples(body || resource, contentType);

    // Only the server can set the creator
    if (webId !== 'system') {
      newTriples = [
        ...this.filterCreator(newTriples, resourceUri),
        ...oldTriples.filter(
          (triple: any) =>
            triple.subject.value === resourceUri && triple.predicate.value === 'http://purl.org/dc/terms/creator'
        )
      ];
    }

    newTriples = this.removeDuplicatedBlankNodes(newTriples);

    if (this.isSameGraph(oldTriples, newTriples)) {
      // If the exact same data have been posted, skip
      newData = oldData;
    } else {
      await ctx.call('triplestore.update', {
        query: `
          CLEAR GRAPH <${resourceUri}> ;
          INSERT DATA { GRAPH <${resourceUri}> { ${this.triplesToString(newTriples)} } }
        `
      });

      // Get the new data, with the same formatting as the old data
      // We skip the cache because it has not been invalidated yet
      newData = await ctx.call(
        'ldp.resource.get',
        {
          resourceUri,
          accept: MIME_TYPES.JSON,
          webId
        },
        {
          meta: {
            $cache: false
          }
        }
      );

      // Before the event, whose handlers may read the data again
      if (this.broker.cacher)
        await ctx.call('ldp.cache.invalidateResource', { resourceUri, dataset: ctx.meta.dataset });

      if (!ctx.meta.skipEmitEvent) {
        ctx.emit(
          'ldp.resource.updated',
          {
            resourceUri,
            oldData,
            newData,
            webId,
            dataset: ctx.meta.dataset
          },
          {
            meta: {
              webId: null,
              dataset: null
            }
          }
        );
      }
    }

    return {
      resourceUri,
      oldData,
      newData,
      webId
    };
  }
} satisfies ActionSchema;

export default Schema;
