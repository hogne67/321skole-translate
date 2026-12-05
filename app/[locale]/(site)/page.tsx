import {getTranslations} from "next-intl/server";
import {HomePresentation} from "@/components/publicSite/presentations/HomePresentation";
import NorwayLegacyNotice from "@/components/domain/NorwayLegacyNotice";
export default function Page(){return <><NorwayLegacyNotice/><HomePresentation/></>;}

export async function generateMetadata(){const t=await getTranslations("publicPages.home");return {title:t("metaTitle"),description:t("metaDescription")};}
