import {getTranslations} from "next-intl/server";
import {SchoolPresentation} from "@/components/publicSite/presentations/SchoolPresentation";

export default function Page(){return <><SchoolPresentation/></>;}

export async function generateMetadata(){const t=await getTranslations("publicPages.school");return {title:t("metaTitle"),description:t("metaDescription")};}
