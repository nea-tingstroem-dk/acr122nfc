(function(angular) {
  'use strict';

  // The bridge client: the same code as wwwroot/acr122.js in Acr122Bridge, without the ES module export,
  // because CiviCRM combines all module scripts into one classic script.
  class Acr122 extends EventTarget {
    #url;
    #socket = null;
    #timer = null;
    #nextId = 1;
    #pending = new Map();

    constructor(url = 'ws://127.0.0.1:47122/ws') {
      super();
      this.#url = url;
    }

    /** Connects, and reconnects every 3 seconds if the connection drops. */
    connect() {
      if (this.#socket) return;
      clearTimeout(this.#timer);
      const socket = this.#socket = new WebSocket(this.#url);
      socket.onopen = () => this.#emit('open');
      socket.onmessage = e => this.#receive(JSON.parse(e.data));
      socket.onclose = () => {
        this.#drop();
        this.#timer = setTimeout(() => this.connect(), 3000);
      };
    }

    disconnect() {
      clearTimeout(this.#timer);
      if (!this.#socket) return;
      this.#socket.onclose = null;
      this.#socket.onmessage = null;
      this.#socket.close();
      this.#drop();
    }

    // Pass the uid from the card event to be sure the same card is still there.
    readNdef(uid) { return this.#send({ cmd: 'readNdef', uid }); }
    writeUri(uri, uid) { return this.#send({ cmd: 'writeUri', uri, uid }); }
    writeText(text, { lang, uid } = {}) { return this.#send({ cmd: 'writeText', text, lang, uid }); }

    /** Beeps 1 to 5 times. Works only while a card is on the reader. */
    beep(times = 1) { return this.#send({ cmd: 'beep', times }); }

    /** Rejects with an Error whose `code` is e.g. 'no_card', 'wrong_card' or 'not_connected'. */
    #send(command) {
      if (this.#socket?.readyState !== WebSocket.OPEN) {
        return Promise.reject(bridgeError('not_connected', 'Not connected to the NFC bridge.'));
      }
      const id = this.#nextId++;
      return new Promise((resolve, reject) => {
        this.#pending.set(id, { resolve, reject });
        this.#socket.send(JSON.stringify({ id, ...command }));
      });
    }

    #receive(message) {
      if (message.event) {
        const { event, ...detail } = message;
        this.#emit(event, detail);
        return;
      }
      const request = this.#pending.get(message.id);
      if (!request) return;
      this.#pending.delete(message.id);
      if (message.ok) request.resolve(message.result);
      else request.reject(bridgeError(message.error, message.message));
    }

    #drop() {
      this.#socket = null;
      for (const { reject } of this.#pending.values()) {
        reject(bridgeError('not_connected', 'The connection to the NFC bridge was lost.'));
      }
      this.#pending.clear();
      this.#emit('close');
    }

    #emit(name, detail) {
      this.dispatchEvent(new CustomEvent(name, { detail }));
    }
  }

  function bridgeError(code, message) {
    return Object.assign(new Error(message), { code });
  }

  angular.module('acr122').constant('Acr122Client', Acr122);

})(angular);
