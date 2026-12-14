type Check = { uri: string; type: 'resource' | 'container'; mode: string } | undefined;

const getResourceUri = (params: any) => params.resourceUri || params.resource?.id || params.resource?.['@id'];

const checks: Record<string, (params: any) => Check> = {
  'ldp.resource.get': params => ({ uri: getResourceUri(params), type: 'resource', mode: 'acl:Read' }),
  'ldp.resource.put': params => ({ uri: getResourceUri(params), type: 'resource', mode: 'acl:Update' }),
  'ldp.resource.patch': params => ({
    uri: params.resourceUri,
    type: 'resource',
    mode: params.triplesToRemove?.length > 0 ? 'acl:Update' : 'acl:Append'
  }),
  'ldp.resource.delete': params => ({ uri: params.resourceUri, type: 'resource', mode: 'acl:Delete' }),
  'ldp.container.get': params => ({ uri: params.containerUri, type: 'container', mode: 'acl:Read' }),
  'ldp.container.post': params => ({ uri: params.containerUri, type: 'container', mode: 'acl:Create' }),
  'ldp.container.delete': params => ({ uri: params.containerUri, type: 'container', mode: 'acl:Delete' }),
  'ldp.container.patch': params => ({
    uri: params.containerUri,
    type: 'container',
    mode: params.triplesToRemove?.length > 0 ? 'acl:Write' : 'acl:Append'
  })
};

/**
 * Check the permissions before the LDP actions are called, so that cached results are also checked.
 * Must be registered after the cacher middleware.
 */
const PermissionsMiddleware = () => ({
  name: 'PermissionsMiddleware',
  localAction: (next: any, action: any) => {
    const getCheck = checks[action.name];
    if (!getCheck) return next;

    return async (ctx: any) => {
      const webId = ctx.params.webId || ctx.meta.webId || 'anon';
      if (webId === 'system') return next(ctx);

      const { uri, type, mode } = getCheck(ctx.params)!;

      // Remote resources are not checked here (stored copies are checked by ldp.remote.getStored)
      if (await ctx.call('ldp.remote.isRemote', { resourceUri: uri })) return next(ctx);

      await ctx.call('permissions.check', { uri, type, mode, webId });

      return next(ctx);
    };
  }
});

export default PermissionsMiddleware;
