/**
 * Firestore rules tests for customer accounts and orders.
 *
 * Run (needs Java + Firebase CLI, once):
 *   npm i -D @firebase/rules-unit-testing
 *   npx firebase emulators:exec --only firestore "node tests/customer-rules.test.mjs"
 */
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection, query, where, serverTimestamp } from "firebase/firestore";

const env = await initializeTestEnvironment({
  projectId: "atrab-customer-rules",
  firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
});

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, "admins/admin1"), { email: "admin@a.com", role: "Admin", active: true });
  await setDoc(doc(db, "customers/active1"), { uid: "active1", name: "Asha", email: "asha@a.com", phone: "", role: "customer", status: "active", emailVerified: true, createdAt: new Date(), updatedAt: new Date() });
  await setDoc(doc(db, "customers/unver1"), { uid: "unver1", name: "Uma", email: "uma@a.com", phone: "", role: "customer", status: "active", emailVerified: false, createdAt: new Date(), updatedAt: new Date() });
  await setDoc(doc(db, "customers/off1"), { uid: "off1", name: "Omar", email: "omar@a.com", phone: "", role: "customer", status: "inactive", emailVerified: true, createdAt: new Date(), updatedAt: new Date() });
  await setDoc(doc(db, "orders/o1"), { customerUid: "active1", items: [{ name: "x" }], totalAmount: 100 });
});

const as = (uid, token = {}) => (uid ? env.authenticatedContext(uid, token) : env.unauthenticatedContext()).firestore();
const NEW = as("new1", { email: "new@a.com", email_verified: false });
const ACTIVE = as("active1", { email: "asha@a.com", email_verified: true });
const UNVER = as("unver1", { email: "uma@a.com", email_verified: false });
const OFF = as("off1", { email: "omar@a.com", email_verified: true });
const ADMIN = as("admin1", { email: "admin@a.com", email_verified: true });
const ANON = as(null);

const profile = (over = {}) => ({
  uid: "new1", name: "New Person", email: "new@a.com", phone: "9876543210", role: "customer", status: "active",
  emailVerified: false, termsAcceptedAt: serverTimestamp(), createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...over,
});

let pass = 0, fail = 0;
const t = async (name, p) => { try { await p; pass++; console.log("  ✓", name); } catch (e) { fail++; console.log("  ✗", name, "→", e.message.split("\n")[0]); } };

console.log("registration");
await t("cannot register as admin role", assertFails(setDoc(doc(NEW, "customers/new1"), profile({ role: "admin" }))));
await t("cannot register as inactive/other status", assertFails(setDoc(doc(NEW, "customers/new1"), profile({ status: "vip" }))));
await t("cannot pre-mark email verified", assertFails(setDoc(doc(NEW, "customers/new1"), profile({ emailVerified: true }))));
await t("cannot use someone else's email", assertFails(setDoc(doc(NEW, "customers/new1"), profile({ email: "boss@a.com" }))));
await t("cannot add extra fields", assertFails(setDoc(doc(NEW, "customers/new1"), profile({ isAdmin: true }))));
await t("phone with country code rejected", assertFails(setDoc(doc(NEW, "customers/new1"), profile({ phone: "+91 98765 43210" }))));
await t("9-digit phone rejected", assertFails(setDoc(doc(NEW, "customers/new1"), profile({ phone: "987654321" }))));
await t("phone starting with 5 rejected", assertFails(setDoc(doc(NEW, "customers/new1"), profile({ phone: "5876543210" }))));
await t("cannot create another user's profile", assertFails(setDoc(doc(NEW, "customers/other"), profile({ uid: "other" }))));
await t("valid registration succeeds", assertSucceeds(setDoc(doc(NEW, "customers/new1"), profile())));

console.log("reading");
await t("customer reads own profile", assertSucceeds(getDoc(doc(ACTIVE, "customers/active1"))));
await t("customer cannot read another profile", assertFails(getDoc(doc(ACTIVE, "customers/unver1"))));
await t("customer cannot list customers", assertFails(getDocs(collection(ACTIVE, "customers"))));
await t("visitor cannot read profiles", assertFails(getDoc(doc(ANON, "customers/active1"))));
await t("admin can list customers", assertSucceeds(getDocs(collection(ADMIN, "customers"))));
await t("visitor can still read products", assertSucceeds(getDoc(doc(ANON, "products/any"))));

console.log("updating");
await t("customer updates name/phone", assertSucceeds(updateDoc(doc(ACTIVE, "customers/active1"), { name: "Asha K", phone: "9876543210", updatedAt: serverTimestamp() })));
await t("customer cannot change role", assertFails(updateDoc(doc(ACTIVE, "customers/active1"), { role: "admin", updatedAt: serverTimestamp() })));
await t("customer cannot reactivate / change status", assertFails(updateDoc(doc(OFF, "customers/off1"), { status: "active", updatedAt: serverTimestamp() })));
await t("inactive customer cannot edit profile", assertFails(updateDoc(doc(OFF, "customers/off1"), { name: "x", updatedAt: serverTimestamp() })));
await t("cannot fake emailVerified", assertFails(updateDoc(doc(UNVER, "customers/unver1"), { emailVerified: true, updatedAt: serverTimestamp() })));
await t("cannot change email", assertFails(updateDoc(doc(ACTIVE, "customers/active1"), { email: "x@a.com", updatedAt: serverTimestamp() })));
await t("customer cannot delete profile", assertFails(deleteDoc(doc(ACTIVE, "customers/active1"))));

await t("customer cannot set an invalid phone", assertFails(updateDoc(doc(ACTIVE, "customers/active1"), { phone: "98765", updatedAt: serverTimestamp() })));

console.log("audit log");
await t("admin reads audit log", assertSucceeds(getDocs(collection(ADMIN, "customer_audit"))));
await t("customer cannot read audit log", assertFails(getDocs(collection(ACTIVE, "customer_audit"))));
await t("admin cannot write audit log from browser", assertFails(setDoc(doc(ADMIN, "customer_audit/x"), { action: "fake" })));

console.log("orders");
const order = (uid) => ({ customerUid: uid, items: [{ name: "Oud", qty: 1 }], totalAmount: 199 });
await t("visitor cannot order", assertFails(setDoc(doc(ANON, "orders/a"), order("x"))));
await t("unverified customer cannot order", assertFails(setDoc(doc(UNVER, "orders/b"), order("unver1"))));
await t("inactive customer cannot order", assertFails(setDoc(doc(OFF, "orders/c"), order("off1"))));
await t("cannot order for someone else", assertFails(setDoc(doc(ACTIVE, "orders/d"), order("unver1"))));
await t("verified active customer can order", assertSucceeds(setDoc(doc(ACTIVE, "orders/e"), order("active1"))));
await t("customer reads own orders", assertSucceeds(getDocs(query(collection(ACTIVE, "orders"), where("customerUid", "==", "active1")))));
await t("customer cannot read others' orders", assertFails(getDocs(collection(ACTIVE, "orders"))));
await t("inactive customer cannot read orders", assertFails(getDoc(doc(OFF, "orders/o1"))));

console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
