import assert from "node:assert/strict";
import test from "node:test";
import {renderToStaticMarkup} from "react-dom/server";
import {load} from "cheerio";
import GrammarPracticeControls from "../../components/assessments/GrammarPracticeControls";
import {DEFAULT_PRACTICE_SELECTION,selectPracticeLanguage} from "./catalog";
import {createPracticeWorksheet} from "./practice";
import {getGrammarEditorCopy,grammarEditorRequestError,editorFocusLabel} from "./editorCopy";

test("teacher controls follow the interface for both exercise languages, without changing the worksheet",()=>{
  for(const locale of ["nb","pt","en"])for(const language of ["nb","pt-BR"] as const){
    const grammarSelection={...DEFAULT_PRACTICE_SELECTION,area:"grammar",focus:"den_det"} as const;
    const selection=selectPracticeLanguage(grammarSelection,language);
    const worksheet=createPracticeWorksheet(selection)!,before=JSON.stringify(worksheet),copy=getGrammarEditorCopy(locale);
    for(const hasWorksheet of [false,true]){
      const $=load(renderToStaticMarkup(<GrammarPracticeControls selection={selection} onChange={()=>{}} topic="" onTopicChange={()=>{}} onPrepared={()=>{}} onGenerate={()=>{}} busy={false} hasWorksheet={hasWorksheet} locale={locale}/>));
      assert.equal($("h2").text(),copy.selection);assert.equal($('label[for="grammar-language"]').text(),copy.language);
      assert.equal($('label[for="grammar-focus"]').text(),copy.focus);assert.equal($('label[for="grammar-count"]').text(),copy.count);
      const expectedLanguages=hasWorksheet&&language==="pt-BR"?["nb","pt-BR"]:["nb"];
      assert.deepEqual($("#grammar-language option").map((_,el)=>$(el).val()).get(),expectedLanguages);
      assert.equal($("#grammar-focus option[value=adjective]").length,hasWorksheet?1:0);
      if(hasWorksheet||language==="nb")assert.equal($("#grammar-focus option:selected").text(),editorFocusLabel(selection.focus,language,locale));
      assert.deepEqual($("#grammar-level option").map((_,el)=>$(el).val()).get(),language==="nb"?["A1Start","A1","A2","B1","B2"]:["A1Start","A1"]);
      assert.equal($("[role=status]").text(),hasWorksheet?copy.opened:"");
      if(!hasWorksheet)assert.equal($("button").first().text(),copy.prepared);
      if(!hasWorksheet)assert.equal($("button").first().is("[disabled]"),language==="pt-BR");
      assert.equal($("#grammar-topic").length,!hasWorksheet&&language==="nb"?1:0);
      if(locale!=="nb")assert.doesNotMatch($.text(),/Øvingsspråk|Oppgavearket|Hent oppgaveark|Antall oppgaver|lagret sett/);
    }
    assert.equal(JSON.stringify(worksheet),before);
  }
});

test("request rejections are shown in the interface language without changing server contracts",()=>{
  for(const locale of ["pt","en"]){
    const copy=getGrammarEditorCopy(locale);
    assert.equal(grammarEditorRequestError(401,locale,"Logg inn."),copy.login);
    assert.equal(grammarEditorRequestError(409,locale,"Prøven er endret."),copy.conflict);
    assert.equal(grammarEditorRequestError(422,locale,"Prøven bestod ikke innholdskontrollen."),copy.reviewFailed);
    assert.equal(grammarEditorRequestError(503,locale,"Generatoren er midlertidig utilgjengelig."),copy.temporary);
    assert.equal(grammarEditorRequestError(500,locale,{}),copy.failed);
  }
  assert.equal(grammarEditorRequestError(409,"nb","Prøven er endret."),"Prøven er endret.");
});
