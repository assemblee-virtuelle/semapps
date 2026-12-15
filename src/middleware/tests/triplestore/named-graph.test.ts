import { ServiceBroker } from 'moleculer';
import ApiGatewayService from 'moleculer-web';
import { JsonLdService } from '@semapps/jsonld';
import { OntologiesService } from '@semapps/ontologies';
import { TripleStoreService } from '@semapps/triplestore';
import * as CONFIG from '../config.ts';
import { clearDataset } from '../utils.ts';

jest.setTimeout(20000);

let broker: ServiceBroker;

const graphUri = 'http://localhost:3000/resources/graph1';

beforeAll(async () => {
  broker = new ServiceBroker({ logger: { type: 'Console', options: { level: 'warn' } } });

  // @ts-expect-error
  broker.createService({ mixins: [JsonLdService], settings: { baseUri: CONFIG.HOME_URL } });
  broker.createService({
    mixins: [TripleStoreService],
    settings: {
      url: CONFIG.TRIPLESTORE_URL,
      user: CONFIG.TRIPLESTORE_USER,
      password: CONFIG.TRIPLESTORE_PASSWORD,
      mainDataset: CONFIG.MAIN_DATASET
    }
  });
  // @ts-expect-error
  broker.createService({ mixins: [ApiGatewayService] });
  // @ts-expect-error
  broker.createService({ mixins: [OntologiesService], settings: { settingsDataset: CONFIG.SETTINGS_DATASET } });

  await broker.start();
  await broker.call('triplestore.dataset.create', { dataset: CONFIG.MAIN_DATASET });
  await clearDataset(CONFIG.MAIN_DATASET);
});

afterAll(async () => {
  if (broker) await broker.stop();
});

describe('Named graphs', () => {
  test('Create an empty named graph', async () => {
    await expect(broker.call('triplestore.named-graph.exist', { uri: graphUri })).resolves.toBe(false);
    await broker.call('triplestore.named-graph.create', { uri: graphUri });
    await expect(broker.call('triplestore.named-graph.exist', { uri: graphUri })).resolves.toBe(true);
  });

  test('Cannot create a named graph twice', async () => {
    await expect(broker.call('triplestore.named-graph.create', { uri: graphUri })).rejects.toThrow();
  });

  test('Clear a named graph', async () => {
    await broker.call('triplestore.insert', {
      resource: `<${graphUri}> <http://www.w3.org/2000/01/rdf-schema#label> "Graph 1" .`,
      graphName: graphUri
    });

    await broker.call('triplestore.named-graph.clear', { uri: graphUri });

    await expect(broker.call('triplestore.query', { query: `ASK { GRAPH <${graphUri}> { ?s ?p ?o } }` })).resolves.toBe(
      false
    );
    await expect(broker.call('triplestore.named-graph.exist', { uri: graphUri })).resolves.toBe(true);
  });

  test('Delete a named graph', async () => {
    await broker.call('triplestore.named-graph.delete', { uri: graphUri });
    await expect(broker.call('triplestore.named-graph.exist', { uri: graphUri })).resolves.toBe(false);
  });

  test('Drop all removes named graphs', async () => {
    await broker.call('triplestore.named-graph.create', { uri: graphUri });
    await broker.call('triplestore.dropAll');
    await expect(broker.call('triplestore.named-graph.exist', { uri: graphUri })).resolves.toBe(false);
  });
});
