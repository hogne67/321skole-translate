// app/[locale]/child/layout.tsx
import type { ReactNode } from "react";

export default function ChildLayout({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <div className="min-h-screen bg-slate-50">
            <div className="mx-auto box-border w-full max-w-5xl p-4">{children}</div>
        </div>
    );
}
