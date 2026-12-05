export const publicNavigation = [
  { key: "teachers", path: "/for/teachers" },
  { key: "schools", path: "/skoler" },
  { key: "parents", path: "/for/parents" },
  { key: "students", path: "/for/students" },
  { key: "pricing", path: "/pricing" },
  { key: "trust", path: "/school/trust" },
] as const;

export const publicLocales = [
  { code: "nb", label: "Norsk" },
  { code: "en", label: "English" },
  { code: "pt", label: "Português" },
] as const;

export function publicPath(pathname: string, locale: string) {
  const prefix = `/${locale}`;
  return pathname === prefix ? "/" : pathname.startsWith(`${prefix}/`) ? pathname.slice(prefix.length) : pathname;
}

export function isPublicNavigationCurrent(key: string, path: string) {
  if (key === "teachers") return path === "/for/teachers";
  if (key === "students") return path === "/for/students";
  if (key === "parents") return path === "/for/parents";
  if (key === "schools") return path === "/skoler" || path.startsWith("/skoler/");
  if (key === "pricing") return path === "/pricing";
  if (key === "trust") return path === "/privacy" || path.startsWith("/school/");
  return false;
}
