import {createConnectedLdoDataset as $fj9kP$createConnectedLdoDataset} from "@ldo/connected";
import {solidConnectedPlugin as $fj9kP$solidConnectedPlugin} from "@ldo/connected-solid";
import $fj9kP$speakingurl from "speakingurl";
import $fj9kP$jsonld from "jsonld";
import $fj9kP$rdfjsdatamodel from "@rdfjs/data-model";
import {Generator as $fj9kP$Generator} from "sparqljs";
import $fj9kP$cryptojsmd5 from "crypto-js/md5";
import {fetchUtils as $fj9kP$fetchUtils, useDataProvider as $fj9kP$useDataProvider, DataProviderContext as $fj9kP$DataProviderContext, useRecordContext as $fj9kP$useRecordContext, useGetList as $fj9kP$useGetList, ArrayInput as $fj9kP$ArrayInput, SimpleFormIterator as $fj9kP$SimpleFormIterator, TextInput as $fj9kP$TextInput} from "react-admin";
import $fj9kP$urljoin from "url-join";
import {capitalCase as $fj9kP$capitalCase} from "change-case";
import $fj9kP$jwtdecode from "jwt-decode";
import $fj9kP$httplinkheader from "http-link-header";
import $fj9kP$react, {useState as $fj9kP$useState, useEffect as $fj9kP$useEffect, useMemo as $fj9kP$useMemo, useCallback as $fj9kP$useCallback, useContext as $fj9kP$useContext} from "react";
import {jsx as $fj9kP$jsx, Fragment as $fj9kP$Fragment, jsxs as $fj9kP$jsxs} from "react/jsx-runtime";
import {makeStyles as $fj9kP$makeStyles} from "tss-react/mui";





const $eadae1e342076a7b$var$fetchResource = async (resourceUri, config)=>{
    const { httpClient: httpClient, jsonContext: jsonContext } = config;
    let { json: data } = await httpClient(resourceUri);
    if (!data) throw new Error(`Not a valid JSON: ${resourceUri}`);
    data.id = data.id || data['@id'];
    // We compact only if the context is different between the frontend and the middleware
    // TODO deep compare if the context is an object
    if (data['@context'] !== jsonContext) data = await (0, $fj9kP$jsonld).compact(data, jsonContext);
    return data;
};
var $eadae1e342076a7b$export$2e2bcd8739ae039 = $eadae1e342076a7b$var$fetchResource;


const $4861cda99f97e87d$var$getOneMethod = (config)=>async (resourceId, params)=>{
        const { resources: resources } = config;
        const dataModel = resources[resourceId];
        if (!dataModel) throw new Error(`Resource ${resourceId} is not mapped in resources file`);
        const data = await (0, $eadae1e342076a7b$export$2e2bcd8739ae039)(params.id, config);
        // Transform single value into array if forceArray is set
        if (dataModel.list?.forceArray) {
            for (const forceArrayItem of dataModel.list?.forceArray || [])if (data[forceArrayItem] && !Array.isArray(data[forceArrayItem])) data[forceArrayItem] = [
                data[forceArrayItem]
            ];
        }
        // TODO activate defaultFetchPlan option
        // if (dataModel.list?.defaultFetchPlan) {
        //   for (const node of dataModel.list?.defaultFetchPlan) {
        //     if (
        //       data[node] &&
        //       typeof data[node] === 'string' &&
        //       data[node].startsWith('http')
        //     ) {
        //       try {
        //         const dataToEmbed = await fetchResource(data[node], config);
        //         delete dataToEmbed['@context'];
        //         data[node] = dataToEmbed;
        //       } catch (e) {
        //         // Ignore errors (this may happen if user does not have rights to see the resource)
        //       }
        //     }
        //   }
        // }
        return {
            data: data
        };
    };
var $4861cda99f97e87d$export$2e2bcd8739ae039 = $4861cda99f97e87d$var$getOneMethod;


const $c35ffbda15247c32$var$getUploadsContainerUri = (config, serverKey)=>{
    // If no server key is defined or if the server has no uploads container, find any server with a uploads container
    if (!serverKey || !config.dataServers[serverKey].containers || !config.dataServers[serverKey].containers?.find((c)=>c.binaryResources)) serverKey = Object.keys(config.dataServers).find((key)=>config.dataServers[key].containers?.find((c)=>c.binaryResources));
    if (serverKey) return config.dataServers[serverKey].containers?.find((c)=>c.binaryResources)?.uri;
    else // No server has an uploads container
    return null;
};
var $c35ffbda15247c32$export$2e2bcd8739ae039 = $c35ffbda15247c32$var$getUploadsContainerUri;


const $b17c43e3301545ca$var$isFile = (o)=>o?.rawFile && o.rawFile instanceof File;
const $b17c43e3301545ca$export$a5575dbeeffdad98 = async (rawFile, config, serverKey)=>{
    const uploadsContainerUri = (0, $c35ffbda15247c32$export$2e2bcd8739ae039)(config, serverKey);
    if (!uploadsContainerUri) throw new Error("You must define an container with binaryResources in one of the server's configuration");
    const response = await config.httpClient(uploadsContainerUri, {
        method: 'POST',
        body: rawFile,
        headers: new Headers({
            'Content-Type': rawFile.type
        })
    });
    if (response.status === 201) return response.headers.get('Location');
    return null;
};
/*
 * Look for raw files in the record data.
 * If there are any, upload them and replace the file by its URL.
 */ const $b17c43e3301545ca$var$uploadAllFiles = async (record, config, serverKey)=>{
    const updatedRecord = {
        ...record
    };
    for (const property of Object.keys(record)){
        const value = record[property];
        if (Array.isArray(value)) for(let i = 0; i < value.length; i++){
            const itemValue = value[i];
            if ($b17c43e3301545ca$var$isFile(itemValue)) updatedRecord[property][i] = await $b17c43e3301545ca$export$a5575dbeeffdad98(itemValue.rawFile, config, serverKey);
        }
        else if ($b17c43e3301545ca$var$isFile(value)) updatedRecord[property] = await $b17c43e3301545ca$export$a5575dbeeffdad98(value.rawFile, config, serverKey);
    }
    return {
        updatedRecord: updatedRecord
    };
};
var $b17c43e3301545ca$export$2e2bcd8739ae039 = {
    upload: $b17c43e3301545ca$var$uploadAllFiles
};


const $aed10b8332b5d58a$var$getServerKeyFromType = (type, dataServers)=>{
    return dataServers && Object.keys(dataServers).find((key)=>{
        return dataServers[key][type];
    });
};
var $aed10b8332b5d58a$export$2e2bcd8739ae039 = $aed10b8332b5d58a$var$getServerKeyFromType;


const $99cc2e4a2a3c100b$var$parseServerKey = (serverKey, dataServers)=>{
    switch(serverKey){
        case '@default':
            return (0, $aed10b8332b5d58a$export$2e2bcd8739ae039)('default', dataServers);
        case '@pod':
            return (0, $aed10b8332b5d58a$export$2e2bcd8739ae039)('pod', dataServers);
        case '@authServer':
            return (0, $aed10b8332b5d58a$export$2e2bcd8739ae039)('authServer', dataServers);
        default:
            return serverKey;
    }
};
// Return the list of servers keys in an array
// parsing keywords like @all, @default, @pod and @authServer
// The servers added on demand (other pods) are only used if their key is given
const $99cc2e4a2a3c100b$var$parseServerKeys = (serverKeys, dataServers)=>{
    const allServerKeys = Object.keys(dataServers).filter((serverKey)=>!dataServers[serverKey].onDemand);
    if (Array.isArray(serverKeys)) {
        if (serverKeys.includes('@all')) return allServerKeys;
        else return serverKeys.map((serverKey)=>$99cc2e4a2a3c100b$var$parseServerKey(serverKey, dataServers));
    } else if (typeof serverKeys === 'string') {
        if (serverKeys === '@all') return allServerKeys;
        else if (serverKeys === '@remote') {
            const defaultServerKey = (0, $aed10b8332b5d58a$export$2e2bcd8739ae039)('default', dataServers);
            return allServerKeys.filter((serverKey)=>serverKey !== defaultServerKey);
        } else return [
            $99cc2e4a2a3c100b$var$parseServerKey(serverKeys, dataServers)
        ];
    } else throw new Error(`The parseServerKeys expect a list of server keys, or keywords`);
};
var $99cc2e4a2a3c100b$export$2e2bcd8739ae039 = $99cc2e4a2a3c100b$var$parseServerKeys;


/**
 * Return all containers matching the given types
 */ const $15b841e67a1ba752$var$findContainersWithTypes = (types, serverKeys, dataServers)=>{
    const matchingContainers = [];
    const parsedServerKeys = (0, $99cc2e4a2a3c100b$export$2e2bcd8739ae039)(serverKeys || '@all', dataServers);
    Object.keys(dataServers).forEach((dataServerKey)=>{
        if (parsedServerKeys.includes(dataServerKey)) dataServers[dataServerKey].containers?.forEach((container)=>{
            if (container.types?.some((t)=>types.includes(t))) matchingContainers.push(container);
        });
    });
    return matchingContainers;
};
var $15b841e67a1ba752$export$2e2bcd8739ae039 = $15b841e67a1ba752$var$findContainersWithTypes;


const $7c772a9c0c25a69d$var$findContainersWithURIs = (containersUris, dataServers)=>{
    const matchingContainers = [];
    Object.keys(dataServers).forEach((serverKey)=>{
        dataServers[serverKey].containers?.forEach((container)=>{
            if (container.uri && containersUris.includes(container.uri)) matchingContainers.push(container);
        });
    });
    return matchingContainers;
};
var $7c772a9c0c25a69d$export$2e2bcd8739ae039 = $7c772a9c0c25a69d$var$findContainersWithURIs;


const $d12d4cfb47175317$var$createMethod = (config)=>async (resourceId, params)=>{
        const { dataServers: dataServers, resources: resources, httpClient: httpClient, jsonContext: jsonContext } = config;
        const dataModel = resources[resourceId];
        if (!dataModel) Error(`Resource ${resourceId} is not mapped in resources file`);
        const headers = new Headers();
        let containerUri;
        let serverKey;
        if (dataModel.create?.container) {
            const [container] = (0, $7c772a9c0c25a69d$export$2e2bcd8739ae039)([
                dataModel.create?.container
            ], dataServers);
            serverKey = container.server;
            containerUri = container.uri;
        } else {
            serverKey = dataModel.create?.server || Object.keys(dataServers).find((key)=>dataServers[key].default === true);
            if (!serverKey) throw new Error('You must define a server for the creation, or a container, or a default server');
            const containers = (0, $15b841e67a1ba752$export$2e2bcd8739ae039)(dataModel.types, [
                serverKey
            ], dataServers);
            if (!containers || containers.length === 0) throw new Error(`No container with types ${JSON.stringify(dataModel.types)} found on server ${serverKey}`);
            if (containers.length > 1) throw new Error(`More than one container detected with types ${JSON.stringify(dataModel.types)} on server ${serverKey}`);
            containerUri = containers[0].uri;
        }
        if (params.data) {
            if (dataModel.fieldsMapping?.title) {
                const slug = Array.isArray(dataModel.fieldsMapping.title) ? dataModel.fieldsMapping.title.map((f)=>params.data[f]).join(' ') : params.data[dataModel.fieldsMapping.title];
                // Generate slug here, otherwise we may get errors with special characters
                headers.set('Slug', (0, $fj9kP$speakingurl)(slug));
            }
            // Upload files, if there are any
            const { updatedRecord: updatedRecord } = await (0, $b17c43e3301545ca$export$2e2bcd8739ae039).upload(params.data, config, serverKey);
            params.data = updatedRecord;
            const { headers: responseHeaders } = await httpClient(containerUri, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify({
                    '@context': jsonContext,
                    '@type': dataModel.types,
                    ...params.data
                })
            });
            // Retrieve newly-created resource
            const resourceUri = responseHeaders.get('Location');
            return await (0, $4861cda99f97e87d$export$2e2bcd8739ae039)(config)(resourceId, {
                id: resourceUri
            });
        }
        if (params.id) {
            headers.set('Content-Type', 'application/sparql-update');
            await httpClient(containerUri, {
                method: 'PATCH',
                headers: headers,
                body: `
        PREFIX ldp: <http://www.w3.org/ns/ldp#>
        INSERT DATA { <${containerUri}> ldp:contains <${params.id}>. };
      `
            });
            // Create must return the new data, so get them from the remote URI
            return await (0, $4861cda99f97e87d$export$2e2bcd8739ae039)(config)(resourceId, {
                id: params.id
            });
        }
    };
var $d12d4cfb47175317$export$2e2bcd8739ae039 = $d12d4cfb47175317$var$createMethod;


const $9510970b8e7eb9e2$var$deleteMethod = (config)=>async (resourceId, params)=>{
        const { httpClient: httpClient } = config;
        await httpClient(`${params.id}`, {
            method: 'DELETE'
        });
        return {
            data: {
                id: params.id
            }
        };
    };
var $9510970b8e7eb9e2$export$2e2bcd8739ae039 = $9510970b8e7eb9e2$var$deleteMethod;


