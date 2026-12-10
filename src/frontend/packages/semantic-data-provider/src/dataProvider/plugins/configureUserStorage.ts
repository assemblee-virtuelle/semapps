import jwtDecode from 'jwt-decode';
import urlJoin from 'url-join';
import { Plugin } from '../types';
import { getPodBaseUrl } from '../utils/fetchPodServer';

/**
 * Adds `dataServers.user` properties to configuration (baseUrl, sparqlEndpoint, proxyUrl, ...).
 */
const configureUserStorage = (): Plugin => ({
  name: 'configureUserStorage',
  transformConfig: async config => {
    const token = localStorage.getItem('token');

    // If the user is logged in
    if (token) {
      const payload: { [k: string]: string | number } = jwtDecode(token);
      const webId = (payload.webId as string) || (payload.webid as string); // Currently we must deal with both formats
      const { json: user } = await config.httpClient(webId);

      if (user) {
        const newConfig = { ...config };

        // The user's Pod must be the only auth server, otherwise its proxy would not be used
        Object.values(newConfig.dataServers).forEach(server => delete server.authServer);

        newConfig.dataServers[webId] = {
          pod: true,
          default: true,
          authServer: true,
          baseUrl: getPodBaseUrl(webId, user),
          sparqlEndpoint: user.endpoints?.['void:sparqlEndpoint'] || urlJoin(webId, 'sparql'),
          proxyUrl: user.endpoints?.proxyUrl,
          containers: []
        };

        if (!newConfig.jsonContext) {
          newConfig.jsonContext = [
            'https://www.w3.org/ns/activitystreams',
            urlJoin(new URL(webId).origin, '/.well-known/context.jsonld')
          ];
        }

        return newConfig;
      }
    }

    // Nothing to change
    return config;
  }
});

export default configureUserStorage;
