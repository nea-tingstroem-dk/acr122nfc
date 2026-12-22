(function(angular) {
  'use strict';

  /**
   * Shared connection to the reader.
   *
   *   acr122.status            'off' | 'connecting' | 'noReader' | 'ready'
   *   acr122.card              the card on the reader, or null
   *   acr122.connect()         call this from a click the first time (browser permission prompt)
   *   acr122.onScan($scope, card => ...)   until $scope is destroyed
   *   acr122.readNdef(uid), writeUri(uri, uid), writeText(text, {lang, uid}), beep(times)
   */
  angular.module('acr122').factory('acr122', function($q, $rootScope, $window, Acr122Client) {
    const REMEMBER = 'acr122.connect';
    const client = new Acr122Client();
    const service = {
      status: 'off',
      card: null,

      connect: function() {
        if (service.status !== 'off') return;
        service.status = 'connecting';
        client.connect();
      },

      onScan: function($scope, callback) {
        $scope.$on('$destroy', $rootScope.$on('acr122:card', (event, card) => callback(card)));
      },

      readNdef: (uid) => $q.when(client.readNdef(uid)),
      writeUri: (uri, uid) => $q.when(client.writeUri(uri, uid)),
      writeText: (text, options) => $q.when(client.writeText(text, options)),
      beep: (times) => $q.when(client.beep(times)),
    };

    function on(name, handler) {
      client.addEventListener(name, (event) => $rootScope.$apply(() => handler(event.detail)));
    }

    on('open', () => remember());
    on('state', (state) => {
      service.status = state.reader ? 'ready' : 'noReader';
      service.card = state.card || null;
    });
    on('reader', (reader) => service.status = reader.connected ? 'ready' : 'noReader');
    on('close', () => {
      service.status = 'connecting';
      service.card = null;
    });
    on('cardRemoved', () => service.card = null);
    on('card', (card) => {
      service.card = card;
      // Every open tab hears every scan. Only the one the user is looking at should act on it.
      if ($window.document.visibilityState === 'visible') $rootScope.$emit('acr122:card', card);
    });
    on('cardError', (error) => CRM.alert(error.message, '', 'error'));

    // Once a connection has worked on this PC, later pages connect without a click.
    function remember() {
      try { $window.localStorage.setItem(REMEMBER, '1'); } catch (e) {}
    }
    let remembered = false;
    try { remembered = $window.localStorage.getItem(REMEMBER) === '1'; } catch (e) {}
    if (remembered) service.connect();

    return service;
  });

})(angular);
