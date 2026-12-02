import { useMemo, useState } from 'react';
import { UI_COPY } from '../i18n/translations';
import { UILang } from '../types/grammar';

interface GrammarLabProps {
  lang: UILang;
}

type SubjectOption = 'I' | 'You' | 'He' | 'She' | 'It' | 'We' | 'They';
type VerbOption = 'work' | 'study' | 'watch' | 'go' | 'have' | 'be';
type PolarityOption = 'affirmative' | 'negative' | 'interrogative';
type AdverbOption = 'none' | 'always' | 'usually' | 'sometimes' | 'never';

const SUBJECTS: SubjectOption[] = ['I', 'You', 'He', 'She', 'It', 'We', 'They'];
const VERBS: Array<{ id: VerbOption; complement: string; beComplement: string }> = [
  { id: 'work', complement: 'with clean code', beComplement: 'ready to deploy' },
  { id: 'study', complement: 'data science', beComplement: 'focused in class' },
  { id: 'watch', complement: 'tech tutorials', beComplement: 'online right now' },
  { id: 'go', complement: 'to the computer lab', beComplement: 'at the university' },
  { id: 'have', complement: 'a structured dataset', beComplement: 'very organized' },
  { id: 'be', complement: 'a great programmer', beComplement: 'a great programmer' },
];
const ADVERBS: AdverbOption[] = ['none', 'always', 'usually', 'sometimes', 'never'];

function conjugateThirdPerson(verb: VerbOption): { stem: string; suffix: string; full: string } {
  if (verb === 'have') return { stem: '', suffix: 'has', full: 'has' };
  if (verb === 'study') return { stem: 'stud', suffix: 'ies', full: 'studies' };
  if (verb === 'watch' || verb === 'go') return { stem: verb, suffix: 'es', full: `${verb}es` };
  return { stem: verb, suffix: 's', full: `${verb}s` };
}

