<?php
// Loaded only where it is used: by modules that require it, and by Afforms that use one of the exports.
return [
  'js' => [
    'ang/acr122.js',
    'ang/acr122/*.js',
  ],
  'requires' => [],
  'basePages' => [],
  'exports' => [
    'acr122-status' => 'E',
    'acr122-fill' => 'A',
    'acr122-scan' => 'A',
  ],
];
