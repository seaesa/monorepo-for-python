import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

/** Undefined while Node renders the web pages, though the DOM types say it always exists. */
const webStorage = globalThis.localStorage as Storage | undefined;

/** Keychain/Keystore on native, localStorage on web. Used for auth tokens. */
export const secureStorage: StateStorage =
  Platform.OS === 'web'
    ? {
        getItem: (key) => webStorage?.getItem(key) ?? null,
        setItem: (key, value) => webStorage?.setItem(key, value),
        removeItem: (key) => webStorage?.removeItem(key),
      }
    : {
        getItem: (key) => SecureStore.getItemAsync(key),
        setItem: (key, value) => SecureStore.setItemAsync(key, value),
        removeItem: (key) => SecureStore.deleteItemAsync(key),
      };