export function GrammarLab({ lang }: GrammarLabProps) {
  const copy = UI_COPY[lang].grammar;

  const [subject, setSubject] = useState<SubjectOption>('She');
  const [verb, setVerb] = useState<VerbOption>('study');
  const [polarity, setPolarity] = useState<PolarityOption>('affirmative');
  const [adverb, setAdverb] = useState<AdverbOption>('always');

  const isThirdPerson = subject === 'He' || subject === 'She' || subject === 'It';

  const result = useMemo(() => {
    const verbMeta = VERBS.find((v) => v.id === verb) ?? VERBS[0];
    const advToken = adverb === 'none' ? '' : adverb;

    if (verb === 'be') {
      const beForm = subject === 'I' ? 'am' : isThirdPerson ? 'is' : 'are';
      const comp = subject === 'We' || subject === 'They' ? 'great programmers' : verbMeta.beComplement;

      if (polarity === 'affirmative') {
        return {
          tokens: [
            { text: subject, role: 'subject' },
            { text: beForm, role: 'aux' },
            ...(advToken ? [{ text: advToken, role: 'adverb' }] : []),
            { text: comp, role: 'comp' },
          ],
          ending: '.',
          formula: `Subject + ${beForm}${advToken ? ' + Adverb' : ''} + Complement`,
          ruleEs:
            'El verbo "To Be" (am/is/are) NO usa el auxiliar do/does. Además, el adverbio de frecuencia se coloca DESPUÉS de am/is/are.',
          ruleEn:
            'The verb "To Be" (am/is/are) does NOT take do/does. Frequency adverbs are placed AFTER am/is/are.',
        };
      }

      if (polarity === 'negative') {
        const negBe = subject === 'I' ? 'am not' : isThirdPerson ? "isn't" : "aren't";
        return {
          tokens: [
            { text: subject, role: 'subject' },
            { text: negBe, role: 'aux' },
            ...(advToken && advToken !== 'never' ? [{ text: advToken, role: 'adverb' }] : []),
            { text: comp, role: 'comp' },
          ],
          ending: '.',
          formula: `Subject + ${negBe}${advToken && advToken !== 'never' ? ' + Adverb' : ''} + Complement`,
          ruleEs:
            'Para negar con "To Be" se agrega "not" directamente al verbo (isn’t / aren’t / am not), sin usar don’t ni doesn’t.',
          ruleEn:
            'To negate "To Be", attach "not" directly (isn’t / aren’t / am not) without using don’t or doesn’t.',
        };
      }

      const capBe = beForm.charAt(0).toUpperCase() + beForm.slice(1);
      const subjLower = subject === 'I' ? 'I' : subject.toLowerCase();
      return {
        tokens: [
          { text: capBe, role: 'aux' },
          { text: subjLower, role: 'subject' },
          ...(advToken ? [{ text: advToken, role: 'adverb' }] : []),
          { text: comp, role: 'comp' },
        ],
        ending: '?',
        formula: `${capBe} + Subject${advToken ? ' + Adverb' : ''} + Complement?`,
        ruleEs:
          'En preguntas con "To Be" solo se invierte el orden entre am/is/are y el sujeto.',
        ruleEn: 'In "To Be" questions, simply invert am/is/are before the subject.',
      };
    }

    const comp = verbMeta.complement;

    if (polarity === 'affirmative') {
      const conj = isThirdPerson
        ? conjugateThirdPerson(verb)
        : { stem: verb, suffix: '', full: verb };

      return {
        tokens: [
          { text: subject, role: 'subject' },
          ...(advToken ? [{ text: advToken, role: 'adverb' }] : []),
          { text: conj.full, role: 'verb', stem: conj.stem, suffix: conj.suffix },
          { text: comp, role: 'comp' },
        ],
        ending: '.',
        formula: isThirdPerson
          ? `Subject (He/She/It)${advToken ? ' + Adverb' : ''} + Verb(${conj.suffix ? `-${conj.suffix}` : 'has'}) + Complement`
          : `Subject (I/You/We/They)${advToken ? ' + Adverb' : ''} + Base Verb + Complement`,
        ruleEs: isThirdPerson
          ? `Con "${subject}" en afirmativo, "${verb}" cambia a "${conj.full}". El adverbio va ANTES del verbo de acción.`
          : `Con "${subject}", el verbo permanece en su forma base ("${verb}") sin agregar -s.`,
        ruleEn: isThirdPerson
          ? `With "${subject}" in affirmative form, "${verb}" conjugates to "${conj.full}". Frequency adverbs go BEFORE the main verb.`
          : `With "${subject}", the action verb stays in its base form ("${verb}") without -s.`,
      };
    }

    if (polarity === 'negative') {
      const negAux = isThirdPerson ? "doesn't" : "don't";
      const safeAdv = advToken === 'never' ? '' : advToken;
      return {
        tokens: [
          { text: subject, role: 'subject' },
          { text: negAux, role: 'aux' },
          ...(safeAdv ? [{ text: safeAdv, role: 'adverb' }] : []),
          { text: verb, role: 'verb' },
          { text: comp, role: 'comp' },
        ],
        ending: '.',
        formula: `Subject + ${negAux}${safeAdv ? ' + Adverb' : ''} + Base Verb + Complement`,
        ruleEs: isThirdPerson
          ? `El auxiliar "doesn't" absorbe la marca de 3ra persona. El verbo principal ("${verb}") vuelve a su forma base sin -s.`
          : `Con "${subject}" usamos "don't" + verbo en forma base ("${verb}").`,
        ruleEn: isThirdPerson
          ? `The auxiliary "doesn't" carries the 3rd person marker, so "${verb}" returns to base form without -s.`
          : `With "${subject}", use "don't" + base verb ("${verb}").`,
      };
    }

    const qAux = isThirdPerson ? 'Does' : 'Do';
    const subjLower = subject === 'I' ? 'I' : subject.toLowerCase();
    return {
      tokens: [
        { text: qAux, role: 'aux' },
        { text: subjLower, role: 'subject' },
        ...(advToken ? [{ text: advToken, role: 'adverb' }] : []),
        { text: verb, role: 'verb' },
        { text: comp, role: 'comp' },
      ],
      ending: '?',
      formula: `${qAux} + Subject${advToken ? ' + Adverb' : ''} + Base Verb + Complement?`,
      ruleEs: isThirdPerson
        ? `"Does" abre la pregunta antes de "${subjLower}", y el verbo principal ("${verb}") NO lleva -s.`
        : `"Do" abre la pregunta antes de "${subjLower}", seguido del verbo en forma base ("${verb}").`,
      ruleEn: isThirdPerson
        ? `"Does" opens the question before "${subjLower}", and "${verb}" stays in base form without -s.`
        : `"Do" opens the question before "${subjLower}", followed by the base verb ("${verb}").`,
    };
  }, [subject, verb, polarity, adverb, isThirdPerson]);

  const spellingRows = [
    {
      ruleEs: 'Regla general (mayoría de verbos)',
      ruleEn: 'General rule (most verbs)',
      ending: '+ -s',
      examples: 'work → works, play → plays, code → codes',
    },
    {
      ruleEs: 'Terminados en -ch, -sh, -x, -s, -o',
      ruleEn: 'Ending in -ch, -sh, -x, -s, -o',
      ending: '+ -es',
      examples: 'watch → watches, fix → fixes, go → goes',
    },
    {
      ruleEs: 'Consonante + y',
      ruleEn: 'Consonant + y',
      ending: '-y → -ies',
      examples: 'study → studies, try → tries, carry → carries',
    },
    {
      ruleEs: 'Irregular clave',
      ruleEn: 'Key irregular verb',
      ending: 'have → has',
      examples: 'She has a dataset. (Does she have...?)',
    },
    {
      ruleEs: 'Negativas y preguntas (He/She/It)',
      ruleEn: 'Negatives & questions (He/She/It)',
      ending: "doesn't / does + base",
      examples: "He doesn't work. / Does she study?",
    },
  ];

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          {copy.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          {copy.subtitle}
        </p>
      </div>

      {/* Two-Zone Interactive Sandbox */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Control Deck */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.subjectLabel}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {SUBJECTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSubject(s)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    subject === s
                      ? 'bg-blue-700 dark:bg-blue-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.verbLabel}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {VERBS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVerb(v.id)}
                  className={`rounded-lg px-3 py-2 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    verb === v.id
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {v.id}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.polarityLabel}
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              {(
                [
                  { id: 'affirmative', label: copy.affirmative },
                  { id: 'negative', label: copy.negative },
                  { id: 'interrogative', label: copy.interrogative },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPolarity(p.id)}
                  className={`rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                    polarity === p.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.adverbLabel}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {ADVERBS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAdverb(a)}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    adverb === a
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {a === 'none' ? copy.noneAdverb : a}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Live Output Stage */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {copy.outputLabel}
            </p>

            <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-2 font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50">
                {result.tokens.map((tok, idx) => {
                  if (tok.role === 'aux') {
                    return (
                      <span
                        key={idx}
                        className="rounded-md bg-blue-100 dark:bg-blue-950/80 px-2 py-0.5 text-blue-900 dark:text-blue-200"
                      >
                        {tok.text}
                      </span>
                    );
                  }
                  if (tok.role === 'verb') {
                    if (tok.suffix) {
                      return (
                        <span
                          key={idx}
                          className="rounded-md bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 text-emerald-950 dark:text-emerald-200"
                        >
                          {tok.stem}
                          <span className="font-bold text-emerald-700 dark:text-emerald-300 underline decoration-2 underline-offset-4">
                            {tok.suffix}
                          </span>
                        </span>
                      );
                    }
                    return (
                      <span
                        key={idx}
                        className="rounded-md bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 text-emerald-950 dark:text-emerald-200"
                      >
                        {tok.text}
                      </span>
                    );
                  }
                  if (tok.role === 'adverb') {
                    return (
                      <span
                        key={idx}
                        className="rounded-md bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 text-amber-950 dark:text-amber-200"
                      >
                        {tok.text}
                      </span>
                    );
                  }
                  return <span key={idx}>{tok.text}</span>;
                })}
                <span>{result.ending}</span>
              </div>

              {/* Color Legend */}
              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-blue-200 dark:bg-blue-800 border border-blue-400 dark:border-blue-500" />
                  {lang === 'es' ? 'Auxiliar / To Be' : 'Auxiliary / To Be'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-200 dark:bg-emerald-800 border border-emerald-400 dark:border-emerald-500" />
                  {lang === 'es' ? 'Verbo principal' : 'Main verb'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-200 dark:bg-amber-800 border border-amber-400 dark:border-amber-500" />
                  {lang === 'es' ? 'Adverbio' : 'Adverb'}
                </span>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {copy.formulaLabel}
              </p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                {result.formula}
              </p>
            </div>

            <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {copy.ruleTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {lang === 'es' ? result.ruleEs : result.ruleEn}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Reference Matrix */}
      <div className="mt-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
          {copy.matrixTitle}
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4">{lang === 'es' ? 'Caso gramatical' : 'Grammar Case'}</th>
                <th className="py-2.5 pr-4">{lang === 'es' ? 'Transformación' : 'Transformation'}</th>
                <th className="py-2.5">{lang === 'es' ? 'Ejemplos en inglés' : 'English Examples'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {spellingRows.map((row, i) => (
                <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                  <td className="py-3 pr-4 font-medium text-slate-800 dark:text-slate-200">
                    {lang === 'es' ? row.ruleEs : row.ruleEn}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                    {row.ending}
                  </td>
                  <td className="py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                    {row.examples}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
