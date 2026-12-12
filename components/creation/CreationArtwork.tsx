import Image from "next/image";
import { Check, GraduationCap, ImageIcon, MessagesSquare, PencilLine, type LucideIcon } from "lucide-react";
import "./creationArtwork.css";

type ArtworkProps = { className?: string };
type PhotoProps = ArtworkProps & { sizes?: string };

export function WritingWorkshopArtwork({ className = "" }: ArtworkProps) {
  return (
    <div className={"creation-workshop-art " + className} aria-hidden="true">
      <span className="creation-workshop-orbit" />
      <div className="creation-workshop-sheet">
        <PencilLine /><span /><span /><span />
        <div><Check /><i /><Check /><i /></div>
      </div>
      <PencilLine className="creation-workshop-pencil" />
      <span className="creation-workshop-feedback"><MessagesSquare /></span>
    </div>
  );
}

function PhotoArtwork({ className = "", sizes, src, icon: Icon }: PhotoProps & { src: string; icon: LucideIcon }) {
  return (
    <div className={"creation-photo-art " + className} aria-hidden="true">
      <Image src={src} alt="" fill sizes={sizes ?? "(max-width: 640px) 100vw, (max-width: 960px) 50vw, 540px"} className="creation-photo" />
      <span className="creation-photo-symbol"><Icon size={27} /></span>
    </div>
  );
}

export function ImageWritingArtwork(props: PhotoProps) {
  return <PhotoArtwork {...props} src="/marketing/20261205/school-learning-v1.webp" icon={ImageIcon} />;
}

export function CourseArtwork({ className = "", ...props }: PhotoProps) {
  return <PhotoArtwork {...props} className={"creation-photo-course " + className} src="/marketing/20261205/teacher-hero-v1.webp" icon={GraduationCap} />;
}
