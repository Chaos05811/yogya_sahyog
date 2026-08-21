import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';

import { resetAskAiSession } from './askAiSession';
import { createFarmerProfile } from './farmerProfile';
import { auth } from './firebase';
import {
  getCurrentUser,
  getLanguageId,
  logoutCurrentUser,
  readAppData,
  writeAppData,
  type StoredUser,
} from './userStore';

const AUTH_EMAIL_DOMAIN = 'users.yogya.app';

export function emailFromMobile(mobile: string): string {
  return `${mobile}@${AUTH_EMAIL_DOMAIN}`;
}

export function mobileFromEmail(email: string | null | undefined): string {
  if (!email) {
    return '';
  }
  const [local] = email.split('@');
  return local.replace(/\D/g, '').slice(-10);
}

function mapAuthError(error: unknown, fallback: string): Error {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return new Error('This mobile number already has an account. Please login.');
    case 'auth/user-not-found':
      return new Error('No account found. Please create an account.');
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return new Error('Mobile number or password is incorrect.');
    case 'auth/too-many-requests':
      return new Error('Too many attempts. Please try again later.');
    case 'auth/network-request-failed':
      return new Error('Network error. Check your connection and try again.');
    case 'auth/weak-password':
      return new Error('Password must be at least 8 characters.');
    default:
      return error instanceof Error ? error : new Error(fallback);
  }
}

export function waitForAuthUser(): Promise<User | null> {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(user);
    });
  });
}

async function syncLocalSession(input: {
  name: string;
  mobile: string;
  languageId: string;
}): Promise<void> {
  const data = await readAppData();
  const existing = data.users.find((user) => user.mobile === input.mobile);
  const languageId = input.languageId || data.languageId || 'en';

  if (existing) {
    existing.name = input.name.trim() || existing.name;
    existing.languageId = languageId;
    existing.password = '';
  } else {
    data.users.push({
      name: input.name.trim(),
      mobile: input.mobile,
      password: '',
      languageId,
      createdAt: new Date().toISOString(),
      hasCompletedLocation: false,
      location: null,
    });
  }

  data.currentUserMobile = input.mobile;
  data.languageId = languageId;
  await writeAppData(data);
}

export async function signUpWithMobile(input: {
  name: string;
  mobile: string;
  password: string;
  languageId: string;
}): Promise<StoredUser> {
  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      emailFromMobile(input.mobile),
      input.password,
    );
    const name = input.name.trim();
    if (name) {
      await updateProfile(credential.user, { displayName: name });
    }
    await syncLocalSession({
      name,
      mobile: input.mobile,
      languageId: input.languageId,
    });
    const user = await getCurrentUser();
    if (!user) {
      throw new Error('Could not create account.');
    }
    return user;
  } catch (error) {
    throw mapAuthError(error, 'Could not create account.');
  }
}

export async function loginWithMobile(
  mobile: string,
  password: string,
  languageId?: string,
): Promise<StoredUser> {
  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      emailFromMobile(mobile),
      password,
    );
    const savedLanguage = languageId || (await getLanguageId());
    await syncLocalSession({
      name: credential.user.displayName ?? '',
      mobile,
      languageId: savedLanguage,
    });
    try {
      await createFarmerProfile({
        name: credential.user.displayName?.trim() || 'Farmer',
        phone_no: mobile,
      });
    } catch {
      // Login still succeeds if DynamoDB is unreachable; location save will retry.
    }
    const user = await getCurrentUser();
    if (!user) {
      throw new Error('Login failed.');
    }
    return user;
  } catch (error) {
    throw mapAuthError(error, 'Login failed.');
  }
}

export async function getSessionUser(): Promise<StoredUser | null> {
  const firebaseUser = await waitForAuthUser();
  if (!firebaseUser) {
    return getCurrentUser();
  }

  const mobile = mobileFromEmail(firebaseUser.email);
  if (!mobile) {
    return getCurrentUser();
  }

  await syncLocalSession({
    name: firebaseUser.displayName ?? '',
    mobile,
    languageId: await getLanguageId(),
  });
  return getCurrentUser();
}

export async function logoutSession(): Promise<void> {
  resetAskAiSession();
  await signOut(auth);
  await logoutCurrentUser();
}

export async function changePasswordWithCurrent(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user?.email) {
    throw new Error('NO_USER');
  }
  try {
    const credential = EmailAuthProvider.credential(user.email, input.currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, input.newPassword);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    if (
      code === 'auth/wrong-password' ||
      code === 'auth/invalid-credential' ||
      code === 'auth/invalid-login-credentials'
    ) {
      throw new Error('WRONG_PASSWORD');
    }
    if (code === 'auth/weak-password') {
      throw new Error('WEAK_PASSWORD');
    }
    throw mapAuthError(error, 'Could not change password.');
  }
}
