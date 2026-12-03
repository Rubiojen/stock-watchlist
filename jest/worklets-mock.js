// Jest has no native UI thread, so worklets run from the library's own mock.
jest.mock("react-native-worklets", () =>
  require("react-native-worklets/src/mock"),
);
