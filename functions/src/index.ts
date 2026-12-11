import { initializeApp } from "firebase-admin/app";

initializeApp();

export { linkInvite, syncRoleClaims } from "./roles.js";
export { assistant } from "./assistant/http.js";
export { smsWebhook } from "./sms/http.js";
