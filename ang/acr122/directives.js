(function(angular) {
  'use strict';

  // <acr122-status></acr122-status>: connect button and reader status.
  angular.module('acr122').component('acr122Status', {
    template:
      '<button type="button" class="btn btn-default" ng-if="$ctrl.nfc.status === \'off\'" ng-click="$ctrl.nfc.connect()">{{:: $ctrl.ts("Connect card reader") }}</button>' +
      '<span role="status" ng-if="$ctrl.nfc.status !== \'off\'">{{ $ctrl.text[$ctrl.nfc.status] }}</span>',
    controller: function(acr122) {
      this.nfc = acr122;
      this.ts = CRM.ts('acr122nfc');
      this.text = {
        connecting: this.ts('Card reader service not reachable. Trying to connect…'),
        noReader: this.ts('No card reader found. Plug it in.'),
        ready: this.ts('Card reader ready'),
      };
    },
  });

  // <div acr122-fill><af-field name="..." /></div>: puts the UID of a scanned card in the text input inside.
  angular.module('acr122').directive('acr122Fill', function(acr122, $timeout) {
    return {
      restrict: 'A',
      link: function(scope, element) {
        acr122.onScan(scope, (card) => {
          // After the current digest, because the events below start a new one.
          $timeout(() => {
            const input = element[0].matches('input') ? element[0] : element[0].querySelector('input[type=text], input:not([type])');
            if (!input || input.disabled) return;
            input.value = card.uid;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
          }, 0, false);
        });
      },
    };
  });

  // <div acr122-scan="$ctrl.found(card)">: runs an expression for each scanned card.
  angular.module('acr122').directive('acr122Scan', function(acr122) {
    return {
      restrict: 'A',
      link: function(scope, element, attrs) {
        acr122.onScan(scope, (card) => scope.$eval(attrs.acr122Scan, { card: card }));
      },
    };
  });

})(angular);
