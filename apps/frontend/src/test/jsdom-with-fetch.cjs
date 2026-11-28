const { TestEnvironment } = require('jest-environment-jsdom');

// jsdom lacks fetch and TextEncoder, and RTK Query needs Node's Request to accept the AbortSignal it creates.
const nodeGlobals = [
  'fetch',
  'Request',
  'Response',
  'Headers',
  'AbortController',
  'AbortSignal',
  'TextEncoder',
  'TextDecoder',
];

class JsdomWithFetch extends TestEnvironment {
  async setup() {
    await super.setup();
    for (const name of nodeGlobals) this.global[name] = globalThis[name];
  }
}

module.exports = JsdomWithFetch;
