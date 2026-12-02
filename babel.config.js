// babel-preset-expo only enables the React Compiler when Metro asks for it.
// Jest is not Metro, so add the compiler in tests too: components must be
// tested exactly as the app compiles them (see the v0.1.0 lesson crash).
module.exports = function (api) {
  const isTest = api.env('test');
  return {
    presets: ['babel-preset-expo'],
    plugins: isTest ? [['babel-plugin-react-compiler', {}]] : [],
  };
};