const $9b978ac85d859b57$var$deleteManyMethod = (config)=>async (resourceId, params)=>{
        const { httpClient: httpClient } = config;
        const ids = [];
        for (const id of params.ids)try {
            await httpClient(id, {
                method: 'DELETE'
            });
            ids.push(id);
        } catch (e) {
        // Do nothing if we fail to delete a resource
        }
        return {
            data: ids
        };
    };
var $9b978ac85d859b57$export$2e2bcd8739ae039 = $9b978ac85d859b57$var$deleteManyMethod;


const $294fdd580f2e7246$var$getDataServers = (config)=>()=>{
        return config.dataServers;
    };
var $294fdd580f2e7246$export$2e2bcd8739ae039 = $294fdd580f2e7246$var$getDataServers;


const $52333268224773ef$var$getDataModels = (config)=>()=>{
        return config.resources;
    };
var $52333268224773ef$export$2e2bcd8739ae039 = $52333268224773ef$var$getDataModels;




const $cc8adac4b83414eb$var$arrayOf = (value)=>{
    // If the field is null-ish, we suppose there are no values.
    if (!value) return [];
    // Return as is.
    if (Array.isArray(value)) return value;
    // Single value is made an array.
    return [
        value
    ];
};
var $cc8adac4b83414eb$export$2e2bcd8739ae039 = $cc8adac4b83414eb$var$arrayOf;



// Fetch the selected resources of the provided containers
// Filter out resources that are provided (can avoid loading a resource twice)
const $c83d324c3b433284$var$fetchSelectedResources = async (containers, excludedResourcesUris, config)=>{
    let selectedResourcesUris = containers.filter((c)=>c.selectedResources).map((c)=>c.selectedResources).flat();
    // Filter out resources which are already included in the SPARQL query results
    selectedResourcesUris = selectedResourcesUris.filter((uri)=>!excludedResourcesUris.includes(uri));
    const selectedResources = await Promise.all(selectedResourcesUris.map((resourceUri)=>(0, $eadae1e342076a7b$export$2e2bcd8739ae039)(resourceUri, config)));
    return selectedResources;
};
var $c83d324c3b433284$export$2e2bcd8739ae039 = $c83d324c3b433284$var$fetchSelectedResources;


