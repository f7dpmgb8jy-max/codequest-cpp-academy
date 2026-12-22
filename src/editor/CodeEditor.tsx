// CodeMirror 6-editor för C++. Radnummer, syntaxfärgning, automatisk indentering,
// stängning av parenteser/citattecken, autocomplete, ångra/gör om och markering
// av rader med kompileringsfel.
import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { EditorState, Compartment, StateEffect, StateField, RangeSetBuilder } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  Decoration,
  type DecorationSet,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo, insertTab, historyField } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { indentOnInput, bracketMatching, syntaxHighlighting, indentUnit, foldGutter, foldKeymap, foldAll, unfoldAll } from '@codemirror/language';
import { classHighlighter } from '@lezer/highlight';
import { search, searchKeymap, openSearchPanel, highlightSelectionMatches } from '@codemirror/search';
import { linter, lintGutter, lintKeymap } from '@codemirror/lint';
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { oneDark } from '@codemirror/theme-one-dark';
import { cppCompletions } from './completions';
import { useResolvedTheme } from '../lib/theme';
import { useAppState } from '../lib/store';
import { analyze } from '../intel/analyze';

export interface CodeEditorHandle {
  insert(text: string, cursorOffset?: number): void;
  undo(): void;
  redo(): void;
  tab(): void;
  focus(): void;
  getValue(): string;
  setValue(v: string): void;
  /** Flyttar markören till en rad och visar den. */
  goTo(line: number, column?: number): void;
  openSearch(): void;
  fold(all: boolean): void;
  selection(): Selection | null;
}

export interface Selection {
  text: string;
  fromLine: number;
  toLine: number;
}

interface Props {
  value: string;
  onChange?: (v: string) => void;
  readOnly?: boolean;
  errorLines?: number[];
  highlightLines?: number[];
  onLineClick?: (line: number) => void;
  minHeight?: number;
  ariaLabel?: string;
  /** Kodförslag medan man skriver. Av i prov. */
  autocomplete?: boolean;
  /** Studions verktyg: sökning, vikning och analys medan man skriver. */
  tools?: boolean;
  onSelect?: (s: Selection | null) => void;
  /** Sparar ångra-historik och markör när man byter fil och kommer tillbaka. */
  memory?: { key: string; store: Map<string, unknown> };
  maxHeight?: string;
}

const SV = EditorState.phrases.of({
  Find: 'Sök', Replace: 'Ersätt med', next: 'nästa', previous: 'förra', all: 'alla', 'match case': 'skilj på Aa', regexp: 'regex', 'by word': 'hela ord', replace: 'ersätt', 'replace all': 'ersätt alla', close: 'stäng',
  'folded code': 'vikt kod', unfold: 'vik ut', to: 'till', Completions: 'Förslag', Diagnostics: 'Anmärkningar', 'No diagnostics': 'Inga anmärkningar', 'current match': 'aktuell träff', 'replaced $ matches': '$ träffar ersatta', 'replaced match on line $': 'ersatte på rad $', 'on line': 'på rad', 'Go to line': 'Gå till rad', go: 'gå',
});

// Den regelbaserade analysen körs lokalt när man har slutat skriva en stund.
const live = linter(
  (v) => {
    const doc = v.state.doc;
    return analyze(doc.toString())
      .findings.filter((f) => f.severity !== 'forbattring' && f.line >= 1 && f.line <= doc.lines)
      .map((f) => {
        const l = doc.line(f.line);
        return { from: l.from + (l.text.length - l.text.trimStart().length), to: l.to, severity: f.severity === 'fel' ? ('error' as const) : ('warning' as const), source: 'Regelkontroll', message: `${f.title}. ${f.text}` };
      });
  },
  { delay: 900 },
);

const setMarks = StateEffect.define<{ errors: number[]; highlights: number[] }>();
const errorLine = Decoration.line({ class: 'cm-errorLine' });
const markLine = Decoration.line({ class: 'cm-markLine' });

const marksField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(setMarks)) {
        const b = new RangeSetBuilder<Decoration>();
        const lines = new Map<number, Decoration>();
        e.value.highlights.forEach((n) => lines.set(n, markLine));
        e.value.errors.forEach((n) => lines.set(n, errorLine));
        [...lines.keys()]
          .sort((a, c) => a - c)
          .forEach((n) => {
            if (n >= 1 && n <= tr.state.doc.lines) {
              const l = tr.state.doc.line(n);
              b.add(l.from, l.from, lines.get(n)!);
            }
          });
        deco = b.finish();
      }
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

function selectionOf(state: EditorState): Selection | null {
  const r = state.selection.main;
  if (r.empty) return null;
  const text = state.sliceDoc(r.from, r.to);
  return text.trim() ? { text, fromLine: state.doc.lineAt(r.from).number, toLine: state.doc.lineAt(r.to).number } : null;
}

const lightTheme = EditorView.theme({}, { dark: false });

