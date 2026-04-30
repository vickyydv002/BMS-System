jest.mock('react-native-vector-icons/Ionicons', () => {
  const React = require('react');
  const {Text} = require('react-native');

  const Icon = ({name, testID, ...props}) =>
    React.createElement(Text, {testID: testID || `icon-${name || 'mock'}`, ...props});

  Icon.loadFont = jest.fn();
  return Icon;
});
