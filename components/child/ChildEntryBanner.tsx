import Image from "next/image";

export default function ChildEntryBanner() {
    return (
        <Image
            src="/images/child-room-top1.png"
            alt=""
            width={1152}
            height={312}
            className="h-24 w-full rounded-2xl object-cover sm:h-36"
            preload
        />
    );
}
