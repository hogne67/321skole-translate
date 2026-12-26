import assert from "node:assert/strict";
import test from "node:test";
import {listeningUploadType} from "./upload.client";
import {supportsListeningRealtime} from "./audioAvailability";
test("only the three Realtime content languages expose generation",()=>{
  for(const language of ["nb","en","pt-BR"])assert.equal(supportsListeningRealtime(language),true);
  for(const language of ["de","fr","pt","NB","en-US",""])assert.equal(supportsListeningRealtime(language),false);
});
test("new uploads enforce per-clip and total bounds and a valid MIME or missing-MIME extension",()=>{
  const file={name:"voice.wav",type:"audio/wav",size:2048};
  assert.equal(listeningUploadType(file,true),"audio/wav");
  assert.equal(listeningUploadType({...file,type:""},false),"audio/wav");
  for(const value of [{...file,size:0},{...file,size:8*1024*1024+1},{...file,type:"text/plain"},{...file,type:"",name:"wrong.txt"}])assert.equal(listeningUploadType(value,false),null);
  assert.equal(listeningUploadType({...file,size:2*1024*1024+1},true),null);
  assert.equal(listeningUploadType({...file,size:2*1024*1024+1},false),"audio/wav");
});
