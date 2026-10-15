/**
 * Customer (storefront) Firebase instance
 * ------------------------------------------------------------------
 * Customers sign in through a SEPARATE named Firebase app so their session
 * never collides with an administrator's session in the admin panel
 * (Firebase keeps one signed-in user per app instance).
 */
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { firebaseConfig } from "./config";

const CUSTOMER_APP_NAME = "atrab-customer";

const customerApp = getApps().some((a) => a.name === CUSTOMER_APP_NAME)
  ? getApp(CUSTOMER_APP_NAME)
  : initializeApp(firebaseConfig, CUSTOMER_APP_NAME);

export const customerAuth = getAuth(customerApp);
export const customerDb = getFirestore(customerApp);
export default customerApp;
