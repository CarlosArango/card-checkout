/**
 * CloudFront Function (viewer request) for the frontend behavior: client-side routes such as
 * `/products/abc` have no file in the bucket, so paths without a file extension get `index.html`.
 */
export const SPA_FALLBACK_CODE = `function handler(event) {
  var request = event.request;
  var last = request.uri.split('/').pop();
  if (last.indexOf('.') === -1) request.uri = '/index.html';
  return request;
}`;
