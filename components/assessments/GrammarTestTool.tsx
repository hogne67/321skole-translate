"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { getAuth,onAuthStateChanged } from "firebase/auth";
import { useRouter,useSearchParams } from "next/navigation";
import Link from "next/link";
import GrammarTestPlayer from "./GrammarTestPlayer";
import ReadingTestPrintPreview from "./ReadingTestPrintPreview";
import MathSpacePicker from "@/components/generators/math/MathSpacePicker";
import { FOCUS_LABELS,grammarEditHref,parseGrammarTest,validGrammarId,type GrammarTest,type GrammarTask } from "@/lib/grammarTests/types";
import type { ReadingTestPrintContent } from "@/lib/readingTests/print";
import { createPracticeWorksheet } from "@/lib/grammarTests/practice";
import { DEFAULT_PRACTICE_SELECTION,areaForFocus,canFetchPreparedWorksheet,type PracticeSelection } from "@/lib/grammarTests/catalog";
import GrammarPracticeControls from "./GrammarPracticeControls";
import { grammarLanguageLabel } from "@/lib/grammarTests/copy";
import "./grammarTests.css";

type Version={id:string;revision:string};
export default function GrammarTestTool({locale}:{locale:string}){
  const router=useRouter(),params=useSearchParams(),editId=params.get("edit")??"";
  const [test,setTest]=useState<GrammarTest|null>(null);
  const [selection,setSelection]=useState<PracticeSelection>({...DEFAULT_PRACTICE_SELECTION}),[topic,setTopic]=useState("");
  const [saved,setSaved]=useState<{version:Version;json:string}|null>(null);
  const [busy,setBusy]=useState<"generate"|"save"|"load"|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [preview,setPreview]=useState(false),[answers,setAnswers]=useState<Record<string,unknown>>({}),[checked,setChecked]=useState(false),[sharing,setSharing]=useState(false),[seconds,setSeconds]=useState(0);
  const studentPreview=useRef<HTMLElement|null>(null);
  useEffect(()=>{if(preview)studentPreview.current?.focus();},[preview]);
  const [printPreviewTarget,setPrintPreviewTarget]=useState<HTMLDivElement|null>(null);
  const pending=useRef<AbortController|null>(null),loaded=useRef(""),owner=useRef<string|null>(null);
  const valid=!!parseGrammarTest(test),unchanged=!!test&&saved?.json===JSON.stringify(test);
  const printable=useMemo<ReadingTestPrintContent>(()=>({title:test?.title??"",sourceText:"",level:test?.level??selection.level,language:test?.language??selection.language,tasks:test?.tasks??[],modality:"grammar"}),[test,selection.level,selection.language]);
  useEffect(()=>{
    const unsubscribe=onAuthStateChanged(getAuth(),user=>{
      const uid=user?.uid??"";
      if(owner.current!==null&&owner.current!==uid){pending.current?.abort();pending.current=null;setBusy(null);setTest(null);setSelection({...DEFAULT_PRACTICE_SELECTION});setTopic("");setSaved(null);setAnswers({});setPreview(false);setSharing(false);loaded.current="";setError("");}
      owner.current=uid;
    });
    return()=>{unsubscribe();pending.current?.abort();};
  },[]);
  useEffect(()=>{if(!busy)return;setSeconds(0);const start=Date.now(),timer=window.setInterval(()=>setSeconds(Math.floor((Date.now()-start)/1000)),1000);return()=>window.clearInterval(timer);},[busy]);
  async function request(url:string,body:unknown,controller:AbortController){
    const user=getAuth().currentUser;if(!user||user.isAnonymous)throw Error("Logg inn for å lage og lagre øvinger.");
    const token=await user.getIdToken();
    const response=await fetch(url,{method:body===undefined?"GET":"POST",cache:"no-store",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(115_000)]),headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)})});
    if(getAuth().currentUser!==user)throw Error("Kontoen er endret. Åpne settet på nytt.");
    const data=await response.json();if(!response.ok)throw Error(data.error||"Kunne ikke fullføre. Prøv igjen.");controller.signal.throwIfAborted();return data;
  }
  useEffect(()=>{
    if(!editId||loaded.current===editId)return;
    const controller=new AbortController();pending.current?.abort();pending.current=controller;
    async function load(){
      await Promise.resolve();if(controller.signal.aborted)return;
      setBusy("load");setError("");
      try{
        if(!validGrammarId(editId))throw Error("Ugyldig sett.");
        const data=await request(`/api/grammar-tests/saved/${editId}`,undefined,controller),restored=parseGrammarTest(data.test);
        if(!restored||!validGrammarId(data.revision)||data.id!==editId)throw Error("Kunne ikke åpne settet.");
        if(pending.current!==controller)return;
        setTest(restored);setSelection({language:restored.language,area:areaForFocus(restored.focus),focus:restored.focus,level:restored.level,count:restored.tasks.length});setTopic(restored.topic);setSaved({version:{id:editId,revision:data.revision},json:JSON.stringify(restored)});loaded.current=editId;
      }catch(cause){if(!controller.signal.aborted)setError(cause instanceof Error?cause.message:"Kunne ikke åpne settet.");}
      finally{if(pending.current===controller){pending.current=null;setBusy(null);}}
    }
    void load();return()=>controller.abort();
  },[editId]);
  async function run(action:"generate"|"save"|"share"){
    if(pending.current)return;
    if(action==="share"&&unchanged){setError("");setNotice("");setSharing(true);return;}
    const controller=new AbortController();pending.current=controller;setBusy(action==="share"?"save":action);setError("");setNotice("");
    try{
      if(action==="generate"){
        const data=await request("/api/grammar-tests/generate",{language:selection.language,level:selection.level,focus:selection.focus,count:selection.count,topic},controller),generated=parseGrammarTest(data.test);
        if(!generated)throw Error("Generatoren ga en ufullstendig øving. Prøv igjen.");
        setTest(generated);setAnswers({});setChecked(false);setPreview(false);
        // A new generation is a new test, so it cannot silently overwrite the open saved test.
        setSaved(null);loaded.current="";router.replace(`/${locale}/tools/grammar-tests`,{scroll:false});
      }else{
        if(!parseGrammarTest(test))throw Error("Kontroller at oppgavearket har 10, 12 eller 15 ulike setninger med ett tomrom, unike alternativer og gyldig fasit.");
        const data=await request("/api/grammar-tests/saved",{test,...saved?.version},controller);
        if(!validGrammarId(data.id)||!validGrammarId(data.revision))throw Error("Kunne ikke bekrefte lagringen.");
        setSaved({version:data,json:JSON.stringify(test)});loaded.current=data.id;router.replace(grammarEditHref(locale,data.id),{scroll:false});
        setSharing(action==="share");
        setNotice(action==="share"?"Lagret i Mitt innhold. Velg et Space for å dele øvingen.":"Lagret i Mitt innhold. Del øvingen til et Space for å få elevens innlevering.");
      }
    }catch(cause){if(!controller.signal.aborted)setError(cause instanceof Error?cause.message:"Kunne ikke fullføre. Prøv igjen.");}
    finally{if(pending.current===controller){pending.current=null;setBusy(null);}}
  }
  function changeTask(index:number,patch:Partial<GrammarTask>){setTest(previous=>previous?{...previous,tasks:previous.tasks.map((task,i)=>i===index?{...task,...patch}:task)}:null);setChecked(false);setNotice("");}
  function cancel(){pending.current?.abort();pending.current=null;setBusy(null);setNotice("Avbrutt. Du kan prøve igjen.");}
  function openPrepared(){
    if(pending.current||test||!canFetchPreparedWorksheet(selection))return;
    const prepared=createPracticeWorksheet(selection);if(!prepared)return;
    setTest(prepared);setSaved(null);loaded.current="";setAnswers({});setChecked(false);setPreview(false);setError("");
    setNotice(`Oppgavearket «${prepared.title}» er hentet. Tilpass det før du lagrer, skriver ut eller deler.`);
  }
  return <main className="grammar-tool">
    <nav className="grammar-entry-links" aria-label="Tilbake"><Link href={`/${locale}/tools`}>← Ny oppgave</Link></nav>
    <header><span className="grammar-beta">Beta · {grammarLanguageLabel(test?.language??selection.language)}</span><h1>Grammatikk og rettskriving</h1><p>Velg språk, område, emne og nivå. Hent et oppgaveark eller lag et med KI, og bruk det på papir eller i Spaces.</p></header>
    <div className="grammar-workbench">
    <aside className="grammar-sidebar">
    <section className="grammar-panel grammar-settings">
      <GrammarPracticeControls selection={selection} onChange={setSelection} topic={topic} onTopicChange={setTopic} onPrepared={openPrepared} onGenerate={()=>void run("generate")} busy={!!busy} hasWorksheet={!!test} locale={locale}/>
      {busy&&<div className="grammar-actions"><p role="status">{busy==="generate"?"Kontrollerer at setningene har ett riktig svar.":busy==="load"?"Åpner settet …":"Lagrer …"} {seconds} sekunder</p><button type="button" onClick={cancel}>Avbryt</button></div>}
    </section>
    {test&&<section className="grammar-panel grammar-use"><h2>Bruk øvingen</h2>
        <label className="grammar-audio-setting"><input type="checkbox" checked={test.audioEnabled} disabled={!!busy} onChange={event=>setTest({...test,audioEnabled:event.target.checked})}/> Tillat lydstøtte</label>
        <p className="grammar-help">Eleven kan høre setningen med pause ved tomrommet. Etter retting kan hele fasitsetningen høres. Valget følger øvingen ved deling til Space. Del øvingen på nytt for å bruke endret lydvalg i Space.</p>
        {!valid&&<p className="grammar-error">Kontroller alle setninger, alternativer og fasit før du lagrer eller deler.</p>}
        <div className="grammar-actions"><button type="button" className="grammar-primary" disabled={!valid||!!busy||unchanged} onClick={()=>void run("save")}>{unchanged?"Lagret i Mitt innhold":"Lagre i Mitt innhold"}</button><button type="button" disabled={!valid||!!busy} onClick={()=>void run("share")}>Del til Space</button><p className="grammar-help grammar-share-help">Lagres automatisk i Mitt innhold ved deling.</p><button type="button" disabled={!valid||!!busy} onClick={()=>{setPreview(!preview);setAnswers({});setChecked(false);}}>Prøv elevvisningen</button></div>
        <ReadingTestPrintPreview content={printable} locale={locale} previewTarget={printPreviewTarget}/>
      </section>}
    </aside>
    <div className="grammar-work-area">
    <div ref={setPrintPreviewTarget}/>
    {error&&<p role="alert" className="grammar-error">{error}</p>}{notice&&<p role="status" className="grammar-notice">{notice}</p>}
    {!test&&!busy&&<section className="grammar-panel grammar-empty"><h2>Oppgavearket vises her</h2><p>Velg innhold og trykk «Hent oppgaveark» eller «Lag med KI».</p><p>Deretter kan du tilpasse setninger og fasit, skrive ut eller dele digitalt.</p></section>}
    {test&&<>
      <section className="grammar-panel"><h2>2. Tilpass setninger og fasit</h2><p className="grammar-help">{grammarLanguageLabel(test.language)} · {test.level==="A1Start"?"A1 Start":test.level} · {FOCUS_LABELS[test.focus]} · {test.tasks.length} oppgaver. Endre setningene ved behov. Bruk ___ for tomrommet. Etter egne endringer må du kontrollere at bare ett alternativ passer.</p>
        <label>Tittel<input value={test.title} maxLength={160} disabled={!!busy} onChange={event=>setTest({...test,title:event.target.value})}/></label>
        {test.tasks.map((task,index)=><fieldset className="grammar-editor" key={task.id} disabled={!!busy}><legend>Setning {index+1}</legend><label>Setning med tomrom<textarea value={task.prompt} maxLength={700} onChange={event=>changeTask(index,{prompt:event.target.value})}/></label>
          <div className="grammar-grid">{task.options.map((option,i)=><label key={i}>Alternativ {i+1}<input value={option} maxLength={100} onChange={event=>{const options=task.options.map((value,n)=>n===i?event.target.value:value);changeTask(index,{options,...(task.correctAnswer===option?{correctAnswer:event.target.value}:{})});}}/></label>)}<label>Riktig svar<select value={task.correctAnswer} onChange={event=>changeTask(index,{correctAnswer:event.target.value})}>{task.options.map((option,i)=><option key={i} value={option}>{option||"Tomt alternativ"}</option>)}</select></label></div>
          <label>Forklaring til fasiten<textarea value={task.explanation} maxLength={800} onChange={event=>changeTask(index,{explanation:event.target.value})}/></label>
        </fieldset>)}
      </section>
      {preview&&<section className="grammar-panel grammar-preview" ref={studentPreview} tabIndex={-1} aria-label="Elevvisning"><div><h2>Forhåndsvisning for læreren</h2><p className="grammar-help">Svar her sendes ikke inn.</p><GrammarTestPlayer language={test.language} tasks={test.tasks} answers={answers} onChange={setAnswers} disabled={checked} showResults={checked} audioEnabled={test.audioEnabled} audioSource={unchanged&&saved?{lessonId:saved.version.id,revision:saved.version.revision}:undefined}/><div className="grammar-actions"><button type="button" onClick={()=>setChecked(true)} disabled={checked}>Rett svarene</button><button type="button" onClick={()=>{setAnswers({});setChecked(false);}}>Prøv på nytt</button></div></div></section>}
    </>}
    </div></div>
    {sharing&&unchanged&&saved&&test&&<MathSpacePicker worksheetId={saved.version.id} title={test.title} language={test.language} interfaceLanguage={locale} onClose={()=>setSharing(false)} onShared={()=>{setSharing(false);setNotice("Øvingen er delt til Space. Elevene kan nå sende svarene til læreren.");}}/>}
  </main>;
}
