/* Work With Us (/work-with-us): the contact form's roles and the contact
   addresses. The role strings are stored as-is in Firestore
   (contactSubmissions.role, max 100 chars per firestore.rules). */

export const JOIN_ROLES = [
  "School administrator",
  "Cafeteria staff",
  "Student, I want to join",
  "Partner organization / food bank / community fridge",
  "Press",
] as const;
export type JoinRole = (typeof JOIN_ROLES)[number];

/** /work-with-us?as=student picks the role for you. */
export const ROLE_FROM_AS: Record<string, JoinRole> = {
  student: "Student, I want to join",
  school: "School administrator",
  dropoff: "Partner organization / food bank / community fridge",
  press: "Press",
};

export const CONTACT_EMAIL = "contact@stocktheblock.com";
/** FormSubmit (formsubmit.co) forwards each message to this inbox. */
export const FORM_MAIL_TO = "stockingtheblock@gmail.com";

/** Field limits, the same as the inputs' maxlength and firestore.rules. */
export const JOIN_LIMITS = { name: 200, email: 320, org: 200, message: 5000 } as const;
