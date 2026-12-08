import type { ServiceSchema } from 'moleculer';
import { cleanCacheByUri, getDatasetFromUri } from '../../utils.ts';

/**
 * Give read access to everyone on the resources of the containers with the `publicRead` option
 * This option can be a function, for containers with both public and private resources
 */
const PublicAuthorizerSchema = {
  name: 'ldp.public-authorizer' as const,
  settings: {
    baseUrl: null,
    podProvider: false
  },
  dependencies: ['permissions', 'ldp.registry', 'ldp.resource'],
  async started() {
    await this.broker.call('permissions.addAuthorizer', { actionName: `${this.name}.hasPermission`, priority: 5 });
  },
  actions: {
    hasPermission: {
      async handler(ctx) {
        const { uri, type, mode } = ctx.params;
        if (type !== 'resource' || mode !== 'acl:Read' || !uri.startsWith(this.settings.baseUrl)) return undefined;

        const containerUri = await this.actions.getContainerUri({ resourceUri: uri }, { parentCtx: ctx });
        if (!containerUri) return undefined;

        const { publicRead }: any = await ctx.call('ldp.registry.getByUri', { containerUri });
        const isPublic = typeof publicRead === 'function' ? await publicRead(uri, ctx) : publicRead;
        return isPublic === true || undefined;
      }
    },
    getContainerUri: {
      visibility: 'private',
      cache: { keys: ['resourceUri'] },
      async handler(ctx) {
        const { resourceUri } = ctx.params;
        const dataset = this.settings.podProvider ? getDatasetFromUri(resourceUri) : undefined;
        if (dataset && !(await ctx.call('triplestore.dataset.exist', { dataset }))) return null;

        const [containerUri]: string[] = await ctx.call('ldp.resource.getContainers', { resourceUri, dataset });
        // Not cached if null (the resource may not be attached yet)
        return containerUri || null;
      }
    }
  },
  events: {
    'ldp.resource.deleted': {
      async handler(ctx: any) {
        if (this.broker.cacher) {
          await cleanCacheByUri(this.broker.cacher, `${this.name}.getContainerUri`, ctx.params.resourceUri);
        }
      }
    }
  }
} satisfies ServiceSchema;

export default PublicAuthorizerSchema;

declare global {
  export namespace Moleculer {
    export interface AllServices {
      [PublicAuthorizerSchema.name]: typeof PublicAuthorizerSchema;
    }
  }
}
