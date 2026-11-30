---
title: SPARQL endpoint
---

This service allows you to offer a query-only [SPARQL](https://fr.wikipedia.org/wiki/SPARQL) endpoint, deployed
on the `/sparql` path. It channels all requests to the [TripleStoreService](./triplestore).

As the results cannot be filtered according to the permissions, this endpoint is only available to users with the
`acl:Control` right on the root container (for example the [superAdmins](./webacl)). In Pod provider config, each user can
query the endpoint of their own Pod.

## Dependencies

- [ApiGateway](https://moleculer.services/docs/0.14/moleculer-web.html)
- [TripleStoreService](triplestore)

## Install

```bash
$ yarn add @semapps/sparql-endpoint
```

## Usage

```js
const { SparqlEndpointService } = require('@semapps/sparql-endpoint');
const path = require('path');

module.exports = {
  mixins: [SparqlEndpointService],
  settings: {
    defaultAccept: 'text/turtle',
    podProvider: false
  }
};
```

| Property        | Type      | Default       | Description                                                  |
| --------------- | --------- | ------------- | ------------------------------------------------------------ |
| `defaultAccept` | `String`  | "text/turtle" | Format of the results. Can also be "application/ld+json".    |
| `podProvider`   | `Boolean` | false         | If true, the service will setup one SPARQL endpoint per POD. |
