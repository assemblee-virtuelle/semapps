import urlJoin from 'url-join';
import { v4 as uuidV4 } from 'uuid';
import type { ServiceSchema } from 'moleculer';
import NotificationChannelMixin from './notification-channel.mixin.ts';

const CONNECTION_TIMEOUT = 60_000;

/** @type {import('moleculer').ServiceSchema} */
const WebSocketChannel2023Service = {
  name: 'solid-notifications.provider.websocket' as const,
  mixins: [NotificationChannelMixin],
  settings: {
    channelType: 'WebSocketChannel2023',
    sendOrReceive: 'receive',
    // A channel is useless once its connection is closed, so it is not stored
    persistChannels: false,
    baseUrl: null,
    typeIndex: 'private',
    endpoint: {
      path: '/.notifications/WebSocketChannel2023',
      initialData: {
        'notify:channelType': 'notify:WebSocketChannel2023',
        'notify:feature': ['notify:endAt', 'notify:rate', 'notify:startAt', 'notify:state']
      }
    }
  },
  async started() {
    this.socketConnections = [];

    this.broker.call('api.addWebSocketRoute', {
      name: 'notification-websocket',
      route: `/.notifications/WebSocketChannel2023/socket/:id`,
      handlers: {
        /** @param {import('@activitypods/core/services/websocket/websocket.mixin').Connection} connection */
        onConnection: (connection: any) => {
          this.logger.debug('onConnection', connection.requestUrl);

          const channel = this.channels.find((c: any) => c.receiveFrom === connection.requestUrl);
          // Check if the requested channel is registered.
          if (!channel) {
            // 4000-4999 are the codes available to applications, other numbers throw an error
            connection.webSocket.close(4404, 'Channel not found.');
            return;
          }
          clearTimeout(channel.connectionTimeout);
          this.socketConnections.push(connection);
        },
        onClose: (event: any, connection: any) => {
          this.logger.debug('onClose', connection.requestUrl);
          this.socketConnections = this.socketConnections.filter((c: any) => c !== connection);
          const channel = this.channels.find((c: any) => c.receiveFrom === connection.requestUrl);
          if (channel && !this.socketConnections.some((c: any) => c.requestUrl === channel.receiveFrom)) {
            // The client will subscribe again if it needs to
            this.removeChannel(channel);
          }
        },
        // onMessage: (message, connection) => {
        //   this.logger.debug('onMessage', message, connection.requestUrl);
        //   // We don't expect any messages.
        // },
        onError: (event: any, connection: any) => {
          this.logger.debug('onError', event, connection.requestUrl);
          // There is nothing to handle here.
        }
      }
    });
  },
  methods: {
    onChannelCreated(channel) {
      // Forget the channels to which nobody connected
      channel.connectionTimeout = setTimeout(() => {
        if (!this.socketConnections.some((c: any) => c.requestUrl === channel.receiveFrom)) {
          this.removeChannel(channel);
        }
      }, CONNECTION_TIMEOUT).unref();
    },
    onChannelDeleted(channel) {
      if (!channel) return;
      clearTimeout(channel.connectionTimeout);
      // Close open connections (is removed from array on close event).
      this.socketConnections
        .filter((socketConnection: any) => socketConnection.requestUrl === channel.receiveFrom)
        .forEach((connection: any) => connection.webSocket.close(1001, 'The channel was deleted.'));
    },
    onEvent(channel, activity) {
      const message = JSON.stringify({
        ...activity,
        published: new Date().toISOString()
      });

      this.socketConnections
        .filter((socketConnection: any) => socketConnection.requestUrl === channel.receiveFrom)
        .forEach((connection: any) => connection.webSocket.send(message));
    },
    createReceiveFromUri() {
      // Create a random URI to be registered for `receiveFrom` for a new channel under `this.channels`.
      // Web socket requests to this URI are subsequently accepted (as validated in `onConnection`).
      return urlJoin(
        this.settings.baseUrl.replace('http', 'ws'),
        '.notifications',
        'WebSocketChannel2023',
        'socket',
        uuidV4()
      );
    }
  }
} satisfies ServiceSchema;

export default WebSocketChannel2023Service;

declare global {
  export namespace Moleculer {
    export interface AllServices {
      [WebSocketChannel2023Service.name]: typeof WebSocketChannel2023Service;
    }
  }
}
