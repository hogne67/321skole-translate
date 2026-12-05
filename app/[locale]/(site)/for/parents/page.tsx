import {getTranslations} from "next-intl/server";
import {ParentsPresentation} from "@/components/publicSite/presentations/ParentsPresentation";

export default function Page(){return <><ParentsPresentation/></>;}

export async function generateMetadata(){const t=await getTranslations("publicPages.parents");return {title:t("metaTitle"),description:t("metaDescription")};}
