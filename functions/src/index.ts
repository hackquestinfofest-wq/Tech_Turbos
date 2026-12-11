import { initializeApp } from "firebase-admin/app";

initializeApp();

export { linkInvite, syncRoleClaims } from "./roles.js";
