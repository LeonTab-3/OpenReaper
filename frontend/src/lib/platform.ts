import { t } from '../i18n/translate';

/** Which phone Reaper runs on. The iPhone app (App/WebHostController.swift) adds "ReaperIOS" to the user agent. */
export const PHONE_AGENT = /Android|ReaperIOS/i;
const agent = (): string => (typeof navigator === 'undefined' ? '' : (navigator.userAgent ?? ''));
export const onIos = (): boolean => /ReaperIOS/.test(agent());
/** The Android app (android/). A web page on an Android phone is not it. */
export const onAndroid = (): boolean => /Android/.test(agent()) && !onIos() && typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

type PhoneWords = { camera: string; blind: string };
const ANDROID: PhoneWords = {
  camera: 'Reaper needs the camera. Allow it in Android Settings, Apps, Reaper, Permissions.',
  blind: 'My camera shows me nothing. Allow the camera for Reaper in Android’s settings, or close it and open it again.',
};
const IPHONE: PhoneWords = {
  camera: 'Reaper needs the camera. Allow it in the Settings app, under Reaper.',
  blind: 'My camera shows me nothing. Allow the camera for Reaper in the Settings app, or close it and open it again.',
};
/** Sentences that name the phone's own settings. */
export const phoneWords = (): PhoneWords => (onIos() ? { camera: t(IPHONE.camera), blind: t(IPHONE.blind) } : { camera: t(ANDROID.camera), blind: t(ANDROID.blind) });
