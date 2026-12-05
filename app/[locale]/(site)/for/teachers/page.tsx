import {getTranslations} from "next-intl/server";
import {TeacherPresentation} from "@/components/publicSite/presentations/TeacherPresentation";

export default function Page(){return <><TeacherPresentation/></>;}

export async function generateMetadata(){const t=await getTranslations("publicPages.teacher");return {title:t("metaTitle"),description:t("metaDescription")};}
