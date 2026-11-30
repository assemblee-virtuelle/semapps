// Read all .env* files in the root folder and add them to process.env
// See https://github.com/kerimdzhanov/dotenv-flow for more details
import { config } from 'dotenv-flow';

config();

export const HOME_URL = process.env.SEMAPPS_HOME_URL;
export const SPARQL_ENDPOINT = process.env.SEMAPPS_SPARQL_ENDPOINT;
export const MAIN_DATASET = process.env.SEMAPPS_MAIN_DATASET;
export const SETTINGS_DATASET = process.env.SEMAPPS_SETTINGS_DATASET;
export const JENA_USER = process.env.SEMAPPS_JENA_USER;
export const JENA_PASSWORD = process.env.SEMAPPS_JENA_PASSWORD;
export const ACTIVATE_CACHE = process.env.SEMAPPS_ACTIVATE_CACHE === 'true';
export const FUSEKI_BASE = process.env.FUSEKI_BASE;
// Query Fuseki as system, to check that the permissions don't depend on its ACL checks
export const IGNORE_ACL = process.env.SEMAPPS_TRIPLESTORE_IGNORE_ACL === 'true';

export default {
  HOME_URL: process.env.SEMAPPS_HOME_URL,
  SPARQL_ENDPOINT: process.env.SEMAPPS_SPARQL_ENDPOINT,
  MAIN_DATASET: process.env.SEMAPPS_MAIN_DATASET,
  SETTINGS_DATASET: process.env.SEMAPPS_SETTINGS_DATASET,
  JENA_USER: process.env.SEMAPPS_JENA_USER,
  JENA_PASSWORD: process.env.SEMAPPS_JENA_PASSWORD,
  ACTIVATE_CACHE: process.env.SEMAPPS_ACTIVATE_CACHE === 'true',
  FUSEKI_BASE: process.env.FUSEKI_BASE,
  IGNORE_ACL: process.env.SEMAPPS_TRIPLESTORE_IGNORE_ACL === 'true'
};
