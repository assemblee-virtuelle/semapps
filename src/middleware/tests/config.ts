// Read all .env* files in the root folder and add them to process.env
// See https://github.com/kerimdzhanov/dotenv-flow for more details
import { config } from 'dotenv-flow';

config();

export const HOME_URL = process.env.SEMAPPS_HOME_URL;
export const TRIPLESTORE_URL = process.env.SEMAPPS_TRIPLESTORE_URL;
export const TRIPLESTORE_USER = process.env.SEMAPPS_TRIPLESTORE_USER;
export const TRIPLESTORE_PASSWORD = process.env.SEMAPPS_TRIPLESTORE_PASSWORD;
export const MAIN_DATASET = process.env.SEMAPPS_MAIN_DATASET;
export const SETTINGS_DATASET = process.env.SEMAPPS_SETTINGS_DATASET;
export const ACTIVATE_CACHE = process.env.SEMAPPS_ACTIVATE_CACHE === 'true';

export default {
  HOME_URL: process.env.SEMAPPS_HOME_URL,
  TRIPLESTORE_URL: process.env.SEMAPPS_TRIPLESTORE_URL,
  TRIPLESTORE_USER: process.env.SEMAPPS_TRIPLESTORE_USER,
  TRIPLESTORE_PASSWORD: process.env.SEMAPPS_TRIPLESTORE_PASSWORD,
  MAIN_DATASET: process.env.SEMAPPS_MAIN_DATASET,
  SETTINGS_DATASET: process.env.SEMAPPS_SETTINGS_DATASET,
  ACTIVATE_CACHE: process.env.SEMAPPS_ACTIVATE_CACHE === 'true'
};
