import {getTranslations} from "next-intl/server";
import OrderFormClient from "./OrderFormClient";

export default function SchoolOrderPage() {
  return <OrderFormClient />;
}

export async function generateMetadata(){const t=await getTranslations("publicPages.enquiry");return {title:t("metaTitle"),description:t("metaDescription")};}
