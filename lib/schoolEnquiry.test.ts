import test from "node:test";
import assert from "node:assert/strict";
import {parseSchoolEnquiry,schoolEnquiryEmail} from "./schoolEnquiry";
const valid={school:"Eksempelskolen",contactName:"Test Kontakt",email:"kontakt@example.invalid"};
test("first contact needs only school, contact and email",()=>{assert.deepEqual(parseSchoolEnquiry(valid),{...valid,comment:""});});
test("reject malformed, missing, whitespace and invalid email without sending",()=>{for(const value of [null,[],"x",{}, {...valid,school:" "},{...valid,contactName:8},{...valid,email:"bad"},{...valid,email:"a@b.invalid\r\nBcc: x@y.invalid"},{...valid,comment:"x".repeat(1001)}])assert.equal(parseSchoolEnquiry(value),null);});
test("trim fields and ignore legacy price/count/address fields",()=>{assert.deepEqual(parseSchoolEnquiry({...valid,school:"  Eksempelskolen ",teacherCount:99,address:"old"}),{...valid,comment:""});});
test("escape untrusted content and omit a fabricated teacher count",()=>{const input=parseSchoolEnquiry({...valid,school:"<script>Skole</script>",comment:'<img src=x onerror="bad()">'})!;const mail=schoolEnquiryEmail(input);assert.ok(mail.html.includes("&lt;script&gt;"));assert.ok(mail.html.includes("&lt;img"));assert.ok(!mail.html.includes("onerror=\""));assert.ok(!mail.html.includes("antall"));});
