import { MIME_TYPES } from '@semapps/mime-types';
import moleculerWeb from 'moleculer-web';
const E = moleculerWeb.Errors;
import type { ActionSchema } from 'moleculer';
import { hasType } from '../../../utils.ts';

const Schema = {
  visibility: 'public',
  params: {
    resourceUri: { type: 'string', optional: true },
    resource: { type: 'object', optional: true },
    webId: { type: 'string', optional: true },
    dataset: { type: 'string', optional: true }
  },
  async handler(ctx) {
    let { resourceUri, resource, webId, dataset } = ctx.params;

    if (!resource && !resourceUri) {
      throw new Error('You must provide the resourceUri or resource param');
    }

    if (!resource) {
      resource = await this.actions.getNetwork({ resourceUri, webId }, { parentCtx: ctx });
    }

    // Do not store Tombstone (throw 404 error)
    if (hasType(resource, 'Tombstone')) {
      throw new E.NotFoundError();
    }

    if (!resourceUri) {
      resourceUri = resource.id || resource['@id'];
    }

    if (!(await this.actions.isRemote({ resourceUri, dataset }, { parentCtx: ctx }))) {
      throw new Error(
        `The resourceUri param must be remote. Provided: ${resourceUri} (webId ${webId} / dataset ${dataset}))`
      );
    }

    // Adds the default context, if it is missing
    if (!resource['@context']) {
      resource = {
        '@context': await ctx.call('jsonld.context.get'),
        ...resource
      };
    }

    if (!dataset && this.settings.podProvider) {
      if (!webId) {
        throw new Error(`In Pod provider config, a webId or dataset param must be provided to ldp.remote.store`);
      }
      const account = await ctx.call('auth.account.findByWebId', { webId });
      dataset = account.username;
    }

    // Replace the existing copy (if it exists)
    await ctx.call('triplestore.update', {
      query: `DROP SILENT GRAPH <${resourceUri}> ; CREATE GRAPH <${resourceUri}>`,
      dataset
    });

    await ctx.call('triplestore.insert', {
      resource,
      graphName: resourceUri,
      contentType: MIME_TYPES.JSON,
      dataset
    });

    // Clear the cache before returning, even if no event is emitted, so that the stored resource is never stale
    await this.invalidateStored(resourceUri);
    if (this.broker.cacher) await ctx.call('ldp.cache.invalidateResource', { resourceUri, dataset });

    if (!ctx.meta.skipEmitEvent) {
      ctx.emit('ldp.remote.stored', { resourceUri, resource, dataset, webId }, { meta: { webId: null, dataset } });
    }

    return resource;
  }
} satisfies ActionSchema;

export default Schema;
