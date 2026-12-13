---
title: Dataset
---

This service allows you to manage the datasets of the triplestore, through the Fuseki HTTP API.

## Features

- Create datasets, or check if they already exist
- Generate compressed backups of a given dataset
- Delete datasets

## Actions

The following service actions are available:

### `exist`

Check if a dataset already exists.

##### Parameters

| Property  | Type     | Default      | Description         |
| --------- | -------- | ------------ | ------------------- |
| `dataset` | `String` | **required** | Name of the dataset |

##### Return

True if the dataset exists

### `list`

Return a list of all existing datasets.

##### Return

An array with the names of all existing datasets.

### `create`

Create a dataset if it doesn't already exist.

##### Parameters

| Property  | Type     | Default      | Description         |
| --------- | -------- | ------------ | ------------------- |
| `dataset` | `String` | **required** | Name of the dataset |

### `backup`

Generate a compressed backup of all the triples in the dataset (through the [Fuseki protocol](https://jena.apache.org/documentation/fuseki2/fuseki-server-protocol.html)), in the `backups` directory of the triplestore.

##### Parameters

| Property  | Type     | Default      | Description         |
| --------- | -------- | ------------ | ------------------- |
| `dataset` | `String` | **required** | Name of the dataset |

### `waitForTaskCompletion`

Wait for a task of the triplestore (like a backup) to be completed.

##### Parameters

| Property | Type     | Default      | Description    |
| -------- | -------- | ------------ | -------------- |
| `taskId` | `String` | **required** | ID of the task |

### `delete`

Delete a dataset and all its data.

##### Parameters

| Property           | Type      | Default      | Description         |
| ------------------ | --------- | ------------ | ------------------- |
| `dataset`          | `String`  | **required** | Name of the dataset |
| `iKnowWhatImDoing` | `Boolean` | **required** | Must be `true`      |
