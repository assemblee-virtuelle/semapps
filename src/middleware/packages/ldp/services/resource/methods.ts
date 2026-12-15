import fs from 'fs';
import bytes from 'bytes';
import rdfparseModule from 'rdf-parse';
import streamifyString from 'streamify-string';
import { isomorphic } from 'rdf-isomorphic';
import { MIME_TYPES } from '@semapps/mime-types';
import moleculer from 'moleculer';
const { Errors } = moleculer;

// See the same line in @semapps/webacl's utils.ts: the parser is under `.default` when loaded as ESM,
// but already unwrapped when required from CJS (moleculer-runner under tsx).
const rdfParser = rdfparseModule.default ?? rdfparseModule;

const { MoleculerError } = Errors;

const DC_CREATOR = 'http://purl.org/dc/terms/creator';

const escapeLiteral = (value: string) => value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

// TODO put each method in a different file (problems with "this" not working)
export default {
  streamToFile(inputStream: any, filePath: any, maxSize: any) {
    return new Promise((resolve, reject) => {
      const fileWriteStream = fs.createWriteStream(filePath);
      const maxSizeInBytes = maxSize && bytes.parse(maxSize);
      let fileSize = 0;
      inputStream
        .on('data', (chunk: any) => {
          if (maxSizeInBytes) {
            fileSize += chunk.length;
            if (fileSize > maxSizeInBytes) {
              fileWriteStream.destroy(); // Stop persisting the file
              reject(new MoleculerError(`The file size is limited to ${maxSize}`, 413, 'CONTENT TOO LARGE'));
            }
          }
        })
        .pipe(fileWriteStream)
        .on('finish', resolve)
        .on('error', reject);
    });
  },
  // @ts-expect-error
  async bodyToTriples(body, contentType) {
    if (contentType === MIME_TYPES.JSON) {
      // @ts-expect-error
      return await this.broker.call('jsonld.parser.toQuads', { input: body });
    }
    if (!(typeof body === 'string')) throw new MoleculerError('no body provided', 400, 'BAD_REQUEST');
    return new Promise((resolve, reject) => {
      const textStream = streamifyString(body);
      // @ts-expect-error
      const res = [];
      rdfParser
        .parse(textStream, { contentType })
        .on('data', quad => res.push(quad))
        .on('error', error => reject(error))
        // @ts-expect-error
        .on('end', () => resolve(res));
    });
  },
  // The creator of a resource is set by the server, as permissions may depend on it
  filterCreator(triples: any, resourceUri: any) {
    return triples.filter(
      (triple: any) => !(triple.subject.value === resourceUri && triple.predicate.value === DC_CREATOR)
    );
  },
  // Blank nodes with the same content, attached to the same node with the same predicate, are kept only once
  removeDuplicatedBlankNodes(triples: any) {
    const triplesBySubject = new Map();
    for (const triple of triples) {
      if (triple.subject.termType === 'BlankNode') {
        if (!triplesBySubject.has(triple.subject.value)) triplesBySubject.set(triple.subject.value, []);
        triplesBySubject.get(triple.subject.value).push(triple);
      }
    }

    const signature = (blankNode: string, depth = 0): string =>
      depth > 10
        ? ''
        : (triplesBySubject.get(blankNode) || [])
            .map(
              ({ predicate, object }: any) =>
                `${predicate.value} ${
                  object.termType === 'BlankNode'
                    ? `[${signature(object.value, depth + 1)}]`
                    : `${object.termType}:${object.value}@${object.language}^${object.datatype?.value}`
                }`
            )
            .sort()
            .join(';');

    const removedBlankNodes = new Set();
    const keptLinks = new Set();
    for (const { subject, predicate, object } of triples) {
      if (object.termType === 'BlankNode' && !removedBlankNodes.has(subject.value)) {
        const link = `${subject.value} ${predicate.value} ${signature(object.value)}`;
        if (keptLinks.has(link)) {
          const toRemove = [object.value];
          while (toRemove.length > 0) {
            const blankNode = toRemove.pop();
            removedBlankNodes.add(blankNode);
            for (const triple of triplesBySubject.get(blankNode) || []) {
              if (triple.object.termType === 'BlankNode') toRemove.push(triple.object.value);
            }
          }
        } else {
          keptLinks.add(link);
        }
      }
    }

    return triples.filter(
      (triple: any) =>
        !removedBlankNodes.has(triple.subject.value) &&
        !(triple.object.termType === 'BlankNode' && removedBlankNodes.has(triple.object.value))
    );
  },
  isSameGraph(triples1: any, triples2: any) {
    return triples1.length === triples2.length && isomorphic(triples1, triples2);
  },
  nodeToString(node: any) {
    switch (node.termType) {
      case 'Variable':
        return `?${node.value}`;
      case 'NamedNode':
        return `<${node.value}>`;
      case 'BlankNode':
        return `_:${node.value}`;
      case 'Literal':
        if (node.datatype.value === 'http://www.w3.org/2001/XMLSchema#string') {
          // Use triple quotes SPARQL notation to allow new lines and double quotes
          // See https://www.w3.org/TR/sparql11-query/#QSynLiterals
          return `'''${escapeLiteral(node.value)}'''`;
        } else if (node.datatype.value === 'http://www.w3.org/1999/02/22-rdf-syntax-ns#langString') {
          return `'''${escapeLiteral(node.value)}'''@${node.language}`;
        } else {
          return `"${node.value}"^^<${node.datatype.value}>`;
        }

      default:
        throw new Error(`Unknown node type: ${node.termType}`);
    }
  },
  triplesToString(triples: any) {
    return triples
      .map(
        (triple: any) =>
          `${this.nodeToString(triple.subject)} <${triple.predicate.value}> ${this.nodeToString(triple.object)} .`
      )
      .join('\n');
  }
};
