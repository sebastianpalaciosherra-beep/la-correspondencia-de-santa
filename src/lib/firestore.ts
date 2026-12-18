import { FieldValue, Firestore } from '@google-cloud/firestore';

declare global {
  var __santaFirestoreInstance: Firestore | undefined;
}

/**
 * Inicialización lazy (singleton) de Cloud Firestore usando ADC / IAM del entorno.
 */
export function getFirestoreDb(): Firestore {
  if (!globalThis.__santaFirestoreInstance) {
    globalThis.__santaFirestoreInstance = new Firestore({
      projectId: process.env.GOOGLE_CLOUD_PROJECT || undefined,
    });
  }
  return globalThis.__santaFirestoreInstance;
}

export { FieldValue };