export const CodeEditor = forwardRef<CodeEditorHandle, Props>(function CodeEditor(
  { value, onChange, readOnly = false, errorLines = [], highlightLines = [], onLineClick, minHeight = 180, ariaLabel, autocomplete = true, tools = false, onSelect, memory, maxHeight },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const themeComp = useRef(new Compartment());
  const sizeComp = useRef(new Compartment());
  const roComp = useRef(new Compartment());
  const acComp = useRef(new Compartment());
  const acExt = (on: boolean) => (on ? autocompletion({ override: cppCompletions, activateOnTyping: true, maxRenderedOptions: 12 }) : []);
  const onChangeRef = useRef(onChange);
  const onLineClickRef = useRef(onLineClick);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  onChangeRef.current = onChange;
  onLineClickRef.current = onLineClick;
  const theme = useResolvedTheme();
  const fontSize = useAppState().settings.fontSize;

  const themeExt = (t: string) => (t === 'dark' ? [oneDark] : [lightTheme, syntaxHighlighting(classHighlighter)]);
  const sizeExt = (px: number) =>
    EditorView.theme({
      '&': { fontSize: `${px}px`, ...(maxHeight ? { maxHeight } : {}) },
      '.cm-content': { minHeight: `${minHeight}px` },
      '.cm-gutters': { minHeight: `${minHeight}px` },
    });
  const roExt = (ro: boolean) => [EditorState.readOnly.of(ro), EditorView.editable.of(!ro)];

  useEffect(() => {
    if (!host.current) return;
    const saved = memory?.store.get(memory.key) as { doc?: string } | undefined;
    const config = {
        doc: value,
        extensions: [
          SV,
          ...(tools ? [foldGutter(), search({ top: true }), highlightSelectionMatches(), live, lintGutter(), keymap.of([...searchKeymap, ...foldKeymap, ...lintKeymap])] : []),
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          history(),
          drawSelection(),
          indentUnit.of('    '),
          EditorState.tabSize.of(4),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          acComp.current.of(acExt(autocomplete)),
          cpp(),
          keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
          EditorView.lineWrapping,
          marksField,
          themeComp.current.of(themeExt(theme)),
          sizeComp.current.of(sizeExt(fontSize)),
          roComp.current.of(roExt(readOnly)),
          EditorView.contentAttributes.of({
            autocapitalize: 'off',
            autocorrect: 'off',
            spellcheck: 'false',
            'aria-label': ariaLabel ?? 'C++-kod',
          }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onChangeRef.current?.(u.state.doc.toString());
            if (u.selectionSet || u.docChanged) onSelectRef.current?.(selectionOf(u.state));
          }),
          EditorView.domEventHandlers({
            mousedown(e, v2) {
              if (!onLineClickRef.current) return false;
              const pos = v2.posAtCoords({ x: e.clientX, y: e.clientY });
              if (pos == null) return false;
              onLineClickRef.current(v2.state.doc.lineAt(pos).number);
              return false;
            },
          }),
        ],
    };
    const v = new EditorView({
      parent: host.current,
      // Minnet används bara om texten är densamma: annars har filen ändrats på annat sätt under tiden.
      state: saved?.doc === value ? EditorState.fromJSON(saved, config, { history: historyField }) : EditorState.create(config),
    });
    view.current = v;
    return () => {
      memory?.store.set(memory.key, v.state.toJSON({ history: historyField }));
      v.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: themeComp.current.reconfigure(themeExt(theme)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);
  useEffect(() => {
    view.current?.dispatch({ effects: sizeComp.current.reconfigure(sizeExt(fontSize)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontSize]);
  useEffect(() => {
    view.current?.dispatch({ effects: roComp.current.reconfigure(roExt(readOnly)) });
  }, [readOnly]);

  useEffect(() => {
    view.current?.dispatch({ effects: acComp.current.reconfigure(acExt(autocomplete)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autocomplete]);
  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
    }
  }, [value]);
  const marksKey = errorLines.join(',') + '|' + highlightLines.join(',');
  useEffect(() => {
    view.current?.dispatch({ effects: setMarks.of({ errors: errorLines, highlights: highlightLines }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marksKey]);

  useImperativeHandle(ref, () => ({
    insert(text, cursorOffset) {
      const v = view.current;
      if (!v) return;
      const sel = v.state.selection.main;
      const anchor = sel.from + (cursorOffset ?? text.length);
      v.dispatch({ changes: { from: sel.from, to: sel.to, insert: text }, selection: { anchor }, scrollIntoView: true, userEvent: 'input' });
      v.focus();
    },
    undo() {
      if (view.current) undo(view.current);
    },
    redo() {
      if (view.current) redo(view.current);
    },
    tab() {
      if (view.current) insertTab(view.current);
    },
    focus() {
      view.current?.focus();
    },
    getValue() {
      return view.current?.state.doc.toString() ?? '';
    },
    setValue(v: string) {
      const ed = view.current;
      if (ed) ed.dispatch({ changes: { from: 0, to: ed.state.doc.length, insert: v } });
    },
    goTo(line, column = 1) {
      const v = view.current;
      if (!v) return;
      const l = v.state.doc.line(Math.min(Math.max(1, line), v.state.doc.lines));
      const pos = Math.min(l.to, l.from + Math.max(0, column - 1));
      v.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
      v.focus();
    },
    openSearch() {
      if (view.current) openSearchPanel(view.current);
    },
    fold(all) {
      if (view.current) (all ? foldAll : unfoldAll)(view.current);
    },
    selection() {
      return view.current ? selectionOf(view.current.state) : null;
    },
  }));

  return <div className={`code-editor${readOnly ? ' readonly' : ''}`} ref={host} />;
});
