import {LISTENING_AUDIO_TYPES,MAX_LISTENING_AUDIO_BYTES} from "./types";

export function listeningUploadType(file: Pick<File,"name"|"type"|"size">, perClip: boolean): string | null {
  if(!file.size||file.size>(perClip?MAX_LISTENING_AUDIO_BYTES/4:MAX_LISTENING_AUDIO_BYTES))return null;
  if(LISTENING_AUDIO_TYPES.includes(file.type))return file.type;
  if(file.type&&file.type!=="application/octet-stream")return null;
  const extensions:Record<string,string>={mp3:"audio/mpeg",wav:"audio/wav",ogg:"audio/ogg",m4a:"audio/mp4",mp4:"audio/mp4",webm:"audio/webm"};
  return extensions[file.name.split(".").pop()?.toLowerCase()??""]??null;
}

/** Decode new uploads in the same browser that will play them; never rewrite saved audio. */
export async function validateListeningUpload(file: File, type: string): Promise<void> {
  const url=URL.createObjectURL(new Blob([file],{type})),audio=document.createElement("audio");
  try{await new Promise<void>((resolve,reject)=>{
    const finish=(ok:boolean)=>{clearTimeout(timer);audio.onloadeddata=null;audio.onerror=null;if(ok)resolve();else reject(Error("Invalid audio"));};
    const timer=window.setTimeout(()=>finish(false),15000);
    audio.onloadeddata=()=>finish(Number.isFinite(audio.duration)&&audio.duration>0);
    audio.onerror=()=>finish(false);audio.preload="auto";audio.src=url;audio.load();
  });}finally{audio.removeAttribute("src");audio.load();URL.revokeObjectURL(url);}
}
