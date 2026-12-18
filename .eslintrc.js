module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // React Navigation calls tabBarIcon / headerRight as plain render
    // functions, not as component types, so defining them inline is fine.
    'react/no-unstable-nested-components': ['warn', { allowAsProps: true }],
  },
};
