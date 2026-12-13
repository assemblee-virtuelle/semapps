import jwtDecode from 'jwt-decode';
import { Plugin } from '../types';
import fetchTypeIndexContainers from '../utils/fetchTypeIndexContainers';
import mergeContainers from '../utils/mergeContainers';

/**
 * Plugin to add type indexes to the user containers, by fetching the them.
 *
 * Requires the `configureUserStorage` plugin.
 *
 * @returns {Configuration} The configuration with the data registrations added to `dataServers.user.containers`
 */
const fetchTypeIndexes = (): Plugin => ({
  name: 'fetchTypeIndexes',
  transformConfig: async config => {
    const token = localStorage.getItem('token');

    // If the user is logged in
    if (token) {
      const payload: { [k: string]: string | number } = jwtDecode(token);
      const webId = (payload.webId as string) || (payload.webid as string); // Currently we must deal with both formats

      if (!config.dataServers[webId])
        throw new Error(`You must configure the user storage first with the configureUserStorage plugin`);

      const { json: user } = await config.httpClient(webId);
      const containers = await fetchTypeIndexContainers(user, config.dataServers[webId].baseUrl, config.httpClient);

      if (containers.length > 0) {
        const newConfig = { ...config };
        newConfig.dataServers[webId].containers = mergeContainers(newConfig.dataServers[webId].containers, containers);
        return newConfig;
      }
    }

    return config;
  }
});

export default fetchTypeIndexes;
