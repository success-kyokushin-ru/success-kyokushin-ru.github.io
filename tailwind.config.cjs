module.exports = {
  content: ['./index.html', './assets/js/*.js', './data/*.js'],
  corePlugins: { preflight: false, container: false },
  theme: { extend: { colors: { club: '#dc3d32' } } },
};
