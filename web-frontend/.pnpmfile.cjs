// openapi-typescript (the API type generator, `pnpm api:generate`) runs on the
// TypeScript compiler API, which TypeScript 7 no longer ships. Give it its own
// TypeScript 5 instead of the project's: the app still type-checks with 7.
// Drop this hook once openapi-typescript supports TypeScript 7.
function readPackage(pkg) {
  if (pkg.name === 'openapi-typescript') {
    delete pkg.peerDependencies?.typescript;
    pkg.dependencies = { ...pkg.dependencies, typescript: '^5.9.3' };
  }
  return pkg;
}

module.exports = { hooks: { readPackage } };
