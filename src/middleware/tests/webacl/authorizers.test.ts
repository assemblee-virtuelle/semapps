import urlJoin from 'url-join';
import { MIME_TYPES } from '@semapps/mime-types';
import * as CONFIG from '../config.ts';
import initialize from './initialize.ts';

jest.setTimeout(20000);
let broker: any;

describe('Permissions checked by the authorizers', () => {
  const owner = 'http://a/user';
  const other = 'http://b/user';
  // The dataset is not cleared between runs
  const runId = Date.now();
  const privateContainerUri = urlJoin(CONFIG.HOME_URL!, `private-${runId}`);
  const remoteUri = `http://remote.example/notes/${runId}`;
  let resourceUri: string;

  beforeAll(async () => {
    broker = await initialize();

    for (const containerUri of [privateContainerUri, `${privateContainerUri}2`]) {
      await broker.call('ldp.container.create', {
        containerUri,
        options: {
          permissions: {
            user: { uri: owner, read: true, write: true, control: true },
            default: { user: { uri: owner, read: true, write: true, control: true } }
          }
        },
        webId: 'system'
      });
    }

    resourceUri = await broker.call(
      'ldp.container.post',
      {
        containerUri: privateContainerUri,
        resource: {
          '@context': { '@vocab': 'http://virtual-assembly.org/ontologies/pair#' },
          '@type': 'Project',
          label: 'myProject'
        },
        contentType: MIME_TYPES.JSON
      },
      { meta: { webId: owner } }
    );
    // New resources can be read by anyone by default
    await broker.call('webacl.resource.deleteAllRights', { resourceUri });
    await broker.call('webacl.resource.addRights', {
      resourceUri,
      additionalRights: { user: { uri: owner, read: true, write: true, control: true } },
      webId: 'system'
    });

    await broker.call('ldp.remote.store', {
      resource: { '@id': remoteUri, '@type': 'https://www.w3.org/ns/activitystreams#Note' },
      webId: 'system'
    });
  });

  afterAll(async () => {
    await broker.stop();
  });

  test('A container can only be read with the read right', async () => {
    await expect(
      broker.call('ldp.container.get', { containerUri: privateContainerUri, accept: MIME_TYPES.JSON, webId: owner })
    ).resolves.toMatchObject({ '@id': privateContainerUri });
    await expect(
      broker.call('ldp.container.get', { containerUri: privateContainerUri, accept: MIME_TYPES.JSON, webId: other })
    ).rejects.toMatchObject({ code: 403 });
    await expect(
      broker.call('ldp.container.get', { containerUri: privateContainerUri, accept: MIME_TYPES.JSON, webId: 'anon' })
    ).rejects.toMatchObject({ code: 403 });
  });

  test('A container can only be deleted with the write right', async () => {
    await expect(
      broker.call('ldp.container.delete', { containerUri: `${privateContainerUri}2`, webId: other })
    ).rejects.toMatchObject({ code: 403 });
    await expect(
      broker.call('ldp.container.exist', { containerUri: `${privateContainerUri}2`, webId: 'system' })
    ).resolves.toBe(true);

    await broker.call('ldp.container.delete', { containerUri: `${privateContainerUri}2`, webId: owner });
    await expect(
      broker.call('ldp.container.exist', { containerUri: `${privateContainerUri}2`, webId: 'system' })
    ).resolves.toBe(false);
  });

  test('A stored remote resource has the rights of the containers it is attached to', async () => {
    await expect(
      broker.call('ldp.remote.getStored', { resourceUri: remoteUri, accept: MIME_TYPES.JSON, webId: 'system' })
    ).resolves.toMatchObject({ '@id': remoteUri });
    await expect(
      broker.call('ldp.remote.getStored', { resourceUri: remoteUri, accept: MIME_TYPES.JSON, webId: owner })
    ).rejects.toMatchObject({ code: 403 });

    await broker.call('ldp.container.attach', {
      containerUri: privateContainerUri,
      resourceUri: remoteUri,
      webId: 'system'
    });

    await expect(
      broker.call('ldp.remote.getStored', { resourceUri: remoteUri, accept: MIME_TYPES.JSON, webId: owner })
    ).resolves.toMatchObject({ '@id': remoteUri });
    await expect(
      broker.call('ldp.remote.getStored', { resourceUri: remoteUri, accept: MIME_TYPES.JSON, webId: other })
    ).rejects.toMatchObject({ code: 403 });
  });

  test('The SPARQL endpoint can only be queried by those who control the root container', async () => {
    const query = 'ASK WHERE { GRAPH ?g { ?s ?p ?o } }';
    await expect(
      broker.call('sparqlEndpoint.query', { query, accept: MIME_TYPES.JSON }, { meta: { webId: other } })
    ).rejects.toMatchObject({ code: 403 });
    await expect(
      broker.call('sparqlEndpoint.query', { query, accept: MIME_TYPES.JSON }, { meta: { webId: 'anon' } })
    ).rejects.toMatchObject({ code: 403 });

    await broker.call('webacl.resource.addRights', {
      resourceUri: CONFIG.HOME_URL,
      additionalRights: { user: { uri: owner, read: true, write: true, control: true } },
      webId: 'system'
    });

    await expect(
      broker.call('sparqlEndpoint.query', { query, accept: MIME_TYPES.JSON }, { meta: { webId: owner } })
    ).resolves.toBe(true);
  });
});
