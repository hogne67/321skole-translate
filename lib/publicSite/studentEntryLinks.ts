export function studentEntryLinks(locale: string) {
  const next = encodeURIComponent(`/${locale}/student`);
  return {
    code: `/${locale}/join?method=code`,
    account: `/${locale}/login?next=${next}`,
    selfStudy: `/${locale}/login?mode=signup&next=${next}`,
  };
}