const $aba124ea15ea8bc6$var$isValidLDPContainer = (container)=>{
    const resourceType = container.type || container['@type'];
    return Array.isArray(resourceType) ? resourceType.includes('ldp:Container') : resourceType === 'ldp:Container';
};
const $aba124ea15ea8bc6$var$isObject = (val)=>{
    return val != null && typeof val === 'object' && !Array.isArray(val);
};
const $aba124ea15ea8bc6$var$fetchContainers = async (containers, params, config)=>{
    const { httpClient: httpClient, jsonContext: jsonContext } = config;
    // Fetch simultaneously all containers
    const results = await Promise.all(containers.filter((c)=>!c.selectedResources).map(async (container)=>{
        let { json: json } = await httpClient(container.uri);
        // If container's context is different, compact it to have an uniform result
        // TODO deep compare if the context is an object
        if (json['@context'] !== jsonContext) json = await (0, $fj9kP$jsonld).compact(json, jsonContext);
        if (!$aba124ea15ea8bc6$var$isValidLDPContainer(json)) throw new Error(`${container.uri} is not a LDP container`);
        return (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(json['ldp:contains']).map((resource)=>({
                '@context': json['@context'],
                ...resource
            }));
    }));
    let resources = results.flat();
    // Append selected resources (if any)
    const selectedResources = await (0, $c83d324c3b433284$export$2e2bcd8739ae039)(containers, resources.map((r)=>r.id), config);
    resources = resources.concat(selectedResources);
    resources = resources.map((resource)=>{
        resource.id = resource.id || resource['@id'];
        return resource;
    });
    // Apply filter to results
    const filters = params.filter;
    // For SPARQL queries, we use "a" to filter types, but in containers it must be "type"
    if (filters.a) {
        filters.type = filters.a;
        delete filters.a;
    }
    // Filter resources attributes according to _predicates list
    if (filters._predicates && Array.isArray(filters._predicates)) {
        const predicates = filters._predicates;
        const mandatoryAttributes = [
            'id'
        ];
        resources = resources.map((resource)=>{
            return Object.keys(resource).filter((key)=>predicates.includes(key) || mandatoryAttributes.includes(key)).reduce((filteredResource, key)=>{
                filteredResource[key] = resource[key];
                return filteredResource;
            }, {
                '@context': []
            });
        });
    }
    if (Object.keys(filters).filter((f)=>![
            '_predicates',
            '_servers'
        ].includes(f)).length > 0) resources = resources.filter((resource)=>{
        // Full text filtering
        if (filters.q) return Object.values(resource).some((attributeValue)=>{
            if (!$aba124ea15ea8bc6$var$isObject(attributeValue)) {
                const arrayValues = Array.isArray(attributeValue) ? attributeValue : [
                    attributeValue
                ];
                return arrayValues.some((value)=>{
                    if (typeof value === 'string') return value.toLowerCase().normalize('NFD').includes(filters.q.toLowerCase().normalize('NFD'));
                    return false;
                });
            }
            return false;
        });
        // Attribute filtering
        const attributesFilters = Object.keys(filters).filter((f)=>![
                '_predicates',
                '_servers',
                'q'
            ].includes(f));
        return attributesFilters.every((attribute)=>{
            if (resource[attribute]) {
                const arrayValues = Array.isArray(resource[attribute]) ? resource[attribute] : [
                    resource[attribute]
                ];
                return arrayValues.some((value)=>typeof value === 'string' && value.includes(filters[attribute]));
            }
            return false;
        });
    });
    // Sorting
    if (params.sort) resources = resources.sort((a, b)=>{
        // @ts-expect-error TS(2532): Object is possibly 'undefined'.
        if (params.sort.order === 'ASC') // @ts-expect-error TS(2532): Object is possibly 'undefined'.
        return (a[params.sort.field] ?? '').localeCompare(b[params.sort.field] ?? '');
        // @ts-expect-error TS(2532): Object is possibly 'undefined'.
        return (b[params.sort.field] ?? '').localeCompare(a[params.sort.field] ?? '');
    });
    // Pagination
    const total = resources.length;
    if (params.pagination) resources = resources.slice((params.pagination.page - 1) * params.pagination.perPage, params.pagination.page * params.pagination.perPage);
    return {
        data: resources,
        total: total
    };
};
var $aba124ea15ea8bc6$export$2e2bcd8739ae039 = $aba124ea15ea8bc6$var$fetchContainers;



const $30358023049c31e9$var$getEmbedFrame = (blankNodes)=>{
    let embedFrame = {};
    let predicates;
    if (blankNodes) {
        for (const blankNode of blankNodes){
            if (blankNode.includes('/')) predicates = blankNode.split('/').reverse();
            else predicates = [
                blankNode
            ];
            embedFrame = {
                ...embedFrame,
                ...predicates.reduce(// @ts-expect-error TS(7006): Parameter 'accumulator' implicitly has an 'any' ty... Remove this comment to see the full error message
                (accumulator, predicate)=>({
                        [predicate]: {
                            '@embed': '@last',
                            ...accumulator
                        }
                    }), {})
            };
        }
        return embedFrame;
    }
};
var $30358023049c31e9$export$2e2bcd8739ae039 = $30358023049c31e9$var$getEmbedFrame;




const $4872a1c30c1fc60e$var$getUriFromPrefix = (item, ontologies)=>{
    if (item.startsWith('http://') || item.startsWith('https://')) // Already resolved, return the URI
    return item;
    else if (item === 'a') // Special case
    return 'http://www.w3.org/1999/02/22-rdf-syntax-ns#type';
    else {
        const [prefix, value] = item.split(':');
        if (value) {
            if (ontologies[prefix]) return ontologies[prefix] + value;
            else throw new Error(`No ontology found with prefix ${prefix}`);
        } else throw new Error(`The value "${item}" is not correct. It must include a prefix or be a full URI.`);
    }
};
var $4872a1c30c1fc60e$export$2e2bcd8739ae039 = $4872a1c30c1fc60e$var$getUriFromPrefix;


const $4e30f9af2d448bb4$var$defaultToArray = (value)=>!value ? [] : Array.isArray(value) ? value : [
        value
    ];
// We need to always include the type or React-Admin will not work properly
const $4e30f9af2d448bb4$var$typeQuery = (0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable('s1'), (0, $fj9kP$rdfjsdatamodel).namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'), (0, $fj9kP$rdfjsdatamodel).variable('type'));
const $4e30f9af2d448bb4$var$buildBaseQuery = (predicates, ontologies)=>{
    let baseTriples;
    if (predicates) {
        baseTriples = $4e30f9af2d448bb4$var$defaultToArray(predicates).map((predicate, i)=>(0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable('s1'), (0, $fj9kP$rdfjsdatamodel).namedNode((0, $4872a1c30c1fc60e$export$2e2bcd8739ae039)(predicate, ontologies)), (0, $fj9kP$rdfjsdatamodel).variable(`o${i + 1}`)));
        return {
            construct: [
                $4e30f9af2d448bb4$var$typeQuery,
                ...baseTriples
            ],
            where: [
                $4e30f9af2d448bb4$var$typeQuery,
                ...baseTriples.map((triple)=>({
                        type: 'optional',
                        patterns: [
                            triple
                        ]
                    }))
            ]
        };
    }
    baseTriples = [
        (0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable('s1'), (0, $fj9kP$rdfjsdatamodel).variable('p1'), (0, $fj9kP$rdfjsdatamodel).variable('o1'))
    ];
    return {
        construct: baseTriples,
        where: baseTriples
    };
};
var $4e30f9af2d448bb4$export$2e2bcd8739ae039 = $4e30f9af2d448bb4$var$buildBaseQuery;


// @ts-expect-error TS(7016): Could not find a declaration file for module 'cryp... Remove this comment to see the full error message



// Transform ['ont:predicate1/ont:predicate2'] to ['ont:predicate1', 'ont:predicate1/ont:predicate2']
const $8ad7b5ebbca2bb3e$var$extractNodes = (blankNodes)=>{
    const nodes = [];
    if (blankNodes) {
        for (const predicate of blankNodes)if (predicate.includes('/')) {
            const nodeNames = predicate.split('/');
            for(let i = 1; i <= nodeNames.length; i++)nodes.push(nodeNames.slice(0, i).join('/'));
        } else nodes.push(predicate);
    }
    return nodes;
};
const $8ad7b5ebbca2bb3e$var$generateSparqlVarName = (node)=>(0, $fj9kP$cryptojsmd5)(node);
const $8ad7b5ebbca2bb3e$var$getParentNode = (node)=>node.includes('/') && node.split('/')[0];
const $8ad7b5ebbca2bb3e$var$getPredicate = (node)=>node.includes('/') ? node.split('/')[1] : node;
const $8ad7b5ebbca2bb3e$var$buildUnionQuery = (queries)=>queries.map((q)=>{
        let triples = q.query;
        const firstTriple = queries.find((q2)=>q.parentNode === q2.node);
        if (firstTriple !== undefined) triples = triples.concat(firstTriple.query[0]);
        return {
            type: 'bgp',
            triples: triples
        };
    });
const $8ad7b5ebbca2bb3e$var$buildBlankNodesQuery = (blankNodes, baseQuery, ontologies)=>{
    const queries = [];
    const nodes = $8ad7b5ebbca2bb3e$var$extractNodes(blankNodes);
    if (nodes && ontologies && ontologies.length > 0) {
        for (const node of nodes){
            const parentNode = $8ad7b5ebbca2bb3e$var$getParentNode(node);
            const predicate = $8ad7b5ebbca2bb3e$var$getPredicate(node);
            const varName = $8ad7b5ebbca2bb3e$var$generateSparqlVarName(node);
            const parentVarName = parentNode ? $8ad7b5ebbca2bb3e$var$generateSparqlVarName(parentNode) : '1';
            const query = [
                (0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable(`s${parentVarName}`), (0, $fj9kP$rdfjsdatamodel).namedNode((0, $4872a1c30c1fc60e$export$2e2bcd8739ae039)(predicate, ontologies)), (0, $fj9kP$rdfjsdatamodel).variable(`s${varName}`)),
                (0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable(`s${varName}`), (0, $fj9kP$rdfjsdatamodel).variable(`p${varName}`), (0, $fj9kP$rdfjsdatamodel).variable(`o${varName}`))
            ];
            queries.push({
                node: node,
                parentNode: parentNode,
                query: query,
                filter: '' // `FILTER(isBLANK(?s${varName})) .`
            });
        }
        return {
            construct: queries.length > 0 ? queries.map((q)=>q.query).reduce((pre, cur)=>pre.concat(cur)) : null,
            where: {
                type: 'union',
                patterns: [
                    baseQuery.where,
                    ...$8ad7b5ebbca2bb3e$var$buildUnionQuery(queries)
                ]
            }
        };
    }
    return {
        construct: '',
        where: ''
    };
};
var $8ad7b5ebbca2bb3e$export$2e2bcd8739ae039 = $8ad7b5ebbca2bb3e$var$buildBlankNodesQuery;



const $6aa919fd3fcf3e9c$var$buildAutoDetectBlankNodesQuery = (depth, baseQuery)=>{
    const construct = [
        ...baseQuery.construct
    ];
    let where = {};
    if (depth > 0) {
        const whereQueries = [];
        whereQueries.push([
            baseQuery.where
        ]);
        for(let i = 1; i <= depth; i++){
            construct.push((0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable(`o${i}`), (0, $fj9kP$rdfjsdatamodel).variable(`p${i + 1}`), (0, $fj9kP$rdfjsdatamodel).variable(`o${i + 1}`)));
            whereQueries.push([
                ...whereQueries[whereQueries.length - 1],
                {
                    type: 'filter',
                    expression: {
                        type: 'operation',
                        operator: 'isblank',
                        args: [
                            (0, $fj9kP$rdfjsdatamodel).variable(`o${i}`)
                        ]
                    }
                },
                (0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable(`o${i}`), (0, $fj9kP$rdfjsdatamodel).variable(`p${i + 1}`), (0, $fj9kP$rdfjsdatamodel).variable(`o${i + 1}`))
            ]);
        }
        where = {
            type: 'union',
            patterns: whereQueries
        };
    } else if (depth === 0) where = baseQuery.where;
    else throw new Error('The depth of buildAutoDetectBlankNodesQuery should be 0 or more');
    return {
        construct: construct,
        where: where
    };
};
var $6aa919fd3fcf3e9c$export$2e2bcd8739ae039 = $6aa919fd3fcf3e9c$var$buildAutoDetectBlankNodesQuery;




var $dcde11998342d30d$require$SparqlGenerator = $fj9kP$Generator;
const $dcde11998342d30d$var$generator = new $dcde11998342d30d$require$SparqlGenerator({
});
const $dcde11998342d30d$var$reservedFilterKeys = [
    'q',
    'sparqlWhere',
    'blankNodes',
    'blankNodesDepth',
    '_servers',
    '_predicates'
];
const $dcde11998342d30d$var$buildSparqlQuery = ({ containersUris: containersUris, params: params, dataModel: dataModel, ontologies: ontologies })=>{
    const blankNodes = params.filter?.blankNodes || dataModel.list?.blankNodes;
    const predicates = params.filter?._predicates || dataModel.list?.predicates;
    const blankNodesDepth = params.filter?.blankNodesDepth ?? dataModel.list?.blankNodesDepth ?? 2;
    const filter = {
        ...dataModel.list?.filter,
        ...params.filter
    };
    const baseQuery = (0, $4e30f9af2d448bb4$export$2e2bcd8739ae039)(predicates, ontologies);
    const sparqlJsParams = {
        queryType: 'CONSTRUCT',
        template: baseQuery.construct,
        where: [],
        type: 'query',
        prefixes: ontologies
    };
    const containerWhere = [
        {
            type: 'values',
            values: containersUris.map((containerUri)=>({
                    '?containerUri': (0, $fj9kP$rdfjsdatamodel).namedNode(containerUri)
                }))
        },
        {
            type: 'graph',
            name: (0, $fj9kP$rdfjsdatamodel).variable('containerUri'),
            patterns: [
                (0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable('containerUri'), (0, $fj9kP$rdfjsdatamodel).namedNode('http://www.w3.org/ns/ldp#contains'), (0, $fj9kP$rdfjsdatamodel).variable('s1'))
            ]
        },
        {
            type: 'filter',
            expression: {
                type: 'operation',
                operator: 'isiri',
                args: [
                    (0, $fj9kP$rdfjsdatamodel).variable('s1')
                ]
            }
        }
    ];
    let resourceWhere = [];
    if (filter && Object.keys(filter).length > 0) {
        /*
      Example of usage :
      {
        "sparqlWhere": {
          "type": "bgp",
          "rdf.quads": [{
            "subject": {"termType": "rdf.variable", "value": "s1"},
            "predicate": {"termType": "NameNode", "value": "http://virtual-assembly.org/ontologies/pair#label"},
            "object": {"termType": "rdf.literal", "value": "My Organization"}
          }]
        }
      }
    */ if (filter.sparqlWhere) {
            // When the SPARQL request comes from the browser's URL, it is a JSON string that must be parsed
            const sparqlWhere = filter.sparqlWhere && (typeof filter.sparqlWhere === 'string' || filter.sparqlWhere instanceof String) ? JSON.parse(decodeURIComponent(filter.sparqlWhere)) : filter.sparqlWhere;
            if (Object.keys(sparqlWhere).length > 0) [].concat(sparqlWhere).forEach((sw)=>{
                resourceWhere.push(sw);
            });
        }
        if (filter.q && filter.q.length > 0) resourceWhere.push({
            type: 'group',
            patterns: [
                {
                    queryType: 'SELECT',
                    variables: [
                        (0, $fj9kP$rdfjsdatamodel).variable('s1')
                    ],
                    where: [
                        (0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable('s1'), (0, $fj9kP$rdfjsdatamodel).variable('p1'), (0, $fj9kP$rdfjsdatamodel).variable('o1')),
                        {
                            type: 'filter',
                            expression: {
                                type: 'operation',
                                operator: 'isliteral',
                                args: [
                                    (0, $fj9kP$rdfjsdatamodel).variable('o1')
                                ]
                            }
                        },
                        {
                            type: 'filter',
                            expression: {
                                type: 'operation',
                                operator: 'regex',
                                args: [
                                    {
                                        type: 'operation',
                                        operator: 'lcase',
                                        args: [
                                            {
                                                type: 'operation',
                                                operator: 'str',
                                                args: [
                                                    (0, $fj9kP$rdfjsdatamodel).variable('o1')
                                                ]
                                            }
                                        ]
                                    },
                                    (0, $fj9kP$rdfjsdatamodel).literal(filter.q.toLowerCase())
                                ]
                            }
                        }
                    ],
                    type: 'query'
                }
            ]
        });
        // Other filters
        // SPARQL keyword a = filter based on the class of a resource (example => 'a': 'pair:OrganizationType')
        // Other filters are based on a value (example => 'petr:hasAudience': 'http://localhost:3000/audiences/tout-public')
        Object.entries(filter).forEach(([predicate, object])=>{
            if (!$dcde11998342d30d$var$reservedFilterKeys.includes(predicate)) resourceWhere.unshift((0, $fj9kP$rdfjsdatamodel).quad((0, $fj9kP$rdfjsdatamodel).variable('s1'), (0, $fj9kP$rdfjsdatamodel).namedNode((0, $4872a1c30c1fc60e$export$2e2bcd8739ae039)(predicate, ontologies)), // @ts-expect-error TS(2345): Argument of type 'unknown' is not assignable to pa... Remove this comment to see the full error message
            (0, $fj9kP$rdfjsdatamodel).namedNode((0, $4872a1c30c1fc60e$export$2e2bcd8739ae039)(object, ontologies))));
        });
    }
    // Blank nodes
    const blankNodesQuery = blankNodes ? (0, $8ad7b5ebbca2bb3e$export$2e2bcd8739ae039)(blankNodes, baseQuery, ontologies) : (0, $6aa919fd3fcf3e9c$export$2e2bcd8739ae039)(blankNodesDepth, baseQuery);
    if (blankNodesQuery && blankNodesQuery.construct) {
        // @ts-expect-error TS(2769): No overload matches this call.
        resourceWhere = resourceWhere.concat(blankNodesQuery.where);
        // @ts-expect-error TS(2769): No overload matches this call.
        sparqlJsParams.template = sparqlJsParams.template.concat(blankNodesQuery.construct);
    } else resourceWhere.push(baseQuery.where);
    // Each resource is stored in a named graph with its URI, blank nodes included
    // @ts-expect-error TS(2345): Argument of type '(uad | { type: string; values: ... Remove this comment to see the full error message
    sparqlJsParams.where.push(containerWhere, {
        type: 'graph',
        name: (0, $fj9kP$rdfjsdatamodel).variable('s1'),
        patterns: resourceWhere
    });
    return $dcde11998342d30d$var$generator.stringify(sparqlJsParams);
};
var $dcde11998342d30d$export$2e2bcd8739ae039 = $dcde11998342d30d$var$buildSparqlQuery;



const $4aa3fb2e83f6c3a3$var$compare = (a, b)=>{
    switch(typeof a){
        case 'string':
            return a.localeCompare(b);
        case 'number':
            return a - b;
        default:
            return 0;
    }
};
const $4aa3fb2e83f6c3a3$var$fetchSparqlEndpoints = async (containers, resourceId, params, config)=>{
    const { dataServers: dataServers, httpClient: httpClient, jsonContext: jsonContext, ontologies: ontologies } = config;
    const dataModel = config.resources[resourceId];
    // Find servers to query with SPARQL
    // (Ignore containers with selected resources, they will be fetched below)
    const serversToQuery = containers.filter((c)=>!c.selectedResources).reduce((acc, cur)=>{
        if (!acc.includes(cur.server)) acc.push(cur.server);
        return acc;
    }, []);
    // Run simultaneous SPARQL queries
    const results = await Promise.all(serversToQuery.map((serverKey)=>new Promise((resolve, reject)=>{
            const blankNodes = params.filter?.blankNodes || dataModel.list?.blankNodes;
            const sparqlQuery = (0, $dcde11998342d30d$export$2e2bcd8739ae039)({
                containersUris: containers.filter((c)=>c.server === serverKey && !c.selectedResources).map((c)=>c.uri),
                params: params,
                dataModel: dataModel,
                ontologies: ontologies
            });
            httpClient(dataServers[serverKey].sparqlEndpoint, {
                method: 'POST',
                body: sparqlQuery
            }).then(({ json: json })=>{
                // If we declared the blank nodes to dereference, embed only those blank nodes
                // This solve problems which can occur when same-type resources are embedded in other resources
                // To increase performances, you can set explicitEmbedOnFraming to false (make sure the result is still OK)
                const frame = blankNodes && dataModel.list?.explicitEmbedOnFraming !== false ? {
                    '@context': jsonContext,
                    '@type': dataModel.types,
                    '@embed': '@never',
                    ...(0, $30358023049c31e9$export$2e2bcd8739ae039)(blankNodes)
                } : {
                    '@context': jsonContext,
                    '@type': dataModel.types
                };
                // omitGraph option force results to be in a @graph, even if we have a single result
                return (0, $fj9kP$jsonld).frame(json, frame, {
                    omitGraph: false
                });
            }).then((compactJson)=>{
                if (compactJson['@id']) {
                    const { '@context': context, ...rest } = compactJson;
                    compactJson = {
                        '@context': context,
                        '@graph': [
                            rest
                        ]
                    };
                }
                resolve(compactJson['@graph']?.map((resource)=>({
                        '@context': compactJson['@context'],
                        ...resource
                    })) || []);
            }).catch((e)=>reject(e));
        })));
    // Merge results from all SPARQL servers
    let resources = results.flat();
    // Append selected resources to SPARQL query results
    const selectedResources = await (0, $c83d324c3b433284$export$2e2bcd8739ae039)(containers, resources.map((r)=>r.id), config);
    resources = resources.concat(selectedResources);
    if (resources.length === 0) return {
        data: [],
        total: 0
    };
    // Add id in addition to @id, as this is what React-Admin expects
    let returnData = resources.map((item)=>{
        item.id = item.id || item['@id'];
        return item;
    });
    // TODO sort and paginate the results in the SPARQL query to improve performances
    if (params.sort) returnData = returnData.sort((a, b)=>{
        if (a[params.sort.field] !== undefined && b[params.sort.field] !== undefined) {
            if (params.sort.order === 'ASC') return $4aa3fb2e83f6c3a3$var$compare(a[params.sort.field], b[params.sort.field]);
            return $4aa3fb2e83f6c3a3$var$compare(b[params.sort.field], a[params.sort.field]);
        }
        return 0;
    });
    if (params.pagination) returnData = returnData.slice((params.pagination.page - 1) * params.pagination.perPage, params.pagination.page * params.pagination.perPage);
    return {
        data: returnData,
        total: results.length
    };
};
var $4aa3fb2e83f6c3a3$export$2e2bcd8739ae039 = $4aa3fb2e83f6c3a3$var$fetchSparqlEndpoints;




/**
 * Return all containers matching the given shape tree
 */ const $3bcb3ff5a72a9185$var$findContainersWithShapeTree = (shapeTreeUri, serverKeys, dataServers)=>{
    const matchingContainers = [];
    const parsedServerKeys = (0, $99cc2e4a2a3c100b$export$2e2bcd8739ae039)(serverKeys || '@all', dataServers);
    Object.keys(dataServers).forEach((dataServerKey)=>{
        if (parsedServerKeys.includes(dataServerKey)) dataServers[dataServerKey].containers?.forEach((container)=>{
            if (container.shapeTreeUri === shapeTreeUri) matchingContainers.push(container);
        });
    });
    return matchingContainers;
};
var $3bcb3ff5a72a9185$export$2e2bcd8739ae039 = $3bcb3ff5a72a9185$var$findContainersWithShapeTree;



const $1caf729dc3ce856d$var$getListMethod = (config)=>async (resourceId, params)=>{
        const { dataServers: dataServers, resources: resources } = config;
        const dataModel = resources[resourceId];
        if (!dataModel) throw new Error(`Resource ${resourceId} is not mapped in resources file`);
        let containers = [];
        if (!params.filter?._servers && dataModel.list?.containers) {
            if (!Array.isArray(dataModel.list?.containers)) throw new Error(`The list.containers property of ${resourceId} dataModel must be of type array`);
            // If containers are set explicitly, use them
            containers = (0, $7c772a9c0c25a69d$export$2e2bcd8739ae039)(dataModel.list.containers, dataServers);
        } else if (dataModel.shapeTreeUri) containers = (0, $3bcb3ff5a72a9185$export$2e2bcd8739ae039)(dataModel.shapeTreeUri, params?.filter?._servers || dataModel.list?.servers, dataServers);
        else // Otherwise find the container URIs on the given servers (either in the filter or the data model)
        containers = (0, $15b841e67a1ba752$export$2e2bcd8739ae039)((0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(dataModel.types), params?.filter?._servers || dataModel.list?.servers, dataServers);
        // Without SPARQL endpoint (e.g. the pods of others), the containers are fetched
        if (dataModel.list?.fetchContainer || containers.some((c)=>!dataServers[c.server]?.sparqlEndpoint)) return (0, $aba124ea15ea8bc6$export$2e2bcd8739ae039)(containers, params, config);
        else return (0, $4aa3fb2e83f6c3a3$export$2e2bcd8739ae039)(containers, resourceId, params, config);
    };
var $1caf729dc3ce856d$export$2e2bcd8739ae039 = $1caf729dc3ce856d$var$getListMethod;



const $4704ee0f6c5ac80d$var$getManyMethod = (config)=>async (resourceId, params)=>{
        const { returnFailedResources: returnFailedResources } = config;
        let returnData = await Promise.all(params.ids.map((id)=>(0, $4861cda99f97e87d$export$2e2bcd8739ae039)(config)(resourceId, {
                id: typeof id === 'object' ? id['@id'] : id
            }).then(({ data: data })=>data).catch(()=>{
                // Catch if one resource fails to load
                // Otherwise no references will be show if only one is missing
                // See https://github.com/marmelab/react-admin/issues/5190
                if (returnFailedResources) return {
                    id: id,
                    _error: true
                };
            // Returning nothing
            })));
        // We don't want undefined results to appear in the results as it will break with react-admin
        returnData = returnData.filter((e)=>e);
        return {
            data: returnData
        };
    };
var $4704ee0f6c5ac80d$export$2e2bcd8739ae039 = $4704ee0f6c5ac80d$var$getManyMethod;



const $ca9c98aad8d79793$var$getManyReferenceMethod = (config)=>async (resourceId, params)=>{
        params.filter = {
            ...params.filter,
            [params.target]: params.id
        };
        // @ts-expect-error ts(2790): The operand of a 'delete' operator must be optional.
        delete params.target;
        return await (0, $1caf729dc3ce856d$export$2e2bcd8739ae039)(config)(resourceId, params);
    };
var $ca9c98aad8d79793$export$2e2bcd8739ae039 = $ca9c98aad8d79793$var$getManyReferenceMethod;




const $cdfdce6efa87baab$var$generator = new (0, $fj9kP$Generator)();
const $cdfdce6efa87baab$var$patchMethod = (config)=>async (resourceId, params)=>{
        const { httpClient: httpClient } = config;
        const sparqlUpdate = {
            type: 'update',
            prefixes: {},
            updates: []
        };
        if (params.triplesToAdd) sparqlUpdate.updates.push({
            updateType: 'insert',
            insert: [
                {
                    type: 'bgp',
                    triples: params.triplesToAdd
                }
            ]
        });
        if (params.triplesToRemove) sparqlUpdate.updates.push({
            updateType: 'delete',
            delete: [
                {
                    type: 'bgp',
                    triples: params.triplesToRemove
                }
            ]
        });
        await httpClient(`${params.id}`, {
            method: 'PATCH',
            headers: new Headers({
                'Content-Type': 'application/sparql-update'
            }),
            body: $cdfdce6efa87baab$var$generator.stringify(sparqlUpdate)
        });
    };
var $cdfdce6efa87baab$export$2e2bcd8739ae039 = $cdfdce6efa87baab$var$patchMethod;



// Return the first server matching with the baseUrl
const $2ae722513e522d60$var$getServerKeyFromUri = (uri, dataServers)=>{
    if (!uri) throw Error(`No URI provided to getServerKeyFromUri`);
    return dataServers && Object.keys(dataServers).find((key)=>{
        if (dataServers[key].pod) // The baseUrl ends with /data so remove this part to match with the webId and webId-related URLs (/inbox, /outbox...)
        return dataServers[key].baseUrl && uri.startsWith(dataServers[key].baseUrl.replace('/data', ''));
        return uri.startsWith(dataServers[key].baseUrl);
    });
};
var $2ae722513e522d60$export$2e2bcd8739ae039 = $2ae722513e522d60$var$getServerKeyFromUri;


const $c5031381f4dfc62d$var$updateMethod = (config)=>async (resourceId, params)=>{
        const { httpClient: httpClient, jsonContext: jsonContext, dataServers: dataServers } = config;
        const serverKey = (0, $2ae722513e522d60$export$2e2bcd8739ae039)(params.id, dataServers);
        // Upload files, if there are any
        const { updatedRecord: updatedRecord } = await (0, $b17c43e3301545ca$export$2e2bcd8739ae039).upload(params.data, config, serverKey);
        params.data = updatedRecord;
        await httpClient(`${params.id}`, {
            method: 'PUT',
            body: JSON.stringify({
                '@context': jsonContext,
                ...params.data
            })
        });
        return {
            data: params.data
        };
    };
var $c5031381f4dfc62d$export$2e2bcd8739ae039 = $c5031381f4dfc62d$var$updateMethod;





/**
 *
 * @param dataServers Data servers configuration
 * @param fetchFn The fetch function to use for the actual fetch call, e.g. `fetchUtils.fetchJson` or `fetch`
 * @returns
 */ const $00b6445d7042c29d$var$fetchBase = (dataServers, fetchFn)=>(url, options = {})=>{
        if (!url) throw new Error(`No URL provided on httpClient call`);
        const authServerKey = (0, $aed10b8332b5d58a$export$2e2bcd8739ae039)('authServer', dataServers);
        const serverKey = (0, $2ae722513e522d60$export$2e2bcd8739ae039)(url, dataServers);
        // Other data servers may be declared on the same domain as the auth server (e.g. other Pods)
        const isAuthServer = !!authServerKey && new URL(url).origin === new URL(dataServers[authServerKey].baseUrl).origin;
        const useProxy = !isAuthServer && // The server is different from the auth server.
        !!dataServers[authServerKey]?.proxyUrl && // A proxy URL is configured on the auth server.
        dataServers[serverKey]?.noProxy !== true; // The server does not explicitly disable the proxy.
        const headers = new Headers(options.headers);
        switch(options.method){
            case 'POST':
            case 'PATCH':
            case 'PUT':
                if (!headers.has('Accept')) headers.set('Accept', 'application/ld+json');
                if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/ld+json');
                break;
            case 'DELETE':
                break;
            case 'GET':
            default:
                if (!headers.has('Accept')) headers.set('Accept', 'application/ld+json');
                break;
        }
        if (useProxy) {
            // To the proxy endpoint, we post the URL, method, headers and body (if any) as multipart/form-data.
            const formData = new FormData();
            formData.append('id', url);
            formData.append('method', options.method || 'GET');
            formData.append('headers', JSON.stringify(Object.fromEntries(headers.entries())));
            if (options.body instanceof File) formData.append('body', options.body, options.body.name);
            else if (options.body instanceof Blob || typeof options.body === 'string') formData.append('body', options.body);
            // POST request to proxy endpoint.
            return fetchFn(dataServers[authServerKey].proxyUrl, {
                method: 'POST',
                headers: new Headers({
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                }),
                body: formData
            });
        }
        // Add token if the server is the same as the auth server.
        if (isAuthServer) {
            const token = localStorage.getItem('token');
            if (token) headers.set('Authorization', `Bearer ${token}`);
        }
        options.headers = headers;
        return fetchFn(url, options);
    };
/**
 * Creates a fetch function that can be used to make calls to the data servers and which returns data formatted as JSON.
 * It will use the proxy endpoint if available and if the server is different from the auth server.
 * It will also set the Accept and Content-Type headers to `application/ld+json` for `POST`, `PATCH`, `PUT` and `GET` requests.
 * @param dataServers Data servers configuration
 * @returns A function with react-admin's fetchJson signature that can be used to make calls to the data servers.
 *
 */ const $00b6445d7042c29d$export$5ff1805767bd358a = (dataServers)=>{
    const fetchBaseFn = $00b6445d7042c29d$var$fetchBase(dataServers, (0, $fj9kP$fetchUtils).fetchJson);
    return (url, options)=>{
        return fetchBaseFn(url, options);
    };
};
/**
 * Creates an authenticated fetch function that can be used to make calls to the data servers.
 * It will use the proxy endpoint if available and if the server is different from the auth server.
 * @param dataServers Data servers configuration
 * @returns A function that can be used to make authenticated fetch calls.
 */ const $00b6445d7042c29d$export$1ac69e0fa5b5498b = (dataServers)=>{
    const fetchBaseFn = $00b6445d7042c29d$var$fetchBase(dataServers, fetch);
    const fetchFunction = (url, options)=>{
        return fetchBaseFn(url, options);
    };
    return fetchFunction;
};







const $36aa010ec46eaf45$var$isURI = (value)=>(typeof value === 'string' || value instanceof String) && (value.startsWith('http') || value.startsWith('urn:'));
const $36aa010ec46eaf45$var$expandTypes = async (types, context)=>{
    // If types are already full URIs, return them immediately
    if (types.every((type)=>$36aa010ec46eaf45$var$isURI(type))) return types;
    const result = await (0, $fj9kP$jsonld).expand({
        '@context': context,
        '@type': types
    });
    const expandedTypes = (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(result[0]['@type']);
    if (!expandedTypes.every((type)=>$36aa010ec46eaf45$var$isURI(type))) throw new Error(`
      Could not expand all types (${expandedTypes.join(', ')}).
      Is an ontology missing or not registered yet on the local context ?
    `);
    return expandedTypes;
};
var $36aa010ec46eaf45$export$2e2bcd8739ae039 = $36aa010ec46eaf45$var$expandTypes;




const $ab7d38fd091ff1b6$var$getTypesFromShapeTree = async (shapeTreeUri)=>{
    let { json: shapeTree } = await (0, $fj9kP$fetchUtils).fetchJson(shapeTreeUri, {
        headers: new Headers({
            Accept: 'application/ld+json'
        })
    });
    shapeTree = await (0, $fj9kP$jsonld).compact(shapeTree, {
        st: 'http://www.w3.org/ns/shapetrees#',
        skos: 'http://www.w3.org/2004/02/skos/core#',
        expectsType: {
            '@id': 'st:expectsType',
            '@type': '@id'
        },
        shape: {
            '@id': 'st:shape',
            '@type': '@id'
        },
        describesInstance: {
            '@id': 'st:describesInstance',
            '@type': '@id'
        },
        label: {
            '@id': 'skos:prefLabel',
            '@container': '@language'
        }
    });
    if (shapeTree.shape) {
        const { json: shape } = await (0, $fj9kP$fetchUtils).fetchJson(shapeTree.shape, {
            headers: new Headers({
                Accept: 'application/ld+json'
            })
        });
        return shape?.[0]?.['http://www.w3.org/ns/shacl#targetClass']?.map((node)=>node?.['@id']) || [];
    } else return [];
};
var $ab7d38fd091ff1b6$export$2e2bcd8739ae039 = $ab7d38fd091ff1b6$var$getTypesFromShapeTree;


/**
 * For data server containers, expands types and adds `uri` and `server` properties.
 * For resources, expands types (if applicable from shape tree information).
 */ const $33bf2a661b5c0cbd$var$normalizeConfig = async (config)=>{
    const newConfig = {
        ...config
    };
    // Add server and uri key to servers' containers
    for (const serverKey of Object.keys(newConfig.dataServers))if (newConfig.dataServers[serverKey].containers) newConfig.dataServers[serverKey].containers = await Promise.all(newConfig.dataServers[serverKey].containers?.map(async (container)=>{
        return {
            ...container,
            types: container.types && await (0, $36aa010ec46eaf45$export$2e2bcd8739ae039)(container.types, config.jsonContext),
            server: serverKey,
            uri: (0, $fj9kP$urljoin)(config.dataServers[serverKey].baseUrl, container.path)
        };
    }));
    // Expand types in data models
    for (const resourceId of Object.keys(newConfig.resources)){
        if (!newConfig.resources[resourceId].types && newConfig.resources[resourceId].shapeTreeUri) newConfig.resources[resourceId].types = await (0, $ab7d38fd091ff1b6$export$2e2bcd8739ae039)(newConfig.resources[resourceId].shapeTreeUri);
        newConfig.resources[resourceId].types = await (0, $36aa010ec46eaf45$export$2e2bcd8739ae039)((0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(newConfig.resources[resourceId].types), config.jsonContext);
    }
    return newConfig;
};
var $33bf2a661b5c0cbd$export$2e2bcd8739ae039 = $33bf2a661b5c0cbd$var$normalizeConfig;






const $fc7c1b7c9f4dc3a9$var$fetchContainerFromDataRegistration = async (dataRegistrationUri, httpClient)=>{
    const { json: dataRegistration } = await httpClient(dataRegistrationUri, {
        headers: new Headers({
            Accept: 'application/ld+json',
            Prefer: 'return=representation; include="http://www.w3.org/ns/ldp#PreferMinimalContainer"'
        })
    });
    const shapeTreeUri = dataRegistration['interop:registeredShapeTree'];
    let { json: shapeTree } = await (0, $fj9kP$fetchUtils).fetchJson(shapeTreeUri, {
        headers: new Headers({
            Accept: 'application/ld+json'
        })
    });
    shapeTree = await (0, $fj9kP$jsonld).compact(shapeTree, {
        st: 'http://www.w3.org/ns/shapetrees#',
        skos: 'http://www.w3.org/2004/02/skos/core#',
        expectsType: {
            '@id': 'st:expectsType',
            '@type': '@id'
        },
        shape: {
            '@id': 'st:shape',
            '@type': '@id'
        },
        describesInstance: {
            '@id': 'st:describesInstance',
            '@type': '@id'
        },
        label: {
            '@id': 'skos:prefLabel',
            '@container': '@language'
        }
    });
    const container = {
        uri: dataRegistration.id,
        shapeTreeUri: shapeTreeUri,
        label: shapeTree.label,
        labelPredicate: shapeTree.describesInstance,
        binaryResources: shapeTree.expectsType === 'st:NonRDFResource'
    };
    if (shapeTree.shape) {
        const { json: shape } = await (0, $fj9kP$fetchUtils).fetchJson(shapeTree.shape, {
            headers: new Headers({
                Accept: 'application/ld+json'
            })
        });
        container.types = shape?.[0]?.['http://www.w3.org/ns/shacl#targetClass']?.map((node)=>node?.['@id']);
    }
    return container;
};
var $fc7c1b7c9f4dc3a9$export$2e2bcd8739ae039 = $fc7c1b7c9f4dc3a9$var$fetchContainerFromDataRegistration;


/**
 * Return the containers of the data registrations of an agent (user, group...), by fetching its registry set
 */ const $df7dd80ec544c185$var$fetchDataRegistryContainers = async (webId, httpClient)=>{
    const { json: agent } = await httpClient(webId);
    if (!agent['interop:hasRegistrySet']) throw new Error(`Agent ${webId} is missing interop:hasRegistrySet`);
    const { json: registrySet } = await httpClient(agent['interop:hasRegistrySet']);
    if (!registrySet['interop:hasDataRegistry']) throw new Error(`Agent ${webId} is missing interop:hasDataRegistry`);
    const { json: dataRegistry } = await httpClient(registrySet['interop:hasDataRegistry']);
    return Promise.all((0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(dataRegistry['interop:hasDataRegistration']).map((dataRegistrationUri)=>(0, $fc7c1b7c9f4dc3a9$export$2e2bcd8739ae039)(dataRegistrationUri, httpClient)));
};
var $df7dd80ec544c185$export$2e2bcd8739ae039 = $df7dd80ec544c185$var$fetchDataRegistryContainers;





/**
 * Return the containers registered in the type indexes of an agent (user, group...)
 * An index which cannot be read (such as the private index of someone else) is ignored
 */ const $1d87afdcd3df5a87$var$fetchTypeIndexContainers = async (agent, baseUrl, httpClient)=>{
    const typeRegistrations = {
        public: [],
        private: []
    };
    try {
        if (agent['solid:publicTypeIndex']) {
            const { json: publicTypeIndex } = await httpClient(agent['solid:publicTypeIndex']);
            typeRegistrations.public = (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(publicTypeIndex?.['solid:hasTypeRegistration']);
        }
    } catch (e) {
        console.warn(`Unable to read the public type index of ${agent.id}`, e);
    }
    try {
        if (agent['pim:preferencesFile']) {
            const { json: preferencesFile } = await httpClient(agent['pim:preferencesFile']);
            if (preferencesFile?.['solid:privateTypeIndex']) {
                const { json: privateTypeIndex } = await httpClient(preferencesFile['solid:privateTypeIndex']);
                typeRegistrations.private = (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(privateTypeIndex?.['solid:hasTypeRegistration']);
            }
        }
    } catch (e) {
        console.warn(`Unable to read the private type index of ${agent.id}`, e);
    }
    const containers = [];
    for (const mode of Object.keys(typeRegistrations))for (const typeRegistration of typeRegistrations[mode]){
        const types = (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(typeRegistration['solid:forClass']);
        containers.push({
            label: {
                en: (0, $fj9kP$capitalCase)(types[0].split(':')[1], {
                    separateNumbers: true
                })
            },
            path: typeRegistration['solid:instanceContainer'].replace(baseUrl, ''),
            types: await (0, $36aa010ec46eaf45$export$2e2bcd8739ae039)(types, agent['@context']),
            private: mode === 'private'
        });
    }
    return containers;
};
var $1d87afdcd3df5a87$export$2e2bcd8739ae039 = $1d87afdcd3df5a87$var$fetchTypeIndexContainers;


// The information of the existing containers prevails on the new ones with the same path
const $822a634cc4559425$var$mergeContainers = (containers, newContainers)=>{
    const merged = [
        ...containers
    ];
    for (const container of newContainers){
        const index = merged.findIndex((c)=>c.path === container.path);
        if (index !== -1) merged[index] = {
            ...container,
            ...merged[index]
        };
        else merged.push(container);
    }
    return merged;
};
var $822a634cc4559425$export$2e2bcd8739ae039 = $822a634cc4559425$var$mergeContainers;


const $7a0641f2e4fb28de$export$5829b17d57f3a3fa = (webId, agent)=>agent['pim:storage'] || (0, $fj9kP$urljoin)(webId, 'data');
/**
 * Return the configuration of the data server of another pod than the user's one (group...), with the containers
 * that can be read in its data registry and type indexes.
 * Its SPARQL endpoint is reserved to its owner, so its containers are fetched instead.
 */ const $7a0641f2e4fb28de$var$fetchPodServer = async (webId, httpClient)=>{
    const { json: agent } = await httpClient(webId);
    const server = {
        baseUrl: $7a0641f2e4fb28de$export$5829b17d57f3a3fa(webId, agent),
        onDemand: true,
        containers: []
    };
    try {
        const containers = await (0, $df7dd80ec544c185$export$2e2bcd8739ae039)(webId, httpClient);
        server.containers = containers.map(({ uri: uri, ...container })=>({
                ...container,
                path: uri.replace(server.baseUrl, '')
            }));
    } catch (e) {
        console.warn(`Unable to read the data registry of ${webId}`, e);
    }
    server.containers = (0, $822a634cc4559425$export$2e2bcd8739ae039)(server.containers, await (0, $1d87afdcd3df5a87$export$2e2bcd8739ae039)(agent, server.baseUrl, httpClient));
    return server;
};
var $7a0641f2e4fb28de$export$2e2bcd8739ae039 = $7a0641f2e4fb28de$var$fetchPodServer;




const $143de1c1f21344e7$var$isURL = (value)=>(typeof value === 'string' || value instanceof String) && value.startsWith('http');
const $143de1c1f21344e7$var$getOntologiesFromContextJson = (contextJson)=>{
    const ontologies = {};
    for (const [key, value] of Object.entries(contextJson))if ($143de1c1f21344e7$var$isURL(value)) ontologies[key] = value;
    return ontologies;
};
const $143de1c1f21344e7$var$getOntologiesFromContextUrl = async (contextUrl)=>{
    const { json: json } = await (0, $fj9kP$fetchUtils).fetchJson(contextUrl, {
        headers: new Headers({
            Accept: 'application/ld+json'
        })
    });
    return $143de1c1f21344e7$var$getOntologiesFromContextJson(json['@context']);
};
const $143de1c1f21344e7$var$getOntologiesFromContext = async (context)=>{
    let ontologies = {};
    if (Array.isArray(context)) for (const contextUrl of context)ontologies = {
        ...ontologies,
        ...await $143de1c1f21344e7$var$getOntologiesFromContextUrl(contextUrl)
    };
    else if (typeof context === 'string') ontologies = await $143de1c1f21344e7$var$getOntologiesFromContextUrl(context);
    else ontologies = $143de1c1f21344e7$var$getOntologiesFromContextJson(context);
    return ontologies;
};
var $143de1c1f21344e7$export$2e2bcd8739ae039 = $143de1c1f21344e7$var$getOntologiesFromContext;


const $9808be090468fc68$var$dataProvider = (originalConfig)=>{
    // Keep in memory for refresh
    let config;
    const configListeners = new Set();
    const pendingPodServers = {};
    const setConfig = (newConfig)=>{
        config = newConfig;
        configListeners.forEach((listener)=>listener(config));
    };
    // Other pods than the user's one (e.g. groups), added when they are needed
    const addPodServer = async (webId)=>{
        const server = await (0, $7a0641f2e4fb28de$export$2e2bcd8739ae039)(webId, config.httpClient);
        const dataServers = {
            ...config.dataServers,
            [webId]: server
        };
        const authFetch = (0, $00b6445d7042c29d$export$1ac69e0fa5b5498b)(dataServers);
        config.dataset.setContext('solid', {
            fetch: authFetch
        });
        setConfig(await (0, $33bf2a661b5c0cbd$export$2e2bcd8739ae039)({
            ...config,
            dataServers: dataServers,
            httpClient: (0, $00b6445d7042c29d$export$5ff1805767bd358a)(dataServers),
            authFetch: authFetch
        }));
        return config;
    };
    const prepareConfig = async ()=>{
        const fetchJson = (0, $00b6445d7042c29d$export$5ff1805767bd358a)(originalConfig.dataServers);
        const authFetchFn = (0, $00b6445d7042c29d$export$1ac69e0fa5b5498b)(originalConfig.dataServers);
        const dataset = (0, $fj9kP$createConnectedLdoDataset)([
            (0, $fj9kP$solidConnectedPlugin)
        ]);
        dataset.setContext('solid', {
            fetch: authFetchFn
        });
        config = {
            ...originalConfig,
            httpClient: fetchJson,
            authFetch: authFetchFn,
            dataset: dataset
        };
        config.dataServers ??= {};
        // Load plugins.
        for (const plugin of config.plugins){
            if (plugin.transformConfig) try {
                config = await plugin.transformConfig(config);
            } catch (error) {
                console.error('Error setting up data provider plugin', plugin.name, error);
            }
        }
        // Configure httpClient & authFetch again with possibly updated data servers
        config.httpClient = (0, $00b6445d7042c29d$export$5ff1805767bd358a)(config.dataServers);
        config.authFetch = (0, $00b6445d7042c29d$export$1ac69e0fa5b5498b)(config.dataServers);
        dataset.setContext('solid', {
            fetch: config.authFetch
        });
        // Create the LDO dataset with the solidConnectedPlugin. It will be used to manage the RDF data.
        config.dataset = dataset;
        // Useful for debugging: Attach httpClient & authFetch to global document.
        // @ts-expect-error TS(2339)
        document.httpClient = config.httpClient;
        // @ts-expect-error TS(2339)
        document.authFetch = authFetchFn;
        if (!config.ontologies && config.jsonContext) config.ontologies = await (0, $143de1c1f21344e7$export$2e2bcd8739ae039)(config.jsonContext);
        else if (!config.jsonContext && config.ontologies) config.jsonContext = config.ontologies;
        else if (!config.jsonContext && !config.ontologies) throw new Error(`Either the JSON context or the ontologies must be set`);
        if (!config.returnFailedResources) config.returnFailedResources = false;
        config = await (0, $33bf2a661b5c0cbd$export$2e2bcd8739ae039)(config);
        console.debug('Config after plugins', config);
        setConfig(config);
    };
    // Immediately call the preload plugins
    const prepareConfigPromise = prepareConfig();
    const waitForPrepareConfig = (method)=>async (...args)=>{
            await prepareConfigPromise; // Return immediately if plugins have already been loaded
            return method(config)(...args);
        };
    return {
        getList: waitForPrepareConfig((0, $1caf729dc3ce856d$export$2e2bcd8739ae039)),
        getMany: waitForPrepareConfig((0, $4704ee0f6c5ac80d$export$2e2bcd8739ae039)),
        getManyReference: waitForPrepareConfig((0, $ca9c98aad8d79793$export$2e2bcd8739ae039)),
        getOne: waitForPrepareConfig((0, $4861cda99f97e87d$export$2e2bcd8739ae039)),
        create: waitForPrepareConfig((0, $d12d4cfb47175317$export$2e2bcd8739ae039)),
        update: waitForPrepareConfig((0, $c5031381f4dfc62d$export$2e2bcd8739ae039)),
        updateMany: ()=>{
            throw new Error('updateMany is not implemented yet');
        },
        delete: waitForPrepareConfig((0, $9510970b8e7eb9e2$export$2e2bcd8739ae039)),
        deleteMany: waitForPrepareConfig((0, $9b978ac85d859b57$export$2e2bcd8739ae039)),
        // Custom methods
        patch: waitForPrepareConfig((0, $cdfdce6efa87baab$export$2e2bcd8739ae039)),
        getDataModels: waitForPrepareConfig((0, $52333268224773ef$export$2e2bcd8739ae039)),
        getDataServers: waitForPrepareConfig((0, $294fdd580f2e7246$export$2e2bcd8739ae039)),
        getLocalDataServers: (0, $294fdd580f2e7246$export$2e2bcd8739ae039)(originalConfig),
        fetch: waitForPrepareConfig((c)=>(0, $00b6445d7042c29d$export$5ff1805767bd358a)(c.dataServers)),
        authFetch: waitForPrepareConfig((c)=>(0, $00b6445d7042c29d$export$1ac69e0fa5b5498b)(c.dataServers)),
        getDataset: waitForPrepareConfig((c)=>()=>c.dataset),
        uploadFile: waitForPrepareConfig((c)=>(rawFile)=>(0, $b17c43e3301545ca$export$a5575dbeeffdad98)(rawFile, c)),
        expandTypes: waitForPrepareConfig((c)=>(types)=>(0, $36aa010ec46eaf45$export$2e2bcd8739ae039)(types, c.jsonContext)),
        getConfig: waitForPrepareConfig((c)=>()=>c),
        refreshConfig: async ()=>{
            await prepareConfig();
            return config;
        },
        addPodServer: async (webId)=>{
            await prepareConfigPromise;
            if (config.dataServers[webId]) return config;
            pendingPodServers[webId] ??= addPodServer(webId).finally(()=>delete pendingPodServers[webId]);
            return pendingPodServers[webId];
        },
        // Async because react-admin's useDataProvider expects a promise from every method
        onConfigChange: async (listener)=>{
            configListeners.add(listener);
            return ()=>{
                configListeners.delete(listener);
            };
        }
    };
};
var $9808be090468fc68$export$2e2bcd8739ae039 = $9808be090468fc68$var$dataProvider;





const $861da9be2c0e62eb$var$getPrefixFromUri = (uri, ontologies)=>{
    for (const [prefix, namespace] of Object.entries(ontologies)){
        if (uri.startsWith(namespace)) return uri.replace(namespace, `${prefix}:`);
    }
    return uri;
};
var $861da9be2c0e62eb$export$2e2bcd8739ae039 = $861da9be2c0e62eb$var$getPrefixFromUri;






/**
 * Adds `dataServers.user` properties to configuration (baseUrl, sparqlEndpoint, proxyUrl, ...).
 */ const $cdd3c71a628eeefe$var$configureUserStorage = ()=>({
        name: 'configureUserStorage',
        transformConfig: async (config)=>{
            const token = localStorage.getItem('token');
            // If the user is logged in
            if (token) {
                const payload = (0, $fj9kP$jwtdecode)(token);
                const webId = payload.webId || payload.webid; // Currently we must deal with both formats
                const { json: user } = await config.httpClient(webId);
                if (user) {
                    const newConfig = {
                        ...config
                    };
                    // The user's Pod must be the only auth server, otherwise its proxy would not be used
                    Object.values(newConfig.dataServers).forEach((server)=>delete server.authServer);
                    newConfig.dataServers[webId] = {
                        pod: true,
                        default: true,
                        authServer: true,
                        baseUrl: (0, $7a0641f2e4fb28de$export$5829b17d57f3a3fa)(webId, user),
                        sparqlEndpoint: user.endpoints?.['void:sparqlEndpoint'] || (0, $fj9kP$urljoin)(webId, 'sparql'),
                        proxyUrl: user.endpoints?.proxyUrl,
                        containers: []
                    };
                    if (!newConfig.jsonContext) newConfig.jsonContext = [
                        'https://www.w3.org/ns/activitystreams',
                        (0, $fj9kP$urljoin)(new URL(webId).origin, '/.well-known/context.jsonld')
                    ];
                    return newConfig;
                }
            }
            // Nothing to change
            return config;
        }
    });
var $cdd3c71a628eeefe$export$2e2bcd8739ae039 = $cdd3c71a628eeefe$var$configureUserStorage;







const $d7a7484a035f15cd$var$getContainerFromDataRegistration = async (dataRegistrationUri, config)=>{
    const { uri: uri, ...container } = await (0, $fc7c1b7c9f4dc3a9$export$2e2bcd8739ae039)(dataRegistrationUri, config.httpClient);
    const userStorage = (0, $aed10b8332b5d58a$export$2e2bcd8739ae039)('default', config.dataServers);
    const { baseUrl: baseUrl } = config.dataServers[userStorage];
    return {
        ...container,
        path: uri.replace(baseUrl, '')
    };
};
var $d7a7484a035f15cd$export$2e2bcd8739ae039 = $d7a7484a035f15cd$var$getContainerFromDataRegistration;


/**
 * Return a function that look if an app (clientId) is registered with an user (webId)
 * If not, it redirects to the endpoint provided by the user's authorization agent
 * See https://solid.github.io/data-interoperability-panel/specification/#authorization-agent
 */ const $2c257b4237cb14ca$var$fetchAppRegistration = (pluginConfig = {})=>{
    const { includeSelectedResources: includeSelectedResources = true } = pluginConfig;
    return {
        name: 'fetchAppRegistration',
        transformConfig: async (config)=>{
            const token = localStorage.getItem('token');
            // If the user is logged in
            if (token) {
                const payload = (0, $fj9kP$jwtdecode)(token);
                const webId = payload.webId || payload.webid; // Currently we must deal with both formats
                const { json: user } = await config.httpClient(webId);
                const authAgentUri = user['interop:hasAuthorizationAgent'];
                if (authAgentUri) {
                    // Find if an application registration is linked to this user
                    // See https://solid.github.io/data-interoperability-panel/specification/#agent-registration-discovery
                    const { headers: headers } = await config.httpClient(authAgentUri);
                    if (headers.has('Link')) {
                        const linkHeader = (0, $fj9kP$httplinkheader).parse(headers.get('Link'));
                        const registeredAgentLinkHeader = linkHeader.rel('http://www.w3.org/ns/solid/interop#registeredAgent');
                        if (registeredAgentLinkHeader.length > 0) {
                            const appRegistrationUri = registeredAgentLinkHeader[0].anchor;
                            const { json: appRegistration } = await config.httpClient(appRegistrationUri);
                            const newConfig = {
                                ...config
                            };
                            // Load access grants concurrently to improve performances
                            const results = await Promise.all((0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(appRegistration['interop:hasAccessGrant']).map(async (accessGrantUri)=>{
                                const { json: accessGrant } = await config.httpClient(accessGrantUri);
                                const container = await (0, $d7a7484a035f15cd$export$2e2bcd8739ae039)(accessGrant['interop:hasDataRegistration'], config);
                                container.server = accessGrant['interop:dataOwner'];
                                if (accessGrant['interop:scopeOfGrant'] === 'interop:AllFromRegistry') return container;
                                else if (accessGrant['interop:scopeOfGrant'] === 'interop:SelectedFromRegistry') {
                                    if (!includeSelectedResources) return undefined;
                                    container.selectedResources = (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(accessGrant['interop:hasDataInstance']);
                                    return container;
                                }
                            }));
                            // Put data shared by other users in other servers (storages)
                            for (const container of results.flat().filter((i)=>i !== undefined))if (!newConfig.dataServers[container.server]) newConfig.dataServers[container.server] = {
                                pod: true,
                                baseUrl: `${container.server}/data`,
                                containers: [
                                    container
                                ]
                            };
                            else newConfig.dataServers[container.server].containers.push(container);
                            return newConfig;
                        }
                    }
                }
            }
            return config;
        }
    };
};
var $2c257b4237cb14ca$export$2e2bcd8739ae039 = $2c257b4237cb14ca$var$fetchAppRegistration;




/**
 * Plugin to add data registrations to the user containers, by fetching the registry set.
 *
 * Requires the `configureUserStorage` plugin.
 *
 * @returns {Configuration} The configuration with the data registrations added to `dataServers.user.containers`
 */ const $91255e144bb55afc$var$fetchDataRegistry = ()=>({
        name: 'fetchDataRegistry',
        transformConfig: async (config)=>{
            const token = localStorage.getItem('token');
            // If the user is logged in
            if (token) {
                const payload = (0, $fj9kP$jwtdecode)(token);
                const webId = payload.webId || payload.webid; // Currently we must deal with both formats
                if (!config.dataServers[webId]) throw new Error(`You must configure the user storage first with the configureUserStorage plugin`);
                const containers = await (0, $df7dd80ec544c185$export$2e2bcd8739ae039)(webId, config.httpClient);
                if (containers.length > 0) {
                    const { baseUrl: baseUrl } = config.dataServers[webId];
                    const newConfig = {
                        ...config
                    };
                    newConfig.dataServers[webId].containers?.push(...containers.map(({ uri: uri, ...container })=>({
                            ...container,
                            path: uri.replace(baseUrl, '')
                        })));
                    return newConfig;
                }
            }
            // Nothing to change
            return config;
        }
    });
var $91255e144bb55afc$export$2e2bcd8739ae039 = $91255e144bb55afc$var$fetchDataRegistry;





/**
 * Plugin to add type indexes to the user containers, by fetching the them.
 *
 * Requires the `configureUserStorage` plugin.
 *
 * @returns {Configuration} The configuration with the data registrations added to `dataServers.user.containers`
 */ const $2d5f75df63129ebc$var$fetchTypeIndexes = ()=>({
        name: 'fetchTypeIndexes',
        transformConfig: async (config)=>{
            const token = localStorage.getItem('token');
            // If the user is logged in
            if (token) {
                const payload = (0, $fj9kP$jwtdecode)(token);
                const webId = payload.webId || payload.webid; // Currently we must deal with both formats
                if (!config.dataServers[webId]) throw new Error(`You must configure the user storage first with the configureUserStorage plugin`);
                const { json: user } = await config.httpClient(webId);
                const containers = await (0, $1d87afdcd3df5a87$export$2e2bcd8739ae039)(user, config.dataServers[webId].baseUrl, config.httpClient);
                if (containers.length > 0) {
                    const newConfig = {
                        ...config
                    };
                    newConfig.dataServers[webId].containers = (0, $822a634cc4559425$export$2e2bcd8739ae039)(newConfig.dataServers[webId].containers, containers);
                    return newConfig;
                }
            }
            return config;
        }
    });
var $2d5f75df63129ebc$export$2e2bcd8739ae039 = $2d5f75df63129ebc$var$fetchTypeIndexes;




const $a87fd63d8fca0380$var$fetchVoidEndpoints = ()=>({
        name: 'fetchVoidEndpoints',
        transformConfig: async (config)=>{
            let results = [];
            try {
                results = await Promise.all(Object.entries(config.dataServers).filter(([_, server])=>server.pod !== true && server.void !== false).map(async ([key, server])=>config.httpClient(new URL('/.well-known/void', server.baseUrl).toString()).then((result)=>({
                            key: key,
                            context: result.json?.['@context'],
                            datasets: result.json?.['@graph']
                        })).catch((e)=>{
                        if (e.status === 404 || e.status === 401 || e.status === 500) return {
                            key: key,
                            error: e.message
                        };
                        throw e;
                    })));
            } catch (e) {
            // Do not throw error if no endpoint found
            }
            results = results.filter((result)=>result.datasets);
            if (results.length > 0) {
                const newConfig = {
                    ...config
                };
                for (const result of results){
                    // Ignore unfetchable endpoints
                    if (result.datasets) for (const dataset of result.datasets){
                        newConfig.dataServers[result.key].name ??= dataset['dc:title'];
                        newConfig.dataServers[result.key].description ??= dataset['dc:description'];
                        newConfig.dataServers[result.key].sparqlEndpoint ??= dataset['void:sparqlEndpoint'];
                        newConfig.dataServers[result.key].containers ??= [];
                        for (const partition of (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(dataset['void:classPartition']))for (const type of (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(partition['void:class'])){
                            const path = partition['void:uriSpace'].replace(dataset['void:uriSpace'], '/');
                            const expandedTypes = await (0, $36aa010ec46eaf45$export$2e2bcd8739ae039)([
                                type
                            ], result.context);
                            const containerIndex = newConfig.dataServers[result.key].containers.findIndex((c)=>c.path === path);
                            if (containerIndex !== -1) {
                                // If a container with this path already exist, merge types
                                const mergedTypes = [
                                    ...newConfig.dataServers[result.key].containers[containerIndex].types,
                                    ...expandedTypes
                                ].filter((v, i, a)=>a.indexOf(v) === i);
                                newConfig.dataServers[result.key].containers[containerIndex] = {
                                    ...newConfig.dataServers[result.key].containers[containerIndex],
                                    types: mergedTypes,
                                    binaryResources: mergedTypes.includes('http://semapps.org/ns/core#File')
                                };
                            } else newConfig.dataServers[result.key].containers.push({
                                path: path,
                                types: expandedTypes,
                                binaryResources: expandedTypes.includes('http://semapps.org/ns/core#File')
                            });
                        }
                    }
                }
                return newConfig;
            } else return config;
        }
    });
var $a87fd63d8fca0380$export$2e2bcd8739ae039 = $a87fd63d8fca0380$var$fetchVoidEndpoints;





const $3677b4de74c3d10d$var$useDataProviderConfig = ()=>{
    const dataProvider = (0, $fj9kP$useDataProvider)();
    const [config, setConfig] = (0, $fj9kP$useState)();
    (0, $fj9kP$useEffect)(()=>{
        let unsubscribe;
        let unmounted = false;
        dataProvider.getConfig().then((c)=>{
            if (!unmounted) setConfig(c);
        });
        // Updated when pods are added or when the user logs in or out
        dataProvider.onConfigChange(setConfig).then((u)=>{
            if (unmounted) u();
            else unsubscribe = u;
        });
        return ()=>{
            unmounted = true;
            unsubscribe?.();
        };
    }, [
        dataProvider,
        setConfig
    ]);
    return config;
};
var $3677b4de74c3d10d$export$2e2bcd8739ae039 = $3677b4de74c3d10d$var$useDataProviderConfig;



const $52b38c5b114c348c$var$compactPredicate = async (predicate, context)=>{
    const result = await (0, $fj9kP$jsonld).compact({
        [predicate]: ''
    }, context);
    return Object.keys(result).find((key)=>key !== '@context');
};
var $52b38c5b114c348c$export$2e2bcd8739ae039 = $52b38c5b114c348c$var$compactPredicate;


const $72db0904d77f0f1e$var$useCompactPredicate = (predicate, context)=>{
    const config = (0, $3677b4de74c3d10d$export$2e2bcd8739ae039)();
    const [result, setResult] = (0, $fj9kP$useState)();
    (0, $fj9kP$useEffect)(()=>{
        if (config && predicate) (0, $52b38c5b114c348c$export$2e2bcd8739ae039)(predicate, context || config.jsonContext).then((r)=>{
            setResult(r);
        });
    }, [
        predicate,
        setResult,
        config,
        context
    ]);
    return result;
};
var $72db0904d77f0f1e$export$2e2bcd8739ae039 = $72db0904d77f0f1e$var$useCompactPredicate;




const $3a9656756670cb78$var$useDataModels = ()=>{
    const config = (0, $3677b4de74c3d10d$export$2e2bcd8739ae039)();
    return config?.resources;
};
var $3a9656756670cb78$export$2e2bcd8739ae039 = $3a9656756670cb78$var$useDataModels;



const $4daf4cf698ee4eed$var$useDataServers = ()=>{
    const config = (0, $3677b4de74c3d10d$export$2e2bcd8739ae039)();
    return config?.dataServers;
};
var $4daf4cf698ee4eed$export$2e2bcd8739ae039 = $4daf4cf698ee4eed$var$useDataServers;





const $586fa0ea9d02fa12$var$useContainers = (resourceId, serverKeys)=>{
    const dataModels = (0, $3a9656756670cb78$export$2e2bcd8739ae039)();
    const dataServers = (0, $4daf4cf698ee4eed$export$2e2bcd8739ae039)();
    const [containers, setContainers] = (0, $fj9kP$useState)([]);
    // A string, as an array given inline would change on every render
    const serverKeysDep = (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(serverKeys).join(',');
    (0, $fj9kP$useEffect)(()=>{
        if (dataServers && dataModels) {
            if (resourceId) {
                const dataModel = dataModels[resourceId];
                setContainers((0, $15b841e67a1ba752$export$2e2bcd8739ae039)((0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(dataModel.types), serverKeys, dataServers));
            } else {
                const parsedServerKeys = (0, $99cc2e4a2a3c100b$export$2e2bcd8739ae039)(serverKeys || '@all', dataServers);
                setContainers(parsedServerKeys.map((serverKey)=>dataServers[serverKey]?.containers || []).flat());
            }
        }
    }, [
        dataModels,
        dataServers,
        setContainers,
        resourceId,
        serverKeysDep
    ]);
    return containers;
};
var $586fa0ea9d02fa12$export$2e2bcd8739ae039 = $586fa0ea9d02fa12$var$useContainers;







const $9d2c669bd52faa31$var$useContainersByTypes = (types)=>{
    const dataServers = (0, $4daf4cf698ee4eed$export$2e2bcd8739ae039)();
    const dataProvider = (0, $fj9kP$useDataProvider)();
    const [containers, setContainers] = (0, $fj9kP$useState)([]);
    (0, $fj9kP$useEffect)(()=>{
        if (dataServers && types) dataProvider.expandTypes((0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(types)).then((expandedTypes)=>{
            setContainers((0, $15b841e67a1ba752$export$2e2bcd8739ae039)(expandedTypes, '@all', dataServers));
        }).catch(()=>{
        // Ignore errors
        });
    }, [
        dataServers,
        dataProvider,
        setContainers,
        types
    ]);
    return containers;
};
var $9d2c669bd52faa31$export$2e2bcd8739ae039 = $9d2c669bd52faa31$var$useContainersByTypes;




const $43097d0b613bd4db$var$useContainerByUri = (containerUri)=>{
    const dataServers = (0, $4daf4cf698ee4eed$export$2e2bcd8739ae039)();
    const [container, setContainer] = (0, $fj9kP$useState)();
    (0, $fj9kP$useEffect)(()=>{
        if (dataServers && containerUri) Object.keys(dataServers).forEach((serverKey)=>{
            dataServers[serverKey].containers?.forEach((c)=>{
                if (c.uri === containerUri) setContainer(c);
            });
        });
    }, [
        dataServers,
        setContainer,
        containerUri
    ]);
    return container;
};
var $43097d0b613bd4db$export$2e2bcd8739ae039 = $43097d0b613bd4db$var$useContainerByUri;





const $7d9911a250866af6$var$findCreateContainerWithTypes = (types, createServerKey, dataServers)=>{
    if (!dataServers[createServerKey].containers) throw new Error(`Data server ${createServerKey} has no declared containers`);
    const matchingContainers = dataServers[createServerKey].containers.filter((container)=>container.types?.some((t)=>types.includes(t)));
    if (matchingContainers.length === 0) throw new Error(`No container found matching with types ${JSON.stringify(types)}. You can set explicitly the create.container property of the resource.`);
    else if (matchingContainers.length > 1) throw new Error(`More than one container found matching with types ${JSON.stringify(types)}. You must set the create.server or create.container property for the resource.`);
    return matchingContainers[0].uri;
};
var $7d9911a250866af6$export$2e2bcd8739ae039 = $7d9911a250866af6$var$findCreateContainerWithTypes;




const $8dbb0c8c3814e663$var$useGetCreateContainerUri = ()=>{
    const dataModels = (0, $3a9656756670cb78$export$2e2bcd8739ae039)();
    const dataServers = (0, $4daf4cf698ee4eed$export$2e2bcd8739ae039)();
    const getCreateContainerUri = (0, $fj9kP$useCallback)((resourceId)=>{
        if (!resourceId || !dataModels || !dataServers || !dataModels[resourceId]) return undefined;
        const dataModel = dataModels[resourceId];
        if (dataModel.create?.container) return dataModel.create.container;
        else if (dataModel.create?.server) return (0, $7d9911a250866af6$export$2e2bcd8739ae039)(dataModel.types, dataModel.create.server, dataServers);
        else {
            const defaultServerKey = (0, $aed10b8332b5d58a$export$2e2bcd8739ae039)('default', dataServers);
            if (!defaultServerKey) throw new Error(`No default dataServer found. You can set explicitly one setting the "default" attribute to true`);
            return (0, $7d9911a250866af6$export$2e2bcd8739ae039)(dataModel.types, defaultServerKey, dataServers);
        }
    }, [
        dataModels,
        dataServers
    ]);
    return getCreateContainerUri;
};
var $8dbb0c8c3814e663$export$2e2bcd8739ae039 = $8dbb0c8c3814e663$var$useGetCreateContainerUri;


const $35f3e75c86e51f35$var$useCreateContainerUri = (resourceId)=>{
    const getCreateContainerUri = (0, $8dbb0c8c3814e663$export$2e2bcd8739ae039)();
    const createContainerUri = (0, $fj9kP$useMemo)(()=>getCreateContainerUri(resourceId), [
        getCreateContainerUri,
        resourceId
    ]);
    return createContainerUri;
};
var $35f3e75c86e51f35$export$2e2bcd8739ae039 = $35f3e75c86e51f35$var$useCreateContainerUri;



const $e5a0eacd756fd1d5$var$useDataModel = (resourceId)=>{
    const config = (0, $3677b4de74c3d10d$export$2e2bcd8739ae039)();
    return config?.resources[resourceId];
};
var $e5a0eacd756fd1d5$export$2e2bcd8739ae039 = $e5a0eacd756fd1d5$var$useDataModel;








const $0c5cccc31d3b196d$var$compute = (externalLinks, record)=>typeof externalLinks === 'function' ? externalLinks(record) : externalLinks;
const $0c5cccc31d3b196d$var$isURL = (url)=>typeof url === 'string' && url.startsWith('http');
const $0c5cccc31d3b196d$var$useGetExternalLink = (componentExternalLinks)=>{
    // Since the externalLinks config is defined only locally, we don't need to wait for VOID endpoints fetching
    const dataProvider = (0, $fj9kP$useContext)((0, $fj9kP$DataProviderContext));
    // @ts-expect-error TS(2531): Object is possibly 'null'.
    const dataServers = dataProvider.getLocalDataServers();
    const serversExternalLinks = (0, $fj9kP$useMemo)(()=>{
        if (dataServers) return Object.fromEntries(Object.values(dataServers).map((server)=>{
            // If externalLinks is not defined in the data server, use external links for non-default servers
            // @ts-expect-error TS(2571): Object is of type 'unknown'.
            const externalLinks = server.externalLinks !== undefined ? server.externalLinks : !server.default;
            // @ts-expect-error TS(2571): Object is of type 'unknown'.
            return [
                server.baseUrl,
                externalLinks
            ];
        }));
    }, [
        dataServers
    ]);
    return (0, $fj9kP$useCallback)((record)=>{
        const computedComponentExternalLinks = $0c5cccc31d3b196d$var$compute(componentExternalLinks, record);
        // If the component explicitly asks not to display as external links, use an internal link
        if (computedComponentExternalLinks === false) return false;
        if (!record?.id) return false;
        const serverBaseUrl = Object.keys(serversExternalLinks).find((baseUrl)=>record?.id.startsWith(baseUrl));
        // If no matching data servers could be found, assume we have an internal link
        if (!serverBaseUrl) return false;
        const computedServerExternalLinks = $0c5cccc31d3b196d$var$compute(serversExternalLinks[serverBaseUrl], record);
        // If the data server explicitly asks not to display as external links, use an internal link
        if (computedServerExternalLinks === false) return false;
        if ($0c5cccc31d3b196d$var$isURL(computedComponentExternalLinks)) return computedComponentExternalLinks;
        if ($0c5cccc31d3b196d$var$isURL(computedServerExternalLinks)) return computedServerExternalLinks;
        return record.id;
    }, [
        serversExternalLinks,
        componentExternalLinks
    ]);
};
var $0c5cccc31d3b196d$export$2e2bcd8739ae039 = $0c5cccc31d3b196d$var$useGetExternalLink;





const $487567a146508c4e$var$useGetPrefixFromUri = ()=>{
    const config = (0, $3677b4de74c3d10d$export$2e2bcd8739ae039)();
    // The config is loaded asynchronously
    return (0, $fj9kP$useCallback)((uri)=>config ? (0, $861da9be2c0e62eb$export$2e2bcd8739ae039)(uri, config.ontologies) : uri, [
        config
    ]);
};
var $487567a146508c4e$export$2e2bcd8739ae039 = $487567a146508c4e$var$useGetPrefixFromUri;




/**
 * @example
 * <Show>
 *   <FilterHandler
 *     source="property" // ex pair:organizationOfMembership
 *     filter={{
 *       'propertyToFilter':'value'
 *     }} // ex {{'pair:membershipRole':'http://localhost:3000/membership-roles/role-1'}}
 *     >
 *     <SingleFieldList>
 *    </SingleFieldList>
 *   </FilterHandler>
 * </Show>
 */ const $d8039fd362ad4925$var$FilterHandler = ({ children: children, record: record, filter: filter, source: source, ...otherProps })=>{
    const [filtered, setFiltered] = (0, $fj9kP$useState)();
    (0, $fj9kP$useEffect)(()=>{
        if (record && source && Array.isArray(record?.[source])) {
            const filteredData = record?.[source].filter((r)=>{
                let eq = true;
                for(const key in filter){
                    const value = r[key];
                    if (Array.isArray(value)) {
                        if (!value.includes(filter[key])) eq = false;
                    } else if (value !== filter[key]) eq = false;
                }
                return eq;
            });
            const newRecord = {
                ...record
            };
            // undefined setted if no data to obtain no render in RightLabel or equivalent
            newRecord[source] = filteredData.length > 0 ? filteredData : undefined;
            setFiltered(newRecord);
        }
    }, [
        record,
        source,
        filter
    ]);
    return /*#__PURE__*/ (0, $fj9kP$jsx)((0, $fj9kP$Fragment), {
        children: (0, $fj9kP$react).Children.map(children, (child, i)=>{
            return /*#__PURE__*/ (0, $fj9kP$react).cloneElement(child, {
                ...otherProps,
                record: filtered,
                source: source
            });
        })
    });
};
var $d8039fd362ad4925$export$2e2bcd8739ae039 = $d8039fd362ad4925$var$FilterHandler;






/*
 * @example Label used in examples
 *  const Label = ({label, ...otherProps})=>{
 *     return <h2>{label}</h2>
 *  }
 *
 * @example show header for each group with group property thanks to groupHeader
 * <GroupedReferenceHandler
 *   source="property" // predicat of main record to show / ex pair:organizationOfMembership
 *   groupReference="RAresource" // React-Admin resource reference. this is the "group by" ressource. / ex MembershipRole
 *   groupHeader={({group,...otherProps}) => <Label {...otherProps} label={group['pair:label']}></Label> }
 *   filterProperty="property of source filtered by groupReference"
 * >
 *   <ArrayField source="property"> // same props as GroupedArrayField source
 *    <ImageList>
 *    </ImageList>
 *   </ArrayField>
 * </GroupedReferenceHandler>
 *
 * @example call chhildren with label thanks to groupLabel
 * <GroupedReferenceHandler
 *   source="property" // predicat of main record to show / ex pair:organizationOfMembership
 *   groupReference="RAresource" // React-Admin resource reference. this is the "group by" ressource. / ex MembershipRole
 *   groupLabel="property of RAresource display" // property of React-Admin resource to display. children call whith props "label" filled by groupLabel property of groupReference
 *   filterProperty="property of source filtered by groupReference"
 * >
 *   <Label>
 *   <ArrayField source="property"> // same props as GroupedArrayField source
 *    <ImageList>
 *    </ImageList>
 *   </ArrayField>
 * </GroupedReferenceHandler>
 *
 * @example conditional show of group if no data in source. Conditionale groupHeader is not possible because GroupedArrayField define group before filter ; need use chhildren.
 * const ConditionalSourceDefinedHandler = ({record,source,children,...otherProps})=>{
 *   if (record?.[source] && (!Array.isArray(record[source])||record[source].length>0)){
 *     return  React.Children.map(children, (child, i) => {
 *         return React.cloneElement(child, {...otherProps,record,source});
 *       })
 *   }else{
 *     return <></>
 *   }
 * }
 *
 * <GroupedReferenceHandler
 *   source="property" // predicat of main record to show / ex pair:organizationOfMembership
 *   groupReference="RAresource" // React-Admin resource reference. this is the "group by" ressource. / ex MembershipRole
 *   groupLabel="property of RAresource display" // property of React-Admin resource to display. children call whith props "label" filled by groupLabel property of groupReference
 *   filterProperty="property of source filtered by groupReference"
 * >
 *  <ConditionalSourceDefinedHandler>
 *   <Label>
 *   <ArrayField source="property"> // same props as GroupedArrayField source
 *    <ImageList>
 *    </ImageList>
 *   </ArrayField>
 *  </ConditionalSourceDefinedHandler>
 * </GroupedReferenceHandler>
 *
 *
 */ const $207a50667fa8cffa$var$GroupedReferenceHandler = ({ children: children, groupReference: groupReference, groupLabel: groupLabel, groupHeader: groupHeader, filterProperty: filterProperty, ...otherProps })=>{
    const record = (0, $fj9kP$useRecordContext)();
    const { data: data } = (0, $fj9kP$useGetList)(groupReference);
    return /*#__PURE__*/ (0, $fj9kP$jsx)((0, $fj9kP$Fragment), {
        children: data?.map((data, index)=>{
            const filter = {};
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            filter[filterProperty] = data.id;
            return /*#__PURE__*/ (0, $fj9kP$jsxs)((0, $fj9kP$Fragment), {
                children: [
                    groupHeader && groupHeader({
                        ...otherProps,
                        group: data
                    }),
                    /*#__PURE__*/ (0, $fj9kP$jsx)((0, $d8039fd362ad4925$export$2e2bcd8739ae039), {
                        ...otherProps,
                        record: record,
                        filter: filter,
                        label: data[groupLabel],
                        children: children
                    })
                ]
            });
        })
    });
};
var $207a50667fa8cffa$export$2e2bcd8739ae039 = $207a50667fa8cffa$var$GroupedReferenceHandler;






const $1a24ef5e038900c4$var$useReferenceInputStyles = (0, $fj9kP$makeStyles)()({
    form: {
        display: 'flex'
    },
    input: {
        paddingRight: '20px'
    }
});
const $1a24ef5e038900c4$var$useHideInputStyles = (0, $fj9kP$makeStyles)()({
    root: {
        display: 'none'
    }
});
const $1a24ef5e038900c4$var$ReificationArrayInput = (props)=>{
    const { reificationClass: reificationClass, children: children, ...otherProps } = props;
    const { classes: flexFormClasses } = $1a24ef5e038900c4$var$useReferenceInputStyles();
    const { classes: hideInputStyles } = $1a24ef5e038900c4$var$useHideInputStyles();
    return /*#__PURE__*/ (0, $fj9kP$jsx)((0, $fj9kP$ArrayInput), {
        ...otherProps,
        children: /*#__PURE__*/ (0, $fj9kP$jsxs)((0, $fj9kP$SimpleFormIterator), {
            // @ts-expect-error TS(2322): Type '{ children: any[]; classes: { form: any; }; ... Remove this comment to see the full error message
            classes: {
                form: flexFormClasses.form
            },
            children: [
                (0, $fj9kP$react).Children.map(props.children, (child, i)=>{
                    return /*#__PURE__*/ (0, $fj9kP$react).cloneElement(child, {
                        className: flexFormClasses.input
                    });
                }),
                /*#__PURE__*/ (0, $fj9kP$jsx)((0, $fj9kP$TextInput), {
                    className: hideInputStyles.root,
                    source: "type",
                    // @ts-expect-error TS(2322): Type '{ className: any; source: string; initialVal... Remove this comment to see the full error message
                    initialValue: reificationClass
                })
            ]
        })
    });
};
var $1a24ef5e038900c4$export$2e2bcd8739ae039 = $1a24ef5e038900c4$var$ReificationArrayInput;



/**
 * Find the solid notification description resource for a given resource URI.
 */ const $03d52e691e8dc945$var$findDescriptionResource = async (authenticatedFetch, resourceUri)=>{
    const { headers: headers } = await authenticatedFetch(resourceUri, {
        method: 'HEAD'
    });
    const linkHeader = headers.get('Link');
    const matches = linkHeader?.match(/<([^>]+)>;\s*rel="(?:describedby|http:\/\/www\.w3\.org\/ns\/solid\/terms#storageDescription)"/);
    if (!matches?.[1]) return undefined;
    // Don't use authenticatedFetch to get this endpoint
    const response = await fetch(matches[1], {
        headers: new Headers({
            Accept: 'application/ld+json'
        })
    });
    return await response.json();
};
const $03d52e691e8dc945$export$3edfe18db119b920 = async (authenticatedFetch, resourceUri, options = {
    type: 'WebSocketChannel2023'
})=>{
    const { type: type, closeAfter: closeAfter, startIn: startIn, rate: rate } = options;
    let { startAt: startAt, endAt: endAt } = options;
    if (startIn && !startAt) startAt = new Date(Date.now() + startIn).toISOString();
    if (closeAfter && !endAt) endAt = new Date(Date.now() + closeAfter).toISOString();
    const descriptionResource = await $03d52e691e8dc945$var$findDescriptionResource(authenticatedFetch, resourceUri);
    // TODO: use a json-ld parser / ldo in the future for this...
    // Get solid notification subscription service for the given type.
    const subscriptionService = (await Promise.all(// Get the subscription service resources (that describe a channel type).
    (0, $cc8adac4b83414eb$export$2e2bcd8739ae039)(descriptionResource.subscription || descriptionResource['notify:subscription']).map(async (subscriptionServiceOrUri)=>{
        // They might not be resolved...
        if (typeof subscriptionServiceOrUri === 'string') {
            // Don't use authenticatedFetch to get this endpoint
            const response = await fetch(subscriptionServiceOrUri, {
                headers: new Headers({
                    Accept: 'application/ld+json'
                })
            });
            return await response.json();
        }
        return subscriptionServiceOrUri;
    }))).find((service)=>{
        // Find for the correct channel type (e.g. web socket).
        const channelType = service.channelType ?? service['notify:channelType'];
        return channelType === type || channelType === `notify:${type}`;
    });
    if (!subscriptionService) throw new Error(`No solid notification subscription service found for type ${type}`);
    // Create a new channel.
    const { json: channel } = await authenticatedFetch(subscriptionService.id || subscriptionService['@id'], {
        method: 'POST',
        body: JSON.stringify({
            '@context': 'https://www.w3.org/ns/solid/notifications-context/v1',
            type: 'WebSocketChannel2023',
            topic: resourceUri,
            startAt: startAt,
            endAt: endAt,
            rate: rate
        })
    });
    return channel;
};
const $03d52e691e8dc945$export$28772ab4c256e709 = async (authenticatedFetch, resourceUri, options)=>{
    const channel = await $03d52e691e8dc945$export$3edfe18db119b920(authenticatedFetch, resourceUri, options);
    const receiveFrom = channel.receiveFrom || channel['notify:receiveFrom'];
    return new WebSocket(receiveFrom);
};
const $03d52e691e8dc945$var$registeredWebSockets = new Map();
/**
 * @param authenticatedFetch A react admin fetch function.
 * @param resourceUri The resource to subscribe to
 * @param options Options to pass to @see createSolidNotificationChannel, if the channel does not exist yet.
 * @returns {WebSocket} A new or existing web socket that subscribed to the given resource.
 */ const $03d52e691e8dc945$export$8d60734939c59ced = async (authenticatedFetch, resourceUri, options = {
    type: 'WebSocketChannel2023',
    closeAfter: 3600000
})=>{
    const socket = $03d52e691e8dc945$var$registeredWebSockets.get(resourceUri);
    if (socket) // Will resolve or is resolved already.
    return socket;
    // Create a promise, to return immediately and set the sockets cache.
    // This prevents racing conditions that create multiple channels.
    const wsPromise = $03d52e691e8dc945$export$28772ab4c256e709(authenticatedFetch, resourceUri, {
        ...options,
        type: 'WebSocketChannel2023'
    }).then((ws)=>{
        // Remove the promise from the cache, if it closes.
        ws.addEventListener('close', (e)=>{
            $03d52e691e8dc945$var$registeredWebSockets.delete(resourceUri);
        });
        // Close the socket, if the endAt / closeAfter time is reached.
        const closeIn = options.closeAfter ?? (options.endAt && new Date(options.endAt).getTime() - Date.now());
        if (closeIn) setTimeout(()=>{
            ws.close();
        }, closeIn);
        return ws;
    });
    $03d52e691e8dc945$var$registeredWebSockets.set(resourceUri, wsPromise);
    return wsPromise;
};


var $11242e90250f263e$exports = {};
/* eslint-disable @typescript-eslint/no-redundant-type-constituents */ 



export {$9808be090468fc68$export$2e2bcd8739ae039 as dataProvider, $dcde11998342d30d$export$2e2bcd8739ae039 as buildSparqlQuery, $8ad7b5ebbca2bb3e$export$2e2bcd8739ae039 as buildBlankNodesQuery, $4872a1c30c1fc60e$export$2e2bcd8739ae039 as getUriFromPrefix, $861da9be2c0e62eb$export$2e2bcd8739ae039 as getPrefixFromUri, $df7dd80ec544c185$export$2e2bcd8739ae039 as fetchDataRegistryContainers, $cdd3c71a628eeefe$export$2e2bcd8739ae039 as configureUserStorage, $2c257b4237cb14ca$export$2e2bcd8739ae039 as fetchAppRegistration, $91255e144bb55afc$export$2e2bcd8739ae039 as fetchDataRegistry, $2d5f75df63129ebc$export$2e2bcd8739ae039 as fetchTypeIndexes, $a87fd63d8fca0380$export$2e2bcd8739ae039 as fetchVoidEndpoints, $72db0904d77f0f1e$export$2e2bcd8739ae039 as useCompactPredicate, $586fa0ea9d02fa12$export$2e2bcd8739ae039 as useContainers, $9d2c669bd52faa31$export$2e2bcd8739ae039 as useContainersByTypes, $43097d0b613bd4db$export$2e2bcd8739ae039 as useContainerByUri, $35f3e75c86e51f35$export$2e2bcd8739ae039 as useCreateContainerUri, $e5a0eacd756fd1d5$export$2e2bcd8739ae039 as useDataModel, $3a9656756670cb78$export$2e2bcd8739ae039 as useDataModels, $3677b4de74c3d10d$export$2e2bcd8739ae039 as useDataProviderConfig, $4daf4cf698ee4eed$export$2e2bcd8739ae039 as useDataServers, $8dbb0c8c3814e663$export$2e2bcd8739ae039 as useGetCreateContainerUri, $0c5cccc31d3b196d$export$2e2bcd8739ae039 as useGetExternalLink, $487567a146508c4e$export$2e2bcd8739ae039 as useGetPrefixFromUri, $d8039fd362ad4925$export$2e2bcd8739ae039 as FilterHandler, $207a50667fa8cffa$export$2e2bcd8739ae039 as GroupedReferenceHandler, $1a24ef5e038900c4$export$2e2bcd8739ae039 as ReificationArrayInput, $03d52e691e8dc945$export$28772ab4c256e709 as createWsChannel, $03d52e691e8dc945$export$8d60734939c59ced as getOrCreateWsChannel, $03d52e691e8dc945$export$3edfe18db119b920 as createSolidNotificationChannel};
//# sourceMappingURL=index.es.js.map
