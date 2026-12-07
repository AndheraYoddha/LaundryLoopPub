/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

/**
 * Logs a sanitized Firestore error without leaking auth metadata or raw paths to users,
 * and returns a clean user-facing error message.
 */
export function getFriendlyFirestoreErrorMessage(
  error: unknown,
  operationType: OperationType,
  path: string | null
): string {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const sanitizedMessage = rawMessage.replace(/[\r\n]+/g, ' ').slice(0, 300);
  console.error('Firestore Error:', {
    operationType,
    path,
    error: sanitizedMessage,
  });

  const lower = sanitizedMessage.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('permission_denied') || lower.includes('insufficient permissions')) {
    return 'Permission denied while saving changes. Check your household code or security rules.';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || lower.includes('network')) {
    return 'Could not sync with cloud. Check your internet connection and try again.';
  }
  return 'Could not sync with cloud. Check your internet connection or household settings.';
}

/**
 * Logs sanitized Firestore error details and throws a clean user-facing Error.
 */
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  throw new Error(getFriendlyFirestoreErrorMessage(error, operationType, path));
}
