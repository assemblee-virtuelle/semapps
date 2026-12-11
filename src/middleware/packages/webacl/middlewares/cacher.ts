import { AsyncLocalStorage } from 'node:async_hooks';
import moleculer from 'moleculer';
const { Cachers } = moleculer;

let cacher: any;
let brokerCacher: any;

const INDEX_PREFIX = 'index:';
const GENERATION_PREFIX = 'generation:';

// Generations of the indexes read by the action being computed
const computing = new AsyncLocalStorage<Map<string, string | null>>();

/**
 * Return the index of a cache key, made of the action name and the first key param (if it is an URI).
 * For example, the key `ldp.resource.get:https://example.org/alice|application/ld+json` is indexed in
 * `ldp.resource.get:https://example.org/alice`.
 */
const getIndexName = (key: string) => {
  const separatorIndex = key.indexOf(':');
  if (separatorIndex === -1) return undefined;
  const actionName = key.slice(0, separatorIndex);
  const firstParam = key.slice(separatorIndex + 1).split('|')[0];
  if (!firstParam.startsWith('http://') && !firstParam.startsWith('https://')) return undefined;
  return `${INDEX_PREFIX}${actionName}:${firstParam}`;
};

/**
 * Keep track of the keys cached for each action and URI, so that they can be deleted directly by
 * `cleanByUri`. Moleculer's `clean` scans all the keys of the cache, which is very costly on a big cache
 * (with Redis, each pattern means one SCAN round trip per 100 keys).
 */
const addIndex = (cacher: any) => {
  const isRedis = !!cacher.client;
  const memoryIndexes = new Map<string, Set<string>>();
  const memoryGenerations = new Map<string, string>();

  // Incremented each time the keys of an index are cleaned
  cacher.getGeneration = async (indexName: string) =>
    isRedis
      ? cacher.client.get(cacher.prefix + GENERATION_PREFIX + indexName)
      : (memoryGenerations.get(indexName) ?? null);

  const originalSet = cacher.set.bind(cacher);
  cacher.set = async (key: string, data: any, ttl?: number) => {
    // The serializer of the Redis cacher crashes the process on undefined
    if (data === undefined) return;
    // Copied now, as the caller may modify the result during the awaits below (e.g. DereferenceMixin)
    if (isRedis) data = cacher.serializer.deserialize(cacher.serializer.serialize(data));
    const indexName = getIndexName(key);
    const generations = computing.getStore();
    // Don't cache a result computed before the resource was modified
    if (indexName && generations?.has(indexName)) {
      if ((await cacher.getGeneration(indexName)) !== generations.get(indexName)) return;
    }
    const result = await originalSet(key, data, ttl);
    if (indexName) {
      if (isRedis) {
        const indexKey = cacher.prefix + indexName;
        const indexTtl = ttl ?? cacher.opts.ttl;
        const pipeline = cacher.client.pipeline().sadd(indexKey, key);
        // The index must live at least as long as the keys it contains
        if (indexTtl) pipeline.expire(indexKey, indexTtl);
        await pipeline.exec();
      } else {
        if (!memoryIndexes.has(indexName)) memoryIndexes.set(indexName, new Set());
        memoryIndexes.get(indexName)!.add(key);
      }
      // Moleculer doesn't wait for the set, so a clean may have run before the key was indexed
      if (generations?.has(indexName)) {
        if ((await cacher.getGeneration(indexName)) !== generations.get(indexName)) await cacher.del(key);
      }
    }
    return result;
  };

  /** Delete the keys cached by an action for a given URI (whatever the other key params) */
  cacher.cleanByUri = async (actionName: string, uri: string) => {
    const indexName = `${INDEX_PREFIX}${actionName}:${uri}`;
    if (isRedis) {
      const indexKey = cacher.prefix + indexName;
      const generationKey = cacher.prefix + GENERATION_PREFIX + indexName;
      // Incremented before reading the index: a key indexed after this read will see the new generation
      const pipeline = cacher.client.pipeline().incr(generationKey);
      if (cacher.opts.ttl) pipeline.expire(generationKey, cacher.opts.ttl);
      await pipeline.exec();
      const keys: string[] = await cacher.client.smembers(indexKey);
      if (keys.length > 0) {
        await cacher.client
          .pipeline()
          .srem(indexKey, ...keys)
          .del(...keys.map(key => cacher.prefix + key))
          .exec();
      }
    } else {
      memoryGenerations.set(indexName, String(Number(memoryGenerations.get(indexName) || 0) + 1));
      const keys = memoryIndexes.get(indexName);
      if (keys?.size) await cacher.del([...keys]);
      memoryIndexes.delete(indexName);
    }
  };
};

// It has been suggested to put this middleware in Moleculer core code:
// https://github.com/moleculerjs/moleculer/issues/892
const CacherMiddleware = (opts: any) => ({
  name: 'CacherMiddleware',

  created(broker: any) {
    if (opts) {
      // @ts-expect-error TS(2339): Property 'resolve' does not exist on type 'typeof ... Remove this comment to see the full error message
      broker.cacher = Cachers.resolve(opts);
      broker.cacher.init(broker);
      addIndex(broker.cacher);
      brokerCacher = broker.cacher;
      cacher = broker.cacher.middleware();
    }
  },

  // TODO see why this is not called by Moleculer
  // async stopped(broker) {
  //   if (opts) {
  //     await broker.cacher.close();
  //   }
  // },
  localAction(next: any, action: any) {
    if (cacher && action.cache) {
      const { keys, keygen, enabled } = typeof action.cache === 'object' ? action.cache : ({} as any);

      // Remember the generation of the index before computing the result, so that the result is not
      // cached if the resource is modified meanwhile (Moleculer would put it in cache after the invalidation)
      const nextWithGeneration = async (ctx: any) => {
        const generations = computing.getStore();
        const indexName = getIndexName(brokerCacher.getCacheKey(action.name, ctx.params, ctx.meta, keys, keygen));
        if (generations && indexName) generations.set(indexName, await brokerCacher.getGeneration(indexName));
        return next(ctx);
      };

      // Moleculer doesn't wait for an async `enabled` function, so the cache would always be enabled
      const cachedAction = cacher.localAction(
        nextWithGeneration,
        typeof enabled === 'function' ? { ...action, cache: { ...action.cache, enabled: true } } : action
      );
      return async (ctx: any) => {
        if (typeof enabled === 'function' && !(await enabled.call(ctx.service, ctx))) return next(ctx);
        return computing.run(new Map(), () => cachedAction(ctx));
      };
    }
    return next;
  }
});

export default CacherMiddleware;
