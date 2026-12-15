---
title: Sync
---

Tools to synchronize data between servers.

## Middlewares

- [ObjectsWatcherMiddleware](objects-watcher.md)

## Services

- [SynchronizerService](synchronizer.md)

## Install

```bash
$ yarn add @semapps/sync
```

## Use cases

### I want to synchronize data which have been shared specifically with some users

The Pod provider will need to install the [WatcherMiddleware](./objects-watcher.md).

When a user is being given `acl:Read` rights on a resource, an activity of type `Announce > Create` is automatically sent to them.

When this shared resource is updated or deleted, an activity of type `Announce > Update` or `Announce > Delete` is sent to all users who have `acl:Read` rights.

The recipients will synchronize the data received thanks to the `SynchronizerService`.
