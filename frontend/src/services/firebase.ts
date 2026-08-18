import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  type Auth,
  type Persistence,
} from 'firebase/auth';
import * as FirebaseAuth from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyAUdeMuQo6W7i7jW_z3ha1t_2ZMgfsIzXg',
  authDomain: 'yogya-7b688.firebaseapp.com',
  projectId: 'yogya-7b688',
  storageBucket: 'yogya-7b688.firebasestorage.app',
  messagingSenderId: '302044134012',
  appId: '1:302044134012:android:8b5714b7ea05808126e7f9',
};

const app = getApps()[0] ?? initializeApp(firebaseConfig);

function getNativePersistence(): Persistence {
  const authModule = FirebaseAuth as typeof FirebaseAuth & {
    getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
  };
  return authModule.getReactNativePersistence(AsyncStorage);
}

function createAuth(): Auth {
  try {
    return initializeAuth(app, {
      persistence: getNativePersistence(),
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createAuth();
