import Redis from 'ioredis';
import { MIME_TYPES } from '@semapps/mime-types';
import initialize from './initialize.ts';

jest.setTimeout(20000);

const REDIS_URL = 'redis://localhost:6379/5';

const remoteProject = (resourceUri: string, label: string) => ({
  '@context': { '@vocab': 'http://virtual-assembly.org/ontologies/pair#' },
  '@id': resourceUri,
  '@type': 'Project',
  label
});

describe.each([
  ['memory', true],
  ['Redis', { type: 'Redis', options: { prefix: 'test-cache', redis: REDIS_URL } }]
])('Cache index with a %s cacher', (cacherType, cacherConfig) => {
  let broker: any;
  const resourceUri = 'https://remote.example/projects/indexed';
  const otherUri = `${resourceUri}-2`;

  const getStored = (uri: string) =>
    broker.call('ldp.remote.getStored', { resourceUri: uri, accept: MIME_TYPES.JSON, webId: 'system' });

  beforeAll(async () => {
    if (cacherType === 'Redis') {
      const redis = new Redis(REDIS_URL);
      await redis.flushdb();
      redis.disconnect();
    }
    broker = await initialize(cacherConfig as any);
    await broker.call('ldp.remote.store', { resource: remoteProject(resourceUri, 'Project'), webId: 'system' });
    await broker.call('ldp.remote.store', { resource: remoteProject(otherUri, 'Other project'), webId: 'system' });
  });

  afterAll(async () => {
    if (broker) await broker.stop();
  });

  test('Cached keys are indexed by action and URI', async () => {
    await getStored(resourceUri);
    await getStored(otherUri);

    if (cacherType === 'Redis') {
      const keys = await broker.cacher.client.smembers(`test-cache-index:ldp.remote.getStored:${resourceUri}`);
      expect(keys).toHaveLength(1);
      expect(keys[0]).toMatch(new RegExp(`^ldp\\.remote\\.getStored:${resourceUri}\\|`));
      await expect(broker.cacher.client.exists(`test-cache-${keys[0]}`)).resolves.toBe(1);
    }
  });

  test('cleanByUri deletes the keys of this URI only, without scanning the cache', async () => {
    const scanSpy = broker.cacher.client ? jest.spyOn(broker.cacher.client, 'scanStream') : undefined;

    await broker.cacher.cleanByUri('ldp.remote.getStored', resourceUri);

    if (scanSpy) {
      expect(scanSpy).not.toHaveBeenCalled();
      scanSpy.mockRestore();
    }

    // Change both resources behind the back of the LDP services, to know if the cache is used
    await broker.call('triplestore.update', {
      query: `
        PREFIX pair: <http://virtual-assembly.org/ontologies/pair#>
        DELETE { GRAPH ?s { ?s pair:label ?label } }
        INSERT { GRAPH ?s { ?s pair:label "Changed" } }
        WHERE { GRAPH ?s { ?s pair:label ?label } FILTER(?s IN (<${resourceUri}>, <${otherUri}>)) }
      `
    });

    expect((await getStored(resourceUri))['pair:label']).toBe('Changed');
    expect((await getStored(otherUri))['pair:label']).toBe('Other project');
  });

  test('ldp.cache.invalidateResource uses the index', async () => {
    const scanSpy = broker.cacher.client ? jest.spyOn(broker.cacher.client, 'scanStream') : undefined;

    await broker.call('ldp.cache.invalidateResource', { resourceUri: otherUri });

    if (scanSpy) {
      expect(scanSpy).not.toHaveBeenCalled();
      scanSpy.mockRestore();
    }
    expect((await getStored(otherUri))['pair:label']).toBe('Changed');
  });

  test('A result computed before an invalidation is not cached', async () => {
    const uri = 'https://remote.example/slow';
    let value = 'old';
    let gate: Promise<void> | undefined;
    let open: () => void = () => {};

    broker.createService({
      name: 'slow',
      actions: {
        get: {
          cache: { keys: ['resourceUri'] },
          async handler() {
            const result = value;
            if (gate) await gate;
            return result;
          }
        }
      }
    });
    await broker.waitForServices('slow');

    gate = new Promise<void>(resolve => (open = resolve));
    const pending = broker.call('slow.get', { resourceUri: uri });
    await new Promise(resolve => setTimeout(resolve, 100));

    // The resource is modified while the old value is being computed
    value = 'new';
    await broker.cacher.cleanByUri('slow.get', uri);
    gate = undefined;
    open();

    await expect(pending).resolves.toBe('old');
    await expect(broker.call('slow.get', { resourceUri: uri })).resolves.toBe('new');
  });

  test('Changing the result just after the call does not change the cached value', async () => {
    // The memory cacher keeps a reference to the result
    if (cacherType !== 'Redis') return;

    broker.createService({
      name: 'mutable',
      actions: {
        get: {
          cache: { keys: ['resourceUri'] },
          handler(ctx: any) {
            return { '@context': 'https://example.org/context.json', id: ctx.params.resourceUri };
          }
        }
      }
    });
    await broker.waitForServices('mutable');

    const uri = 'https://remote.example/mutable';
    const result = await broker.call('mutable.get', { resourceUri: uri });
    delete result['@context'];
    await new Promise(resolve => setTimeout(resolve, 100));

    await expect(broker.call('mutable.get', { resourceUri: uri })).resolves.toHaveProperty('@context');
  });

  test('An async enabled function is awaited', async () => {
    let calls = 0;
    broker.createService({
      name: 'conditional',
      actions: {
        get: {
          cache: {
            async enabled(ctx: any) {
              return ctx.params.resourceUri.endsWith('/cached');
            },
            keys: ['resourceUri']
          },
          handler() {
            calls += 1;
            return calls;
          }
        }
      }
    });
    await broker.waitForServices('conditional');

    for (const uri of ['https://remote.example/cached', 'https://remote.example/not-cached']) {
      await broker.call('conditional.get', { resourceUri: uri });
      // Moleculer doesn't wait for the result to be cached
      await new Promise(resolve => setTimeout(resolve, 100));
      await broker.call('conditional.get', { resourceUri: uri });
    }
    expect(calls).toBe(3);
  });
});
