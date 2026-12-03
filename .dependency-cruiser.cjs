// Module boundaries come from module-rules.json. CI fails on any violation.
const { modules, exceptions } = require('./module-rules.json');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dir = (mod, layer) => `^src/modules/${esc(mod)}/${layer}/`;
const allowedFrom = (from) => exceptions.filter((e) => e.from === from).map((e) => `^src/modules/${esc(e.to)}/`);

const perModule = modules.flatMap((mod) => [
  {
    name: `api-not-api:${mod}`,
    comment: 'An API must not import another API (declare exceptions in module-rules.json).',
    severity: 'error',
    from: { path: dir(mod, 'api') },
    to: { path: '^src/modules/[^/]+/api/', pathNot: [dir(mod, 'api'), ...allowedFrom(`${mod}/api`)] },
  },
  {
    name: `api-not-impl:${mod}`,
    comment: 'An API must not import an implementation.',
    severity: 'error',
    from: { path: dir(mod, 'api') },
    to: { path: '^src/modules/[^/]+/impl/', pathNot: allowedFrom(`${mod}/api`) },
  },
  {
    name: `impl-not-impl:${mod}`,
    comment: 'An implementation must not import another implementation.',
    severity: 'error',
    from: { path: dir(mod, 'impl'), pathNot: '\\.test\\.tsx?$' },
    to: { path: '^src/modules/[^/]+/impl/', pathNot: [dir(mod, 'impl'), ...allowedFrom(`${mod}/impl`)] },
  },
]);

module.exports = {
  forbidden: [
    ...perModule,
    {
      name: 'screens-use-apis',
      comment: 'Only the composition root (src/services) may import implementations.',
      severity: 'error',
      from: { path: '^src/', pathNot: ['^src/modules/', '^src/services/'] },
      to: { path: '^src/modules/[^/]+/impl/' },
    },
    {
      name: 'modules-not-app',
      comment: 'Modules must not depend on screens or on the composition root.',
      severity: 'error',
      from: { path: '^src/modules/' },
      to: { path: '^src/(app|services)/' },
    },
    {
      name: 'no-unknown-module',
      comment: 'Every folder in src/modules must be declared in module-rules.json and split into api/ and impl/.',
      severity: 'error',
      from: {},
      to: {
        path: '^src/modules/',
        pathNot: modules.map((m) => `^src/modules/${esc(m)}/(api|impl)/`),
      },
    },
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)node_modules/' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
    },
  },
};
