import { FieldValue, getFirestore, type Firestore, type Transaction } from "firebase-admin/firestore";

export type NotificationType =
    | "teacher_feedback"
    | "new_assignment"
    | "system"
    | "product_update";

type CreateNotificationInput = {
    uid: string;
    type: NotificationType;
    title: string;
    body: string;
    link?: string | null;
};

export async function createNotification(input: CreateNotificationInput, context?: { db: Firestore; tx: Transaction }) {
    const db = context?.db ?? getFirestore();
    const ref = db.collection("users").doc(input.uid).collection("notifications").doc();
    const notification = {
        type: input.type,
        title: input.title,
        body: input.body,
        link: input.link || null,
        read: false,
        createdAt: FieldValue.serverTimestamp(),
    };
    if (context) {
        context.tx.create(ref, notification);
    } else {
        await ref.create(notification);
    }
}
