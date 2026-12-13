import type { ServiceSchema } from 'moleculer';

/**
 * Give read access to everyone on the resources of the containers with the `publicRead` option
 * This option can be a function, for containers with both public and private resources
 */
const PublicAuthorizerSchema = {
  name: 'ldp.public-authorizer' as const,
  dependencies: ['permissions', 'ldp.registry'],
  async started() {
    await this.broker.call('permissions.addAuthorizer', { actionName: `${this.name}.hasPermission`, priority: 5 });
  },
  actions: {
    hasPermission: {
      async handler(ctx) {
        const { uri, type, mode } = ctx.params;
        if (type !== 'resource' || mode !== 'acl:Read') return undefined;

        const containerUri = await ctx.call('ldp.registry.getContainerUri', { resourceUri: uri });
        if (!containerUri) return (await this.isPublicCopy(ctx, uri)) || undefined;

        const { publicRead }: any = await ctx.call('ldp.registry.getByUri', { containerUri });
        const isPublic = typeof publicRead === 'function' ? await publicRead(uri, ctx) : publicRead;
        return isPublic === true || undefined;
      }
    }
  },
  methods: {
    // A stored copy of a remote resource is public if it is attached to a container with `publicRead: true`
    async isPublicCopy(ctx, uri: string) {
      if (!ctx.meta.dataset || !(await ctx.call('ldp.remote.isRemote', { resourceUri: uri }))) return false;
      for (const containerUri of await ctx.call('ldp.resource.getContainers', { resourceUri: uri })) {
        const registration: any = await ctx.call('ldp.registry.getByUri', { containerUri });
        if (registration?.publicRead === true) return true;
      }
      return false;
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
