const nb = {
  title: "Regnerekkefølge og parenteser", subtitle: "Regn ut uttrykk, plasser parenteser, velg regnetegn og finn feil i utregninger.",
  taskType: "Oppgavetype", calculate: "Regn ut uttrykket", parentheses: "Sett inn parenteser", operators: "Finn regnetegnene", error: "Finn og rett feilen", mixed: "Blandet",
  level: "Nivå", basic: "1 – positive heltall og korte uttrykk", standard: "2 – parenteser og flere regnesteg", advanced: "3 – negative tall, desimaltall og potenser",
  support: "Vis huskeregel og marker første regneoperasjon", empty: "Klar for første ark med regnerekkefølge", invalid: "Velg gyldig oppgavetype, nivå og 1–60 oppgaver.",
  instructions: "Regn parenteser først, deretter potenser. Ganging og deling har samme prioritet og regnes fra venstre mot høyre. Det samme gjelder pluss og minus. Bruk komma eller punktum i desimaltall.",
  checkNote: "Alle gyldige løsninger godtas. Bruk nøyaktig ett nytt parentespar i parentesoppgavene og behold tallene i samme rekkefølge. Delvis riktige svar kan gi delvis uttelling. Forklaring vurderes av læreren.",
  calculatePrompt: "Regn ut uttrykket.", parenthesesPrompt: "Sett inn ett parentespar slik at likheten blir riktig.", operatorsPrompt: "Velg regnetegn slik at likheten blir riktig.", errorPrompt: "Hvilket regnesteg er det første som er feil? Finn også riktig sluttsvar til det opprinnelige uttrykket.",
  priority: "Parenteser → potenser → × og ÷ fra venstre → + og − fra venstre. Potensrekker regnes fra høyre.",
  parenthesesHint: "Velg tallet parentesen skal begynne foran og tallet den skal slutte etter. Tall og regnetegn skal stå i samme rekkefølge.", operatorsHint: "Velg ett tegn i hvert felt. Regnerekkefølgen gjelder også etter at tegnene er valgt.", errorHint: "Sammenlign hvert regnesteg med det forrige. Riktig sluttsvar gjelder uttrykket ved «Start».",
  partial: "Delvis riktig", working: "Forklaring / utregning", answer: "Svar", step: "Regnesteg", start: "Start", firstError: "Første feil i regnesteg", finalAnswer: "Riktig sluttsvar",
  openBefore: "Begynn parentes foran tall", closeAfter: "Avslutt parentes etter tall", clearParentheses: "Fjern parentesvalget", operator: "Regnetegn", power: "Potens", choose: "Velg", example: "Et gyldig svar", solution: "Regnesteg til riktig svar", none: "Ikke valgt", position: "Plass", before: "Før", after: "Etter",
  pageHint: "Første ark: {first} oppgaver, deretter {following} per ark. Fasit kommer i tillegg.", target: "Mål", alternatives: "Andre gyldige løsninger godtas."
};
type Copy = { [K in keyof typeof nb]: string };
const en: Copy = {
  title: "Order of operations and parentheses", subtitle: "Evaluate expressions, place parentheses, choose operators and find errors in calculations.",
  taskType: "Task type", calculate: "Evaluate the expression", parentheses: "Insert parentheses", operators: "Find the operators", error: "Find and correct the error", mixed: "Mixed",
  level: "Level", basic: "1 – positive integers and short expressions", standard: "2 – parentheses and more steps", advanced: "3 – negative numbers, decimals and powers",
  support: "Show a reminder and highlight the first operation", empty: "Ready for your first order of operations worksheet", invalid: "Choose a valid task type, level and 1–60 tasks.",
  instructions: "Evaluate parentheses first, then powers. Multiplication and division have equal priority and are evaluated from left to right. The same applies to addition and subtraction. Use a decimal point or comma.",
  checkNote: "All valid solutions are accepted. Insert exactly one new pair of parentheses and keep the numbers in the same order. Partly correct answers may earn partial credit. Explanations are assessed by the teacher.",
  calculatePrompt: "Evaluate the expression.", parenthesesPrompt: "Insert one pair of parentheses to make the equality true.", operatorsPrompt: "Choose operators to make the equality true.", errorPrompt: "Which calculation step is the first to contain an error? Also find the correct final value of the original expression.",
  priority: "Parentheses → powers → × and ÷ from the left → + and − from the left. Chains of powers are evaluated from the right.",
  parenthesesHint: "Choose the number before which the parentheses start and the number after which they end. Keep the numbers and operators in the same order.", operatorsHint: "Choose one operator in each field. The order of operations still applies.", errorHint: "Compare each step with the previous one. The correct final answer refers to the expression at “Start”.",
  partial: "Partly correct", working: "Explanation / working", answer: "Answer", step: "Step", start: "Start", firstError: "First error in step", finalAnswer: "Correct final answer",
  openBefore: "Start parentheses before number", closeAfter: "End parentheses after number", clearParentheses: "Clear parentheses", operator: "Operator", power: "Power", choose: "Choose", example: "One valid answer", solution: "Steps to the correct answer", none: "Not selected", position: "Position", before: "Before", after: "After",
  pageHint: "First sheet: {first} tasks, then {following} per sheet. The answer key is additional.", target: "Target", alternatives: "Other valid solutions are accepted."
};
const pt: Copy = {
  title: "Ordem das operações e parênteses", subtitle: "Calcula expressões, coloca parênteses, escolhe sinais e encontra erros nos cálculos.",
  taskType: "Tipo de exercício", calculate: "Calcular a expressão", parentheses: "Colocar parênteses", operators: "Encontrar os sinais", error: "Encontrar e corrigir o erro", mixed: "Misto",
  level: "Nível", basic: "1 – inteiros positivos e expressões curtas", standard: "2 – parênteses e mais passos", advanced: "3 – negativos, decimais e potências",
  support: "Mostrar dica e destacar a primeira operação", empty: "Pronto para a primeira ficha de ordem das operações", invalid: "Escolhe tipo, nível e 1–60 exercícios válidos.",
  instructions: "Calcula primeiro os parênteses, depois as potências. A multiplicação e a divisão têm a mesma prioridade e fazem-se da esquerda para a direita. O mesmo se aplica à adição e subtração. Usa vírgula ou ponto nos decimais.",
  checkNote: "Todas as soluções válidas são aceites. Coloca exatamente um novo par de parênteses, mantendo a ordem dos números. Respostas parcialmente corretas podem receber pontuação parcial. A explicação é avaliada pelo professor.",
  calculatePrompt: "Calcula a expressão.", parenthesesPrompt: "Coloca um par de parênteses para tornar a igualdade verdadeira.", operatorsPrompt: "Escolhe sinais para tornar a igualdade verdadeira.", errorPrompt: "Qual é o primeiro passo com erro? Encontra também o resultado correto da expressão inicial.",
  priority: "Parênteses → potências → × e ÷ da esquerda → + e − da esquerda. Cadeias de potências calculam-se da direita.",
  parenthesesHint: "Escolhe o número antes do qual o parêntese começa e o número depois do qual termina. Mantém a ordem dos números e sinais.", operatorsHint: "Escolhe um sinal em cada campo. A ordem das operações continua a aplicar-se.", errorHint: "Compara cada passo com o anterior. O resultado correto refere-se à expressão em «Início».",
  partial: "Parcialmente correto", working: "Explicação / cálculos", answer: "Resposta", step: "Passo", start: "Início", firstError: "Primeiro erro no passo", finalAnswer: "Resultado final correto",
  openBefore: "Abrir parêntese antes do número", closeAfter: "Fechar parêntese depois do número", clearParentheses: "Limpar parênteses", operator: "Sinal", power: "Potência", choose: "Escolher", example: "Uma resposta válida", solution: "Passos para a resposta correta", none: "Não escolhido", position: "Posição", before: "Antes", after: "Depois",
  pageHint: "Primeira folha: {first} exercícios, depois {following} por folha. As soluções são adicionais.", target: "Objetivo", alternatives: "Outras soluções válidas são aceites."
};
export function getOrderOperationsCopy(language: string): Copy { return language === "en" ? en : language === "pt" ? pt : nb; }
